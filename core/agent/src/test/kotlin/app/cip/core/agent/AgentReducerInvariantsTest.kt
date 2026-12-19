package app.cip.core.agent

import app.cip.core.model.AgentEffect
import app.cip.core.model.AgentError
import app.cip.core.model.AgentEvent
import app.cip.core.model.AgentState
import app.cip.core.model.BudgetKind
import app.cip.core.model.ConfirmPrompt
import app.cip.core.model.PolicyDecision
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

class AgentReducerInvariantsTest {

    private fun randomEvent(random: Random, ctx: AgentContext): AgentEvent {
        val active = ctx.activeCall
        val id = if (active != null && random.nextInt(10) < 8) active.id else "x${random.nextInt(3)}"
        val toolCall = active ?: call("n${random.nextInt(5)}", listOf("tap", "type", "ask_user", "open_url").random(random), "ref" to "e1")
        return when (random.nextInt(11)) {
            0 -> AgentEvent.Start(SESSION, "p")
            1 -> AgentEvent.Observed(snapshot("s${random.nextInt(9)}"))
            2 -> AgentEvent.ModelToolCall(call("m${random.nextInt(50)}", listOf("tap", "type", "ask_user").random(random), "ref" to "e1"))
            3 -> AgentEvent.ModelFinished("fine")
            4 -> AgentEvent.PolicyDecided(
                toolCall.copy(id = id),
                listOf(
                    PolicyDecision.Allow(emptyList()),
                    PolicyDecision.Confirm(emptyList(), ConfirmPrompt("a", null, null)),
                    PolicyDecision.Deny(listOf("no")),
                ).random(random),
            )
            5 -> AgentEvent.UserConfirmed(id, random.nextBoolean())
            6 -> AgentEvent.UserAnswered(id, "r")
            7 -> AgentEvent.Executed(if (random.nextBoolean()) ToolResult.ok(id, "ok", 1) else ToolResult.error(id, "ko", 1))
            8 -> AgentEvent.Verified(id, random.nextBoolean(), "n")
            9 -> AgentEvent.Failed(AgentError.Surface("s"))
            else -> AgentEvent.Kill
        }
    }

    /** Evento "naturale" per lo stato corrente, con id coerenti: serve a raggiungere stati profondi. */
    private fun naturalEvent(state: AgentState, ctx: AgentContext, random: Random): AgentEvent {
        val active = ctx.activeCall
        return when (state) {
            AgentState.IDLE -> AgentEvent.Start(SESSION, "p")
            AgentState.OBSERVING -> AgentEvent.Observed(snapshot("s${random.nextInt(9)}"))
            AgentState.PLANNING ->
                if (active == null) {
                    AgentEvent.ModelToolCall(call("m${random.nextInt(1000)}", listOf("tap", "type", "ask_user").random(random), "ref" to "e1"))
                } else {
                    AgentEvent.PolicyDecided(
                        active,
                        listOf(
                            PolicyDecision.Allow(emptyList()), PolicyDecision.Allow(emptyList()),
                            PolicyDecision.Confirm(emptyList(), ConfirmPrompt("a", null, null)),
                            PolicyDecision.Deny(listOf("no")),
                        ).random(random),
                    )
                }
            AgentState.AWAITING_CONFIRMATION -> AgentEvent.UserConfirmed(active?.id ?: "none", random.nextBoolean())
            AgentState.AWAITING_USER -> AgentEvent.UserAnswered(active?.id ?: "none", "r")
            AgentState.EXECUTING ->
                AgentEvent.Executed(if (random.nextInt(4) != 0) ToolResult.ok(active?.id ?: "none", "ok", 1) else ToolResult.error(active?.id ?: "none", "ko", 1))
            AgentState.VERIFYING -> AgentEvent.Verified(active?.id ?: "none", random.nextInt(4) != 0, "n")
            AgentState.DONE, AgentState.ERROR, AgentState.CANCELLED -> AgentEvent.Start(SESSION, "p")
        }
    }

    /** Qualunque sequenza di eventi: Execute compare solo dopo Allow o conferma dell'utente, e solo per la chiamata attiva. */
    @Test
    fun noPathReachesExecutionWithoutAllowOrConfirmation() {
        var executions = 0
        for (seed in 0 until 300) {
            val random = Random(seed)
            var state = AgentState.IDLE
            var ctx = AgentContext.initial(AgentConfig(maxSteps = 1000), T0)
            repeat(400) {
                if (state.isTerminal) {
                    state = AgentState.IDLE
                    ctx = AgentContext.initial(AgentConfig(maxSteps = 1000), T0)
                }
                val event = if (random.nextInt(10) < 7) naturalEvent(state, ctx, random) else randomEvent(random, ctx)
                val t = DefaultAgentReducer.reduce(state, ctx, event)
                val executes = t.effects.filterIsInstance<AgentEffect.Execute>()
                if (executes.isNotEmpty()) {
                    executions++
                    val authorised = (event is AgentEvent.PolicyDecided && event.decision is PolicyDecision.Allow) ||
                        (event is AgentEvent.UserConfirmed && event.approved)
                    assertTrue(authorised, "Execute senza autorizzazione dopo ${event::class.simpleName} (seed $seed)")
                    assertEquals(ctx.activeCall, executes.single().call, "Execute su una chiamata diversa da quella attiva (seed $seed)")
                }
                assertEquals(t.state == AgentState.EXECUTING && state != AgentState.EXECUTING, executes.isNotEmpty(), "ingresso in EXECUTING ⇔ Execute (seed $seed)")
                state = t.state
                ctx = t.ctx
            }
        }
        assertTrue(executions > 100, "il test non ha esplorato abbastanza esecuzioni ($executions)")
    }

    @Test
    fun everyTransitionHasExactlyOneAuditEntryAndChainsStates() {
        for (seed in 0 until 100) {
            val random = Random(seed)
            var state = AgentState.IDLE
            var ctx = AgentContext.initial(AgentConfig(maxSteps = 1000), T0)
            repeat(300) {
                val event = if (state == AgentState.IDLE) AgentEvent.Start(SESSION, "p") else randomEvent(random, ctx)
                val t = DefaultAgentReducer.reduce(state, ctx, event)
                val audits = t.effects.filterIsInstance<AgentEffect.Audit>()
                if (state.isTerminal) {
                    assertTrue(audits.isEmpty())
                } else {
                    assertEquals(1, audits.size)
                    assertEquals(state, audits.single().entry.fromState)
                    assertEquals(t.state, audits.single().entry.toState)
                }
                state = t.state
                ctx = t.ctx
            }
        }
    }

    @Test
    fun maxStepsStopsTheSession() {
        val config = AgentConfig(maxSteps = 2)
        var state = AgentState.OBSERVING
        var ctx = AgentContext(config, T0, SESSION, stepCount = 0)
        fun feed(event: AgentEvent) = DefaultAgentReducer.reduce(state, ctx, event).also { state = it.state; ctx = it.ctx }

        // Due chiamate al modello consentite (stepCount 0 -> 1 -> 2), la terza no.
        assertEquals(AgentState.PLANNING, feed(AgentEvent.Observed(snapshot("s1"))).state)
        assertEquals(1, ctx.stepCount)
        state = AgentState.OBSERVING
        assertEquals(AgentState.PLANNING, feed(AgentEvent.Observed(snapshot("s2"))).state)
        assertEquals(2, ctx.stepCount)
        state = AgentState.OBSERVING
        val last = feed(AgentEvent.Observed(snapshot("s3")))
        assertEquals(AgentState.ERROR, last.state)
        assertEquals(AgentError.BudgetExceeded(BudgetKind.STEPS), ctx.error)
        assertTrue(last.effects.none { it is AgentEffect.CallModel })
    }

    @Test
    fun consecutiveErrorsStopTheSession() {
        val config = AgentConfig(maxConsecutiveErrors = 3)
        val tap = call("c1", "tap", "ref" to "e1")
        var ctx = AgentContext(config, T0, SESSION, activeCall = tap)
        repeat(2) {
            val t = DefaultAgentReducer.reduce(AgentState.EXECUTING, ctx.copy(activeCall = tap), AgentEvent.Executed(ToolResult.error("c1", "ko", 1)))
            assertEquals(AgentState.OBSERVING, t.state)
            ctx = t.ctx
        }
        val third = DefaultAgentReducer.reduce(AgentState.EXECUTING, ctx.copy(activeCall = tap), AgentEvent.Executed(ToolResult.error("c1", "ko", 1)))
        assertEquals(AgentState.ERROR, third.state)
        assertEquals(AgentError.BudgetExceeded(BudgetKind.CONSECUTIVE_ERRORS), third.ctx.error)
        // Il modello riceve comunque l'ultimo risultato prima della chiusura.
        assertIs<AgentEffect.ReturnToolResult>(third.effects[1])
    }

    @Test
    fun aSuccessfulVerificationResetsTheErrorCounter() {
        val tap: ToolCall = call("c1", "tap", "ref" to "e1")
        val ctx = AgentContext(AgentConfig(), T0, SESSION, consecutiveErrors = 2, activeCall = tap, lastResult = ToolResult.ok("c1", "ok", 1))
        val t = DefaultAgentReducer.reduce(AgentState.VERIFYING, ctx, AgentEvent.Verified("c1", true, ""))
        assertEquals(0, t.ctx.consecutiveErrors)
    }

    @Test
    fun theReducerIsDeterministic() {
        val ctx = AgentContext(AgentConfig(), T0, SESSION, activeCall = call("c1", "tap", "ref" to "e1"))
        val event = AgentEvent.PolicyDecided(ctx.activeCall!!, PolicyDecision.Allow(listOf("ok")))
        assertEquals(
            DefaultAgentReducer.reduce(AgentState.PLANNING, ctx, event),
            DefaultAgentReducer.reduce(AgentState.PLANNING, ctx, event),
        )
    }
}
