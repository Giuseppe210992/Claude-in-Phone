package app.cip.app.ui.onboarding

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.cip.surface.accessibility.ConsentStore

/** Consenso salvato in locale. Senza di esso `SessionGate.begin()` rifiuta di avviare qualunque sessione. */
class SharedPrefsConsentStore(context: Context) : ConsentStore {
    private val prefs = context.applicationContext.getSharedPreferences("cip_consent", Context.MODE_PRIVATE)
    override val granted: Boolean get() = prefs.getBoolean(KEY, false)
    fun grant() = prefs.edit().putBoolean(KEY, true).apply()
    fun revoke() = prefs.edit().putBoolean(KEY, false).apply()

    private companion object { const val KEY = "accessibility_consent_v1" }
}

/**
 * Schermata informativa mostrata PRIMA di chiedere di attivare il servizio di accessibilità.
 * Il consenso si registra solo con il tocco esplicito su "Ho capito, acconsento".
 */
@Composable
fun AccessibilityConsentScreen(
    store: SharedPrefsConsentStore,
    onDone: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text("Controllo di altre app", style = MaterialTheme.typography.headlineSmall)
        Text("Per agire su Chrome e sulle altre app, Claude in Phone usa il servizio di accessibilità di Android. Con questo permesso, SOLO mentre hai avviato tu una sessione, l'app può:")
        Text("• leggere ciò che è mostrato sullo schermo (testo e pulsanti);\n• toccare, scrivere e scorrere al posto tuo;\n• fare uno screenshot (le parti sensibili vengono annerite).")
        Text("Cosa NON fa:")
        Text("• non legge né scrive nei campi password;\n• non agisce fuori da una sessione che hai avviato;\n• chiede la tua conferma prima di azioni irreversibili.")
        Text("Puoi interrompere in qualunque momento con volume giù + volume su, con il pulsante STOP o disattivando il servizio nelle impostazioni.")
        Text("Il contenuto letto dallo schermo viene inviato al modello per decidere i passi; i dati sensibili vengono sostituiti prima dell'invio.", style = MaterialTheme.typography.bodySmall)
        Button(onClick = {
            store.grant()
            context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            onDone()
        }) { Text("Ho capito, acconsento") }
        OutlinedButton(onClick = onDone) { Text("Non ora") }
    }
}
