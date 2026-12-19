package app.cip.core.model

import app.cip.core.model.audit.AuditEntry

/** Effetti che il riduttore chiede al runtime di eseguire. Il riduttore non fa mai I/O da sé. */
sealed interface AgentEffect {
    data object Observe : AgentEffect
    data class CallModel(val reason: String) : AgentEffect
    data class EvaluatePolicy(val call: ToolCall) : AgentEffect
    data class RequestConfirmation(val call: ToolCall, val decision: PolicyDecision.Confirm) : AgentEffect
    data class RequestUserInput(val callId: String, val question: String) : AgentEffect
    data class Execute(val call: ToolCall) : AgentEffect
    data class Verify(val call: ToolCall, val result: ToolResult) : AgentEffect
    data class ReturnToolResult(val result: ToolResult) : AgentEffect
    data class Audit(val entry: AuditEntry) : AgentEffect
    data object StopEverything : AgentEffect
}
