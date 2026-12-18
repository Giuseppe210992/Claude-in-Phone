package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.SessionId
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlinx.datetime.Instant

/**
 * Dati che il riduttore porta da un evento al successivo. Immutabile.
 * Il tempo entra come dato ([now], aggiornato dal runtime prima di ogni evento): il riduttore non legge orologi.
 */
data class AgentContext(
    val config: AgentConfig,
    val now: Instant,
    val sessionId: SessionId? = null,
    /** Numero di chiamate al modello fatte finora. */
    val stepCount: Int = 0,
    val consecutiveErrors: Int = 0,
    /** La chiamata tool in corso (in attesa di policy, conferma, risposta utente, esecuzione o verifica). */
    val activeCall: ToolCall? = null,
    /** Chiamate della stessa risposta del modello ancora da eseguire, in ordine. */
    val pendingCalls: List<ToolCall> = emptyList(),
    /** Esito dell'ultima esecuzione, tenuto fino alla verifica. */
    val lastResult: ToolResult? = null,
    /** Contatore delle transizioni registrate: genera gli StepId. */
    val auditSeq: Int = 0,
    val error: AgentError? = null,
) {
    companion object {
        fun initial(config: AgentConfig, now: Instant) = AgentContext(config, now)
    }
}
