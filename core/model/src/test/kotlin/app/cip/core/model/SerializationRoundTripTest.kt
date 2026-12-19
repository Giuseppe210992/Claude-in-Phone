package app.cip.core.model

import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.UndoHint
import kotlinx.datetime.Instant
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.test.Test
import kotlin.test.assertEquals

class SerializationRoundTripTest {
    private val json = Json { encodeDefaults = false }

    private fun <T> assertRoundTrip(serializer: KSerializer<T>, value: T) {
        val encoded = json.encodeToString(serializer, value)
        assertEquals(value, json.decodeFromString(serializer, encoded), "round-trip fallito per: $encoded")
    }

    private val at = Instant.parse("2026-12-18T10:15:30Z")

    private val snapshot = Snapshot(
        id = SnapshotId("s7"),
        source = SurfaceKind.WEBVIEW,
        url = "https://example.org/contatti",
        root = ElementNode(
            ref = ElementRef("e0"),
            role = "other",
            bounds = Rect(0, 0, 1080, 2400),
            children = listOf(
                ElementNode(
                    ref = ElementRef("e31"),
                    role = "button",
                    label = "Contatti",
                    bounds = Rect(40, 300, 400, 380),
                    flags = setOf(NodeFlag.CLICKABLE),
                ),
                ElementNode(
                    ref = ElementRef("e32"),
                    role = "textbox",
                    label = "Password",
                    value = "«REDACTED:password»",
                    bounds = Rect(40, 400, 1040, 480),
                    flags = setOf(NodeFlag.EDITABLE, NodeFlag.PASSWORD),
                ),
            ),
        ),
        screenshot = MaskedImage(width = 2, height = 2, mimeType = "image/png", base64 = "AAAA"),
        takenAt = at,
        truncated = false,
    )

    private val call = ToolCall(
        id = "toolu_01",
        name = "tap",
        input = buildJsonObject {
            put("ref", "e31")
            put("snapshot_id", "s7")
        },
    )

    @Test
    fun toolCall() = assertRoundTrip(ToolCall.serializer(), call)

    @Test
    fun toolResultOk() = assertRoundTrip(
        ToolResult.serializer(),
        ToolResult.ok("toolu_01", "Tap eseguito", durationMs = 120, data = buildJsonObject { put("url_changed", true) }),
    )

    @Test
    fun toolResultError() = assertRoundTrip(
        ToolResult.serializer(),
        ToolResult.error("toolu_02", "ref e99 non trovato nello snapshot s7: osserva di nuovo", durationMs = 3),
    )

    @Test
    fun snapshot() = assertRoundTrip(Snapshot.serializer(), snapshot)

    @Test
    fun snapshotWithoutOptionalFields() = assertRoundTrip(
        Snapshot.serializer(),
        snapshot.copy(url = null, screenshot = null, source = SurfaceKind.ACCESSIBILITY, packageName = "com.android.chrome"),
    )

    @Test
    fun policyDecisions() {
        val decisions = listOf(
            PolicyDecision.Allow(listOf("read only")),
            PolicyDecision.Confirm(listOf("irreversible"), ConfirmPrompt("tap", "Invia", "example.org")),
            PolicyDecision.Deny(listOf("password field")),
        )
        decisions.forEach { assertRoundTrip(PolicyDecision.serializer(), it) }
    }

    @Test
    fun auditEntry() = assertRoundTrip(
        AuditEntry.serializer(),
        AuditEntry(
            sessionId = SessionId("sess-1"),
            stepId = StepId("step-4"),
            at = at,
            fromState = AgentState.EXECUTING,
            toState = AgentState.VERIFYING,
            event = "Executed",
            toolCall = call,
            decision = PolicyDecision.Allow(emptyList()),
            result = ToolResult.ok("toolu_01", "ok", 10),
            snapshotHash = "abc123",
            undo = UndoHint.NavigateBack,
        ),
    )

    @Test
    fun valueClassesEncodeAsPlainStrings() {
        assertEquals("\"e31\"", json.encodeToString(ElementRef.serializer(), ElementRef("e31")))
        assertEquals(JsonPrimitive("e31"), call.input["ref"])
    }
}
