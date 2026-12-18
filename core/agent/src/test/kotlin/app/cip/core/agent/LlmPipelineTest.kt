package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.AgentState
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SessionId
import app.cip.core.model.SurfaceKind
import app.cip.core.policy.AtomicKillSwitch
import app.cip.core.policy.PolicyEngine
import app.cip.core.tools.ToolExecutor
import app.cip.core.tools.specs.DefaultTools
import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmMessage
import app.cip.llm.api.StopReason
import app.cip.llm.api.UserBlock
import app.cip.llm.fake.ScriptedLlmClient
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.runBlocking
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

/** WP5: modello finto + registro, policy ed esecutore reali, dentro il vero AgentRuntime. */
class LlmPipelineTest {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @AfterTest fun tearDown() = scope.cancel()

    private class RecordingSurface : Surface {
        override val kind = SurfaceKind.WEBVIEW
        override val capabilities = SurfaceCapabilities(dom = true, openUrl = true, coordinates = true)
        val actions = mutableListOf<SurfaceAction>()
        var n = 0
        override suspend fun observe(options: ObserveOptions): Snapshot = page()
        fun page(): Snapshot = snapshot("s$n", "https://example.org/", Triple("e1", "Contatti", null))
        override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult { actions += action; return ActResult.Ok() }
    }

    private fun rig(llm: ScriptedLlmClient, surface: RecordingSurface = RecordingSurface()): Pair<AgentRuntime, RecordingSurface> {
        val registry = DefaultTools.registry()
        val tools = registry.definitions(SurfaceKind.WEBVIEW).map { it.toDefinition() }
        val kill = AtomicKillSwitch()
        // Ogni osservazione ha un id nuovo: il surface numera gli snapshot.
        val observe: suspend (ObserveOptions) -> Snapshot = { surface.n++; surface.page() }
        val rt = AgentRuntime(
            config = AgentConfig(),
            observer = { surface.n++; surface.page() },
            planner = LlmPlanner(llm, SessionId("sess"), "claude-opus-5-5", tools),
            policy = DefaultPolicyGate(registry, PolicyEngine.default()),
            tools = ExecutorToolRunner(ToolExecutor(registry, kill.engaged), surface, observe),
            verifier = AlwaysOkVerifier(),
            audit = MemoryAuditLog(),
            scope = scope,
        )
        return rt to surface
    }

    @Test fun tapThenFinishReachesDoneAndSendsTheFullResponseBack() = runBlocking {
        val llm = ScriptedLlmClient(listOf(
            ScriptedLlmClient.toolCall("t1", "tap", """{"snapshot_id":"s1","ref":"e1"}""", ref = "resp-1"),
            ScriptedLlmClient.toolCall("t2", "finish", """{"summary":"fatto"}""", ref = "resp-2"),
        ))
        val (rt, surface) = rig(llm)
        rt.start(SessionId("sess"), "apri i contatti")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.DONE, end.state)
        assertEquals(listOf<SurfaceAction>(SurfaceAction.TapRef(app.cip.core.model.ElementRef("e1"))), surface.actions)
        val second = llm.requests[1].messages.filterIsInstance<LlmMessage.Assistant>().single()
        assertEquals("resp-1", second.responseRef)
        assertTrue(llm.requests[1].messages.last().let { it is LlmMessage.User && it.blocks.first() is UserBlock.ToolResult })
        // System prompt e tool sono identici byte per byte tra le chiamate.
        assertEquals(llm.requests[0].system, llm.requests[1].system)
        assertEquals(llm.requests[0].tools, llm.requests[1].tools)
    }

    @Test fun truncatedResponseNeverRunsTools() = runBlocking {
        val llm = ScriptedLlmClient(listOf(listOf(
            LlmEvent.ToolCallCompleted("t1", "tap", """{"snapshot_id":"s1","ref":"e"""),
            LlmEvent.Stopped(StopReason.MAX_TOKENS),
        )))
        val (rt, surface) = rig(llm)
        rt.start(SessionId("sess"), "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertTrue(surface.actions.isEmpty())
    }

    @Test fun refusalNeverRunsTools() = runBlocking {
        val llm = ScriptedLlmClient(listOf(listOf(
            LlmEvent.ToolCallCompleted("t1", "back", "{}"),
            LlmEvent.Stopped(StopReason.REFUSAL),
        )))
        val (rt, surface) = rig(llm)
        rt.start(SessionId("sess"), "x")
        assertEquals(AgentState.ERROR, rt.awaitTerminal().state)
        assertTrue(surface.actions.isEmpty())
    }

    @Test fun invalidJsonIsDeniedAndTheModelSeesWhy() = runBlocking {
        val llm = ScriptedLlmClient(listOf(
            ScriptedLlmClient.toolCall("t1", "back", """{"""),   // JSON troncato: `back` senza argomenti NON deve partire
            ScriptedLlmClient.toolCall("t2", "finish", """{"summary":"ok"}"""),
        ))
        val (rt, surface) = rig(llm)
        rt.start(SessionId("sess"), "x")
        assertEquals(AgentState.DONE, rt.awaitTerminal().state)
        assertTrue(surface.actions.isEmpty())
        val result = llm.requests[1].messages.last() as LlmMessage.User
        val tr = result.blocks.filterIsInstance<UserBlock.ToolResult>().single()
        assertTrue(tr.isError && "JSON" in tr.content)
    }

    @Test fun llmFailureEndsInErrorWithAScrubbedMessage() = runBlocking {
        val llm = ScriptedLlmClient(listOf(ScriptedLlmClient.failure(LlmError.Unauthorized)))
        val (rt, _) = rig(llm)
        rt.start(SessionId("sess"), "x")
        val end = rt.awaitTerminal()
        assertEquals(AgentState.ERROR, end.state)
        assertIs<AgentError.Llm>(rt.ui.value.error)
    }
}
