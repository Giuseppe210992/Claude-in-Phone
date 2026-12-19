package app.cip.core.policy.rules

import app.cip.core.model.ConfirmPrompt
import app.cip.core.model.PlanBook
import app.cip.core.model.PolicyDecision
import app.cip.core.model.RiskLevel
import app.cip.core.policy.PageBlocklist
import app.cip.core.policy.PolicyRequest
import app.cip.core.policy.PolicyRule

/**
 * Piano da approvare (come «Chiedi prima di agire»):
 * - `propose_plan` chiede sempre conferma all'utente, che vede siti e passi;
 * - se il piano è obbligatorio, nessuna azione sulla pagina prima dell'approvazione (le letture sì);
 * - con piano approvato, agire o navigare su un sito fuori piano richiede conferma.
 * Le altre regole (conferme per azioni irreversibili, campi sensibili, divieti) restano valide anche dentro il piano.
 */
class PlanRule(private val book: PlanBook) : PolicyRule {
    override fun evaluate(request: PolicyRequest): PolicyDecision {
        val call = request.call
        if (call.name == Tools.PROPOSE_PLAN) {
            val domains = PlanBook.parseDomains(call.stringArg("domains").orEmpty())
            return PolicyDecision.Confirm(
                listOf("prima di agire, l'agente ti chiede di approvare il piano: agirà solo sui siti elencati."),
                ConfirmPrompt(action = "Approvare il piano", target = call.stringArg("steps"), domain = domains.joinToString(", ")),
            )
        }
        if (call.name in Tools.ALWAYS_ALLOWED || request.baseRisk == RiskLevel.READ) return PolicyDecision.Allow(emptyList())

        val plan = book.current
        if (plan == null) {
            return if (book.required) {
                PolicyDecision.Deny(listOf("nessun piano approvato: prima chiama propose_plan con i siti e i passi, e attendi l'approvazione dell'utente."))
            } else {
                PolicyDecision.Allow(emptyList())
            }
        }
        val hosts = buildList {
            if (call.name == Tools.OPEN_URL) PageBlocklist.hostOf(call.stringArg("url"))?.let(::add)
            else PageBlocklist.hostOf(request.snapshot.url)?.let(::add)
        }
        val allowed = plan.domains.toSet() + book.trusted
        val outside = hosts.firstOrNull { !PageBlocklist.matches(it, allowed) }
            ?: return PolicyDecision.Allow(emptyList())
        return PolicyDecision.Confirm(
            listOf("il sito $outside non è nel piano approvato (${plan.domains.joinToString(", ")})."),
            confirmPrompt(call, request.target, request.snapshot).copy(siteHost = outside.removePrefix("www.")),
        )
    }
}
