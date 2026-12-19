package app.cip.app.ui.chat

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cip.core.agent.PendingConfirmation
import app.cip.core.policy.RedactionVault

/**
 * Conferma di un'azione sensibile. Mostra azione, bersaglio reale, dominio e motivi. Il valore reale dei dati
 * (rimessi dal vault) compare solo qui, davanti all'utente, mai nell'audit né nel prompt.
 * Chiudere il foglio equivale a rifiutare: il modello riceve `user_rejected`.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ConfirmSheet(pending: PendingConfirmation, vault: RedactionVault, onDecision: (approved: Boolean, alwaysForSite: String?) -> Unit) {
    val prompt = pending.decision.prompt
    val isPlan = pending.call.name == "propose_plan"
    ModalBottomSheet(onDismissRequest = { onDecision(false, null) }) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(if (isPlan) "Approvi il piano?" else "Confermi questa azione?", style = MaterialTheme.typography.titleLarge)
            if (isPlan) {
                prompt.domain?.let { Labeled("Siti su cui agirà", it) }
                prompt.target?.let { Labeled("Passi", vault.restore(it)) }
            } else {
                Labeled("Azione", vault.restore(prompt.action))
                prompt.target?.let { Labeled("Bersaglio", vault.restore(it)) }
                prompt.domain?.let { Labeled("Sito", it) }
            }
            if (pending.decision.reasons.isNotEmpty()) {
                Labeled("Perché te lo chiedo", pending.decision.reasons.joinToString("\n") { "• " + vault.restore(it) })
            }
            val site = prompt.siteHost
            if (site != null) {
                // Permesso per sito, come in Claude in Chrome: questa volta, sempre, oppure no.
                Column(Modifier.fillMaxWidth().padding(bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { onDecision(true, null) }, modifier = Modifier.fillMaxWidth()) { Text("Consenti questa volta") }
                    OutlinedButton(onClick = { onDecision(true, site) }, modifier = Modifier.fillMaxWidth()) { Text("Sempre su $site") }
                    OutlinedButton(onClick = { onDecision(false, null) }, modifier = Modifier.fillMaxWidth()) { Text("Nega") }
                }
            } else {
                Row(Modifier.fillMaxWidth().padding(bottom = 24.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    OutlinedButton(onClick = { onDecision(false, null) }, modifier = Modifier.weight(1f)) { Text("Rifiuta") }
                    Button(onClick = { onDecision(true, null) }, modifier = Modifier.weight(1f)) { Text(if (isPlan) "Approva" else "Conferma") }
                }
            }
        }
    }
}

@Composable
private fun Labeled(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
        Text(value)
    }
}
