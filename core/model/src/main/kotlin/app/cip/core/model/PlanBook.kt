package app.cip.core.model

/** Piano approvato dall'utente: i siti su cui l'agente può agire e i passi previsti. */
data class ApprovedPlan(val domains: List<String>, val steps: String)

/**
 * Stato del piano per una sola sessione. Lo scrive il tool `propose_plan` dopo l'approvazione dell'utente,
 * lo legge la policy. [required] = l'agente non può agire sulla pagina finché non c'è un piano approvato.
 */
class PlanBook(val required: Boolean) {
    @Volatile
    var current: ApprovedPlan? = null
        private set

    fun approve(plan: ApprovedPlan) {
        current = plan
    }

    companion object {
        /** "https://www.amazon.it/x, ebay.it" → [amazon.it, ebay.it]. Al più [max] voci. */
        fun parseDomains(text: String, max: Int = 10): List<String> = text.split(Regex("[,;\\s]+"))
            .map { it.trim().substringAfter("://").substringBefore('/').substringBefore(':').trim('.').lowercase().removePrefix("www.") }
            .filter { it.isNotEmpty() && it.contains('.') }
            .distinct()
            .take(max)
    }
}
