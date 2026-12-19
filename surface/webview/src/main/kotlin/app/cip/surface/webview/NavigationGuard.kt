package app.cip.surface.webview

import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.UrlPolicy

/**
 * Applica a OGNI navigazione della WebView (link, redirect, `open_url`, form, window.location) la stessa denylist
 * dei domini della policy. Nessun JavaScript né Android: è testabile sulla JVM.
 *
 * `config` è un provider, così una modifica dell'utente vale dalla navigazione successiva.
 */
class NavigationGuard(private val config: () -> PolicyConfig) {

    sealed interface Verdict {
        data object Allowed : Verdict
        data class Blocked(val reason: String) : Verdict
    }

    fun check(url: String): Verdict {
        val trimmed = url.trim()
        if (trimmed == "about:blank") return Verdict.Allowed
        val scheme = trimmed.substringBefore(':', missingDelimiterValue = "").lowercase()
        if (scheme !in ALLOWED_SCHEMES) {
            return Verdict.Blocked("schema non consentito ($scheme)")
        }
        val host = UrlPolicy.hostOf(trimmed) ?: return Verdict.Blocked("indirizzo non valido")
        if (UrlPolicy.isDenied(trimmed, config())) return Verdict.Blocked("il sito $host è nell'elenco dei siti vietati")
        return Verdict.Allowed
    }

    fun isAllowed(url: String): Boolean = check(url) == Verdict.Allowed

    private companion object {
        // javascript:, file:, content:, intent:, data:, blob: non partono mai da un'azione dell'agente né da un redirect.
        val ALLOWED_SCHEMES = setOf("http", "https")
    }
}
