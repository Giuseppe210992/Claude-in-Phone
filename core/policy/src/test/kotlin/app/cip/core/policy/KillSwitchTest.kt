package app.cip.core.policy

import kotlin.system.measureTimeMillis
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class KillSwitchTest {
    @Test fun engageIsImmediateAndIdempotent() {
        val k = AtomicKillSwitch()
        assertFalse(k.engaged.value)
        val ms = measureTimeMillis { k.engage(KillSource.OVERLAY) }
        assertTrue(k.engaged.value)
        assertTrue(ms < 50, "engage ha richiesto $ms ms")
        k.engage(KillSource.VOLUME_KEYS)
        assertEquals(KillSource.OVERLAY, k.source)
    }
    @Test fun resetClearsStateAndSource() {
        val k = AtomicKillSwitch().apply { engage(KillSource.UI) }
        k.reset()
        assertFalse(k.engaged.value)
        assertNull(k.source)
    }
    @Test fun concurrentEngageKeepsOneSource() {
        val k = AtomicKillSwitch()
        val ts = KillSource.entries.map { s -> Thread { k.engage(s) }.also { it.start() } }
        ts.forEach { it.join() }
        assertTrue(k.engaged.value)
        assertTrue(k.source != null)
    }
}
