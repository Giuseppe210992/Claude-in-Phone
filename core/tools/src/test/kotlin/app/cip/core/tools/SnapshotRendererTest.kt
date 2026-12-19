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

    @Test fun interactiveOnlyKeepsControlsAndHeadingsFlat() {
        val s = snap("s", SurfaceKind.WEBVIEW,
            node("e1", "heading", "Titolo"),
            node("e2", "other", "Paragrafo lungo di testo", children = listOf(node("e3", "link", "Leggi", flags = setOf(NodeFlag.CLICKABLE)))),
            node("e4", "other", "Altro testo"))
        val out = SnapshotRenderer.render(s, interactiveOnly = true)
        assertTrue("[e1] heading" in out)
        assertTrue("\n[e3] link \"Leggi\"" in out, out)
        assertFalse("Paragrafo" in out)
        assertFalse("Altro testo" in out)
        assertTrue("get_page_text" in out)
    }

    @Test fun focusRendersOnlyTheSubtree() {
        val form = node("e2", "other", "Modulo", children = listOf(node("e3", "textbox", "Nome")))
        val s = snap("s", SurfaceKind.WEBVIEW, node("e1", "button", "Fuori"), form)
        val out = SnapshotRenderer.render(s, focus = form)
        assertTrue("[e3]" in out)
        assertFalse("[e1]" in out)
    }

    @Test fun textHasNoRefsDedupesAndRespectsMaxChars() {
        val s = snap("s", SurfaceKind.WEBVIEW,
            node("e1", "other", "Titolo articolo", children = listOf(node("e2", "other", "Titolo articolo"))),
            node("e3", "other", "Primo   paragrafo\ncon a capo"),
            node("e4", "textbox", "Cerca", value = "scarpe"),
            node("e5", "other", "Primo paragrafo con a capo".replace("Primo paragrafo", "Primo   paragrafo").replace(" a capo", "\na capo")))
        val out = SnapshotRenderer.text(s)
        assertEquals("snapshot_id: s\nurl: https://example.org/\nTitolo articolo\nPrimo paragrafo con a capo\nCerca\nscarpe\n", out)
        assertFalse("[e" in out)
        val short = SnapshotRenderer.text(s, maxChars = 20)
        assertTrue("troncato" in short)
        assertFalse("Primo" in short)
    }
}
