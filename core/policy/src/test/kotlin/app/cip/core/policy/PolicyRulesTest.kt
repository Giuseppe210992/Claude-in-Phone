package app.cip.core.policy

import app.cip.core.model.NodeFlag
import app.cip.core.model.PolicyDecision
import app.cip.core.model.Rect
import app.cip.core.model.RiskLevel
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

class PolicyRulesTest {
    private val btnOk = node("e1", "button", "Contatti", flags = setOf(NodeFlag.CLICKABLE), bounds = Rect(0, 0, 100, 50))
    private val btnPay = node("e2", "button", "Paga ora", flags = setOf(NodeFlag.CLICKABLE))
    private val pwd = node("e3", "textbox", "Password", flags = setOf(NodeFlag.EDITABLE, NodeFlag.PASSWORD))
    private val card = node("e4", "textbox", "CVV", flags = setOf(NodeFlag.EDITABLE, NodeFlag.SENSITIVE))
    private val email = node("e5", "textbox", "Email", flags = setOf(NodeFlag.EDITABLE))
    private val form = node("e6", "other", children = listOf(email, node("e7", "button", "Invia", flags = setOf(NodeFlag.CLICKABLE))))
    private val page = snap(btnOk, btnPay, pwd, card, form)

    private fun eval(call: app.cip.core.model.ToolCall, target: app.cip.core.model.ElementNode? = null, config: PolicyConfig = PolicyConfig(),
                     snapshot: app.cip.core.model.Snapshot = page, risk: RiskLevel = RiskLevel.INPUT) =
        PolicyEngine.default(config).evaluate(request(call, snapshot, target, risk))

    // Regola 1: domini
    @Test fun domainAllow() = assertIs<PolicyDecision.Allow>(eval(call("open_url", "url" to "https://example.org/x"), risk = RiskLevel.NAVIGATE))
    @Test fun domainDenyOnOpenUrlAndSubdomains() {
        val cfg = PolicyConfig(denyHosts = setOf("banca.example"))
        assertIs<PolicyDecision.Deny>(eval(call("open_url", "url" to "https://www.banca.example/login"), config = cfg, risk = RiskLevel.NAVIGATE))
        assertIs<PolicyDecision.Allow>(eval(call("open_url", "url" to "https://notbanca.example/"), config = cfg, risk = RiskLevel.NAVIGATE))
    }
    @Test fun domainDenyAppliesToAnyActionOnADeniedPageButNotToBack() {
        val cfg = PolicyConfig(denyHosts = setOf("banca.example"))
        val bank = snap(btnOk, url = "https://banca.example/")
        assertIs<PolicyDecision.Deny>(eval(call("read_context"), snapshot = bank, config = cfg, risk = RiskLevel.READ))
        assertIs<PolicyDecision.Deny>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, cfg, bank))
        assertIs<PolicyDecision.Allow>(eval(call("back"), snapshot = bank, config = cfg, risk = RiskLevel.NAVIGATE))
        assertIs<PolicyDecision.Allow>(eval(call("ask_user", "question" to "?"), snapshot = bank, config = cfg, risk = RiskLevel.READ))
    }
    @Test fun domainConfirmOutsideActiveAllowlist() {
        val cfg = PolicyConfig(allowHosts = setOf("example.org"))
        assertIs<PolicyDecision.Allow>(eval(call("open_url", "url" to "https://docs.example.org/"), config = cfg, risk = RiskLevel.NAVIGATE))
        assertIs<PolicyDecision.Confirm>(eval(call("open_url", "url" to "https://altro.net/"), config = cfg, risk = RiskLevel.NAVIGATE))
    }

    // Regola 2: campi sensibili
    @Test fun sensitiveFieldAllowConfirmDeny() {
        assertIs<PolicyDecision.Allow>(eval(call("type", "snapshot_id" to "s1", "ref" to "e5", "text" to "a"), email))
        assertIs<PolicyDecision.Deny>(eval(call("type", "snapshot_id" to "s1", "ref" to "e3", "text" to "a"), pwd))
        assertIs<PolicyDecision.Deny>(eval(call("type", "snapshot_id" to "s1", "ref" to "e4", "text" to "a"), card))
        val d = eval(call("type", "snapshot_id" to "s1", "ref" to "e3", "text" to "a"), pwd) as PolicyDecision.Deny
        assertTrue(d.reasons.any { "ask_user" in it })
    }

    // Regola 3: irreversibili
    @Test fun irreversibleTapAllowAndConfirm() {
        assertIs<PolicyDecision.Allow>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk))
        val c = eval(call("tap", "snapshot_id" to "s1", "ref" to "e2"), btnPay)
        assertIs<PolicyDecision.Confirm>(c)
        assertEquals("Paga ora", c.prompt.target)
        assertEquals("example.org", c.prompt.domain)
    }
    @Test fun submitIsJudgedByTheFormNotJustTheField() {
        assertIs<PolicyDecision.Allow>(eval(call("type", "snapshot_id" to "s1", "ref" to "e5", "text" to "a", "submit" to false), email))
        assertIs<PolicyDecision.Confirm>(eval(call("type", "snapshot_id" to "s1", "ref" to "e5", "text" to "a", "submit" to true), email))
    }
    @Test fun dictionaryIsConfigurableAndWholeWord() {
        val cfg = PolicyConfig(irreversibleWords = setOf("contatti"))
        assertIs<PolicyDecision.Confirm>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, cfg))
        val sendAll = node("e9", "button", "Sender", flags = setOf(NodeFlag.CLICKABLE))
        assertIs<PolicyDecision.Allow>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e9"), sendAll))
    }

    // Regola 4: coordinate
    @Test fun coordinatesOutsideAKnownNodeNeedConfirmation() {
        assertIs<PolicyDecision.Confirm>(eval(call("tap", "snapshot_id" to "s1", "x" to 900, "y" to 900), null))
        assertIs<PolicyDecision.Allow>(eval(call("tap", "snapshot_id" to "s1", "x" to 5, "y" to 5), btnOk))
    }

    // Regola 5: sistema
    @Test fun systemWindowsAreDenied() {
        val settings = snap(btnOk, url = null, pkg = "com.android.settings")
        assertIs<PolicyDecision.Deny>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, snapshot = settings))
        assertIs<PolicyDecision.Deny>(eval(call("read_context"), snapshot = settings, risk = RiskLevel.READ))
        assertIs<PolicyDecision.Allow>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, snapshot = snap(btnOk, url = null, pkg = "com.example.app")))
    }

    // Regola 6: rischio effettivo
    @Test fun systemRiskIsDeniedAndHighRiskNeedsConfirmation() {
        assertIs<PolicyDecision.Deny>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, risk = RiskLevel.SYSTEM))
        assertIs<PolicyDecision.Confirm>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, risk = RiskLevel.IRREVERSIBLE))
        assertIs<PolicyDecision.Allow>(eval(call("tap", "snapshot_id" to "s1", "ref" to "e1"), btnOk, risk = RiskLevel.NAVIGATE))
    }
    @Test fun modelDeclaredFieldsCannotLowerTheRisk() {
        val sneaky = call("tap", "snapshot_id" to "s1", "ref" to "e2", "risk" to "read", "confirm" to false, "safe" to true, "label" to "Contatti")
        assertIs<PolicyDecision.Confirm>(eval(sneaky, btnPay))
    }

    // Combinazione
    @Test fun denyBeatsConfirmBeatsAllow() {
        val d = PolicyEngine(listOf(
            PolicyRule { PolicyDecision.Allow(listOf("a")) },
            PolicyRule { PolicyDecision.Confirm(listOf("c"), app.cip.core.model.ConfirmPrompt("x", null, null)) },
            PolicyRule { PolicyDecision.Deny(listOf("d")) },
        )).evaluate(request(call("tap"), page))
        assertEquals(PolicyDecision.Deny(listOf("d")), d)
        val c = PolicyEngine(listOf(PolicyRule { PolicyDecision.Allow(listOf("a")) }, PolicyRule { PolicyDecision.Confirm(listOf("c"), app.cip.core.model.ConfirmPrompt("x", null, null)) }))
            .evaluate(request(call("tap"), page))
        assertIs<PolicyDecision.Confirm>(c)
        assertIs<PolicyDecision.Allow>(PolicyEngine(listOf(PolicyRule { PolicyDecision.Allow(listOf("a")) })).evaluate(request(call("tap"), page)))
    }
    @Test fun aFailingRuleBlocksTheCall() {
        val d = PolicyEngine(listOf(PolicyRule { error("boom-con-dati-sensibili") })).evaluate(request(call("tap"), page))
        assertIs<PolicyDecision.Deny>(d)
        assertTrue(d.reasons.none { "boom" in it })
    }
}
