package app.cip.core.agent

import app.cip.core.model.AgentEffect
import app.cip.core.model.AgentError
import app.cip.core.model.AgentEvent
import app.cip.core.model.AgentState
import app.cip.core.model.BudgetKind
import app.cip.core.model.SessionId
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.core.model.audit.AuditLog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Esegue gli effetti decisi dal riduttore e rimette nel ciclo gli eventi che ne risultano.
 * Un solo coroutine consuma gli eventi, quindi riduttore e stato non hanno bisogno di lock.
 * Monouso: una sessione, un runtime.
 */
class AgentRuntime(
    private val config: AgentConfig,
    private val observer: Observer,
    private val planner: Planner,
    private val policy: PolicyGate,
    private val tools: ToolRunner,
    private val verifier: Verifier,
    private val audit: AuditLog,
    private val scope: CoroutineScope,
    private val clock: () -> Instant = { Clock.System.now() },
    private val reducer: AgentReducer = DefaultAgentReducer,
) {
    /** Gli eventi arrivano a gruppi: le chiamate tool di una stessa risposta del modello non vanno mai separate. */
    private val events = Channel<List<AgentEvent>>(Channel.UNLIMITED)

    private val work = SupervisorJob(scope.coroutineContext[Job])
    private val workScope = CoroutineScope(scope.coroutineContext + work)

    private val conversation = CopyOnWriteArrayList<ConversationItem>()
    private val resultsLock = Any()
    private val pendingResults = ArrayList<ToolResult>()

    @Volatile private var lastSnapshot: Snapshot? = null

    @Volatile private var killed = false
    private val started = AtomicBoolean(false)

    private var state = AgentState.IDLE
    private lateinit var ctx: AgentContext
    private var summary: String? = null
    private var confirmation: PendingConfirmation? = null
    private var question: PendingQuestion? = null

    private val _ui = MutableStateFlow(AgentUiState())
    val ui: StateFlow<AgentUiState> = _ui.asStateFlow()

    private val _textDeltas = MutableSharedFlow<String>(extraBufferCapacity = 256, onBufferOverflow = BufferOverflow.DROP_OLDEST)

    /** Testo che il modello scrive mentre ragiona. Si può perdere (best effort): lo stato vero sta in [ui]. */
    val textDeltas: SharedFlow<String> = _textDeltas.asSharedFlow()

    fun start(sessionId: SessionId, prompt: String) {
        check(started.compareAndSet(false, true)) { "AgentRuntime è monouso: serve un nuovo runtime per ogni sessione" }
        conversation += ConversationItem.UserPrompt(prompt)
        post(AgentEvent.Start(sessionId, prompt))
        scope.launch { loop() }
    }

    fun confirm(callId: String, approved: Boolean) = post(AgentEvent.UserConfirmed(callId, approved))

    fun answer(callId: String, text: String) = post(AgentEvent.UserAnswered(callId, text))

    /**
     * Kill-switch. Ferma subito ogni lavoro in corso e impedisce nuove azioni.
     * Un gesto già consegnato al sistema non si richiama: la garanzia è "nessuna nuova azione dopo questa chiamata".
     */
    fun kill() {
        killed = true
        work.cancel()
        events.trySend(listOf(AgentEvent.Kill))
    }

    private fun post(vararg batch: AgentEvent) {
        events.trySend(batch.toList())
    }

    private suspend fun loop() {
        ctx = AgentContext.initial(config, clock())
        val startedAt = ctx.now
        publish()
        try {
            for (batch in events) {
                for (original in batch) {
                    ctx = ctx.copy(now = clock())
                    val overTime = ctx.now - startedAt > config.sessionTimeout
                    val event = if (overTime && original !is AgentEvent.Kill && original !is AgentEvent.Failed) {
                        AgentEvent.Failed(AgentError.BudgetExceeded(BudgetKind.SESSION_TIME))
                    } else {
                        original
                    }
                    step(event)
                    if (state.isTerminal) return
                }
            }
        } finally {
            work.cancel()
            events.close()
        }
    }

    private suspend fun step(event: AgentEvent) {
        if (event is AgentEvent.Observed) {
            lastSnapshot = event.snapshot
            // Se restano chiamate della stessa risposta, l'osservazione intermedia è già superata: non va al modello.
            if (ctx.pendingCalls.isEmpty()) {
                flushResults()
                conversation += ConversationItem.Observation(event.snapshot)
            }
        }
        if (event is AgentEvent.ModelFinished) summary = event.summary

        val transition = reducer.reduce(state, ctx, event)
        state = transition.state
        ctx = transition.ctx
        if (state != AgentState.AWAITING_CONFIRMATION) confirmation = null
        if (state != AgentState.AWAITING_USER) question = null
        for (effect in transition.effects) perform(effect)
        publish()
    }

    private suspend fun perform(effect: AgentEffect) {
        // Dopo il kill-switch resta solo la scrittura dell'audit.
        if (killed && effect !is AgentEffect.Audit && effect !is AgentEffect.StopEverything) return
        when (effect) {
            is AgentEffect.Audit -> appendAudit(effect)
            AgentEffect.Observe -> launchJob("osservazione") { post(AgentEvent.Observed(observer.observe())) }
            is AgentEffect.CallModel -> callModel()
            is AgentEffect.EvaluatePolicy -> withSnapshot("policy") { snapshot ->
                post(AgentEvent.PolicyDecided(effect.call, policy.evaluate(effect.call, snapshot)))
            }
            is AgentEffect.RequestConfirmation -> confirmation = PendingConfirmation(effect.call, effect.decision)
            is AgentEffect.RequestUserInput -> question = PendingQuestion(effect.callId, effect.question)
            is AgentEffect.Execute -> withSnapshot("esecuzione") { snapshot ->
                post(AgentEvent.Executed(tools.execute(effect.call, snapshot)))
            }
            is AgentEffect.Verify -> withSnapshot("verifica") { snapshot ->
                val outcome = verifier.verify(effect.call, effect.result, snapshot)
                post(AgentEvent.Verified(effect.call.id, outcome.ok, outcome.note))
            }
            is AgentEffect.ReturnToolResult -> synchronized(resultsLock) { pendingResults += effect.result }
            AgentEffect.StopEverything -> work.cancel()
        }
    }

    private suspend fun appendAudit(effect: AgentEffect.Audit) {
        try {
            audit.append(effect.entry)
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            // Senza audit non si procede: fail-closed.
            post(AgentEvent.Failed(AgentError.Internal("audit non scrivibile")))
        }
    }

    private fun callModel() {
        flushResults()
        val snapshot = lastSnapshot
        if (snapshot == null) {
            post(AgentEvent.Failed(AgentError.Internal("nessuna osservazione disponibile per il modello")))
            return
        }
        val request = PlanRequest(conversation.toList(), snapshot)
        launchJob("modello") {
            var finished = false
            planner.plan(request).collect { event ->
                when (event) {
                    is PlanEvent.TextDelta -> _textDeltas.tryEmit(event.text)
                    is PlanEvent.Failure -> {
                        finished = true
                        post(AgentEvent.Failed(event.error))
                    }
                    is PlanEvent.Completed -> {
                        finished = true
                        handleCompleted(event)
                    }
                }
            }
            if (!finished) post(AgentEvent.Failed(AgentError.Llm("risposta del modello incompleta")))
        }
    }

    private fun handleCompleted(event: PlanEvent.Completed) {
        conversation += ConversationItem.ModelTurn(event.text, event.calls)
        val finishCalls = event.calls.filter { it.name == FINISH }
        val others = event.calls.filter { it.name != FINISH }
        when {
            event.calls.isEmpty() -> post(AgentEvent.ModelFinished(event.text.ifBlank { "Fatto." }))
            others.isEmpty() && finishCalls.size == 1 ->
                post(AgentEvent.ModelFinished(finishCalls.single().input["summary"]?.jsonPrimitive?.contentOrNull ?: event.text.ifBlank { "Fatto." }))
            else -> {
                // finish insieme ad altre chiamate (o più finish) non vale: ogni tool_use deve comunque avere un risultato.
                synchronized(resultsLock) {
                    finishCalls.forEach {
                        pendingResults += ToolResult.error(it.id, "finish ignorata: va chiamata da sola, quando non resta altro da fare.", durationMs = 0)
                    }
                }
                if (others.isEmpty()) {
                    post(AgentEvent.Failed(AgentError.Llm("risposta senza chiamate valide")))
                } else {
                    post(*others.map<ToolCall, AgentEvent> { AgentEvent.ModelToolCall(it) }.toTypedArray())
                }
            }
        }
    }

    private fun flushResults() {
        val batch = synchronized(resultsLock) {
            if (pendingResults.isEmpty()) return
            pendingResults.toList().also { pendingResults.clear() }
        }
        conversation += ConversationItem.ToolResults(batch)
    }

    private fun withSnapshot(label: String, block: suspend (Snapshot) -> Unit) {
        val snapshot = lastSnapshot
        if (snapshot == null) {
            post(AgentEvent.Failed(AgentError.Internal("$label: nessuna osservazione disponibile")))
            return
        }
        launchJob(label) { block(snapshot) }
    }

    private fun launchJob(label: String, block: suspend () -> Unit) {
        workScope.launch {
            try {
                block()
            } catch (e: CancellationException) {
                throw e
            } catch (e: app.cip.surface.api.SurfaceFailureException) {
                // Messaggio fisso scritto dalla superficie: sicuro da mostrare.
                post(AgentEvent.Failed(AgentError.Surface(e.message ?: "superficie non disponibile")))
            } catch (e: Exception) {
                // Solo il tipo dell'eccezione: il messaggio potrebbe contenere testo della pagina.
                post(AgentEvent.Failed(AgentError.Internal("$label: ${e::class.simpleName}")))
            }
        }
    }

    private fun publish() {
        _ui.value = AgentUiState(
            state = state,
            stepCount = ctx.stepCount,
            pendingConfirmation = confirmation,
            pendingQuestion = question,
            summary = if (state == AgentState.DONE) summary else null,
            error = ctx.error,
        )
    }

    private companion object {
        const val FINISH = "finish"
    }
}
