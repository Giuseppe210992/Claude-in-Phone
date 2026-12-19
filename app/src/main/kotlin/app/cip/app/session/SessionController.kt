package app.cip.app.session

import app.cip.core.agent.AgentConfig
import app.cip.core.agent.AgentRuntime
import app.cip.core.agent.AgentUiState
import app.cip.core.agent.DefaultPolicyGate
import app.cip.core.agent.ExecutorToolRunner
import app.cip.core.agent.LlmPlanner
import app.cip.core.agent.PostconditionVerifier
import app.cip.core.agent.toDefinition
import app.cip.core.model.SessionId
import app.cip.core.model.Snapshot
import app.cip.core.model.PlanBook
import app.cip.core.model.SurfaceKind
import app.cip.core.model.audit.AuditLog
import app.cip.core.model.MaskedImage
import app.cip.core.policy.DefaultRedactor
import app.cip.core.policy.KillSource
import app.cip.core.policy.KillSwitch
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.PolicyEngine
import app.cip.core.policy.RedactionVault
import app.cip.core.policy.ScreenshotMasker
import app.cip.core.tools.ToolExecutor
import app.cip.core.tools.specs.DefaultTools
import app.cip.llm.api.Effort
import app.cip.llm.api.LlmClient
import app.cip.surface.accessibility.SessionGate
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import java.util.UUID
import java.util.concurrent.atomic.AtomicReference

/** Impostazioni lette al momento dell'avvio di una sessione. */
data class SessionSettings(
    val surface: SurfaceKind = SurfaceKind.WEBVIEW,
    val model: String = "claude-opus-5-5",
    val effort: Effort = Effort.MEDIUM,
    val policy: PolicyConfig = PolicyConfig(),
    val agent: AgentConfig = AgentConfig(),
    /** L'agente deve far approvare un piano (siti + passi) prima di agire sulla pagina. */
    val requirePlan: Boolean = true,
    /** Siti «sempre consentiti» scelti dall'utente. */
    val trustedHosts: Set<String> = emptySet(),
)

/** Tutto ciò che il controller non può costruire da sé perché dipende da Android o dalla rete. */
interface SessionEnvironment {
    val settings: SessionSettings
    val audit: AuditLog
    val killSwitch: KillSwitch
    val gate: SessionGate
    val masker: ScreenshotMasker?
    /** La chiave è custodita cifrata: qui arriva solo al momento di creare il client. Null = nessuna chiave. */
    suspend fun llm(): LlmClient?
    fun surface(kind: SurfaceKind): Surface?
    fun registerSession(id: SessionId, prompt: String)
    fun saveShot(session: SessionId, name: String, image: MaskedImage): String?
    /** L'utente ha scelto «Sempre su questo sito»: va ricordato per le sessioni future. */
    fun trustSite(host: String) {}
}

sealed interface StartOutcome {
    data class Started(val id: SessionId) : StartOutcome
    data object Busy : StartOutcome
    data object NoApiKey : StartOutcome
    data object NoConsent : StartOutcome
    data object SurfaceUnavailable : StartOutcome
}

/** Sessione in corso (o appena terminata) vista dalla UI. La UI parla solo con questo, mai con superficie o LLM. */
class ActiveSession(
    val id: SessionId,
    val prompt: String,
    val ui: StateFlow<AgentUiState>,
    val textDeltas: SharedFlow<String>,
    val vault: RedactionVault,
    private val runtime: AgentRuntime,
    private val redactText: (String) -> String,
    private val onTrustSite: (String) -> Unit = {},
) {
    /**
     * @param alwaysForSite «Sempre su questo sito»: vale solo se la conferma riguarda il sito (`prompt.siteHost`),
     * mai per azioni protette; da questo momento e nelle prossime sessioni l'agente non chiede più per quel sito.
     */
    fun confirm(callId: String, approved: Boolean, alwaysForSite: String? = null) {
        if (approved && alwaysForSite != null) onTrustSite(alwaysForSite)
        runtime.confirm(callId, approved)
    }

    /** La risposta dell'utente torna al modello: carte, IBAN e codici riconosciuti vengono sostituiti da segnaposto. */
    fun answer(callId: String, text: String) = runtime.answer(callId, redactText(text))
}

/**
 * Orchestra una sessione alla volta: costruisce il grafo (redazione, policy, tool, modello), avvia il runtime,
 * collega il kill-switch e chiude tutto a sessione finita. Senza import Android: si prova sulla JVM.
 */
class SessionController(private val env: SessionEnvironment, private val scope: CoroutineScope) {
    private val _active = MutableStateFlow<ActiveSession?>(null)
    val active: StateFlow<ActiveSession?> = _active.asStateFlow()

    private var watcher: Job? = null

    suspend fun start(prompt: String): StartOutcome {
        val current = _active.value
        if (current != null && !current.ui.value.state.isTerminal) return StartOutcome.Busy
        val settings = env.settings
        if (settings.surface == SurfaceKind.ACCESSIBILITY && !env.gate.begin()) return StartOutcome.NoConsent
        val client = env.llm() ?: run { env.gate.end(); return StartOutcome.NoApiKey }
        val rawSurface = env.surface(settings.surface) ?: run { env.gate.end(); return StartOutcome.SurfaceUnavailable }

        env.killSwitch.reset()
        val id = SessionId(UUID.randomUUID().toString())
        val vault = RedactionVault()
        val redactor = DefaultRedactor(vault, settings.policy, env.masker)
        val surface = VaultResolvingSurface(rawSurface, vault)

        val last = AtomicReference<Snapshot?>(null)
        val observe: suspend (ObserveOptions) -> Snapshot = { opts ->
            // Unico percorso verso il modello: osservazione → redazione. Nessun dato grezzo esce da qui.
            redactor.redact(rawSurface.observe(opts)).also { last.set(it) }
        }
        val audit = AuditEnricher(env.audit, { last.get() }, env::saveShot)
        val plan = PlanBook(required = settings.requirePlan, trusted = settings.trustedHosts)
        val registry = DefaultTools.registry(plan)
        val runtime = AgentRuntime(
            config = settings.agent,
            observer = { observe(ObserveOptions()) },
            planner = LlmPlanner(
                client = client,
                sessionId = id,
                model = settings.model,
                tools = registry.definitions(settings.surface).map { it.toDefinition() },
                effort = settings.effort,
            ),
            policy = DefaultPolicyGate(registry, PolicyEngine.default(settings.policy, plan)),
            tools = ExecutorToolRunner(ToolExecutor(registry, env.killSwitch.engaged), surface, observe),
            verifier = PostconditionVerifier { observe(ObserveOptions()) },
            audit = audit,
            scope = scope,
        )
        env.registerSession(id, prompt)
        val session = ActiveSession(id, prompt, runtime.ui, runtime.textDeltas, vault, runtime, redactor::redactText) { host ->
            plan.trust(host)
            env.trustSite(host)
        }
        _active.value = session

        // Kill-switch da qualunque sorgente (overlay, notifica, tasti volume, UI): ferma il runtime.
        watcher?.cancel()
        watcher = scope.launch {
            val killWatch = launch { env.killSwitch.engaged.first { it }; runtime.kill() }
            runtime.ui.first { it.state.isTerminal }
            killWatch.cancel()
            env.gate.end()
            vault.clear() // i valori reali vivono solo per la durata della sessione
        }
        runtime.start(id, prompt)
        return StartOutcome.Started(id)
    }

    /** STOP dell'utente: vale per overlay, notifica e pulsante in app. */
    fun stop(source: KillSource = KillSource.UI) = env.killSwitch.engage(source)

}
