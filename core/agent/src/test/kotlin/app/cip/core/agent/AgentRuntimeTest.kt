package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.AgentState
import app.cip.core.model.BudgetKind
import app.cip.core.model.ConfirmPrompt
import app.cip.core.model.PolicyDecision
import app.cip.core.model.ToolResult
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.minutes

class AgentRuntimeTest {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @AfterTest
    fun tearDown() = scope.cancel()

    private class Rig(
        val planner: ScriptedPlanner,
        val policy: FakePolicy = FakePolicy(),
        val tools: FakeTools = FakeTools(),
        val observer: Observer = FakeObserver(),
        val audit: MemoryAuditLog = MemoryAuditLog(),
        val clock: FakeClock = FakeClock(),
        val config: AgentConfig = AgentConfig(),
        val verifier: Verifier = AlwaysOkVerifier(),
    )

    private fun runtime(rig: Rig) = AgentRuntime(
        config = rig.config, observer = rig.observer, planner = rig.planner, policy = rig.policy,
        tools = rig.tools, verifier = rig.verifier, audit = rig.audit, scope = scope, clock = { rig.clock() },
    )

    @Test
    fun surfaceFailureShowsItsFixedMessageAndOtherExceptionsOnlyTheirType() = runBlocking {
        val failing = Rig(ScriptedPlanner(emptyList()), observer = object : Observer {
            override suspend fun observe(): app.cip.core.model.Snapshot =
                throw app.cip.surface.api.SurfaceFailureException("servizio di accessibilità non attivo")
        })
        val rt = runtime(failing)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertEquals(AgentError.Surface("servizio di accessibilità non attivo"), end.error)

        val other = Rig(ScriptedPlanner(emptyList()), observer = object : Observer {
            override suspend fun observe(): app.cip.core.model.Snapshot = throw IllegalStateException("testo della pagina riservato")
        })
        val rt2 = runtime(other)
        rt2.start(SESSION, "x")
        assertEquals(AgentError.Internal("osservazione: IllegalStateException"), rt2.awaitTerminal().error)
    }

    @Test
    fun aThreeStepTaskReachesDone() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("Apro il sito", listOf(call("c1", "open_url", "url" to "https://example.org/"))),
                    Script.Calls("", listOf(call("c2", "type", "ref" to "e1", "text" to "Mario", "snapshot_id" to "s2"))),
                    Script.Finish("Modulo compilato, non inviato."),
                ),
            ),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Compila il modulo ma non inviarlo")
        val end = rt.awaitTerminal()

        assertEquals(AgentState.DONE, end.state)
        assertEquals("Modulo compilato, non inviato.", end.summary)
        assertEquals(listOf("c1", "c2"), rig.tools.executed)
        assertEquals(listOf("c1", "c2"), rig.policy.evaluated)
        assertEquals(3, rig.planner.requests.size)

        // La cronologia cresce nell'ordine giusto: i risultati dei tool precedono la nuova osservazione.
        val kinds = rig.planner.requests.map { r -> r.history.map { it::class.simpleName } }
        assertEquals(listOf("UserPrompt", "Observation"), kinds[0])
        assertEquals(listOf("UserPrompt", "Observation", "ModelTurn", "ToolResults", "Observation"), kinds[1])
        assertEquals(
            listOf("UserPrompt", "Observation", "ModelTurn", "ToolResults", "Observation", "ModelTurn", "ToolResults", "Observation"),
            kinds[2],
        )

        // Audit: catena di stati senza buchi, dall'inizio alla fine.
        val entries = rig.audit.entries.toList()
        assertEquals(AgentState.IDLE, entries.first().fromState)
        assertEquals(AgentState.DONE, entries.last().toState)
        entries.zipWithNext().forEach { (a, b) -> assertEquals(a.toState, b.fromState) }
        assertEquals(entries.size, entries.map { it.stepId }.toSet().size)
    }

    @Test
    fun aSensitiveActionWaitsForTheUser() = runBlocking {
        val send = call("c1", "tap", "ref" to "e9", "snapshot_id" to "s1")
        val rig = Rig(
            ScriptedPlanner(listOf(Script.Calls("Invio", listOf(send)), Script.Finish("Inviato."))),
            policy = FakePolicy { PolicyDecision.Confirm(listOf("azione irreversibile"), ConfirmPrompt("tap", "Invia", "example.org")) },
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Invia il modulo")

        val waiting = rt.awaitUi { it.pendingConfirmation != null }
        assertEquals(AgentState.AWAITING_CONFIRMATION, waiting.state)
        assertEquals("c1", waiting.pendingConfirmation!!.call.id)
        assertTrue(rig.tools.executed.isEmpty(), "nulla viene eseguito prima della conferma")

        rt.confirm("c1", approved = true)
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertEquals(listOf("c1"), rig.tools.executed)
    }

    @Test
    fun aRejectedActionIsNeverExecutedAndTheModelIsTold() = runBlocking {
        val send = call("c1", "tap", "ref" to "e9")
        val rig = Rig(
            ScriptedPlanner(listOf(Script.Calls("Invio", listOf(send)), Script.Finish("Mi fermo."))),
            policy = FakePolicy { PolicyDecision.Confirm(listOf("irreversibile"), ConfirmPrompt("tap", "Invia", null)) },
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Invia")
        rt.awaitUi { it.pendingConfirmation != null }
        rt.confirm("c1", approved = false)

        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertTrue(rig.tools.executed.isEmpty())
        val results = rig.planner.requests[1].history.filterIsInstance<ConversationItem.ToolResults>().single().results
        assertEquals("c1", results.single().callId)
        assertTrue(results.single().isError)
        assertTrue(results.single().content.startsWith("user_rejected"))
    }

    @Test
    fun aDeniedActionReturnsAnErrorToTheModel() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("c1", "type", "ref" to "e1", "text" to "hunter2"))),
                    Script.Finish("Chiedo all'utente di digitarla."),
                ),
            ),
            policy = FakePolicy { PolicyDecision.Deny(listOf("campo password: usa ask_user")) },
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Fai il login")
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertTrue(rig.tools.executed.isEmpty())
        val result = rig.planner.requests[1].history.filterIsInstance<ConversationItem.ToolResults>().single().results.single()
        assertTrue(result.isError)
        assertTrue("campo password" in result.content)
    }

    @Test
    fun severalCallsInOneResponseRunInOrderAndReturnTogether() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("a", "tap", "ref" to "e1"), call("b", "tap", "ref" to "e2"))),
                    Script.Finish("Fatto."),
                ),
            ),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Due tap")
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertEquals(listOf("a", "b"), rig.tools.executed)
        assertEquals(listOf("a", "b"), rig.policy.evaluated)
        val history = rig.planner.requests[1].history
        assertEquals(listOf("UserPrompt", "Observation", "ModelTurn", "ToolResults", "Observation"), history.map { it::class.simpleName })
        assertEquals(listOf("a", "b"), history.filterIsInstance<ConversationItem.ToolResults>().single().results.map { it.callId })
    }

    @Test
    fun aDenialSkipsTheRestOfTheResponse() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("a", "tap", "ref" to "e1"), call("b", "tap", "ref" to "e2"))),
                    Script.Finish("Ok."),
                ),
            ),
            policy = FakePolicy { if (it.id == "a") PolicyDecision.Deny(listOf("no")) else PolicyDecision.Allow(emptyList()) },
        )
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertTrue(rig.tools.executed.isEmpty())
        val results = rig.planner.requests[1].history.filterIsInstance<ConversationItem.ToolResults>().single().results
        assertEquals(listOf("a", "b"), results.map { it.callId })
        assertTrue(results[1].content.startsWith("skipped_after_denial"))
    }

    @Test
    fun finishTogetherWithOtherCallsIsIgnoredButAnswered() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("a", "tap", "ref" to "e1"), call("fin", "finish", "summary" to "troppo presto"))),
                    Script.Finish("Ora sì."),
                ),
            ),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals("Ora sì.", end.summary)
        val results = rig.planner.requests[1].history.filterIsInstance<ConversationItem.ToolResults>().single().results
        assertEquals(setOf("a", "fin"), results.map { it.callId }.toSet())
        assertTrue(results.single { it.callId == "fin" }.isError)
    }

    @Test
    fun askUserBlocksUntilTheUserAnswers() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("q", "ask_user", "question" to "Quale account?"))),
                    Script.Finish("Uso l'account personale."),
                ),
            ),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "Accedi")
        val waiting = rt.awaitUi { it.pendingQuestion != null }
        assertEquals(AgentState.AWAITING_USER, waiting.state)
        assertEquals("Quale account?", waiting.pendingQuestion!!.question)
        rt.answer("q", "personale")
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        val result = rig.planner.requests[1].history.filterIsInstance<ConversationItem.ToolResults>().single().results.single()
        assertTrue("personale" in result.content)
        assertTrue(rig.audit.entries.none { entry -> entry.result?.content?.contains("personale") == true }, "la risposta non entra nell'audit")
    }

    @Test
    fun killStopsThePlannerAndNothingRunsAfterwards() = runBlocking {
        val rig = Rig(ScriptedPlanner(listOf(Script.Hang)))
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        withTimeout(10_000) { rig.planner.hangStarted.await() }
        rt.kill()
        val end = rt.awaitTerminal()
        assertEquals(AgentState.CANCELLED, end.state)
        withTimeout(10_000) { while (!rig.planner.hangCancelled) kotlinx.coroutines.yield() }
        assertTrue(rig.tools.executed.isEmpty())
        assertEquals(AgentState.CANCELLED, rig.audit.entries.last().toState)
    }

    @Test
    fun killDuringExecutionLetsNoFurtherActionStart() = runBlocking {
        lateinit var rt: AgentRuntime
        val rig = Rig(
            ScriptedPlanner(
                listOf(
                    Script.Calls("", listOf(call("a", "tap", "ref" to "e1"), call("b", "tap", "ref" to "e2"))),
                    Script.Finish("non deve arrivarci"),
                ),
            ),
            tools = FakeTools { c ->
                if (c.id == "a") rt.kill()
                ToolResult.ok(c.id, "ok", 1)
            },
        )
        rt = runtime(rig)
        rt.start(SESSION, "x")
        assertEquals(AgentState.CANCELLED, rt.awaitTerminal().state)
        kotlinx.coroutines.delay(200)
        assertEquals(listOf("a"), rig.tools.executed, "la seconda azione non parte dopo il kill-switch")
        assertEquals(1, rig.planner.requests.size)
    }

    @Test
    fun theSessionTimeoutEndsTheSession() = runBlocking {
        val clock = FakeClock()
        val rig = Rig(
            ScriptedPlanner(listOf(Script.Calls("", listOf(call("a", "tap", "ref" to "e1"))), Script.Finish("mai"))),
            tools = FakeTools { c -> clock.now = clock.now + 11.minutes; ToolResult.ok(c.id, "ok", 1) },
            clock = clock,
            config = AgentConfig(sessionTimeout = 10.minutes),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertEquals(AgentError.BudgetExceeded(BudgetKind.SESSION_TIME), end.error)
        assertEquals(1, rig.planner.requests.size)
    }

    @Test
    fun aPlannerFailureEndsInError() = runBlocking {
        val rig = Rig(ScriptedPlanner(listOf(Script.Fail(AgentError.Llm("quota esaurita")))))
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertEquals(AgentError.Llm("quota esaurita"), end.error)
    }

    @Test
    fun anUnreadableAuditStopsTheSessionFailClosed() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(listOf(Script.Calls("", listOf(call("a", "tap", "ref" to "e1"))), Script.Finish("mai"))),
            audit = MemoryAuditLog(failOnAppend = 4),
        )
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertIs<AgentError.Internal>(assertNotNull(end.error))
    }

    @Test
    fun aToolThatThrowsEndsInErrorWithoutLeakingTheMessage() = runBlocking {
        val rig = Rig(
            ScriptedPlanner(listOf(Script.Calls("", listOf(call("a", "tap", "ref" to "e1"))))),
            tools = FakeTools { error("testo della pagina: password=hunter2") },
        )
        val rt = runtime(rig)
        rt.start(SESSION, "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        val message = (end.error as AgentError.Internal).message
        assertTrue("hunter2" !in message, message)
    }

    @Test
    fun aRuntimeCannotBeStartedTwice() {
        val rt = runtime(Rig(ScriptedPlanner(listOf(Script.Hang))))
        rt.start(SESSION, "x")
        val failure = runCatching { rt.start(SESSION, "y") }.exceptionOrNull()
        assertIs<IllegalStateException>(failure)
        rt.kill()
    }
}
