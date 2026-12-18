package app.cip.surface.accessibility

import kotlin.test.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SessionGateAndChordTest {
    @Test fun gateNeedsConsentAndSession() {
        val c = FakeConsent(false)
        val g = SessionGate(c)
        assertFalse(g.allowed); assertFalse(g.begin()); assertFalse(g.allowed)
        c.granted = true
        assertFalse(g.allowed)
        assertTrue(g.begin()); assertTrue(g.allowed)
        g.end(); assertFalse(g.allowed)
    }

    private val up = VolumeChordDetector.VOLUME_UP
    private val down = VolumeChordDetector.VOLUME_DOWN

    @Test fun chordWhenBothPressedTogether() {
        val d = VolumeChordDetector()
        assertFalse(d.onKey(down, true, 1000))
        assertTrue(d.onKey(up, true, 1200))
    }

    @Test fun noChordForSingleKeyOrSlowSequenceOrAfterRelease() {
        val d = VolumeChordDetector(windowMs = 600)
        assertFalse(d.onKey(down, true, 0))
        assertFalse(d.onKey(down, false, 100))
        assertFalse(d.onKey(up, true, 200)) // il giù è stato rilasciato
        assertFalse(d.onKey(down, true, 5000))
        assertFalse(d.onKey(up, false, 5100))
        assertFalse(d.onKey(66, true, 5200))
    }

    @Test fun repeatedDownWhileHoldingUpTriggers() {
        val d = VolumeChordDetector()
        assertFalse(d.onKey(up, true, 0))
        assertTrue(d.onKey(down, true, 300))
    }
}
