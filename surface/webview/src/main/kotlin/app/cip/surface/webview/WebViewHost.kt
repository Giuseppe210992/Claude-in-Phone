package app.cip.surface.webview

import android.view.ViewGroup
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

/**
 * Ospita la WebView della sessione in una schermata Compose. La WebView appartiene alla sessione, non al composable:
 * se era già dentro un'altra gerarchia (cambio di scheda, rotazione) la si stacca prima di riusarla.
 */
@Composable
fun WebViewHost(session: BrowserSession, modifier: Modifier = Modifier) {
    AndroidView(
        factory = {
            (session.webView.parent as? ViewGroup)?.removeView(session.webView)
            session.webView
        },
        modifier = modifier,
    )
}
