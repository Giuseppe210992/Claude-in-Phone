package app.cip.core.policy.rules

import app.cip.core.model.NodeFlag
import app.cip.core.model.PolicyDecision
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/** Regola 2: l'agente non scrive mai in campi password, OTP o carta. */
class SensitiveFieldRule : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        if (request.call.name != Tools.TYPE) return PolicyDecision.Allow(emptyList())
        val flags = request.target?.flags.orEmpty()
        return if (NodeFlag.PASSWORD in flags || NodeFlag.SENSITIVE in flags) {
            PolicyDecision.Deny(listOf("il campo è sensibile (password, codice o carta): usa ask_user per far digitare l'utente."))
        } else {
            PolicyDecision.Allow(emptyList())
        }
    }
}
