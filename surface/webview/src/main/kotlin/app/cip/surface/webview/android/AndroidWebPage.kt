package app.cip.surface.webview.android

import android.annotation.SuppressLint
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import app.cip.surface.webview.NavigationGuard
import app.cip.surface.webview.PageCapture
import app.cip.surface.webview.WebPage
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import kotlin.coroutines.resume

/**
 * Collega una [WebView] reale a [WebPage] e applica [NavigationGuard] a ogni navigazione del frame principale:
 * link, redirect lato server, `location=`, form. Le chiamate alla WebView passano dal thread principale.
 */
class AndroidWebPage(
    val webView: WebView,
    private val guard: NavigationGuard,
    /** Notifica (sul thread principale) di una navigazione bloccata, per mostrarla all'utente. */
    private val onBlocked: (url: String, reason: String) -> Unit = { _, _ -> },
) : WebPage {

    private val main = Handler(Looper.getMainLooper())

    @Volatile override var epoch: Int = 0
        private set
    @Volatile override var url: String? = null
        private set
    @Volatile private var loaded = true

    val density: Double get() = webView.resources.displayMetrics.density.toDouble()

    init {
        configure(webView.settings)
        webView.webViewClient = Client()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configure(s: WebSettings) {
        s.javaScriptEnabled = true // serve per leggere il DOM; gli script iniettati sono solo gli asset cip/ (file .js)
        s.domStorageEnabled = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.setSupportMultipleWindows(false)
        s.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        s.javaScriptCanOpenWindowsAutomatically = false
    }

    override suspend fun evaluate(script: String): String? = suspendCancellableCoroutine { cont ->
        main.post {
            try {
                webView.evaluateJavascript(script) { if (cont.isActive) cont.resume(it) }
            } catch (_: IllegalStateException) {
                if (cont.isActive) cont.resume(null)
            }
        }
    }

    override suspend fun awaitLoaded(timeoutMs: Long) {
        withTimeoutOrNull(timeoutMs) { while (!loaded) delay(POLL_MS) }
    }

    override suspend fun load(url: String) {
        loaded = false
        main.post { webView.loadUrl(url) }
    }

    override suspend fun goBack(): Boolean = suspendCancellableCoroutine { cont ->
        main.post {
            val can = webView.canGoBack()
            if (can) { loaded = false; webView.goBack() }
            if (cont.isActive) cont.resume(can)
        }
    }

    override suspend fun capture(): PageCapture? = suspendCancellableCoroutine { cont ->
        main.post {
            val result = runCatching {
                val w = webView.width
                val h = webView.height
                if (w <= 0 || h <= 0) return@runCatching null
                val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                webView.draw(Canvas(bmp))
                val out = ByteArrayOutputStream()
                bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
                bmp.recycle()
                PageCapture(w, h, Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
            }.getOrNull()
            if (cont.isActive) cont.resume(result)
        }
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val target = request.url.toString()
            return when (val v = guard.check(target)) {
                NavigationGuard.Verdict.Allowed -> false
                is NavigationGuard.Verdict.Blocked -> { onBlocked(target, v.reason); true }
            }
        }

        // Rete di sicurezza: se una navigazione del frame principale arrivasse comunque qui, non si carica nulla.
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
            if (!request.isForMainFrame) return null
            val target = request.url.toString()
            val v = guard.check(target)
            if (v is NavigationGuard.Verdict.Blocked) {
                main.post { onBlocked(target, v.reason) }
                return WebResourceResponse("text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(ByteArray(0)))
            }
            return null
        }

        override fun onPageStarted(view: WebView, pageUrl: String?, favicon: Bitmap?) {
            epoch++
            loaded = false
            url = pageUrl
        }

        override fun onPageFinished(view: WebView, pageUrl: String?) {
            url = pageUrl
            loaded = true
        }

        override fun doUpdateVisitedHistory(view: WebView, pageUrl: String?, isReload: Boolean) {
            url = pageUrl
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            // Il processo di rendering è morto: la pagina è persa, gli snapshot sono superati; l'app resta in piedi.
            epoch++
            loaded = true
            return true
        }
    }

    private companion object {
        const val POLL_MS = 50L
    }
}
