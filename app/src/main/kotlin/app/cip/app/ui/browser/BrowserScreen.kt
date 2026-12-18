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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cip.app.CipApp
import app.cip.surface.webview.NavigationGuard
import app.cip.surface.webview.WebViewHost
import kotlinx.coroutines.launch

/**
 * Browser interno: barra dell'indirizzo + pagina. Ogni indirizzo (digitato, di un link o di un redirect) passa da
 * NavigationGuard con la denylist della policy. L'agente agisce sulla stessa sessione tramite `SessionController`.
 */
@Composable
fun BrowserScreen(app: CipApp, modifier: Modifier = Modifier, initialUrl: String = "https://www.wikipedia.org/") {
    val session = app.browser
    var address by remember { mutableStateOf(initialUrl) }
    var typedNotice by remember { mutableStateOf<String?>(null) }
    val blocked by app.browserNotice.collectAsState()
    val scope = rememberCoroutineScope()

    // La pagina vive con il processo: si apre la pagina iniziale solo la prima volta.
    LaunchedEffect(Unit) { if (session.page.url == null) session.open(initialUrl) }

    Column(modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(value = address, onValueChange = { address = it }, singleLine = true, modifier = Modifier.weight(1f))
            Button(onClick = {
                scope.launch {
                    val target = if ("://" in address) address else "https://$address"
                    typedNotice = when (val v = session.open(target)) {
                        NavigationGuard.Verdict.Allowed -> null
                        is NavigationGuard.Verdict.Blocked -> "Bloccato: ${v.reason}"
                    }
                }
            }) { Text("Vai") }
        }
        (typedNotice ?: blocked)?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(horizontal = 8.dp)) }
        WebViewHost(session, Modifier.weight(1f).fillMaxWidth())
    }
}
