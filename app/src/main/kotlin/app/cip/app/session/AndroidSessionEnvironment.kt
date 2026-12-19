package app.cip.app.session

import android.content.Context
import app.cip.app.settings.AppSettings
import app.cip.core.audit.android.ScreenshotStore
import app.cip.core.audit.android.SqliteAuditLog
import app.cip.core.model.MaskedImage
import app.cip.core.model.SessionId
import app.cip.core.model.SurfaceKind
import app.cip.core.model.audit.AuditLog
import app.cip.core.policy.KillSwitch
import app.cip.core.policy.ScreenshotMasker
import app.cip.app.settings.LlmProvider
import app.cip.llm.anthropic.AnthropicLlmClient
import app.cip.llm.openai.OpenAiCompatLlmClient
import app.cip.llm.api.ApiKeyStore
import app.cip.llm.api.BudgetGuardLlmClient
import app.cip.llm.api.BudgetLimits
import app.cip.llm.api.InMemoryUsageLedger
import app.cip.llm.api.LlmClient
import app.cip.llm.api.IdleTimeoutLlmClient
import app.cip.llm.api.RetryingLlmClient
import app.cip.surface.accessibility.AccessibilityHub
import app.cip.surface.accessibility.AccessibilitySurface
import app.cip.surface.accessibility.SessionGate
import app.cip.surface.api.Surface
import app.cip.surface.webview.BrowserSession
import app.cip.surface.webview.android.BitmapScreenshotMasker
import kotlinx.datetime.Clock

/** Collega il controller alle parti Android: impostazioni, database, chiave API, browser interno e servizio di accessibilità. */
class AndroidSessionEnvironment(
    context: Context,
    private val appSettings: AppSettings,
    override val audit: SqliteAuditLog,
    override val killSwitch: KillSwitch,
    override val gate: SessionGate,
    private val apiKeys: ApiKeyStore,
    private val geminiKeys: ApiKeyStore,
    private val customKeys: ApiKeyStore,
    private val browser: () -> BrowserSession,
) : SessionEnvironment {
    private val shots = ScreenshotStore(context)
    private val ledger = InMemoryUsageLedger()
    private val accessibility = AccessibilitySurface({ AccessibilityHub.backend }, gate, { Clock.System.now() })

    override val settings get() = appSettings.toSessionSettings()
    override val masker: ScreenshotMasker = BitmapScreenshotMasker()

    override suspend fun llm(): LlmClient? {
        val raw: LlmClient = when (appSettings.provider) {
            LlmProvider.ANTHROPIC -> AnthropicLlmClient.create(apiKeys.load() ?: return null)
            LlmProvider.GEMINI -> OpenAiCompatLlmClient.gemini(geminiKeys.load() ?: return null)
            LlmProvider.CUSTOM -> {
                val url = appSettings.customBaseUrl
                if (url.isBlank() || appSettings.customModel.isBlank()) return null
                // https obbligatorio (il costruttore lo impone): un indirizzo non valido equivale a «non configurato».
                runCatching { OpenAiCompatLlmClient("custom", url, customKeys.load() ?: return null) }.getOrNull() ?: return null
            }
        }
        return BudgetGuardLlmClient(
            RetryingLlmClient(IdleTimeoutLlmClient(raw)),
            ledger,
            BudgetLimits(perSession = SESSION_TOKEN_CAP, perDay = DAY_TOKEN_CAP),
        )
    }

    override fun surface(kind: SurfaceKind): Surface? = when (kind) {
        SurfaceKind.WEBVIEW -> browser().surface
        SurfaceKind.ACCESSIBILITY -> accessibility
    }

    override fun registerSession(id: SessionId, prompt: String) = audit.registerSession(id, prompt)

    override fun trustSite(host: String) = appSettings.addTrustedHost(host)

    override fun saveShot(session: SessionId, name: String, image: MaskedImage): String? = shots.save(session.value, name, image)

    private companion object {
        const val SESSION_TOKEN_CAP = 400_000L
        const val DAY_TOKEN_CAP = 2_000_000L
    }
}
