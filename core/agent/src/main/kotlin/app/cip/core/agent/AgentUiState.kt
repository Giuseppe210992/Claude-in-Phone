package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.AgentState
import app.cip.core.model.PolicyDecision
import app.cip.core.model.ToolCall

data class PendingConfirmation(val call: ToolCall, val decision: PolicyDecision.Confirm)

data class PendingQuestion(val callId: String, val question: String)

/** Stato osservabile dalla UI. La UI non parla mai con superficie o LLM: solo con il runtime. */
data class AgentUiState(
    val state: AgentState = AgentState.IDLE,
    val stepCount: Int = 0,
    val pendingConfirmation: PendingConfirmation? = null,
    val pendingQuestion: PendingQuestion? = null,
    val summary: String? = null,
    val error: AgentError? = null,
)
