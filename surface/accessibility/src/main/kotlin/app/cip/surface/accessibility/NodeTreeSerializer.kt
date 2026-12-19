package app.cip.surface.accessibility

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect

class SerializedTree(val root: ElementNode, val nodes: Map<ElementRef, AxNode>, val truncated: Boolean)

/** Converte l'albero di accessibilità in `ElementNode` con ref `e1…` validi solo per questo snapshot. */
object NodeTreeSerializer {
    private const val MAX_LABEL = 160
    private const val MAX_VALUE = 200

    fun serialize(window: AxWindow, maxNodes: Int): SerializedTree {
        val out = ArrayList<ElementNode>()
        val refs = LinkedHashMap<ElementRef, AxNode>()
        var truncated = false
        var counter = 0

        fun visit(node: AxNode): Boolean {
            if (node.visible && node.bounds.width > 0 && node.bounds.height > 0 && isMeaningful(node)) {
                if (out.size >= maxNodes) { truncated = true; return false }
                val ref = ElementRef("e${++counter}")
                refs[ref] = node
                out += toElement(ref, node)
            }
            for (child in node.children) if (!visit(child)) return false
            return true
        }
        visit(window.root)

        val rootBounds = window.root.bounds
        val root = ElementNode(
            ref = ElementRef("e0"),
            role = "document",
            label = window.packageName,
            bounds = Rect(rootBounds.left, rootBounds.top, rootBounds.right, rootBounds.bottom),
            children = out,
        )
        return SerializedTree(root, refs, truncated)
    }

    /** Solo ciò con cui si può interagire o che porta testo: i contenitori puramente strutturali sono omessi. */
    private fun isMeaningful(n: AxNode): Boolean =
        n.clickable || n.editable || n.scrollable || n.heading || !labelOf(n).isNullOrEmpty()

    private fun labelOf(n: AxNode): String? =
        // In un campo modificabile `text` è ciò che l'utente ha scritto (va in `value`, mai nell'etichetta).
        (if (n.editable || n.password) listOf(n.contentDescription, n.hint) else listOf(n.text, n.contentDescription, n.hint))
            .firstOrNull { !it.isNullOrBlank() }
            ?.replace(Regex("\\s+"), " ")?.trim()?.take(MAX_LABEL)

    private fun toElement(ref: ElementRef, n: AxNode): ElementNode {
        val flags = buildSet {
            if (n.clickable) add(NodeFlag.CLICKABLE)
            if (n.editable) { add(NodeFlag.EDITABLE); add(NodeFlag.CLICKABLE) }
            if (n.scrollable) add(NodeFlag.SCROLLABLE)
            if (n.focused) add(NodeFlag.FOCUSED)
            if (n.password) add(NodeFlag.PASSWORD)
            if (!n.enabled) add(NodeFlag.DISABLED)
        }
        val value = when {
            n.password -> null // il testo di una password non esce mai dal servizio
            n.editable -> n.text?.takeIf { it.isNotBlank() }?.take(MAX_VALUE)
            n.checked != null -> if (n.checked == true) "checked" else "unchecked"
            else -> null
        }
        return ElementNode(ref, roleOf(n), labelOf(n), value, n.bounds, flags)
    }

    internal fun roleOf(n: AxNode): String {
        val cls = n.className.orEmpty()
        return when {
            n.editable || cls.endsWith("EditText") -> "textbox"
            cls.endsWith("CheckBox") || cls.endsWith("Switch") || cls.endsWith("RadioButton") || cls.endsWith("ToggleButton") || n.checked != null -> "checkbox"
            cls.endsWith("Button") -> "button"
            n.heading -> "heading"
            cls.endsWith("ImageView") && !n.clickable -> "image"
            n.clickable -> if (!n.text.isNullOrBlank() && !cls.endsWith("ImageView")) "link" else "button"
            else -> "other"
        }
    }
}
