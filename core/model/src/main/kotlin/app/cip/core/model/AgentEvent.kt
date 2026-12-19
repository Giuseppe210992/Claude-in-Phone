package app.cip.core.model

/** Eventi in ingresso al riduttore. Tutti i dati che portano sono già redatti e validati. */
sealed interface AgentEvent {
    data class Start(val sessionId: SessionId, val prompt: String) : AgentEvent
    data class Observed(val snapshot: Snapshot) : AgentEvent
    data class ModelToolCall(val call: ToolCall) : AgentEvent
    data class ModelFinished(val summary: String) : AgentEvent
    data class PolicyDecided(val call: ToolCall, val decision: PolicyDecision) : AgentEvent
    data class UserConfirmed(val callId: String, val approved: Boolean) : AgentEvent
    data class UserAnswered(val callId: String, val answer: String) : AgentEvent
    data class Executed(val result: ToolResult) : AgentEvent
    data class Verified(val callId: String, val ok: Boolean, val note: String) : AgentEvent
    data class Failed(val error: AgentError) : AgentEvent
    data object Kill : AgentEvent
}
