package app.cip.app.settings

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.cip.app.session.SessionSettings
import app.cip.core.model.SurfaceKind
import app.cip.core.policy.PolicyConfig
import app.cip.llm.api.Effort

/** Impostazioni dell'utente, salvate in locale. Modificarle vale dalla sessione successiva. */
class AppSettings(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("cip_settings", Context.MODE_PRIVATE)

    var surface by mutableStateOf(runCatching { SurfaceKind.valueOf(prefs.getString("surface", null) ?: "") }.getOrDefault(SurfaceKind.WEBVIEW))
        private set
    var model by mutableStateOf(prefs.getString("model", null) ?: MODELS.first())
        private set
    var denyHosts by mutableStateOf(prefs.getString("deny", "") ?: "")
        private set
    var allowHosts by mutableStateOf(prefs.getString("allow", "") ?: "")
        private set
    var redactEmail by mutableStateOf(prefs.getBoolean("redact_email", true))
        private set

    fun updateSurface(v: SurfaceKind) { surface = v; prefs.edit().putString("surface", v.name).apply() }
    fun updateModel(v: String) { model = v; prefs.edit().putString("model", v).apply() }
    fun updateDenyHosts(v: String) { denyHosts = v; prefs.edit().putString("deny", v).apply() }
    fun updateAllowHosts(v: String) { allowHosts = v; prefs.edit().putString("allow", v).apply() }
    fun updateRedactEmail(v: Boolean) { redactEmail = v; prefs.edit().putBoolean("redact_email", v).apply() }

    fun policy(): PolicyConfig = PolicyConfig(
        denyHosts = parseHosts(denyHosts),
        allowHosts = parseHosts(allowHosts),
        redactEmail = redactEmail,
    )

    fun toSessionSettings() = SessionSettings(surface = surface, model = model, effort = Effort.MEDIUM, policy = policy())

    companion object {
        /** Modelli proposti: il primo è il predefinito. */
        val MODELS = listOf("claude-opus-5-5", "claude-sonnet-5-5")

        /** Un host per riga o separati da virgola/spazio: "https://www.banca.it/x" diventa "www.banca.it". */
        fun parseHosts(text: String): Set<String> = text.split(Regex("[,\\s]+"))
            .map { it.trim().substringAfter("://").substringBefore('/').substringBefore(':').trim('.').lowercase() }
            .filter { it.isNotEmpty() }
            .toSet()
    }
}
