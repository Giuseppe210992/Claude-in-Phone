package app.cip.app

import android.app.Application
import app.cip.app.security.FileBlobStorage
import app.cip.app.security.KeystoreSecretBox
import app.cip.app.session.AndroidSessionEnvironment
import app.cip.app.session.SessionController
import app.cip.app.settings.AppSettings
import app.cip.app.ui.onboarding.SharedPrefsConsentStore
import app.cip.core.audit.android.ScreenshotStore
import app.cip.core.audit.android.SqliteAuditLog
import app.cip.core.policy.AtomicKillSwitch
import app.cip.llm.api.ApiKeyStore
import app.cip.surface.accessibility.AccessibilityHub
import app.cip.surface.accessibility.SessionGate
import app.cip.surface.webview.BrowserSession
import app.cip.surface.webview.NavigationGuard
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import java.io.File

/** Contenitore delle dipendenze. Un solo kill-switch, un solo audit, un solo browser per tutta la vita del processo. */
class CipApp : Application() {
    lateinit var settings: AppSettings
        private set
    lateinit var consent: SharedPrefsConsentStore
        private set
    lateinit var audit: SqliteAuditLog
        private set
    lateinit var apiKeys: ApiKeyStore
        private set
    lateinit var geminiKeys: ApiKeyStore
    lateinit var customKeys: ApiKeyStore
        private set
    lateinit var screenshots: ScreenshotStore
        private set
    lateinit var controller: SessionController
        private set

    val killSwitch = AtomicKillSwitch()
    lateinit var gate: SessionGate
        private set

    /** Ultima navigazione bloccata dalla guardia, da mostrare nel browser. */
    val browserNotice = MutableStateFlow<String?>(null)

    // Il lavoro dell'agente gira fuori dal thread principale; la UI osserva gli StateFlow.
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    val browser: BrowserSession by lazy {
        BrowserSession(this, NavigationGuard { settings.policy() }) { url, reason -> browserNotice.value = "Bloccato $url: $reason" }
    }

    override fun onCreate() {
        super.onCreate()
        settings = AppSettings(this)
        consent = SharedPrefsConsentStore(this)
        gate = SessionGate(consent)
        audit = SqliteAuditLog(this)
        screenshots = ScreenshotStore(this)
        apiKeys = ApiKeyStore(FileBlobStorage(File(filesDir, "api_key.bin")), KeystoreSecretBox())
        geminiKeys = ApiKeyStore(FileBlobStorage(File(filesDir, "gemini_key.bin")), KeystoreSecretBox())
        customKeys = ApiKeyStore(FileBlobStorage(File(filesDir, "custom_key.bin")), KeystoreSecretBox())
        AccessibilityHub.killSwitch = killSwitch // i tasti volume del servizio fermano la sessione
        val env = AndroidSessionEnvironment(this, settings, audit, killSwitch, gate, apiKeys, geminiKeys, customKeys) { browser }
        controller = SessionController(env, scope)
    }
}
