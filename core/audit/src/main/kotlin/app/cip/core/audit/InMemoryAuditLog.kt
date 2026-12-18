package app.cip.core.audit

import app.cip.core.model.SessionId
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.AuditLog
import app.cip.core.model.audit.SessionSummary
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.datetime.Instant

/**
 * Registro in memoria, solo in aggiunta. Serve ai test e come ripiego se il database non si apre
 * (in quel caso l'app lo dichiara in UI: lo storico non sopravvive al riavvio).
 */
class InMemoryAuditLog(private val clock: () -> Instant) : AuditLog, SessionRegistry {
    private val entries = MutableStateFlow<List<AuditEntry>>(emptyList())
    private val prompts = LinkedHashMap<SessionId, Pair<Instant, String>>()

    @Synchronized
    override fun registerSession(id: SessionId, prompt: String) {
        prompts.getOrPut(id) { clock() to prompt }
    }

    override suspend fun append(entry: AuditEntry) {
        entries.update { it + entry }
    }

    override fun session(id: SessionId): Flow<List<AuditEntry>> = entries.map { all -> all.filter { it.sessionId == id } }

    override suspend fun sessions(limit: Int): List<SessionSummary> = summaries(limit)

    @Synchronized
    private fun summaries(limit: Int): List<SessionSummary> {
        val all = entries.value
        val ids = (prompts.keys + all.map { it.sessionId }).distinct()
        return ids.map { id ->
            val mine = all.filter { it.sessionId == id }
            val (startedAt, prompt) = prompts[id] ?: ((mine.firstOrNull()?.at ?: clock()) to "")
            SessionSummary(id, startedAt, prompt, mine.lastOrNull()?.toState?.takeIf { it.isTerminal }, mine.size)
        }.sortedByDescending { it.startedAt }.take(limit)
    }
}

/** L'unica scrittura oltre `append`: il testo iniziale della sessione, per l'elenco nello storico. Non modifica voci esistenti. */
interface SessionRegistry {
    fun registerSession(id: SessionId, prompt: String)
}
