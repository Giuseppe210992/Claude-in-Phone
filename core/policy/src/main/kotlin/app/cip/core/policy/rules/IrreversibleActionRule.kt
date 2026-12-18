package app.cip.core.policy.rules

import app.cip.core.model.ElementNode
import app.cip.core.model.NodeFlag
import app.cip.core.model.PolicyDecision
import app.cip.core.model.Snapshot
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/**
 * Regola 3: un tap, o una scrittura con invio, su un bersaglio (o su un modulo) il cui testo contiene una parola del
 * dizionario → Confirm. Falsi positivi (es. «Ordina per prezzo») chiedono conferma: è la direzione sicura.
 */
class IrreversibleActionRule(private val config: PolicyConfig) : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        val hit = matchedWord(request) ?: return PolicyDecision.Allow(emptyList())
        return PolicyDecision.Confirm(
            listOf("l'azione sembra irreversibile («$hit»)."),
            confirmPrompt(request.call, request.target, request.snapshot),
        )
    }

    private fun matchedWord(request: PolicyRequest): String? {
        val target = request.target ?: return null
        val dictionary = config.irreversibleWords
        return when (request.call.name) {
            Tools.TAP -> firstHit(target, dictionary)
            Tools.TYPE -> if (request.call.boolArg("submit")) formHit(request.snapshot, target, dictionary) else null
            else -> null
        }
    }

    private fun firstHit(node: ElementNode, dictionary: Set<String>): String? =
        (words(node.label) + words(node.value)).firstOrNull { it in dictionary }

    /** Il «modulo» è il contenitore diretto del campo: vale il testo del campo e dei suoi controlli cliccabili. */
    private fun formHit(snapshot: Snapshot, field: ElementNode, dictionary: Set<String>): String? {
        firstHit(field, dictionary)?.let { return it }
        val parent = parentOf(snapshot.root, field) ?: return null
        return parent.walk()
            .filter { it.ref != field.ref && (NodeFlag.CLICKABLE in it.flags || it.role == "button") }
            .firstNotNullOfOrNull { firstHit(it, dictionary) }
    }
}
