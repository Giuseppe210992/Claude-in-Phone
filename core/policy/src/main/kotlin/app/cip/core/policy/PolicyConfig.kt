package app.cip.core.policy

import app.cip.core.model.RiskLevel

/** Configurazione utente delle regole. I default sono prudenti: tutto ciò che non è elencato resta consentito. */
data class PolicyConfig(
    /** Host (e sottodomini) su cui l'agente non agisce e che non vengono nemmeno mostrati al modello. */
    val denyHosts: Set<String> = emptySet(),
    /** Se non vuota è attiva: un host fuori elenco richiede conferma. */
    val allowHosts: Set<String> = emptySet(),
    /** App di sistema su cui l'agente non agisce mai (installer, impostazioni, permessi). */
    val blockedPackages: Set<String> = DEFAULT_BLOCKED_PACKAGES,
    /** Parole intere, minuscole, che segnalano un'azione irreversibile. */
    val irreversibleWords: Set<String> = DEFAULT_IRREVERSIBLE_WORDS,
    /** Rischio effettivo da cui in poi serve la conferma. */
    val confirmAtRisk: RiskLevel = RiskLevel.IRREVERSIBLE,
    val redactEmail: Boolean = false,
    val redactPhone: Boolean = false,
) {
    init {
        require(confirmAtRisk != RiskLevel.READ) { "confirmAtRisk non può essere READ" }
    }

    companion object {
        val DEFAULT_BLOCKED_PACKAGES: Set<String> = setOf(
            "com.android.settings",
            "com.google.android.packageinstaller",
            "com.android.packageinstaller",
            "com.google.android.permissioncontroller",
            "com.android.permissioncontroller",
            "com.android.systemui",
        )

        val DEFAULT_IRREVERSIBLE_WORDS: Set<String> = setOf(
            "acquista", "acquisto", "compra", "paga", "pagamento", "ordina", "ordine", "invia", "inoltra", "conferma",
            "elimina", "cancella", "rimuovi", "pubblica", "trasferisci", "bonifico", "prenota", "iscriviti", "abbonati",
            "buy", "purchase", "pay", "checkout", "order", "send", "delete", "remove", "submit", "confirm", "transfer",
            "publish", "subscribe", "book",
        )
    }
}
