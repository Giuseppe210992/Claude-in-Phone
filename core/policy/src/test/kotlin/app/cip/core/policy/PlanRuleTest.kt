package app.cip.core.policy

import app.cip.core.model.ApprovedPlan
import app.cip.core.model.NodeFlag
import app.cip.core.model.PlanBook
import app.cip.core.model.PolicyDecision
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

class PlanRuleTest {
    private val btn = node("e1", "button", "Cerca", flags = setOf(NodeFlag.CLICKABLE))
    private val pay = node("e2", "button", "Paga ora", flags = setOf(NodeFlag.CLICKABLE))
    private val amazon = snap(btn, pay, url = "https://www.amazon.it/s?k=x")

    private fun eval(book: PlanBook, c: ToolCall, risk: RiskLevel = RiskLevel.INPUT, s: Snapshot = amazon, target: app.cip.core.model.ElementNode? = null) =
        PolicyEngine.default(PolicyConfig(), book).evaluate(request(c, s, target, risk))

    private val tap = call("tap", "snapshot_id" to "s1", "ref" to "e1")
    private val plan = call("propose_plan", "domains" to "https://www.amazon.it/, ebay.it", "steps" to "1. cerca\n2. confronta")

    @Test fun proposePlanAlwaysAsksAndShowsSitesAndSteps() {
        val c = assertIs<PolicyDecision.Confirm>(eval(PlanBook(required = true), plan, RiskLevel.READ))
        assertEquals("amazon.it, ebay.it", c.prompt.domain)
        assertEquals("1. cerca\n2. confronta", c.prompt.target)
        assertIs<PolicyDecision.Confirm>(eval(PlanBook(required = false), plan, RiskLevel.READ))
    }

    @Test fun withoutApprovedPlanActionsAreDeniedButReadingIsAllowed() {
        val book = PlanBook(required = true)
        val d = assertIs<PolicyDecision.Deny>(eval(book, tap, target = btn))
        assertTrue(d.reasons.any { "propose_plan" in it })
        assertIs<PolicyDecision.Deny>(eval(book, call("open_url", "url" to "https://www.amazon.it/"), RiskLevel.NAVIGATE))
        assertIs<PolicyDecision.Allow>(eval(book, call("read_context"), RiskLevel.READ))
        assertIs<PolicyDecision.Allow>(eval(book, call("get_page_text"), RiskLevel.READ))
        assertIs<PolicyDecision.Allow>(eval(book, call("back"), RiskLevel.NAVIGATE))
        assertIs<PolicyDecision.Allow>(eval(book, call("ask_user", "question" to "?"), RiskLevel.READ))
    }

    @Test fun planNotRequiredKeepsOldBehaviour() =
        assertIs<PolicyDecision.Allow>(eval(PlanBook(required = false), tap, target = btn))

    @Test fun approvedPlanAllowsOnItsSitesAndAsksOutside() {
        val book = PlanBook(required = true).apply { approve(ApprovedPlan(listOf("amazon.it", "ebay.it"), "1. cerca")) }
        assertIs<PolicyDecision.Allow>(eval(book, tap, target = btn))
        assertIs<PolicyDecision.Allow>(eval(book, call("open_url", "url" to "https://www.ebay.it/sch"), RiskLevel.NAVIGATE))
        val c = assertIs<PolicyDecision.Confirm>(eval(book, call("open_url", "url" to "https://altro.net/"), RiskLevel.NAVIGATE))
        assertTrue(c.reasons.any { "altro.net" in it })
        val elsewhere = snap(btn, url = "https://altro.net/")
        assertIs<PolicyDecision.Confirm>(eval(book, tap, s = elsewhere, target = btn))
    }

    @Test fun approvedPlanDoesNotSkipIrreversibleConfirmation() {
        val book = PlanBook(required = true).apply { approve(ApprovedPlan(listOf("amazon.it"), "1. compra")) }
        assertIs<PolicyDecision.Confirm>(eval(book, call("tap", "snapshot_id" to "s1", "ref" to "e2"), target = pay))
    }

    @Test fun parseDomainsNormalizes() = assertEquals(
        listOf("amazon.it", "docs.example.org"),
        PlanBook.parseDomains("https://www.amazon.it/x, docs.example.org:443 amazon.it nonunsito"),
    )
}

class SitePermissionTest {
    private val btn = node("e1", "button", "Cerca", flags = setOf(NodeFlag.CLICKABLE))
    private val pay = node("e2", "button", "Paga ora", flags = setOf(NodeFlag.CLICKABLE))
    private val captcha = node("e3", "checkbox", "Non sono un robot", flags = setOf(NodeFlag.CLICKABLE))
    private val signup = node("e4", "link", "Crea un account", flags = setOf(NodeFlag.CLICKABLE))
    private val tap = { ref: String -> call("tap", "snapshot_id" to "s1", "ref" to ref) }

    @Test fun siteConfirmOffersAlwaysAndTrustSkipsIt() {
        val cfg = PolicyConfig(allowHosts = setOf("example.org"))
        val book = PlanBook(required = false)
        val other = snap(btn, url = "https://www.altro.net/")
        val c = assertIs<PolicyDecision.Confirm>(PolicyEngine.default(cfg, book).evaluate(request(tap("e1"), other, btn)))
        assertEquals("altro.net", c.prompt.siteHost)
        book.trust("altro.net")
        assertIs<PolicyDecision.Allow>(PolicyEngine.default(cfg, book).evaluate(request(tap("e1"), other, btn)))
    }

    @Test fun protectedActionNeverOffersAlways() {
        val cfg = PolicyConfig(allowHosts = setOf("example.org"))
        val other = snap(pay, url = "https://altro.net/")
        val c = assertIs<PolicyDecision.Confirm>(PolicyEngine.default(cfg, PlanBook(false)).evaluate(request(tap("e2"), other, pay)))
        assertEquals(null, c.prompt.siteHost)
    }

    @Test fun trustedSiteCountsAsPartOfThePlan() {
        val book = PlanBook(required = true, trusted = setOf("www.altro.net"))
        book.approve(ApprovedPlan(listOf("amazon.it"), "1."))
        assertIs<PolicyDecision.Allow>(PolicyEngine.default(PolicyConfig(), book).evaluate(request(tap("e1"), snap(btn, url = "https://altro.net/"), btn)))
    }

    @Test fun captchaAndAccountCreationAreDeniedEvenWithAPlan() {
        val book = PlanBook(required = true).apply { approve(ApprovedPlan(listOf("example.org"), "1.")) }
        val page = snap(captcha, signup)
        val d = assertIs<PolicyDecision.Deny>(PolicyEngine.default(PolicyConfig(), book).evaluate(request(tap("e3"), page, captcha)))
        assertTrue(d.reasons.any { "ask_user" in it })
        assertIs<PolicyDecision.Deny>(PolicyEngine.default(PolicyConfig(), book).evaluate(request(tap("e4"), page, signup)))
        assertIs<PolicyDecision.Allow>(PolicyEngine.default(PolicyConfig(), book).evaluate(request(tap("e1"), snap(btn), btn)))
    }

    @Test fun downloadIsProtected() {
        val dl = node("e5", "link", "Scarica il PDF", flags = setOf(NodeFlag.CLICKABLE))
        assertIs<PolicyDecision.Confirm>(PolicyEngine.default().evaluate(request(tap("e5"), snap(dl), dl)))
    }
}
