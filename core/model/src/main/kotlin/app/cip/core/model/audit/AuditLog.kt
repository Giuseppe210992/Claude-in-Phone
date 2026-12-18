package app.cip.core.model.audit

import app.cip.core.model.AgentState
import app.cip.core.model.SessionId
import kotlinx.coroutines.flow.Flow
import kotlinx.datetime.Instant
import kotlinx.serialization.Serializable

@Serializable
data class SessionSummary(
    val id: SessionId,
    val startedAt: Instant,
    val prompt: String,
    val finalState: AgentState?,
    val steps: Int,
)

/**
 * Registro delle sessioni, solo in aggiunta: nessun metodo di modifica o cancellazione.
 * Interfaccia qui (modulo JVM) perché core:agent la usa; l'implementazione Room sta in core:audit.
 */
interface AuditLog {
    suspend fun append(entry: AuditEntry)
    fun session(id: SessionId): Flow<List<AuditEntry>>
    suspend fun sessions(limit: Int): List<SessionSummary>
}
