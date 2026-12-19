package app.cip.core.tools

import app.cip.core.model.ElementNode
import app.cip.core.model.NodeFlag
import app.cip.core.model.Snapshot

/**
 * Rappresentazione testuale compatta di uno snapshot redatto, per il modello.
 * Una riga per elemento informativo: `[ref] ruolo "etichetta" valore="..." {flag}`.
 * I contenitori senza testo, valore né flag non producono righe e non aumentano l'indentazione.
 */
object SnapshotRenderer {
    private const val MAX_TEXT = 120

    private val INTERACTIVE_ROLES = setOf("button", "link", "textbox", "checkbox", "heading")
    private val INTERACTIVE_FLAGS = setOf(NodeFlag.CLICKABLE, NodeFlag.EDITABLE, NodeFlag.SCROLLABLE, NodeFlag.FOCUSED)

    /**
     * @param interactiveOnly solo controlli e titoli (lettura leggera): niente testo di contorno.
     * @param focus se non null, solo il sottoalbero di quell'elemento (deve esistere nello snapshot).
     */
    fun render(snapshot: Snapshot, maxNodes: Int = Int.MAX_VALUE, interactiveOnly: Boolean = false, focus: ElementNode? = null): String {
        val lines = mutableListOf<String>()
        var cut = false
        fun visit(node: ElementNode, depth: Int) {
            val informative = if (interactiveOnly) {
                node.role in INTERACTIVE_ROLES || node.flags.any { it in INTERACTIVE_FLAGS }
            } else {
                node.label != null || node.value != null || node.flags.isNotEmpty() || node.role != "other"
            }
            var childDepth = depth
            if (informative) {
                if (lines.size >= maxNodes) {
                    cut = true
                    return
                }
                lines += "  ".repeat(depth) + line(node)
                childDepth = depth + 1
            }
            node.children.forEach { visit(it, childDepth) }
        }
        visit(focus ?: snapshot.root, 0)
        val footer = buildString {
            if (cut || snapshot.truncated) append("\n[albero troncato: usa find o scroll per vedere il resto]")
            if (interactiveOnly) append("\n[solo elementi interattivi: per il testo usa get_page_text]")
        }
        return header(snapshot) + "\n" + lines.joinToString("\n") + footer
    }

    /**
     * Solo il testo visibile, senza ref né ruoli, in ordine di lettura: per leggere articoli e risultati spendendo poco.
     * Le righe identiche compaiono una sola volta in tutta la pagina.
     */
    fun text(snapshot: Snapshot, maxChars: Int = Int.MAX_VALUE): String {
        val out = StringBuilder()
        val seen = HashSet<String>()
        var cut = false
        for (node in snapshot.root.walk()) {
            for (t in listOfNotNull(node.label, node.value)) {
                val line = t.replace(Regex("\\s+"), " ").trim()
                // Una riga identica compare una volta sola: didascalie di foto, voci di menu e ripetizioni del padre.
                if (line.isEmpty() || !seen.add(line)) continue
                if (out.length + line.length + 1 > maxChars) { cut = true; break }
                out.append(line).append('\n')
            }
            if (cut) break
        }
        val footer = if (cut || snapshot.truncated) "[testo troncato: scorri e richiama get_page_text per il resto]" else ""
        return header(snapshot) + "\n" + out.toString() + footer
    }

    private fun header(snapshot: Snapshot) = buildString {
        append("snapshot_id: ").append(snapshot.id.value)
        snapshot.url?.let { append("\nurl: ").append(it) }
        snapshot.packageName?.let { append("\napp: ").append(it) }
    }

    fun line(node: ElementNode): String = buildString {
        append('[').append(node.ref.value).append("] ").append(node.role)
        node.label?.let { append(" \"").append(clip(it)).append('"') }
        node.value?.let { append(" valore=\"").append(clip(it)).append('"') }
        if (node.flags.isNotEmpty()) {
            append(" {").append(node.flags.sortedBy(NodeFlag::ordinal).joinToString(",") { it.name.lowercase() }).append('}')
        }
    }

    private fun clip(text: String): String {
        val oneLine = text.replace('\n', ' ').replace('"', '\'')
        return if (oneLine.length <= MAX_TEXT) oneLine else oneLine.take(MAX_TEXT - 1) + "…"
    }
}
