package app.cip.surface.accessibility

import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class NodeTreeSerializerTest {
    private fun win(vararg kids: AxNode) = AxWindow("com.android.chrome", FakeNode(children = kids.toList()))

    @Test fun mapsRolesLabelsFlagsAndRefs() {
        val t = NodeTreeSerializer.serialize(
            win(
                FakeNode(className = "android.widget.Button", text = "Acquista", clickable = true),
                FakeNode(className = "android.widget.EditText", hint = "Cerca", editable = true, text = "ciao"),
                FakeNode(className = "android.widget.CheckBox", contentDescription = "Accetto", checked = true, clickable = true),
                FakeNode(text = "Vai alla pagina", clickable = true),
                FakeNode(text = "Titolo", heading = true),
                FakeNode(), // contenitore senza etichetta: omesso
            ),
            maxNodes = 100,
        )
        val c = t.root.children
        assertEquals(listOf("e1", "e2", "e3", "e4", "e5"), c.map { it.ref.value })
        assertEquals(listOf("button", "textbox", "checkbox", "link", "heading"), c.map { it.role })
        assertEquals("Cerca", c[1].label)
        assertEquals("ciao", c[1].value)
        assertEquals("checked", c[2].value)
        assertTrue(NodeFlag.CLICKABLE in c[0].flags)
        assertFalse(t.truncated)
        assertEquals("Acquista", t.nodes[ElementRef("e1")]?.text)
    }

    @Test fun passwordValueNeverLeaves() {
        val t = NodeTreeSerializer.serialize(win(FakeNode(className = "android.widget.EditText", editable = true, password = true, text = "segreto")), 10)
        val n = t.root.children.single()
        assertNull(n.value)
        assertTrue(NodeFlag.PASSWORD in n.flags)
        assertFalse("segreto" in t.root.toString())
    }

    @Test fun invisibleAndEmptyBoundsAreSkipped() {
        val t = NodeTreeSerializer.serialize(
            win(
                FakeNode(text = "nascosto", visible = false),
                FakeNode(text = "vuoto", bounds = app.cip.core.model.Rect(5, 5, 5, 5)),
                FakeNode(text = "ok"),
            ),
            10,
        )
        assertEquals(listOf("ok"), t.root.children.map { it.label })
    }

    @Test fun truncatesAtMaxNodes() {
        val kids = (1..10).map { FakeNode(text = "n$it") }
        val t = NodeTreeSerializer.serialize(win(*kids.toTypedArray()), 3)
        assertEquals(3, t.root.children.size)
        assertTrue(t.truncated)
    }

    @Test fun nestedNodesAreFlattenedInDocumentOrder() {
        val t = NodeTreeSerializer.serialize(win(FakeNode(text = "a", children = listOf(FakeNode(text = "b"))), FakeNode(text = "c")), 10)
        assertEquals(listOf("a", "b", "c"), t.root.children.map { it.label })
    }
}
