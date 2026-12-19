package app.cip.core.agent

import app.cip.core.model.AgentEffect
import app.cip.core.model.AgentError
import app.cip.core.model.AgentEvent
import app.cip.core.model.AgentState
import app.cip.core.model.ConfirmPrompt
import app.cip.core.model.PolicyDecision
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlin.reflect.KClass
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

/** Copre ogni riga della tabella di ARCHITECTURE.md §2.1 e verifica che ogni altra coppia (stato, evento) sia illegale. */
class AgentReducerTransitionTest {
    private val tap = call("c1", "tap", "ref" to "e1")
    private val tap2 = call("c2", "tap", "ref" to "e2")
    private val ask = call("c3", "ask_user", "question" to "Quale account?")

    private fun ctx(
        active: ToolCall? = null,
        pending: List<ToolCall> = emptyList(),
        last: ToolResult? = null,
        steps: Int = 0,
        errors: Int = 0,
        config: AgentConfig = AgentConfig(),
    ) = AgentContext(config, T0, SESSION, steps, errors, active, pending, last)

    private data class Row(
        val name: String,
        val from: AgentState,
        val ctx: AgentContext,
        val event: AgentEvent,
        val to: AgentState,
        val effects: List<KClass<out AgentEffect>>,
    )

    private val okResult = ToolResult.ok("c1", "fatto", 5)
    private val errResult = ToolResult.error("c1", "ref non trovato", 5)
    private val confirm = PolicyDecision.Confirm(listOf("irreversibile"), ConfirmPrompt("tap", "Invia", "example.org"))

    private val rows: List<Row> = listOf(
        Row("IDLE/Start", AgentState.IDLE, AgentContext.initial(AgentConfig(), T0), AgentEvent.Start(SESSION, "ciao"),
            AgentState.OBSERVING, listOf(AgentEffect.Observe::class)),
        Row("OBSERVING/Observed", AgentState.OBSERVING, ctx(), AgentEvent.Observed(snapshot("s1")),
            AgentState.PLANNING, listOf(AgentEffect.CallModel::class)),
        Row("OBSERVING/Observed con coda", AgentState.OBSERVING, ctx(pending = listOf(tap2)), AgentEvent.Observed(snapshot("s1")),
            AgentState.PLANNING, listOf(AgentEffect.EvaluatePolicy::class)),
        Row("OBSERVING/Observed con ask_user in coda", AgentState.OBSERVING, ctx(pending = listOf(ask)), AgentEvent.Observed(snapshot("s1")),
            AgentState.AWAITING_USER, listOf(AgentEffect.RequestUserInput::class)),
        Row("PLANNING/ModelToolCall", AgentState.PLANNING, ctx(), AgentEvent.ModelToolCall(tap),
            AgentState.PLANNING, listOf(AgentEffect.EvaluatePolicy::class)),
        Row("PLANNING/ModelToolCall ask_user", AgentState.PLANNING, ctx(), AgentEvent.ModelToolCall(ask),
            AgentState.AWAITING_USER, listOf(AgentEffect.RequestUserInput::class)),
        Row("PLANNING/ModelToolCall in coda", AgentState.PLANNING, ctx(active = tap), AgentEvent.ModelToolCall(tap2),
            AgentState.PLANNING, emptyList()),
        Row("PLANNING/PolicyDecided Allow", AgentState.PLANNING, ctx(active = tap), AgentEvent.PolicyDecided(tap, allow()),
            AgentState.EXECUTING, listOf(AgentEffect.Execute::class)),
        Row("PLANNING/PolicyDecided Confirm", AgentState.PLANNING, ctx(active = tap), AgentEvent.PolicyDecided(tap, confirm),
            AgentState.AWAITING_CONFIRMATION, listOf(AgentEffect.RequestConfirmation::class)),
        Row("PLANNING/PolicyDecided Deny", AgentState.PLANNING, ctx(active = tap), AgentEvent.PolicyDecided(tap, PolicyDecision.Deny(listOf("password"))),
            AgentState.PLANNING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.CallModel::class)),
        Row("PLANNING/PolicyDecided Deny con coda", AgentState.PLANNING, ctx(active = tap, pending = listOf(tap2)),
            AgentEvent.PolicyDecided(tap, PolicyDecision.Deny(listOf("password"))),
            AgentState.PLANNING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.ReturnToolResult::class, AgentEffect.CallModel::class)),
        Row("PLANNING/ModelFinished", AgentState.PLANNING, ctx(), AgentEvent.ModelFinished("fatto"),
            AgentState.DONE, emptyList()),
        Row("AWAITING_CONFIRMATION/UserConfirmed true", AgentState.AWAITING_CONFIRMATION, ctx(active = tap), AgentEvent.UserConfirmed("c1", true),
            AgentState.EXECUTING, listOf(AgentEffect.Execute::class)),
        Row("AWAITING_CONFIRMATION/UserConfirmed false", AgentState.AWAITING_CONFIRMATION, ctx(active = tap), AgentEvent.UserConfirmed("c1", false),
            AgentState.PLANNING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.CallModel::class)),
        Row("AWAITING_USER/UserAnswered", AgentState.AWAITING_USER, ctx(active = ask), AgentEvent.UserAnswered("c3", "personale"),
            AgentState.PLANNING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.CallModel::class)),
        Row("AWAITING_USER/UserAnswered con coda", AgentState.AWAITING_USER, ctx(active = ask, pending = listOf(tap2)), AgentEvent.UserAnswered("c3", "personale"),
            AgentState.PLANNING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.EvaluatePolicy::class)),
        Row("AWAITING_USER/ModelToolCall in coda", AgentState.AWAITING_USER, ctx(active = ask), AgentEvent.ModelToolCall(tap2),
            AgentState.AWAITING_USER, emptyList()),
        Row("EXECUTING/Executed ok", AgentState.EXECUTING, ctx(active = tap), AgentEvent.Executed(okResult),
            AgentState.VERIFYING, listOf(AgentEffect.Verify::class)),
        Row("EXECUTING/Executed errore", AgentState.EXECUTING, ctx(active = tap), AgentEvent.Executed(errResult),
            AgentState.OBSERVING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.Observe::class)),
        Row("VERIFYING/Verified", AgentState.VERIFYING, ctx(active = tap, last = okResult), AgentEvent.Verified("c1", true, "ok"),
            AgentState.OBSERVING, listOf(AgentEffect.ReturnToolResult::class, AgentEffect.Observe::class)),
    )

    @Test
    fun everyRowOfTheTransitionTable() {
        for (row in rows) {
            val t = DefaultAgentReducer.reduce(row.from, row.ctx, row.event)
            assertEquals(row.to, t.state, "stato finale: ${row.name}")
            val audit = t.effects.first()
            assertIs<AgentEffect.Audit>(audit, "il primo effetto è l'audit: ${row.name}")
            assertEquals(row.from, audit.entry.fromState, row.name)
            assertEquals(row.to, audit.entry.toState, row.name)
            assertEquals(row.effects, t.effects.drop(1).map { it::class }, "effetti: ${row.name}")
        }
    }

    @Test
    fun everyTransitionWritesExactlyOneAuditEntry() {
        for (row in rows) {
            val t = DefaultAgentReducer.reduce(row.from, row.ctx, row.event)
            assertEquals(1, t.effects.count { it is AgentEffect.Audit }, row.name)
            assertEquals(row.ctx.auditSeq + 1, t.ctx.auditSeq, row.name)
        }
    }

    private val sampleEvents: Map<KClass<out AgentEvent>, AgentEvent> = mapOf(
        AgentEvent.Start::class to AgentEvent.Start(SESSION, "x"),
        AgentEvent.Observed::class to AgentEvent.Observed(snapshot("s1")),
        AgentEvent.ModelToolCall::class to AgentEvent.ModelToolCall(tap),
        AgentEvent.ModelFinished::class to AgentEvent.ModelFinished("x"),
        AgentEvent.PolicyDecided::class to AgentEvent.PolicyDecided(tap, allow()),
        AgentEvent.UserConfirmed::class to AgentEvent.UserConfirmed("c1", true),
        AgentEvent.UserAnswered::class to AgentEvent.UserAnswered("c1", "x"),
        AgentEvent.Executed::class to AgentEvent.Executed(okResult),
        AgentEvent.Verified::class to AgentEvent.Verified("c1", true, ""),
        AgentEvent.Failed::class to AgentEvent.Failed(AgentError.Internal("x")),
        AgentEvent.Kill::class to AgentEvent.Kill,
    )

    private val legalPairs: Set<Pair<AgentState, KClass<out AgentEvent>>> = setOf(
        AgentState.IDLE to AgentEvent.Start::class,
        AgentState.OBSERVING to AgentEvent.Observed::class,
        AgentState.PLANNING to AgentEvent.ModelToolCall::class,
        AgentState.PLANNING to AgentEvent.ModelFinished::class,
        AgentState.PLANNING to AgentEvent.PolicyDecided::class,
        AgentState.AWAITING_CONFIRMATION to AgentEvent.UserConfirmed::class,
        AgentState.AWAITING_USER to AgentEvent.UserAnswered::class,
        AgentState.AWAITING_USER to AgentEvent.ModelToolCall::class,
        AgentState.EXECUTING to AgentEvent.Executed::class,
        AgentState.VERIFYING to AgentEvent.Verified::class,
    )

    @Test
    fun sampleEventsCoverEveryEventType() {
        assertEquals(AgentEvent::class.java.permittedSubclasses.toSet(), sampleEvents.keys.map { it.java }.toSet())
    }

    @Test
    fun everyOtherPairIsAnIllegalTransition() {
        for (state in AgentState.entries.filterNot { it.isTerminal }) {
            for ((kind, event) in sampleEvents) {
                if (kind == AgentEvent.Kill::class || kind == AgentEvent.Failed::class) continue
                if (state to kind in legalPairs) continue
                val t = DefaultAgentReducer.reduce(state, ctx(active = tap, last = okResult), event)
                assertEquals(AgentState.ERROR, t.state, "$state + ${kind.simpleName} doveva essere illegale")
                assertEquals(AgentError.IllegalTransition(state, kind.simpleName!!), t.ctx.error, "$state + ${kind.simpleName}")
                assertTrue(t.effects.any { it is AgentEffect.StopEverything })
            }
        }
    }

    @Test
    fun mismatchedCallIdsAreIllegal() {
        val wrong = call("zzz", "tap", "ref" to "e1")
        val cases = listOf(
            Triple(AgentState.PLANNING, ctx(active = tap), AgentEvent.PolicyDecided(wrong, allow())),
            Triple(AgentState.AWAITING_CONFIRMATION, ctx(active = tap), AgentEvent.UserConfirmed("zzz", true)),
            Triple(AgentState.AWAITING_USER, ctx(active = ask), AgentEvent.UserAnswered("zzz", "x")),
            Triple(AgentState.EXECUTING, ctx(active = tap), AgentEvent.Executed(ToolResult.ok("zzz", "x", 1))),
            Triple(AgentState.VERIFYING, ctx(active = tap, last = okResult), AgentEvent.Verified("zzz", true, "")),
        )
        for ((state, c, event) in cases) {
            assertEquals(AgentState.ERROR, DefaultAgentReducer.reduce(state, c, event).state, "$state ${event::class.simpleName}")
        }
    }

    @Test
    fun modelCannotFinishWhileACallIsActiveOrQueued() {
        val withActive = DefaultAgentReducer.reduce(AgentState.PLANNING, ctx(active = tap), AgentEvent.ModelFinished("x"))
        val withQueue = DefaultAgentReducer.reduce(AgentState.PLANNING, ctx(pending = listOf(tap2)), AgentEvent.ModelFinished("x"))
        assertEquals(AgentState.ERROR, withActive.state)
        assertEquals(AgentState.ERROR, withQueue.state)
    }

    @Test
    fun killFromEveryNonTerminalStateCancels() {
        for (state in AgentState.entries.filterNot { it.isTerminal }) {
            val t = DefaultAgentReducer.reduce(state, ctx(active = tap, pending = listOf(tap2)), AgentEvent.Kill)
            assertEquals(AgentState.CANCELLED, t.state, state.name)
            assertTrue(t.effects.any { it is AgentEffect.StopEverything }, state.name)
            assertEquals(null, t.ctx.activeCall)
            assertTrue(t.ctx.pendingCalls.isEmpty())
        }
    }

    @Test
    fun failedFromEveryNonTerminalStateIsError() {
        val error = AgentError.Surface("servizio scollegato")
        for (state in AgentState.entries.filterNot { it.isTerminal }) {
            val t = DefaultAgentReducer.reduce(state, ctx(active = tap), AgentEvent.Failed(error))
            assertEquals(AgentState.ERROR, t.state, state.name)
            assertEquals(error, t.ctx.error, state.name)
            assertTrue(t.effects.any { it is AgentEffect.StopEverything }, state.name)
        }
    }

    @Test
    fun terminalStatesAreAbsorbing() {
        for (state in AgentState.entries.filter { it.isTerminal }) {
            for (event in sampleEvents.values) {
                val t = DefaultAgentReducer.reduce(state, ctx(active = tap), event)
                assertEquals(state, t.state, "$state + ${event::class.simpleName}")
                assertTrue(t.effects.isEmpty(), "$state + ${event::class.simpleName}")
            }
        }
    }

    @Test
    fun denialReturnsSkippedResultsForQueuedCalls() {
        val t = DefaultAgentReducer.reduce(
            AgentState.PLANNING, ctx(active = tap, pending = listOf(tap2)),
            AgentEvent.PolicyDecided(tap, PolicyDecision.Deny(listOf("campo password"))),
        )
        val results = t.effects.filterIsInstance<AgentEffect.ReturnToolResult>().map { it.result }
        assertEquals(listOf("c1", "c2"), results.map { it.callId })
        assertTrue(results.all { it.isError })
        assertTrue(results[1].content.startsWith("skipped_after_denial"))
        assertTrue(t.ctx.pendingCalls.isEmpty())
    }

    @Test
    fun userAnswerIsNotWrittenToTheAudit() {
        val t = DefaultAgentReducer.reduce(
            AgentState.AWAITING_USER, ctx(active = ask), AgentEvent.UserAnswered("c3", "il mio segreto"),
        )
        val audit = t.effects.filterIsInstance<AgentEffect.Audit>().single().entry
        assertTrue("segreto" !in audit.result!!.content)
        val toModel = t.effects.filterIsInstance<AgentEffect.ReturnToolResult>().single().result
        assertTrue("il mio segreto" in toModel.content)
    }

    @Test
    fun failedVerificationReachesTheModelAsAnError() {
        val t = DefaultAgentReducer.reduce(
            AgentState.VERIFYING, ctx(active = tap, last = okResult), AgentEvent.Verified("c1", false, "il campo è vuoto"),
        )
        val result = t.effects.filterIsInstance<AgentEffect.ReturnToolResult>().single().result
        assertTrue(result.isError)
        assertTrue("il campo è vuoto" in result.content)
        assertEquals(1, t.ctx.consecutiveErrors)
    }
}
