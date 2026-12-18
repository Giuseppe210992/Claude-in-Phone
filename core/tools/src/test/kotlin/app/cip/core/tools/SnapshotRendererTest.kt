package app.cip.core.tools

import app.cip.core.model.NodeFlag
import app.cip.core.model.SurfaceKind
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SnapshotRendererTest {
    @Test fun skipsEmptyContainersAndFormatsLines() {
        val s = snap("s7", SurfaceKind.WEBVIEW,
            node("e1", "other", children = listOf(node("e2", "link", "Home \"x\"", flags = setOf(NodeFlag.CLICKABLE, NodeFlag.FOCUSED)))),
            node("e3", "textbox", "Cerca", value = "REDACTED:email#1"))
        val out = SnapshotRenderer.render(s)
        assertEquals(
            "snapshot_id: s7\nurl: https://example.org/\n[e2] link \"Home 'x'\" {clickable,focused}\n[e3] textbox \"Cerca\" valore=\"REDACTED:email#1\"",
            out,
        )
    }

    @Test fun truncatesByMaxNodesAndNotes() {
        val s = snap("s", SurfaceKind.WEBVIEW, *(1..10).map { node("e$it", "button", "b$it") }.toTypedArray())
        val out = SnapshotRenderer.render(s, maxNodes = 3)
        assertTrue("[e3]" in out)
        assertFalse("[e4]" in out)
        assertTrue("troncato" in out)
    }

    @Test fun longLabelsAreClipped() {
        val out = SnapshotRenderer.render(snap("s", SurfaceKind.WEBVIEW, node("e1", "button", "x".repeat(500))))
        assertTrue(out.lines().last().length < 200)
    }
}
