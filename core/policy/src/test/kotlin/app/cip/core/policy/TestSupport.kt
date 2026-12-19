package app.cip.core.policy

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.MaskedImage
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import kotlinx.datetime.Instant
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject

val T0: Instant = Instant.parse("2026-12-18T10:00:00Z")

fun node(ref: String, role: String = "button", label: String? = null, value: String? = null,
         bounds: Rect = Rect(0, 0, 10, 10), flags: Set<NodeFlag> = emptySet(), children: List<ElementNode> = emptyList()) =
    ElementNode(ElementRef(ref), role, label, value, bounds, flags, children)

fun snap(vararg children: ElementNode, url: String? = "https://example.org/", pkg: String? = null,
         screenshot: MaskedImage? = null, truncated: Boolean = false) = Snapshot(
    id = SnapshotId("s1"), source = SurfaceKind.WEBVIEW, url = url, packageName = pkg,
    root = node("e0", "other", bounds = Rect(0, 0, 1000, 1000), children = children.toList()),
    screenshot = screenshot, takenAt = T0, truncated = truncated,
)

fun call(name: String, vararg args: Pair<String, Any>) = ToolCall("c1", name, buildJsonObject {
    args.forEach { (k, v) -> put(k, when (v) { is Boolean -> JsonPrimitive(v); is Number -> JsonPrimitive(v); else -> JsonPrimitive(v.toString()) }) }
})

fun request(call: ToolCall, snapshot: Snapshot, target: ElementNode? = null, risk: RiskLevel = RiskLevel.INPUT) =
    PolicyRequest(call, target, snapshot, risk)

val IMG = MaskedImage(10, 10, "image/png", "AAAA")
