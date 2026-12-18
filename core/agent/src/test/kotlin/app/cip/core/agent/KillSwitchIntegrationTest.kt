package app.cip.core.agent

import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import app.cip.core.policy.AtomicKillSwitch
import app.cip.core.policy.KillSource
import app.cip.core.tools.ToolExecutor
import app.cip.core.tools.errorCode
import app.cip.core.tools.specs.DefaultTools
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import app.cip.core.model.SnapshotId
import app.cip.core.model.Snapshot
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** WP4: il KillSwitch reale pilota l'esecutore reale; dopo `engage` nessuna azione raggiunge la superficie. */
class KillSwitchIntegrationTest {
    private class RecordingSurface(private val page: Snapshot) : Surface {
        override val kind = SurfaceKind.WEBVIEW
        override val capabilities = SurfaceCapabilities(dom = true, openUrl = true, coordinates = true)
        val actions = mutableListOf<SurfaceAction>()
        override suspend fun observe(options: ObserveOptions) = page
        override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult { actions += action; return ActResult.Ok() }
    }

    private fun tap(id: String) = ToolCall(id, "tap", buildJsonObject { put("snapshot_id", "s1"); put("ref", "e1") })

    @Test fun noActionReachesTheSurfaceAfterEngage() = runBlocking {
        val page = snapshot("s1", "https://example.org/", Triple("e1", "Ok", null))
        val surface = RecordingSurface(page)
        val kill = AtomicKillSwitch()
        val executor = ToolExecutor(DefaultTools.registry(), kill.engaged)

        assertFalse(executor.execute(tap("c1"), surface, page) { surface.observe(it) }.isError)
        assertEquals(1, surface.actions.size)

        kill.engage(KillSource.NOTIFICATION)
        val r = executor.execute(tap("c2"), surface, page) { surface.observe(it) }
        assertEquals("cancelled", r.errorCode)
        assertEquals(1, surface.actions.size)

        kill.reset()
        assertTrue(!executor.execute(tap("c3"), surface, page) { surface.observe(it) }.isError)
        assertEquals(2, surface.actions.size)
    }
}
