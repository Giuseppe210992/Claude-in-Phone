package app.cip.app.ui.chat

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.cip.app.CipApp
import app.cip.app.service.SessionService
import app.cip.app.session.StartOutcome
import app.cip.app.ui.browser.BrowserScreen
import app.cip.core.agent.AgentUiState
import app.cip.core.model.AgentState
import app.cip.core.model.SurfaceKind
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

/**
 * Schermata principale: browser (se la superficie è il browser interno), stato della sessione, STOP e campo di richiesta.
 * Parla solo con `SessionController`/`ActiveSession`: mai con superficie o LLM.
 */
@Composable
fun AgentScreen(app: CipApp, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val active by app.controller.active.collectAsState()
    val ui by remember(active) { active?.ui ?: MutableStateFlow(AgentUiState()) }.collectAsState()
    var prompt by remember { mutableStateOf("") }
    var notice by remember { mutableStateOf<String?>(null) }
    var stream by remember { mutableStateOf("") }

    LaunchedEffect(active) {
        stream = ""
        active?.textDeltas?.collect { stream = (stream + it).takeLast(600) }
    }

    val running = active != null && !ui.state.isTerminal

    Column(modifier.fillMaxSize()) {
        if (app.settings.surface == SurfaceKind.WEBVIEW) {
            BrowserScreen(app, Modifier.weight(1f))
        } else {
            Text(
                "Superficie: accessibilità. L'agente controlla l'app attiva (es. Chrome): avvia la richiesta e passa all'altra app.",
                modifier = Modifier.weight(1f).padding(16.dp),
            )
        }

        Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            if (active != null) {
                Text("Stato: ${ui.state.name.lowercase()} · passo ${ui.stepCount}", style = MaterialTheme.typography.labelLarge)
                Text("Modello: ${app.settings.provider.label} · ${app.settings.activeModel()}", style = MaterialTheme.typography.bodySmall)
                if (running && ui.state == AgentState.PLANNING) {
                    Text(
                        "In attesa del modello… Se non risponde entro 1 minuto l'app riprova (fino a 3 tentativi), poi mostra l'errore.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                ui.summary?.let { Text(it) }
                ui.error?.let { Text("Errore: ${it.describe()}", color = MaterialTheme.colorScheme.error) }
                if (stream.isNotBlank() && running) Text(stream, style = MaterialTheme.typography.bodySmall)
                val q = ui.pendingQuestion
                if (q != null && active != null) {
                    // Non è una finestra bloccante: il browser sopra resta usabile (es. per accedere o risolvere un CAPTCHA).
                    QuestionCard(q.callId, active!!.vault.restore(q.question)) { answer -> active!!.answer(q.callId, answer) }
                }
            }
            notice?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            if (!running && prompt.startsWith("/")) {
                val key = prompt.drop(1).trim().lowercase()
                val matches = app.settings.shortcutList().filter { it.first.startsWith(key) }
                if (matches.isEmpty()) {
                    Text("Nessuna scorciatoia «/$key»: aggiungile in Impostazioni.", style = MaterialTheme.typography.bodySmall)
                }
                matches.take(5).forEach { (name, body) ->
                    TextButton(onClick = { prompt = body }) { Text("/$name · ${body.take(60)}") }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = prompt, onValueChange = { prompt = it }, enabled = !running,
                    label = { Text("Cosa devo fare?") }, modifier = Modifier.weight(1f),
                )
                if (running) {
                    Button(
                        onClick = { app.controller.stop() },
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                    ) { Text("STOP") }
                } else {
                    Button(enabled = prompt.isNotBlank(), onClick = {
                        scope.launch {
                            notice = when (app.controller.start(prompt.trim())) {
                                is StartOutcome.Started -> { SessionService.start(context); null }
                                StartOutcome.Busy -> "C'è già una sessione in corso."
                                StartOutcome.NoApiKey -> "Manca la chiave API: inseriscila in Impostazioni."
                                StartOutcome.NoConsent -> "Per controllare altre app serve il consenso in Impostazioni."
                                StartOutcome.SurfaceUnavailable -> "Superficie non disponibile: attiva il servizio di accessibilità."
                            }
                        }
                    }) { Text("Avvia") }
                }
            }
        }
    }

    val session = active
    val pending = ui.pendingConfirmation
    if (session != null && pending != null) {
        ConfirmSheet(pending, session.vault) { approved, always -> session.confirm(pending.call.id, approved, always) }
    }
}

/** Domanda dell'agente. «Fatto, continua» serve quando l'agente chiede di fare qualcosa nella pagina (accesso, CAPTCHA). */
@Composable
private fun QuestionCard(callId: String, question: String, onAnswer: (String) -> Unit) {
    var answer by remember(callId) { mutableStateOf("") }
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("L'agente chiede", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
            Text(question)
            OutlinedTextField(value = answer, onValueChange = { answer = it }, label = { Text("Risposta") }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { onAnswer(answer.ifBlank { "Fatto" }) }) { Text(if (answer.isBlank()) "Fatto, continua" else "Rispondi") }
                TextButton(onClick = { onAnswer("") }) { Text("Annulla") }
            }
        }
    }
}
