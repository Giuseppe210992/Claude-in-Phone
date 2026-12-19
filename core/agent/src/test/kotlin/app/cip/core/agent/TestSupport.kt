package app.cip.core.agent

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import app.cip.core.model.PolicyDecision
import app.cip.core.model.Rect
import app.cip.core.model.SessionId
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.AuditLog
import app.cip.core.model.audit.SessionSummary
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withTimeout
import kotlinx.datetime.Instant
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicInteger

val T0: Instant = Instant.parse("2026-12-18T10:00:00Z")
val SESSION = SessionId("sess-1")

fun call(id: String, name: String, vararg args: Pair<String, String>): ToolCall =
    ToolCall(id, name, buildJsonObject { args.forEach { (k, v) -> put(k, v) } })

fun snapshot(id: String, url: String? = "https://example.org/", vararg fields: Triple<String, String, String?>): Snapshot = Snapshot(
    id = SnapshotId(id),
    source = SurfaceKind.WEBVIEW,
    url = url,
    root = ElementNode(
        ElementRef("e0"), "other", bounds = Rect(0, 0, 100, 100),
        children = fields.map { (ref, label, value) ->
            ElementNode(ElementRef(ref), "textbox", label = label, value = value, bounds = Rect(0, 0, 10, 10), flags = setOf(NodeFlag.EDITABLE))
        },
    ),
    takenAt = T0,
)

fun allow() = PolicyDecision.Allow(emptyList())

class FakeClock(var now: Instant = T0) {
    operator fun invoke(): Instant = now
}

class MemoryAuditLog(private val failOnAppend: Int? = null) : AuditLog {
    val entries = CopyOnWriteArrayList<AuditEntry>()
    override suspend fun append(entry: AuditEntry) {
        if (failOnAppend != null && entries.size + 1 >= failOnAppend) error("disco pieno")
        entries += entry
    }
    override fun session(id: SessionId): Flow<List<AuditEntry>> = MutableStateFlow(entries.toList())
    override suspend fun sessions(limit: Int): List<SessionSummary> = emptyList()
}

class FakeObserver(private val make: (Int) -> Snapshot = { snapshot("s$it") }) : Observer {
    val count = AtomicInteger()
    override suspend fun observe(): Snapshot = make(count.incrementAndGet())
}

sealed interface Script {
    data class Calls(val text: String, val calls: List<ToolCall>) : Script
    data class Finish(val summary: String) : Script
    data class Fail(val error: app.cip.core.model.AgentError) : Script
    data object Hang : Script
}

class ScriptedPlanner(private val script: List<Script>) : Planner {
    val requests = CopyOnWriteArrayList<PlanRequest>()
    val hangStarted = CompletableDeferred<Unit>()
    @Volatile var hangCancelled = false

    override fun plan(request: PlanRequest): Flow<PlanEvent> {
        requests += request
        val step = script.getOrNull(requests.size - 1) ?: error("script esaurito alla richiesta ${requests.size}")
        return flow {
            when (step) {
                is Script.Calls -> {
                    emit(PlanEvent.TextDelta(step.text))
                    emit(PlanEvent.Completed(step.text, step.calls))
                }
                is Script.Finish -> emit(PlanEvent.Completed("", listOf(call("fin", "finish", "summary" to step.summary))))
                is Script.Fail -> emit(PlanEvent.Failure(step.error))
                Script.Hang -> {
                    hangStarted.complete(Unit)
                    try {
                        awaitCancellation()
                    } finally {
                        hangCancelled = true
                    }
                }
            }
        }
    }
}

class FakePolicy(private val decide: (ToolCall) -> PolicyDecision = { allow() }) : PolicyGate {
    val evaluated = CopyOnWriteArrayList<String>()
    override suspend fun evaluate(call: ToolCall, snapshot: Snapshot): PolicyDecision {
        evaluated += call.id
        return decide(call)
    }
}

class FakeTools(private val run: (ToolCall) -> ToolResult = { ToolResult.ok(it.id, "ok", durationMs = 1) }) : ToolRunner {
    val executed = CopyOnWriteArrayList<String>()
    override suspend fun execute(call: ToolCall, snapshot: Snapshot): ToolResult {
        executed += call.id
        return run(call)
    }
}

class AlwaysOkVerifier : Verifier {
    override suspend fun verify(call: ToolCall, result: ToolResult, before: Snapshot) = VerifyOutcome(true, "")
}

suspend fun AgentRuntime.awaitUi(predicate: (AgentUiState) -> Boolean): AgentUiState =
    withTimeout(10_000) { ui.first(predicate) }

suspend fun AgentRuntime.awaitTerminal(): AgentUiState = awaitUi { it.state.isTerminal }

