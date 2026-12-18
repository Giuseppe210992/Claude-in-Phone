package app.cip.surface.webview

/**
 * Cosa serve a [WebViewSurface] da una pagina web. L'implementazione Android è `AndroidWebPage`;
 * i test usano un finto: così la logica della superficie si verifica sulla JVM senza WebView.
 */
interface WebPage {
    /** Cresce a ogni nuovo documento (navigazione, ricarica, redirect): gli snapshot di epoche precedenti sono superati. */
    val epoch: Int

    val url: String?

    /** Esegue [script] nella pagina e restituisce il valore JSON-encoded come lo dà `evaluateJavascript` (null se fallisce). */
    suspend fun evaluate(script: String): String?

    /** Attende (al massimo [timeoutMs]) che il documento corrente abbia finito di caricare. */
    suspend fun awaitLoaded(timeoutMs: Long)

    /** Carica [url]. L'indirizzo è già stato controllato da [NavigationGuard]. */
    suspend fun load(url: String)

    /** @return false se non c'è una pagina precedente. */
    suspend fun goBack(): Boolean

    /** Dimensioni della WebView in px e PNG base64 del suo contenuto, se disponibile. */
    suspend fun capture(): PageCapture?
}

class PageCapture(val width: Int, val height: Int, val pngBase64: String)
