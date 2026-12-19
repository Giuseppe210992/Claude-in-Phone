package app.cip.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import app.cip.app.ui.chat.AgentScreen
import app.cip.app.ui.history.HistoryScreen
import app.cip.app.ui.onboarding.AccessibilityConsentScreen
import app.cip.app.ui.settings.SettingsScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        val app = application as CipApp
        app.browser // la WebView va creata sul thread principale, prima che una sessione la usi da un altro thread
        setContent {
            MaterialTheme {
                var tab by rememberSaveable { mutableIntStateOf(0) }
                var showConsent by rememberSaveable { mutableStateOf(false) }
                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            listOf("Agente", "Storico", "Impostazioni").forEachIndexed { i, label ->
                                NavigationBarItem(selected = tab == i, onClick = { tab = i; showConsent = false }, icon = {}, label = { Text(label) })
                            }
                        }
                    },
                ) { padding ->
                    val m = Modifier.padding(padding)
                    when {
                        tab == 0 -> AgentScreen(app, m)
                        tab == 1 -> HistoryScreen(app, onUndoStarted = { tab = 0 }, modifier = m)
                        showConsent -> AccessibilityConsentScreen(app.consent, onDone = { showConsent = false }, modifier = m)
                        else -> SettingsScreen(app, onOpenConsent = { showConsent = true }, modifier = m)
                    }
                }
            }
        }
    }
}
