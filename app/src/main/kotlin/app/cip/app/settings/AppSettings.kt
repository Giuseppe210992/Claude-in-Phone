package app.cip.app.settings

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.cip.app.session.SessionSettings
import app.cip.core.model.SurfaceKind
import app.cip.core.policy.PolicyConfig
import app.cip.llm.api.Effort

/** Provider del modello linguistico. Ognuno ha la propria chiave API, salvata a parte. */
enum class LlmProvider(val label: String, val models: List<String>) {
    ANTHROPIC("Anthropic (Claude)", listOf("claude-opus-5-5", "claude-sonnet-5-5")),
    GEMINI("Google (Gemini)", listOf("gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.7-flash")),
    /** Qualsiasi servizio compatibile con l'API OpenAI (gateway personale, FreeLLMAPI...): indirizzo e modello a scelta. */
    CUSTOM("Altro (compatibile OpenAI)", emptyList()),
}

/** Impostazioni dell'utente, salvate in locale. Modificarle vale dalla sessione successiva. */
class AppSettings(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("cip_settings", Context.MODE_PRIVATE)

    var surface by mutableStateOf(runCatching { SurfaceKind.valueOf(prefs.getString("surface", null) ?: "") }.getOrDefault(SurfaceKind.WEBVIEW))
        private set
    var provider by mutableStateOf(runCatching { LlmProvider.valueOf(prefs.getString("provider", null) ?: "") }.getOrDefault(LlmProvider.ANTHROPIC))
        private set
    var model by mutableStateOf(loadModel(provider))
        private set
    /** Indirizzo base del provider generico, es. https://miogateway.it/v1 (solo https). */
    var customBaseUrl by mutableStateOf(prefs.getString("custom_url", "") ?: "")
        private set
    var customModel by mutableStateOf(prefs.getString("custom_model", "") ?: "")
        private set
    var denyHosts by mutableStateOf(prefs.getString("deny", "") ?: "")
        private set
    var allowHosts by mutableStateOf(prefs.getString("allow", "") ?: "")
        private set
    var redactEmail by mutableStateOf(prefs.getBoolean("redact_email", true))
        private set
    /** Come «Chiedi prima di agire» di Claude in Chrome: l'agente propone siti e passi, l'utente approva. */
    /** Siti su cui l'utente ha scelto «Sempre su questo sito». Uno per riga. */
    var trustedHosts by mutableStateOf(prefs.getString("trusted", "") ?: "")
        private set
    /** Scorciatoie: una per riga, «nome = richiesta». Nel campo della richiesta si richiamano scrivendo «/». */
    var shortcuts by mutableStateOf(prefs.getString("shortcuts", null) ?: DEFAULT_SHORTCUTS)
        private set
    var requirePlan by mutableStateOf(prefs.getBoolean("require_plan", true))
        private set

    fun updateSurface(v: SurfaceKind) { surface = v; prefs.edit().putString("surface", v.name).apply() }
    fun updateModel(v: String) { model = v; prefs.edit().putString(modelKey(provider), v).apply() }
    fun updateProvider(v: LlmProvider) { provider = v; prefs.edit().putString("provider", v.name).apply(); model = loadModel(v) }

    // "model" e' la chiave storica (solo Anthropic): resta valida per chi aggiorna.
    private fun modelKey(p: LlmProvider) = if (p == LlmProvider.ANTHROPIC) "model" else "model_${p.name.lowercase()}"
    private fun loadModel(p: LlmProvider) =
        if (p == LlmProvider.CUSTOM) prefs.getString("custom_model", "").orEmpty()
        else prefs.getString(modelKey(p), null)?.takeIf { it in p.models } ?: p.models.first()
    fun updateCustomBaseUrl(v: String) { customBaseUrl = v.trim(); prefs.edit().putString("custom_url", v.trim()).apply() }
    fun updateCustomModel(v: String) { customModel = v.trim(); prefs.edit().putString("custom_model", v.trim()).apply() }
    fun updateDenyHosts(v: String) { denyHosts = v; prefs.edit().putString("deny", v).apply() }
    fun updateAllowHosts(v: String) { allowHosts = v; prefs.edit().putString("allow", v).apply() }
    fun updateRedactEmail(v: Boolean) { redactEmail = v; prefs.edit().putBoolean("redact_email", v).apply() }
    fun updateTrustedHosts(v: String) { trustedHosts = v; prefs.edit().putString("trusted", v).apply() }
    fun addTrustedHost(host: String) {
        val all = parseHosts(trustedHosts) + host
        updateTrustedHosts(all.sorted().joinToString("\n"))
    }
    fun updateShortcuts(v: String) { shortcuts = v; prefs.edit().putString("shortcuts", v).apply() }
    fun shortcutList(): List<Pair<String, String>> = parseShortcuts(shortcuts)
    fun updateRequirePlan(v: Boolean) { requirePlan = v; prefs.edit().putBoolean("require_plan", v).apply() }

    fun policy(): PolicyConfig = PolicyConfig(
        denyHosts = parseHosts(denyHosts),
        allowHosts = parseHosts(allowHosts),
        redactEmail = redactEmail,
    )

    /** Il modello effettivo: per il provider generico è quello scritto a mano. */
    fun activeModel() = if (provider == LlmProvider.CUSTOM) customModel else model

    fun toSessionSettings() = SessionSettings(surface = surface, model = activeModel(), effort = if (provider == LlmProvider.GEMINI) Effort.LOW else Effort.MEDIUM, policy = policy(), requirePlan = requirePlan, trustedHosts = parseHosts(trustedHosts))

    companion object {
        const val DEFAULT_SHORTCUTS = "riassumi = Riassumi in italiano il contenuto della pagina aperta in 5 punti.\n" +
            "prezzi = Cerca il prodotto della pagina su altri siti e confronta i prezzi.\n" +
            "traduci = Traduci in italiano il testo principale della pagina."

        /** «nome = testo» per riga; righe senza «=» ignorate. Il nome non contiene spazi né «/». */
        fun parseShortcuts(text: String): List<Pair<String, String>> = text.lines().mapNotNull { line ->
            val i = line.indexOf('=')
            if (i <= 0) return@mapNotNull null
            val name = line.substring(0, i).trim().trimStart('/').replace(Regex("\\s+"), "-").lowercase()
            val body = line.substring(i + 1).trim()
            if (name.isEmpty() || body.isEmpty()) null else name to body
        }

        /** Un host per riga o separati da virgola/spazio: "https://www.banca.it/x" diventa "www.banca.it". */
        fun parseHosts(text: String): Set<String> = text.split(Regex("[,\\s]+"))
            .map { it.trim().substringAfter("://").substringBefore('/').substringBefore(':').trim('.').lowercase() }
            .filter { it.isNotEmpty() }
            .toSet()
    }
}
