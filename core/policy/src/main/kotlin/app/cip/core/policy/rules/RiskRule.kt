package app.cip.core.policy.rules

import app.cip.core.model.PolicyDecision
import app.cip.core.model.RiskLevel
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/**
 * Regole 4 e 6. Rischio effettivo = max(rischio base del tool, rischio del bersaglio): il modello non può
 * abbassarlo e la regola non legge alcun campo dell'input oltre a ref e coordinate.
 * - SYSTEM → Deny. Da `confirmAtRisk` in su → Confirm.
 * - Tap a coordinate fuori da ogni nodo cliccabile noto → Confirm.
 */
class RiskRule(private val config: PolicyConfig, private val dictionaryRule: IrreversibleActionRule = IrreversibleActionRule(config)) : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        val prompt = confirmPrompt(request.call, request.target, request.snapshot)
        val effective = effectiveRisk(request)

        if (effective == RiskLevel.SYSTEM) {
            return PolicyDecision.Deny(listOf("azione di sistema: l'agente non la esegue; chiedi all'utente con ask_user."))
        }
        val byCoordinates = request.call.name == Tools.TAP && request.call.hasArg("x") && request.target == null
        if (byCoordinates) {
            return PolicyDecision.Confirm(listOf("tap a coordinate su un punto che non corrisponde a nessun elemento noto."), prompt)
        }
        if (effective >= config.confirmAtRisk) {
            return PolicyDecision.Confirm(listOf("rischio ${effective.name.lowercase()}."), prompt)
        }
        return PolicyDecision.Allow(emptyList())
    }

    fun effectiveRisk(request: PolicyRequest): RiskLevel {
        val targetRisk = if (dictionaryRule.evaluate(request) is PolicyDecision.Confirm) RiskLevel.IRREVERSIBLE else RiskLevel.READ
        return maxOf(request.baseRisk, targetRisk)
    }
}
