package app.cip.core.tools

import app.cip.core.model.ElementNode
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.surface.api.ObserveOptions
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.JsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.seconds

class ToolExecutorTest {
    private class Probe(
        name: String = "probe",
        timeout: Duration = 5.seconds,
        surfaces: Set<SurfaceKind> = SurfaceKind.entries.toSet(),
        val body: suspend (ToolContext) -> ToolResult,
    ) : Tool<Unit> {
        override val spec = ToolSpec(name, "probe", Schemas.obj(), RiskLevel.READ, timeout, surfaces)
        override fun decode(input: JsonObject) = Unit
        override fun targetOf(input: Unit, snapshot: Snapshot): ElementNode? = null
        override suspend fun run(input: Unit, ctx: ToolContext): ToolResult = body(ctx)
    }

    private val observe: suspend (ObserveOptions) -> Snapshot = { snap() }
    private fun exec(tool: Probe, killed: MutableStateFlow<Boolean> = MutableStateFlow(false), surface: FakeSurface = FakeSurface()) =
        runBlocking { ToolExecutor(ToolRegistry(listOf(tool)), killed).execute(ToolCall("c9", tool.spec.name, JsonObject(emptyMap())), surface, snap(), observe) }

    @Test fun okResultGetsCallIdAndDuration() {
        val r = exec(Probe { ToolResult.ok("ignored", "fatto", 0) })
        assertFalse(r.isError)
        assertEquals("c9", r.callId)
        assertEquals("fatto", r.content)
    }

    @Test fun timeoutBecomesATimeoutResult() {
        val r = exec(Probe(timeout = 100.milliseconds) { awaitCancellation() })
        assertEquals("timeout", r.errorCode)
    }

    @Test fun killBeforeStartRunsNothing() {
        var ran = false
        val r = exec(Probe { ran = true; ToolResult.ok(it.callId, "x", 0) }, killed = MutableStateFlow(true))
        assertEquals("cancelled", r.errorCode)
        assertFalse(ran)
    }

    @Test fun killDuringRunCancelsInFlightWork() = runBlocking {
        val killed = MutableStateFlow(false)
        val started = CompletableDeferred<Unit>()
        var finished = false
        val tool = Probe { started.complete(Unit); delay(10_000); finished = true; ToolResult.ok(it.callId, "x", 0) }
        val job = async { ToolExecutor(ToolRegistry(listOf(tool)), killed).execute(ToolCall("c9", "probe", JsonObject(emptyMap())), FakeSurface(), snap(), observe) }
        withTimeout(5_000) { started.await() }
        killed.value = true
        val r = withTimeout(5_000) { job.await() }
        assertEquals("cancelled", r.errorCode)
        assertFalse(finished)
    }

    @Test fun unexpectedExceptionBecomesInternalWithoutMessage() {
        val r = exec(Probe { error("contenuto-segreto-della-pagina") })
        assertEquals("internal", r.errorCode)
        assertFalse("contenuto-segreto" in r.content)
        assertTrue("IllegalStateException" in r.content)
    }

    @Test fun unsupportedSurfaceIsRefused() {
        val r = exec(Probe(surfaces = setOf(SurfaceKind.ACCESSIBILITY)) { ToolResult.ok(it.callId, "x", 0) })
        assertEquals("unsupported_surface", r.errorCode)
    }

    @Test fun invalidInputNeverRuns() {
        var ran = false
        val tool = Probe { ran = true; ToolResult.ok(it.callId, "x", 0) }
        val r = runBlocking {
            ToolExecutor(ToolRegistry(listOf(tool)), MutableStateFlow(false))
                .execute(toolCall("probe", "extra" to 1), FakeSurface(), snap(), observe)
        }
        assertEquals("invalid_input", r.errorCode)
        assertFalse(ran)
    }
}
