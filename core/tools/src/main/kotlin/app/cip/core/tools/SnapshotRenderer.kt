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

    fun render(snapshot: Snapshot, maxNodes: Int = Int.MAX_VALUE): String {
        val lines = mutableListOf<String>()
        var cut = false
        fun visit(node: ElementNode, depth: Int) {
            val informative = node.label != null || node.value != null || node.flags.isNotEmpty() || node.role != "other"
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
        visit(snapshot.root, 0)
        val header = buildString {
            append("snapshot_id: ").append(snapshot.id.value)
            snapshot.url?.let { append("\nurl: ").append(it) }
            snapshot.packageName?.let { append("\napp: ").append(it) }
        }
        val footer = if (cut || snapshot.truncated) "\n[albero troncato: usa find o scroll per vedere il resto]" else ""
        return header + "\n" + lines.joinToString("\n") + footer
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
