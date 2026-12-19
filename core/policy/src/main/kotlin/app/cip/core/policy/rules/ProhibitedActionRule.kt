package app.cip.core.policy.rules

import app.cip.core.model.PolicyDecision
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/**
 * Azioni vietate all'agente anche con la conferma dell'utente: risolvere CAPTCHA e creare account.
 * L'utente può farle da sé: l'agente lo chiede con ask_user. (Carte e documenti sono già bloccati da SensitiveFieldRule.)
 */
class ProhibitedActionRule(private val config: PolicyConfig) : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        if (request.call.name != Tools.TAP && request.call.name != Tools.TYPE) return PolicyDecision.Allow(emptyList())
        val target = request.target ?: return PolicyDecision.Allow(emptyList())
        val text = " " + words(listOfNotNull(target.label, target.value).joinToString(" ")).joinToString(" ") + " "
        val hit = config.prohibitedPhrases.firstOrNull { phrase -> text.contains(" " + words(phrase).joinToString(" ") + " ") }
            ?: return PolicyDecision.Allow(emptyList())
        return PolicyDecision.Deny(
            listOf("azione vietata all'agente («$hit»): CAPTCHA e creazione di account li fa l'utente. Chiedigli con ask_user di farlo lui e di risponderti quando ha finito."),
        )
    }
}
