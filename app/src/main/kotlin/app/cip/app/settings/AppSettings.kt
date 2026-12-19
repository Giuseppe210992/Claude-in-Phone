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
    GEMINI("Google (Gemini)", listOf("gemini-3.8-flash", "gemini-3.7-flash", "gemini-2.5-flash")),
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
    var denyHosts by mutableStateOf(prefs.getString("deny", "") ?: "")
        private set
    var allowHosts by mutableStateOf(prefs.getString("allow", "") ?: "")
        private set
    var redactEmail by mutableStateOf(prefs.getBoolean("redact_email", true))
        private set
    /** Come «Chiedi prima di agire» di Claude in Chrome: l'agente propone siti e passi, l'utente approva. */
    var requirePlan by mutableStateOf(prefs.getBoolean("require_plan", true))
        private set

    fun updateSurface(v: SurfaceKind) { surface = v; prefs.edit().putString("surface", v.name).apply() }
    fun updateModel(v: String) { model = v; prefs.edit().putString(modelKey(provider), v).apply() }
    fun updateProvider(v: LlmProvider) { provider = v; prefs.edit().putString("provider", v.name).apply(); model = loadModel(v) }

    // "model" e' la chiave storica (solo Anthropic): resta valida per chi aggiorna.
    private fun modelKey(p: LlmProvider) = if (p == LlmProvider.ANTHROPIC) "model" else "model_${p.name.lowercase()}"
    private fun loadModel(p: LlmProvider) = prefs.getString(modelKey(p), null)?.takeIf { it in p.models } ?: p.models.first()
    fun updateDenyHosts(v: String) { denyHosts = v; prefs.edit().putString("deny", v).apply() }
    fun updateAllowHosts(v: String) { allowHosts = v; prefs.edit().putString("allow", v).apply() }
    fun updateRedactEmail(v: Boolean) { redactEmail = v; prefs.edit().putBoolean("redact_email", v).apply() }
    fun updateRequirePlan(v: Boolean) { requirePlan = v; prefs.edit().putBoolean("require_plan", v).apply() }

    fun policy(): PolicyConfig = PolicyConfig(
        denyHosts = parseHosts(denyHosts),
        allowHosts = parseHosts(allowHosts),
        redactEmail = redactEmail,
    )

    fun toSessionSettings() = SessionSettings(surface = surface, model = model, effort = if (provider == LlmProvider.GEMINI) Effort.LOW else Effort.MEDIUM, policy = policy(), requirePlan = requirePlan)

    companion object {
        /** Un host per riga o separati da virgola/spazio: "https://www.banca.it/x" diventa "www.banca.it". */
        fun parseHosts(text: String): Set<String> = text.split(Regex("[,\\s]+"))
            .map { it.trim().substringAfter("://").substringBefore('/').substringBefore(':').trim('.').lowercase() }
            .filter { it.isNotEmpty() }
            .toSet()
    }
}
