package app.cip.surface.webview

import android.content.Context
import android.webkit.WebView
import app.cip.surface.webview.android.AndroidWebPage
import app.cip.surface.webview.android.AssetScriptSource
import kotlinx.datetime.Clock

/**
 * Browser interno completo: WebView + guardia di navigazione + superficie. Vive finché la schermata del browser
 * è attiva; [destroy] va chiamato alla chiusura.
 */
class BrowserSession(
    context: Context,
    val guard: NavigationGuard,
    /** Notifica di una navigazione bloccata (thread principale). */
    onBlocked: (url: String, reason: String) -> Unit = { _, _ -> },
) {
    val webView: WebView = WebView(context)
    val page = AndroidWebPage(webView, guard, onBlocked)
    val surface = WebViewSurface(
        page = page,
        guard = guard,
        scripts = AssetScriptSource(context),
        now = { Clock.System.now() },
        density = { page.density },
    )

    /** Navigazione digitata dall'utente: passa dalla stessa guardia dell'agente. */
    suspend fun open(url: String): NavigationGuard.Verdict {
        val verdict = guard.check(url)
        if (verdict == NavigationGuard.Verdict.Allowed) page.load(url)
        return verdict
    }

    fun destroy() {
        webView.stopLoading()
        webView.destroy()
    }
}
