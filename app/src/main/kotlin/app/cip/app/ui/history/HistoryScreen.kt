package app.cip.app.ui.history

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.unit.dp
import app.cip.app.CipApp
import app.cip.app.session.StartOutcome
import app.cip.core.audit.ReplayPlanner
import app.cip.core.model.audit.SessionSummary
import kotlinx.coroutines.launch

/**
 * Storico: elenco sessioni e dettaglio degli step. Mostra solo ciò che l'audit contiene (già redatto) e screenshot
 * già mascherati. "Annulla" avvia una NUOVA sessione dell'agente: l'annullamento passa da policy e conferme come ogni azione.
 */
@Composable
fun HistoryScreen(app: CipApp, onUndoStarted: () -> Unit, modifier: Modifier = Modifier) {
    var selected by remember { mutableStateOf<SessionSummary?>(null) }
    val active by app.controller.active.collectAsState()
    var sessions by remember { mutableStateOf<List<SessionSummary>>(emptyList()) }
    LaunchedEffect(active, selected) { sessions = app.audit.sessions(100) }

    val current = selected
    if (current == null) {
        LazyColumn(modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (sessions.isEmpty()) item { Text("Nessuna sessione ancora.") }
            items(sessions, key = { it.id.value }) { s ->
                Card(Modifier.fillMaxWidth().clickable { selected = s }) {
                    Column(Modifier.padding(12.dp)) {
                        Text(s.prompt.ifBlank { "(senza testo)" }, style = MaterialTheme.typography.titleSmall)
                        Text("${s.startedAt} · ${s.finalState?.name?.lowercase() ?: "in corso"} · ${s.steps} transizioni", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    } else {
        SessionDetail(app, current, onBack = { selected = null }, onUndoStarted = onUndoStarted, modifier = modifier)
    }
}

@Composable
private fun SessionDetail(app: CipApp, summary: SessionSummary, onBack: () -> Unit, onUndoStarted: () -> Unit, modifier: Modifier) {
    val entries by remember(summary.id) { app.audit.session(summary.id) }.collectAsState(initial = emptyList())
    val steps = ReplayPlanner.steps(entries)
    val scope = rememberCoroutineScope()
    var notice by remember { mutableStateOf<String?>(null) }

    Column(modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        TextButton(onClick = onBack) { Text("‹ Storico") }
        Text(summary.prompt, style = MaterialTheme.typography.titleMedium)
        notice?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (steps.isEmpty()) item { Text("Nessuna azione eseguita.") }
            items(steps, key = { it.entry.stepId.value }) { step ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("${step.index}. ${step.entry.toolCall?.name}", style = MaterialTheme.typography.titleSmall)
                        Text(step.entry.result?.content.orEmpty(), style = MaterialTheme.typography.bodySmall)
                        // Screenshot: solo file nella cartella privata, già mascherati.
                        val shot = entries.firstOrNull { it.screenshotPath != null && it.at <= step.entry.at }?.screenshotPath
                        shot?.let { path ->
                            val bytes = remember(path) { app.screenshots.read(path) }
                            val bmp = remember(bytes) { bytes?.let { BitmapFactory.decodeByteArray(it, 0, it.size) } }
                            if (bmp != null) Image(bmp.asImageBitmap(), contentDescription = "Screenshot mascherato", modifier = Modifier.heightIn(max = 180.dp))
                        }
                        // "Annulla" solo se l'audit dice che lo step è annullabile.
                        if (step.undoable) {
                            Button(onClick = {
                                val prompt = ReplayPlanner.undoPrompt(step) ?: return@Button
                                scope.launch {
                                    when (app.controller.start(prompt)) {
                                        is StartOutcome.Started -> onUndoStarted()
                                        StartOutcome.Busy -> notice = "C'è già una sessione in corso."
                                        else -> notice = "Impossibile avviare l'annullamento: controlla le impostazioni."
                                    }
                                }
                            }) { Text("Annulla") }
                        }
                    }
                }
            }
        }
    }
}
