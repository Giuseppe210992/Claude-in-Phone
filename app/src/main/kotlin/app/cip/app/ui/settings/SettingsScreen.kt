package app.cip.app.ui.settings

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import app.cip.app.CipApp
import app.cip.app.settings.AppSettings
import app.cip.app.settings.LlmProvider
import app.cip.llm.openai.OpenAiCompatLlmClient
import app.cip.core.model.SurfaceKind
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(app: CipApp, onOpenConsent: () -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val s = app.settings
    var key by remember { mutableStateOf("") }
    var keyNotice by remember { mutableStateOf<String?>(null) }

    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Section("Provider")
        LlmProvider.entries.forEach { p ->
            Row(Modifier.fillMaxWidth().selectable(selected = s.provider == p, onClick = { s.updateProvider(p); key = ""; keyNotice = null })) {
                RadioButton(selected = s.provider == p, onClick = { s.updateProvider(p); key = ""; keyNotice = null })
                Text(p.label, Modifier.padding(top = 12.dp))
            }
        }
        val keyStore = when (s.provider) {
            LlmProvider.GEMINI -> app.geminiKeys
            LlmProvider.CUSTOM -> app.customKeys
            LlmProvider.ANTHROPIC -> app.apiKeys
        }
        if (s.provider == LlmProvider.CUSTOM) {
            Text("Indirizzo base (https, quello che precede /chat/completions) e nome esatto del modello. Il servizio deve supportare gli strumenti (tool calling).", style = MaterialTheme.typography.bodySmall)
            OutlinedTextField(
                value = s.customBaseUrl, onValueChange = s::updateCustomBaseUrl, label = { Text("Indirizzo base, es. https://esempio.it/v1") },
                singleLine = true, modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = s.customModel, onValueChange = s::updateCustomModel, label = { Text("Modello, es. agnes-2.5") },
                singleLine = true, modifier = Modifier.fillMaxWidth(),
            )
        }

        Section("Chiave API")
        OutlinedTextField(
            value = key, onValueChange = { key = it }, label = { Text(when (s.provider) { LlmProvider.GEMINI -> "Chiave Gemini (Google AI Studio)"; LlmProvider.CUSTOM -> "Chiave del servizio"; else -> "Chiave Anthropic" }) }, singleLine = true,
            visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(),
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(enabled = key.isNotBlank(), onClick = {
                scope.launch {
                    runCatching { keyStore.save(key) }
                        .onSuccess { key = ""; keyNotice = "Chiave salvata (cifrata nel KeyStore)." }
                        .onFailure { keyNotice = "Impossibile salvare la chiave." }
                }
            }) { Text("Salva") }
            OutlinedButton(onClick = { scope.launch { keyStore.clear(); keyNotice = "Chiave rimossa." } }) { Text("Rimuovi") }
        }
        keyNotice?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
        if (s.provider == LlmProvider.GEMINI || s.provider == LlmProvider.CUSTOM) {
            var probing by remember { mutableStateOf(false) }
            var probe by remember { mutableStateOf<String?>(null) }
            OutlinedButton(enabled = !probing, onClick = {
                scope.launch {
                    probing = true; probe = "Provo la connessione…"
                    val k = keyStore.load()
                    probe = when {
                        k == null -> "Salva prima la chiave."
                        s.provider == LlmProvider.GEMINI -> OpenAiCompatLlmClient.gemini(k).probe(s.model)
                        s.customBaseUrl.isBlank() || s.customModel.isBlank() -> "Inserisci indirizzo e modello."
                        else -> runCatching { OpenAiCompatLlmClient("custom", s.customBaseUrl, k).probe(s.customModel) }
                            .getOrElse { "Indirizzo non valido: serve un indirizzo https." }
                    }
                    probing = false
                }
            }) { Text("Prova connessione") }
            probe?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
        }

        if (s.provider != LlmProvider.CUSTOM) Section("Modello")
        s.provider.models.forEach { m ->
            Row(Modifier.fillMaxWidth().selectable(selected = s.model == m, onClick = { s.updateModel(m) })) {
                RadioButton(selected = s.model == m, onClick = { s.updateModel(m) }); Text(m, Modifier.padding(top = 12.dp))
            }
        }

        Section("Superficie")
        listOf(SurfaceKind.WEBVIEW to "Browser interno (legge il DOM)", SurfaceKind.ACCESSIBILITY to "Accessibilità (Chrome e altre app)").forEach { (k, label) ->
            Row(Modifier.fillMaxWidth().selectable(selected = s.surface == k, onClick = { s.updateSurface(k) })) {
                RadioButton(selected = s.surface == k, onClick = { s.updateSurface(k) }); Text(label, Modifier.padding(top = 12.dp))
            }
        }
        Text(
            "Accessibilità: consenso ${if (app.consent.granted) "dato" else "non dato"}.",
            style = MaterialTheme.typography.bodySmall,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = onOpenConsent) { Text("Informativa e consenso") }
            if (app.consent.granted) OutlinedButton(onClick = { app.consent.revoke() }) { Text("Revoca consenso") }
        }

        Section("Siti")
        OutlinedTextField(
            value = s.denyHosts, onValueChange = s::updateDenyHosts, label = { Text("Siti vietati (uno per riga)") },
            modifier = Modifier.fillMaxWidth(), minLines = 2,
        )
        OutlinedTextField(
            value = s.allowHosts, onValueChange = s::updateAllowHosts,
            label = { Text("Siti consentiti (vuoto = tutti; fuori elenco chiede conferma)") }, modifier = Modifier.fillMaxWidth(), minLines = 2,
        )

        OutlinedTextField(
            value = s.trustedHosts, onValueChange = s::updateTrustedHosts,
            label = { Text("Siti sempre consentiti (scelti con «Sempre su questo sito»; cancella una riga per revocare)") },
            modifier = Modifier.fillMaxWidth(), minLines = 2,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Switch(checked = s.requirePlan, onCheckedChange = s::updateRequirePlan)
            Text("Chiedi di approvare il piano prima di agire (siti e passi)", Modifier.padding(top = 12.dp))
        }

        Section("Scorciatoie")
        Text("Una per riga, «nome = richiesta». Nel campo «Cosa devo fare?» scrivi / per richiamarle.", style = MaterialTheme.typography.bodySmall)
        OutlinedTextField(
            value = s.shortcuts, onValueChange = s::updateShortcuts, label = { Text("Scorciatoie") },
            modifier = Modifier.fillMaxWidth(), minLines = 3,
        )

        Section("Privacy")
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Switch(checked = s.redactEmail, onCheckedChange = s::updateRedactEmail)
            Text("Nascondi gli indirizzi email al modello", Modifier.padding(top = 12.dp))
        }

        Section("Pulsante STOP sopra le altre app")
        Text("Facoltativo: permette di fermare la sessione anche da un'altra app. L'azione STOP della notifica e volume giù + su funzionano comunque.", style = MaterialTheme.typography.bodySmall)
        OutlinedButton(onClick = {
            context.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }) { Text("Consenti") }
    }
}

@Composable
private fun Section(title: String) = Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
