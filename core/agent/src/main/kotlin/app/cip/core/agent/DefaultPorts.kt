package app.cip.core.agent

import app.cip.core.model.PolicyDecision
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.core.policy.PolicyEngine
import app.cip.core.policy.PolicyRequest
import app.cip.core.tools.ToolExecutor
import app.cip.core.tools.ToolRegistry
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface

/** Valida l'input contro lo schema del tool e applica la policy. Un input non valido è un Deny utile al modello. */
class DefaultPolicyGate(private val registry: ToolRegistry, private val engine: PolicyEngine) : PolicyGate {
    override suspend fun evaluate(call: ToolCall, snapshot: Snapshot): PolicyDecision {
        if (call.input.containsKey(LlmPlanner.INVALID_INPUT_KEY)) {
            return PolicyDecision.Deny(listOf("the input of ${call.name} was not valid or complete JSON: send the call again with complete arguments."))
        }
        return when (val bind = registry.bind(call)) {
            is ToolRegistry.Bind.Failed -> PolicyDecision.Deny(listOf("${bind.code.wire}: ${bind.message}"))
            is ToolRegistry.Bind.Ok -> engine.evaluate(
                PolicyRequest(call, bind.call.target(snapshot), snapshot, bind.call.risk()),
            )
        }
    }
}

/**
 * Esegue i tool sulla superficie. [observe] deve restituire snapshot già redatti (Redactor applicato):
 * i tool non vedono mai dati grezzi.
 */
class ExecutorToolRunner(
    private val executor: ToolExecutor,
    private val surface: Surface,
    private val observe: suspend (ObserveOptions) -> Snapshot,
) : ToolRunner {
    override suspend fun execute(call: ToolCall, snapshot: Snapshot): ToolResult = executor.execute(call, surface, snapshot, observe)
}
