package app.cip.core.policy.rules

import app.cip.core.model.PlanBook
import app.cip.core.model.PolicyDecision
import app.cip.core.policy.PageBlocklist
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/** Regole 1 e 5: host in denylist e finestre di sistema → Deny; host fuori allowlist → Confirm. */
class DomainRule(private val config: PolicyConfig, private val book: PlanBook? = null) : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        val call = request.call
        if (call.name in Tools.ALWAYS_ALLOWED) return PolicyDecision.Allow(emptyList())

        val pkg = request.snapshot.packageName
        if (pkg != null && pkg in config.blockedPackages) {
            return PolicyDecision.Deny(listOf("finestra di sistema ($pkg): l'agente non agisce su impostazioni, permessi o installazioni; chiedi all'utente con ask_user."))
        }

        val hosts = buildList {
            PageBlocklist.hostOf(request.snapshot.url)?.let(::add)
            if (call.name == Tools.OPEN_URL) PageBlocklist.hostOf(call.stringArg("url"))?.let(::add)
        }
        hosts.firstOrNull { PageBlocklist.matches(it, config.denyHosts) }?.let {
            return PolicyDecision.Deny(listOf("il sito $it è nell'elenco dei siti vietati."))
        }
        if (config.allowHosts.isNotEmpty()) {
            val allowed = config.allowHosts + book?.trusted.orEmpty()
            val outside = hosts.firstOrNull { !PageBlocklist.matches(it, allowed) }
            if (outside != null) {
                return PolicyDecision.Confirm(
                    listOf("il sito $outside non è nell'elenco dei siti consentiti."),
                    confirmPrompt(call, request.target, request.snapshot).copy(siteHost = outside.removePrefix("www.")),
                )
            }
        }
        return PolicyDecision.Allow(emptyList())
    }
}
