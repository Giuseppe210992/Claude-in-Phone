package app.cip.core.audit

import app.cip.core.model.AgentState
import app.cip.core.model.ElementRef
import app.cip.core.model.SessionId
import app.cip.core.model.StepId
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.UndoHint
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Instant
import kotlinx.serialization.json.JsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AuditTest {
    private fun run(block: suspend () -> Unit) = runBlocking { block() }
    private val s1 = SessionId("s1")
    private fun at(n: Long) = Instant.fromEpochSeconds(n)

    private fun entry(n: Long, to: AgentState = AgentState.EXECUTING, undo: UndoHint? = null, executed: Boolean = true, error: Boolean = false, session: SessionId = s1) =
        AuditEntry(
            sessionId = session, stepId = StepId("st$n"), at = at(n), fromState = AgentState.PLANNING, toState = to, event = if (executed) "Executed" else "E$n",
            toolCall = if (executed) ToolCall("c$n", "type", JsonObject(emptyMap())) else null,
            result = if (executed) ToolResult("c$n", error, "ok", durationMs = 1) else null,
            undo = undo,
        )

    @Test fun codecRoundTripsEveryUndoHint() {
        listOf(UndoHint.NavigateBack, UndoHint.NotUndoable, UndoHint.RestoreText(ElementRef("e1"), "prima")).forEach {
            val e = entry(1, undo = it)
            assertEquals(e, AuditCodec.decode(AuditCodec.encode(e)))
        }
    }

    @Test fun inMemoryLogOnlyAppendsAndKeepsOrder() = run {
        val log = InMemoryAuditLog { at(0) }
        log.registerSession(s1, "cerca")
        log.registerSession(s1, "ALTRO") // la seconda registrazione non sovrascrive
        log.append(entry(1)); log.append(entry(2, to = AgentState.DONE))
        assertEquals(listOf("st1", "st2"), log.session(s1).first().map { it.stepId.value })
        val summary = log.sessions(10).single()
        assertEquals("cerca", summary.prompt)
        assertEquals(2, summary.steps)
        assertEquals(AgentState.DONE, summary.finalState)
        assertTrue(InMemoryAuditLog::class.java.methods.none { it.name.startsWith("delete") || it.name.startsWith("update") || it.name.startsWith("remove") || it.name.startsWith("clear") })
    }

    @Test fun nonTerminalSessionHasNoFinalState() = run {
        val log = InMemoryAuditLog { at(0) }
        log.append(entry(1))
        assertNull(log.sessions(10).single().finalState)
    }

    @Test fun sessionsAreSeparatedAndNewestFirst() = run {
        var t = 0L
        val log = InMemoryAuditLog { at(t++) }
        val s2 = SessionId("s2")
        log.registerSession(s1, "a"); log.registerSession(s2, "b")
        log.append(entry(1, session = s1)); log.append(entry(2, session = s2))
        assertEquals(listOf("s2", "s1"), log.sessions(10).map { it.id.value })
        assertEquals(1, log.session(s2).first().size)
        assertEquals(1, log.sessions(1).size)
    }

    @Test fun replayKeepsOnlyExecutedStepsAndUndoableOnesNewestFirst() {
        val entries = listOf(
            entry(1, executed = false),
            entry(2, undo = UndoHint.RestoreText(ElementRef("e1"), "x")),
            entry(3, undo = UndoHint.NotUndoable),
            entry(4, undo = UndoHint.NavigateBack),
            entry(5, undo = UndoHint.NavigateBack, error = true), // fallito: niente da annullare
            entry(6),
            entry(7, executed = false).copy(toolCall = ToolCall("c4", "type", JsonObject(emptyMap())), result = ToolResult("c4", false, "ok", durationMs = 1), undo = UndoHint.NavigateBack, event = "Verified"),
        )
        assertEquals(5, ReplayPlanner.steps(entries).size) // la voce "Verified" ripete l'esito ma non è uno step
        assertEquals(listOf("st4", "st2"), ReplayPlanner.undoable(entries).map { it.entry.stepId.value })
    }

    @Test fun undoPromptGoesThroughTheAgentNotTheSurface() {
        val steps = ReplayPlanner.steps(listOf(entry(1, undo = UndoHint.RestoreText(ElementRef("e7"), "ciao")), entry(2, undo = UndoHint.NotUndoable)))
        assertTrue(assertNotNull(ReplayPlanner.undoPrompt(steps[0])).contains("e7"))
        assertNull(ReplayPlanner.undoPrompt(steps[1]))
    }
}
