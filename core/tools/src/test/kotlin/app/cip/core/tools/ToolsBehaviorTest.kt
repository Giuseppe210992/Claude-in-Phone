package app.cip.core.tools

import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import app.cip.core.model.RiskLevel
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import app.cip.core.tools.specs.DefaultTools
import app.cip.surface.api.ActResult
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import app.cip.surface.api.SurfaceError
import app.cip.core.model.ElementRef
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue

class ToolsBehaviorTest {
    private val registry = DefaultTools.registry()
    private val executor = ToolExecutor(registry, MutableStateFlow(false))
    private val page = snap(
        "s1", SurfaceKind.WEBVIEW,
        node("e1", "button", "Contatti", flags = setOf(NodeFlag.CLICKABLE), bounds = Rect(0, 0, 100, 50)),
        node("e2", "textbox", "Email", flags = setOf(NodeFlag.EDITABLE)),
        node("e3", "textbox", "Password", flags = setOf(NodeFlag.EDITABLE, NodeFlag.PASSWORD)),
        node("e4", "textbox", "Carta", flags = setOf(NodeFlag.EDITABLE, NodeFlag.SENSITIVE)),
    )

    private fun run(call: ToolCall, surface: FakeSurface = FakeSurface(current = page)) =
        runBlocking { executor.execute(call, surface, page) { surface.observe(it) } } to surface

    @Test fun tapRefDelegatesToTheSurfaceWithTheSnapshotId() {
        val (r, s) = run(toolCall("tap", "snapshot_id" to "s1", "ref" to "e1"))
        assertFalse(r.isError)
        assertEquals(SurfaceAction.TapRef(ElementRef("e1")), s.actions.single().first)
        assertEquals("s1", s.actions.single().second.value)
    }

    @Test fun tapWithOldSnapshotIsStaleAndDoesNotAct() {
        val (r, s) = run(toolCall("tap", "snapshot_id" to "s0", "ref" to "e1"))
        assertEquals("stale_snapshot", r.errorCode)
        assertTrue(s.actions.isEmpty())
    }

    @Test fun tapCoordinatesNeedTheCapabilityAndRaiseRisk() {
        val noCoords = FakeSurface(capabilities = SurfaceCapabilities(dom = true), current = page)
        assertEquals("unsupported", run(toolCall("tap", "snapshot_id" to "s1", "x" to 5, "y" to 5), noCoords).first.errorCode)
        val bound = (registry.bind(toolCall("tap", "snapshot_id" to "s1", "x" to 5, "y" to 5)) as ToolRegistry.Bind.Ok).call
        assertEquals(RiskLevel.IRREVERSIBLE, bound.risk())
        val byRef = (registry.bind(toolCall("tap", "snapshot_id" to "s1", "ref" to "e1")) as ToolRegistry.Bind.Ok).call
        assertEquals(RiskLevel.INPUT, byRef.risk())
    }

    @Test fun tapTargetOfPointIsTheClickableNodeContainingIt() {
        val bound = (registry.bind(toolCall("tap", "snapshot_id" to "s1", "x" to 5, "y" to 5)) as ToolRegistry.Bind.Ok).call
        assertEquals("e1", bound.target(page)?.ref?.value)
        val outside = (registry.bind(toolCall("tap", "snapshot_id" to "s1", "x" to 900, "y" to 900)) as ToolRegistry.Bind.Ok).call
        assertEquals(null, outside.target(page))
    }

    @Test fun typeRefusesPasswordAndSensitiveFields() {
        for (ref in listOf("e3", "e4")) {
            val (r, s) = run(toolCall("type", "snapshot_id" to "s1", "ref" to ref, "text" to "x"))
            assertEquals("sensitive_field", r.errorCode)
            assertTrue(s.actions.isEmpty())
        }
    }

    @Test fun typeWritesWithDefaults() {
        val (r, s) = run(toolCall("type", "snapshot_id" to "s1", "ref" to "e2", "text" to "a@b.it"))
        assertFalse(r.isError)
        assertEquals(SurfaceAction.SetText(ElementRef("e2"), "a@b.it", clear = true, submit = false), s.actions.single().first)
        assertFalse("a@b.it" in r.content)
    }

    @Test fun surfaceErrorsBecomeStableCodes() {
        val cases = mapOf(
            SurfaceError.StaleSnapshot to "stale_snapshot",
            SurfaceError.RefNotFound(ElementRef("e1")) to "ref_not_found",
            SurfaceError.SecureWindow to "secure_window",
            SurfaceError.ServiceDisconnected to "service_disconnected",
            SurfaceError.Unsupported("tap") to "unsupported",
        )
        cases.forEach { (err, code) ->
            val (r, _) = run(toolCall("tap", "snapshot_id" to "s1", "ref" to "e1"), FakeSurface(current = page, next = ActResult.Failed(err)))
            assertEquals(code, r.errorCode)
        }
    }

    @Test fun openUrlNeedsHttpAndTheCapability() {
        assertIs<ToolRegistry.Bind.Failed>(registry.bind(toolCall("open_url", "url" to "javascript:alert(1)")))
        assertIs<ToolRegistry.Bind.Failed>(registry.bind(toolCall("open_url", "url" to "file:///etc/passwd")))
        assertIs<ToolRegistry.Bind.Failed>(registry.bind(toolCall("open_url", "url" to "https://")))
        val (ok, s) = run(toolCall("open_url", "url" to "https://example.org/x"))
        assertFalse(ok.isError)
        assertEquals(SurfaceAction.Navigate("https://example.org/x"), s.actions.single().first)
        val none = FakeSurface(capabilities = SurfaceCapabilities(), current = page)
        assertEquals("unsupported", run(toolCall("open_url", "url" to "https://example.org/"), none).first.errorCode)
    }

    @Test fun scrollAndBackDelegate() {
        val (_, s) = run(toolCall("scroll", "direction" to "down", "amount" to 2.0))
        assertEquals(SurfaceAction.Scroll(app.cip.core.model.Direction.DOWN, 2f, null), s.actions.single().first)
        val (_, b) = run(ToolCall("c", "back", kotlinx.serialization.json.JsonObject(emptyMap())))
        assertEquals(SurfaceAction.Back, b.actions.single().first)
    }

    @Test fun readContextObservesAndRendersTheSnapshot() {
        val (r, s) = run(toolCall("read_context"))
        assertFalse(r.isError)
        assertEquals(1, s.observed)
        assertTrue("[e1] button \"Contatti\" {clickable}" in r.content)
        assertTrue("snapshot_id: s1" in r.content)
    }

    @Test fun findMatchesLabelsCaseInsensitively() {
        val (r, _) = run(toolCall("find", "query" to "EMAIL"))
        assertTrue("[e2]" in r.content)
        assertFalse("[e1]" in r.content)
        assertTrue(run(toolCall("find", "query" to "zzz")).first.content.startsWith("nessun elemento trovato"))
    }

    @Test fun waitWithoutTextReturnsAndWithTextPolls() {
        assertFalse(run(toolCall("wait", "seconds" to 0.0)).first.isError)
        val (r, s) = run(toolCall("wait", "seconds" to 0.0, "until_text" to "contatti"))
        assertEquals("testo comparso.", r.content)
        assertEquals(1, s.observed)
        assertEquals("il testo non è comparso entro il tempo indicato.", run(toolCall("wait", "seconds" to 0.0, "until_text" to "assente")).first.content)
    }

    @Test fun runtimeOwnedToolsRefuseToRun() {
        assertEquals("internal", run(toolCall("ask_user", "question" to "?")).first.errorCode)
        assertEquals("internal", run(toolCall("finish", "summary" to "ok")).first.errorCode)
    }

    @Test fun readContextWithUnknownRefIsAnErrorAndWithKnownRefShowsOnlyThatBranch() {
        assertEquals("ref_not_found", run(toolCall("read_context", "ref" to "e99")).first.errorCode)
        val (r, _) = run(toolCall("read_context", "ref" to "e2"))
        assertTrue("[e2]" in r.content)
        assertFalse("[e1]" in r.content)
    }

    @Test fun getPageTextReturnsTextWithoutRefs() {
        val (r, _) = run(toolCall("get_page_text"))
        assertFalse(r.isError)
        assertTrue("Contatti" in r.content)
        assertFalse("[e1]" in r.content)
    }

    @Test fun proposePlanRecordsTheApprovedPlan() {
        val book = app.cip.core.model.PlanBook(required = true)
        val exec = ToolExecutor(DefaultTools.registry(book), MutableStateFlow(false))
        val surface = FakeSurface(current = page)
        val r = runBlocking {
            exec.execute(toolCall("propose_plan", "domains" to "www.amazon.it, ebay.it", "steps" to "1. cerca"), surface, page) { surface.observe(it) }
        }
        assertFalse(r.isError, r.content)
        assertEquals(listOf("amazon.it", "ebay.it"), book.current?.domains)
        val bad = runBlocking { exec.execute(toolCall("propose_plan", "domains" to "nessuno", "steps" to "x"), surface, page) { surface.observe(it) } }
        assertEquals("invalid_input", bad.errorCode)
    }
}
