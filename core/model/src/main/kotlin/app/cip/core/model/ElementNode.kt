package app.cip.core.model

import kotlinx.serialization.Serializable

@Serializable
enum class NodeFlag {
    CLICKABLE,
    EDITABLE,
    SCROLLABLE,
    FOCUSED,
    PASSWORD,
    SENSITIVE,
    DISABLED,
}

/**
 * Nodo osservato. Dopo il Redactor, [label] e [value] non contengono più dati sensibili:
 * al loro posto ci sono segnaposto «REDACTED:tipo#n».
 */
@Serializable
data class ElementNode(
    val ref: ElementRef,
    /** button, link, textbox, checkbox, heading, image, other. */
    val role: String,
    val label: String? = null,
    val value: String? = null,
    val bounds: Rect,
    val flags: Set<NodeFlag> = emptySet(),
    val children: List<ElementNode> = emptyList(),
) {
    /** Visita in profondità, radice compresa. */
    fun walk(): Sequence<ElementNode> = sequence {
        yield(this@ElementNode)
        children.forEach { yieldAll(it.walk()) }
    }

    fun find(ref: ElementRef): ElementNode? = walk().firstOrNull { it.ref == ref }
}
