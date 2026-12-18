package app.cip.core.policy

/**
 * Mappa segnaposto → valore reale. Solo in memoria: non è serializzabile, non entra mai nel prompt né nell'audit.
 * Serve alla UI per mostrare all'utente il bersaglio vero nella richiesta di conferma.
 */
class RedactionVault {
    private val byPlaceholder = LinkedHashMap<String, String>()
    private val byValue = HashMap<Pair<SensitiveType, String>, String>()
    private val counters = HashMap<SensitiveType, Int>()

    /** Registra [value] e restituisce il segnaposto. Lo stesso valore dello stesso tipo ha sempre lo stesso segnaposto. */
    @Synchronized
    fun register(type: SensitiveType, value: String): String =
        byValue.getOrPut(type to value) {
            val n = (counters[type] ?: 0) + 1
            counters[type] = n
            placeholder(type, n).also { byPlaceholder[it] = value }
        }

    @Synchronized
    fun resolve(placeholder: String): String? = byPlaceholder[placeholder]

    /** Sostituisce nei testi per la UI ogni segnaposto noto con il valore reale. */
    @Synchronized
    fun restore(text: String): String = PLACEHOLDER.replace(text) { byPlaceholder[it.value] ?: it.value }

    @Synchronized
    fun clear() {
        byPlaceholder.clear()
        byValue.clear()
        counters.clear()
    }

    /** Evita di stampare i valori per errore (log, eccezioni, debugger). */
    override fun toString(): String = "RedactionVault(size=${byPlaceholder.size})"

    companion object {
        private val PLACEHOLDER = Regex("«REDACTED:[a-z]+(?:#\\d+)?»")

        fun placeholder(type: SensitiveType, n: Int? = null): String =
            if (n == null) "«REDACTED:${type.label}»" else "«REDACTED:${type.label}#$n»"
    }
}
