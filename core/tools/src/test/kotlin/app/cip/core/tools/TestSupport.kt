package app.cip.core.tools

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import kotlinx.datetime.Instant
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject

val T0: Instant = Instant.parse("2026-12-18T10:00:00Z")

fun node(ref: String, role: String = "button", label: String? = null, value: String? = null,
         bounds: Rect = Rect(0, 0, 10, 10), flags: Set<NodeFlag> = emptySet(), children: List<ElementNode> = emptyList()) =
    ElementNode(ElementRef(ref), role, label, value, bounds, flags, children)

fun snap(id: String = "s1", kind: SurfaceKind = SurfaceKind.WEBVIEW, vararg children: ElementNode, truncated: Boolean = false) = Snapshot(
    id = SnapshotId(id), source = kind, url = "https://example.org/",
    root = node("e0", "other", bounds = Rect(0, 0, 1000, 1000), children = children.toList()),
    takenAt = T0, truncated = truncated,
)

fun input(vararg pairs: Pair<String, Any>): JsonObject = buildJsonObject {
    pairs.forEach { (k, v) ->
        put(k, when (v) {
            is String -> JsonPrimitive(v)
            is Boolean -> JsonPrimitive(v)
            is Number -> JsonPrimitive(v)
            else -> error("tipo non supportato")
        })
    }
}

fun toolCall(name: String, vararg pairs: Pair<String, Any>, id: String = "c1") = ToolCall(id, name, input(*pairs))

class FakeSurface(
    override val kind: SurfaceKind = SurfaceKind.WEBVIEW,
    override val capabilities: SurfaceCapabilities = SurfaceCapabilities(dom = true, openUrl = true, coordinates = true),
    var current: Snapshot = snap(),
    var next: ActResult = ActResult.Ok(),
) : Surface {
    val actions = mutableListOf<Pair<SurfaceAction, SnapshotId>>()
    var observed = 0
    override suspend fun observe(options: ObserveOptions): Snapshot { observed++; return current }
    override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult { actions += action to snapshotId; return next }
}
