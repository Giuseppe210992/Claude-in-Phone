package app.cip.core.policy

import app.cip.core.model.ElementNode
import app.cip.core.model.PlanBook
import app.cip.core.model.PolicyDecision
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall

/**
 * Tutto ciò che una regola può leggere. Il rischio base arriva dal registro dei tool (non dal modello);
 * il bersaglio lo risolve chi chiama (`BoundCall.target`). Nessun campo dichiarato dal modello abbassa il rischio.
 */
data class PolicyRequest(
    val call: ToolCall,
    val target: ElementNode?,
    val snapshot: Snapshot,
    val baseRisk: RiskLevel,
)

fun interface PolicyRule {
    fun evaluate(request: PolicyRequest): PolicyDecision
}

class PolicyEngine(private val rules: List<PolicyRule>) {
    /** Deny vince su Confirm, Confirm su Allow. Una regola che lancia un'eccezione blocca la chiamata (fail-closed). */
    fun evaluate(request: PolicyRequest): PolicyDecision {
        val decisions = rules.map { rule ->
            try {
                rule.evaluate(request)
            } catch (e: Exception) {
                PolicyDecision.Deny(listOf("regola di policy non valutabile (${e::class.simpleName})"))
            }
        }
        val denies = decisions.filterIsInstance<PolicyDecision.Deny>()
        if (denies.isNotEmpty()) return PolicyDecision.Deny(denies.flatMap { it.reasons }.distinct())
        val confirms = decisions.filterIsInstance<PolicyDecision.Confirm>()
        if (confirms.isNotEmpty()) {
            // «Sempre su questo sito» solo se tutte le conferme riguardano il sito: un'azione protetta chiede sempre.
            val prompt = confirms.first().prompt
            val siteOnly = confirms.all { it.prompt.siteHost != null }
            return PolicyDecision.Confirm(
                confirms.flatMap { it.reasons }.distinct(),
                if (siteOnly) prompt else prompt.copy(siteHost = null),
            )
        }
        return PolicyDecision.Allow(decisions.flatMap { it.reasons }.distinct())
    }

    companion object {
        fun default(config: PolicyConfig = PolicyConfig(), plan: PlanBook? = null) = PolicyEngine(
            listOfNotNull(
                app.cip.core.policy.rules.DomainRule(config, plan),
                app.cip.core.policy.rules.ProhibitedActionRule(config),
                app.cip.core.policy.rules.SensitiveFieldRule(),
                app.cip.core.policy.rules.IrreversibleActionRule(config),
                app.cip.core.policy.rules.RiskRule(config),
                plan?.let { app.cip.core.policy.rules.PlanRule(it) },
            ),
        )
    }
}
