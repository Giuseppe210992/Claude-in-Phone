package app.cip.surface.webview

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

/** Ospita la WebView della sessione in una schermata Compose. La WebView appartiene alla sessione, non al composable. */
@Composable
fun WebViewHost(session: BrowserSession, modifier: Modifier = Modifier) {
    AndroidView(factory = { session.webView }, modifier = modifier)
}
