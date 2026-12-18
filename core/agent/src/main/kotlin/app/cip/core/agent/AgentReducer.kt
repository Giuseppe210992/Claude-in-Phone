package app.cip.core.agent

import app.cip.core.model.AgentEffect
import app.cip.core.model.AgentError
import app.cip.core.model.AgentEvent
import app.cip.core.model.AgentState
import app.cip.core.model.BudgetKind
import app.cip.core.model.PolicyDecision
import app.cip.core.model.SessionId
import app.cip.core.model.StepId
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.core.model.audit.AuditEntry
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive

/** Esito di un evento: nuovo stato, nuovo contesto, effetti da eseguire (il primo è sempre l'Audit). */
data class Transition(val state: AgentState, val ctx: AgentContext, val effects: List<AgentEffect>)

/** Funzione pura: nessun I/O, nessun orologio, nessuno stato nascosto. Tabella delle transizioni: ARCHITECTURE.md §2.1. */
interface AgentReducer {
    fun reduce(state: AgentState, ctx: AgentContext, event: AgentEvent): Transition
}

object DefaultAgentReducer : AgentReducer {

    const val SKIPPED_AFTER_DENIAL = "skipped_after_denial: una chiamata precedente della stessa risposta è stata negata o rifiutata"

    override fun reduce(state: AgentState, ctx: AgentContext, event: AgentEvent): Transition {
        // Gli stati terminali sono assorbenti: nessun evento li cambia e nessuna voce di audit viene aggiunta.
        if (state.isTerminal) return Transition(state, ctx, emptyList())
        val out = decide(state, ctx, event)
        val seq = out.ctx.auditSeq + 1
        val sessionId = out.ctx.sessionId ?: SessionId("unknown")
        val entry = AuditEntry(
            sessionId = sessionId,
            stepId = StepId("${sessionId.value}-$seq"),
            at = ctx.now,
            fromState = state,
            toState = out.state,
            event = event::class.simpleName ?: "UnknownEvent",
            toolCall = out.call,
            decision = out.decision,
            result = out.result,
            snapshotHash = out.snapshotHash,
        )
        return Transition(out.state, out.ctx.copy(auditSeq = seq), listOf(AgentEffect.Audit(entry)) + out.effects)
    }

    /** Risultato interno di una decisione, con i campi che finiranno nell'audit. */
    private data class Out(
        val state: AgentState,
        val ctx: AgentContext,
        val effects: List<AgentEffect> = emptyList(),
        val call: ToolCall? = null,
        val decision: PolicyDecision? = null,
        val result: ToolResult? = null,
        val snapshotHash: String? = null,
    )

    private fun decide(state: AgentState, ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.Kill -> Out(
            AgentState.CANCELLED,
            ctx.copy(activeCall = null, pendingCalls = emptyList()),
            listOf(AgentEffect.StopEverything),
        )
        is AgentEvent.Failed -> fail(ctx, event.error)
        else -> when (state) {
            AgentState.IDLE -> idle(ctx, event)
            AgentState.OBSERVING -> observing(ctx, event)
            AgentState.PLANNING -> planning(ctx, event)
            AgentState.AWAITING_CONFIRMATION -> awaitingConfirmation(ctx, event)
            AgentState.AWAITING_USER -> awaitingUser(ctx, event)
            AgentState.EXECUTING -> executing(ctx, event)
            AgentState.VERIFYING -> verifying(ctx, event)
            AgentState.DONE, AgentState.ERROR, AgentState.CANCELLED -> illegal(state, ctx, event)
        }
    }

    private fun idle(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.Start -> Out(
            AgentState.OBSERVING,
            ctx.copy(sessionId = event.sessionId),
            listOf(AgentEffect.Observe),
        )
        else -> illegal(AgentState.IDLE, ctx, event)
    }

    private fun observing(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.Observed -> nextStep(ctx, emptyList()).copy(snapshotHash = event.snapshot.contentHash())
        else -> illegal(AgentState.OBSERVING, ctx, event)
    }

    private fun planning(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.ModelToolCall -> enqueueOrStart(ctx, event.call)
        is AgentEvent.ModelFinished ->
            if (ctx.activeCall == null && ctx.pendingCalls.isEmpty()) {
                Out(AgentState.DONE, ctx)
            } else {
                illegal(AgentState.PLANNING, ctx, event)
            }
        is AgentEvent.PolicyDecided -> {
            val active = ctx.activeCall
            if (active == null || active.id != event.call.id) {
                illegal(AgentState.PLANNING, ctx, event)
            } else {
                when (val decision = event.decision) {
                    is PolicyDecision.Allow -> Out(
                        AgentState.EXECUTING, ctx, listOf(AgentEffect.Execute(active)),
                        call = active, decision = decision,
                    )
                    is PolicyDecision.Confirm -> Out(
                        AgentState.AWAITING_CONFIRMATION, ctx,
                        listOf(AgentEffect.RequestConfirmation(active, decision)),
                        call = active, decision = decision,
                    )
                    is PolicyDecision.Deny -> {
                        val denied = ToolResult.error(
                            active.id,
                            "Azione negata dalla policy: " + decision.reasons.joinToString("; ").ifBlank { "nessun motivo indicato" },
                            durationMs = 0,
                        )
                        abandonRest(ctx, denied).copy(call = active, decision = decision, result = denied)
                    }
                }
            }
        }
        else -> illegal(AgentState.PLANNING, ctx, event)
    }

    private fun awaitingConfirmation(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.UserConfirmed -> {
            val active = ctx.activeCall
            if (active == null || active.id != event.callId) {
                illegal(AgentState.AWAITING_CONFIRMATION, ctx, event)
            } else if (event.approved) {
                Out(AgentState.EXECUTING, ctx, listOf(AgentEffect.Execute(active)), call = active)
            } else {
                val rejected = ToolResult.error(
                    active.id,
                    "user_rejected: l'utente ha rifiutato questa azione. Non riprovarla: proponi un'alternativa o chiedi cosa fare.",
                    durationMs = 0,
                )
                abandonRest(ctx, rejected).copy(call = active, result = rejected)
            }
        }
        else -> illegal(AgentState.AWAITING_CONFIRMATION, ctx, event)
    }

    private fun awaitingUser(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        // Più chiamate nella stessa risposta arrivano insieme: se la prima è ask_user, le altre restano in coda.
        is AgentEvent.ModelToolCall -> enqueueOrStart(ctx, event.call)
        is AgentEvent.UserAnswered -> {
            val active = ctx.activeCall
            if (active == null || active.id != event.callId) {
                illegal(AgentState.AWAITING_USER, ctx, event)
            } else {
                val toModel = ToolResult.ok(active.id, "Risposta dell'utente: ${event.answer}", durationMs = 0)
                // La risposta è testo libero dell'utente: non entra nell'audit.
                val audited = ToolResult.ok(active.id, "[risposta dell'utente omessa dall'audit]", durationMs = 0)
                nextStep(ctx.copy(activeCall = null), listOf(AgentEffect.ReturnToolResult(toModel)))
                    .copy(call = active, result = audited)
            }
        }
        else -> illegal(AgentState.AWAITING_USER, ctx, event)
    }

    private fun executing(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.Executed -> {
            val active = ctx.activeCall
            val result = event.result
            if (active == null || active.id != result.callId) {
                illegal(AgentState.EXECUTING, ctx, event)
            } else if (!result.isError) {
                Out(
                    AgentState.VERIFYING, ctx.copy(lastResult = result),
                    listOf(AgentEffect.Verify(active, result)),
                    call = active, result = result,
                )
            } else {
                val errors = ctx.consecutiveErrors + 1
                val lead = listOf<AgentEffect>(AgentEffect.ReturnToolResult(result))
                val cleared = ctx.copy(activeCall = null, lastResult = null, consecutiveErrors = errors)
                if (errors >= ctx.config.maxConsecutiveErrors) {
                    fail(cleared, AgentError.BudgetExceeded(BudgetKind.CONSECUTIVE_ERRORS), lead)
                } else {
                    Out(AgentState.OBSERVING, cleared, lead + AgentEffect.Observe, call = active, result = result)
                }
            }
        }
        else -> illegal(AgentState.EXECUTING, ctx, event)
    }

    private fun verifying(ctx: AgentContext, event: AgentEvent): Out = when (event) {
        is AgentEvent.Verified -> {
            val active = ctx.activeCall
            val executed = ctx.lastResult
            if (active == null || executed == null || active.id != event.callId) {
                illegal(AgentState.VERIFYING, ctx, event)
            } else {
                val merged = executed.copy(
                    isError = executed.isError || !event.ok,
                    content = if (event.note.isBlank()) executed.content else executed.content + " | " + event.note,
                )
                val errors = if (event.ok) 0 else ctx.consecutiveErrors + 1
                val lead = listOf<AgentEffect>(AgentEffect.ReturnToolResult(merged))
                val cleared = ctx.copy(activeCall = null, lastResult = null, consecutiveErrors = errors)
                if (errors >= ctx.config.maxConsecutiveErrors) {
                    fail(cleared, AgentError.BudgetExceeded(BudgetKind.CONSECUTIVE_ERRORS), lead)
                } else {
                    Out(AgentState.OBSERVING, cleared, lead + AgentEffect.Observe, call = active, result = merged)
                }
            }
        }
        else -> illegal(AgentState.VERIFYING, ctx, event)
    }

    /** Dopo aver restituito dei risultati: esegue la prossima chiamata in coda oppure richiama il modello. */
    private fun nextStep(ctx: AgentContext, lead: List<AgentEffect>): Out {
        val next = ctx.pendingCalls.firstOrNull()
        return if (next != null) {
            startCall(ctx.copy(pendingCalls = ctx.pendingCalls.drop(1)), next, lead)
        } else {
            callModel(ctx.copy(activeCall = null), lead)
        }
    }

    private fun callModel(ctx: AgentContext, lead: List<AgentEffect>): Out =
        if (ctx.stepCount >= ctx.config.maxSteps) {
            fail(ctx, AgentError.BudgetExceeded(BudgetKind.STEPS), lead)
        } else {
            Out(
                AgentState.PLANNING,
                ctx.copy(stepCount = ctx.stepCount + 1, activeCall = null),
                lead + AgentEffect.CallModel("step ${ctx.stepCount + 1}"),
            )
        }

    private fun enqueueOrStart(ctx: AgentContext, call: ToolCall): Out =
        if (ctx.activeCall == null) {
            startCall(ctx, call, emptyList())
        } else {
            Out(
                if (ctx.activeCall.name == ASK_USER) AgentState.AWAITING_USER else AgentState.PLANNING,
                ctx.copy(pendingCalls = ctx.pendingCalls + call),
                call = call,
            )
        }

    private fun startCall(ctx: AgentContext, call: ToolCall, lead: List<AgentEffect>): Out =
        if (call.name == ASK_USER) {
            val question = call.input["question"]?.jsonPrimitive?.contentOrNull.orEmpty()
            Out(
                AgentState.AWAITING_USER, ctx.copy(activeCall = call),
                lead + AgentEffect.RequestUserInput(call.id, question), call = call,
            )
        } else {
            Out(AgentState.PLANNING, ctx.copy(activeCall = call), lead + AgentEffect.EvaluatePolicy(call), call = call)
        }

    /** Chiamata negata o rifiutata: le successive della stessa risposta non vengono eseguite, ma ricevono comunque un risultato. */
    private fun abandonRest(ctx: AgentContext, first: ToolResult): Out {
        val skipped = ctx.pendingCalls.map { ToolResult.error(it.id, SKIPPED_AFTER_DENIAL, durationMs = 0) }
        val lead = (listOf(first) + skipped).map { AgentEffect.ReturnToolResult(it) }
        return callModel(ctx.copy(activeCall = null, pendingCalls = emptyList()), lead)
    }

    private fun fail(ctx: AgentContext, error: AgentError, lead: List<AgentEffect> = emptyList()): Out = Out(
        AgentState.ERROR,
        ctx.copy(error = error, activeCall = null, pendingCalls = emptyList()),
        lead + AgentEffect.StopEverything,
    )

    private fun illegal(state: AgentState, ctx: AgentContext, event: AgentEvent): Out =
        fail(ctx, AgentError.IllegalTransition(state, event::class.simpleName ?: "UnknownEvent"))

    const val ASK_USER = "ask_user"
}

