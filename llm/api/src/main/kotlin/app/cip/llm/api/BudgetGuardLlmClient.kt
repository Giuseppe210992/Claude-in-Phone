package app.cip.llm.api

import app.cip.core.model.SessionId
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.onEach
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicLong

/** Contatore dei token spesi. L'implementazione persistente (impostazioni) sta nell'app. */
interface UsageLedger {
    fun usedBySession(session: SessionId): Long
    fun usedToday(): Long
    fun record(session: SessionId, tokens: Long)
}

/** `null` = nessun tetto. */
data class BudgetLimits(val perSession: Long? = null, val perDay: Long? = null)

class InMemoryUsageLedger(private val epochDay: () -> Long = { System.currentTimeMillis() / 86_400_000L }) : UsageLedger {
    private val sessions = ConcurrentHashMap<SessionId, AtomicLong>()
    private var day = epochDay()
    private val today = AtomicLong()

    override fun usedBySession(session: SessionId) = sessions[session]?.get() ?: 0L

    @Synchronized
    override fun usedToday(): Long { rollDay(); return today.get() }

    @Synchronized
    override fun record(session: SessionId, tokens: Long) {
        rollDay()
        sessions.computeIfAbsent(session) { AtomicLong() }.addAndGet(tokens)
        today.addAndGet(tokens)
    }

    private fun rollDay() {
        val d = epochDay()
        if (d != day) { day = d; today.set(0) }
    }
}

/** Blocca PRIMA della chiamata se un tetto è già raggiunto; poi conta l'uso riportato dal provider. */
class BudgetGuardLlmClient(
    private val delegate: LlmClient,
    private val ledger: UsageLedger,
    private val limits: BudgetLimits,
) : LlmClient {
    override val provider: String get() = delegate.provider

    override fun stream(request: LlmRequest): Flow<LlmEvent> {
        val overSession = limits.perSession?.let { ledger.usedBySession(request.sessionId) >= it } ?: false
        val overDay = limits.perDay?.let { ledger.usedToday() >= it } ?: false
        if (overSession || overDay) return flow { emit(LlmEvent.Failed(LlmError.QuotaExhausted)) }
        return delegate.stream(request).onEach { event ->
            if (event is LlmEvent.Usage) ledger.record(request.sessionId, event.inputTokens.toLong() + event.outputTokens)
        }
    }
}
