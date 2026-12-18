package app.cip.core.model.audit

import app.cip.core.model.AgentState
import app.cip.core.model.ElementRef
import app.cip.core.model.PolicyDecision
import app.cip.core.model.SessionId
import app.cip.core.model.StepId
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlinx.datetime.Instant
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Come annullare uno step, se possibile. I valori sono già redatti. */
@Serializable
sealed interface UndoHint {
    @Serializable
    @SerialName("restore_text")
    data class RestoreText(val ref: ElementRef, val previous: String) : UndoHint

    @Serializable
    @SerialName("navigate_back")
    data object NavigateBack : UndoHint

    @Serializable
    @SerialName("not_undoable")
    data object NotUndoable : UndoHint
}

/** Una voce dell'audit: una transizione del ciclo agente. Nessun dato non redatto. */
@Serializable
data class AuditEntry(
    val sessionId: SessionId,
    val stepId: StepId,
    val at: Instant,
    val fromState: AgentState,
    val toState: AgentState,
    /** Tipo di evento (es. "Executed"), senza dati. */
    val event: String,
    val toolCall: ToolCall? = null,
    val decision: PolicyDecision? = null,
    val result: ToolResult? = null,
    val snapshotHash: String? = null,
    /** Percorso di uno screenshot già mascherato. */
    val screenshotPath: String? = null,
    val undo: UndoHint? = null,
)
