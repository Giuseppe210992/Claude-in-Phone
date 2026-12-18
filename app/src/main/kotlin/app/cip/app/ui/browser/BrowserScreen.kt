package app.cip.app.ui.browser

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.cip.core.policy.PolicyConfig
import app.cip.surface.webview.BrowserSession
import app.cip.surface.webview.NavigationGuard
import app.cip.surface.webview.WebViewHost
import kotlinx.coroutines.launch

/**
 * Browser interno: barra dell'indirizzo + pagina. Ogni indirizzo (digitato, di un link o di un redirect) passa da
 * NavigationGuard con la denylist della policy. L'agente (WP8) agirà su `session.surface`.
 */
@Composable
fun BrowserScreen(
    policy: () -> PolicyConfig,
    initialUrl: String = "https://www.wikipedia.org/",
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    var notice by remember { mutableStateOf<String?>(null) }
    var address by remember { mutableStateOf(initialUrl) }
    val session = remember { BrowserSession(context, NavigationGuard(policy)) { url, reason -> notice = "Bloccato $url: $reason" } }
    val scope = rememberCoroutineScope()

    DisposableEffect(session) {
        scope.launch { session.open(initialUrl) }
        onDispose { session.destroy() }
    }

    Column(modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(value = address, onValueChange = { address = it }, singleLine = true, modifier = Modifier.weight(1f))
            Button(onClick = {
                scope.launch {
                    val target = if ("://" in address) address else "https://$address"
                    when (val v = session.open(target)) {
                        NavigationGuard.Verdict.Allowed -> notice = null
                        is NavigationGuard.Verdict.Blocked -> notice = "Bloccato: ${v.reason}"
                    }
                }
            }) { Text("Vai") }
        }
        notice?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 8.dp)) }
        WebViewHost(session, Modifier.weight(1f).fillMaxWidth())
    }
}
