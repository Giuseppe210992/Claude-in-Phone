package app.cip.core.tools.specs

import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolResult
import app.cip.core.tools.ToolContext
import app.cip.core.tools.ToolErrorCode
import app.cip.core.tools.toResult
import app.cip.core.tools.toolError
import app.cip.surface.api.ActResult
import app.cip.surface.api.SurfaceAction
import app.cip.core.model.SnapshotId

internal val ALL_SURFACES: Set<SurfaceKind> = SurfaceKind.entries.toSet()

internal const val SNAPSHOT_ID_DESC = "snapshot_id dell'ultima osservazione (da read_context)."

/** Esegue un'azione sulla superficie dopo aver controllato che lo snapshot sia ancora l'ultimo. */
internal suspend fun ToolContext.act(action: SurfaceAction, snapshotId: String, okMessage: String): ToolResult {
    if (snapshot.id.value != snapshotId) {
        return toolError(callId, ToolErrorCode.STALE_SNAPSHOT, "snapshot_id obsoleto: chiama read_context e riprova con l'ultimo snapshot_id.")
    }
    return when (val r = surface.act(action, SnapshotId(snapshotId))) {
        is ActResult.Ok -> ToolResult.ok(callId, okMessage, durationMs = 0)
        is ActResult.Failed -> r.error.toResult(callId)
    }
}
