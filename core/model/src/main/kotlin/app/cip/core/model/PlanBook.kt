package app.cip.core.model

/** Piano approvato dall'utente: i siti su cui l'agente può agire e i passi previsti. */
data class ApprovedPlan(val domains: List<String>, val steps: String)

/**
 * Stato del piano per una sola sessione. Lo scrive il tool `propose_plan` dopo l'approvazione dell'utente,
 * lo legge la policy. [required] = l'agente non può agire sulla pagina finché non c'è un piano approvato.
 */
class PlanBook(val required: Boolean, trusted: Set<String> = emptySet()) {
    @Volatile
    var current: ApprovedPlan? = null
        private set

    /** Siti «sempre consentiti» dall'utente: valgono come parte di qualunque piano e dell'elenco dei siti consentiti. */
    @Volatile
    var trusted: Set<String> = trusted.map { it.lowercase().removePrefix("www.") }.toSet()
        private set

    fun approve(plan: ApprovedPlan) {
        current = plan
    }

    fun trust(host: String) {
        trusted = trusted + host.lowercase().removePrefix("www.")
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
