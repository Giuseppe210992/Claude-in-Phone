package app.cip.surface.accessibility

import app.cip.core.model.Direction
import app.cip.core.model.ElementRef
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceError
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AccessibilitySurfaceTest {
    private fun test(block: suspend () -> Unit) = runBlocking { block() }

    private val link = FakeNode(text = "Vai", clickable = true, bounds = app.cip.core.model.Rect(10, 10, 110, 50))
    private val field = FakeNode(className = "android.widget.EditText", editable = true, text = "a", bounds = app.cip.core.model.Rect(0, 100, 100, 140))
    private val pw = FakeNode(className = "android.widget.EditText", editable = true, password = true, bounds = app.cip.core.model.Rect(0, 200, 100, 240))
    private val backend = FakeBackend(FakeNode(children = listOf(link, field, pw)))
    private val consent = FakeConsent(true)
    private val gate = SessionGate(consent)
    private val surface = AccessibilitySurface({ backend }, gate, { Instant.fromEpochSeconds(1) })

    private fun start() = gate.begin()

    @Test fun observeReturnsNodesWithRefsAndPackage() = test {
        start()
        val s = surface.observe(ObserveOptions())
        assertEquals(SurfaceKind.ACCESSIBILITY, s.source)
        assertEquals("com.android.chrome", s.packageName)
        assertEquals(3, s.root.children.size)
        assertEquals("Vai", s.root.children[0].label)
    }

    @Test fun nothingWorksWithoutConsentOrOutsideASession() = test {
        consent.granted = false
        assertTrue(!gate.begin())
        assertFailsWith<ObserveFailedException> { surface.observe(ObserveOptions()) }
        consent.granted = true
        assertFailsWith<ObserveFailedException> { surface.observe(ObserveOptions()) } // consenso c'è ma la sessione non è partita
        start()
        surface.observe(ObserveOptions())
        gate.end()
        assertFailsWith<ObserveFailedException> { surface.observe(ObserveOptions()) }
        assertEquals(ActResult.Failed(SurfaceError.ServiceDisconnected), surface.act(SurfaceAction.Back, SnapshotId("s1")))
    }

    @Test fun tapRefClicksTheRightNode() = test {
        start()
        val s = surface.observe(ObserveOptions())
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.TapRef(s.root.children[0].ref), s.id))
        assertEquals(listOf("click:Vai"), backend.log)
    }

    @Test fun tapFallsBackToGestureAtCenterWhenClickRefused() = test {
        start()
        backend.clickOk = false
        val s = surface.observe(ObserveOptions())
        surface.act(SurfaceAction.TapRef(s.root.children[0].ref), s.id)
        assertEquals("tap:60,30", backend.log.last())
    }

    @Test fun setTextOnPasswordIsUnsupportedAndNeverReachesTheBackend() = test {
        start()
        val s = surface.observe(ObserveOptions())
        val r = surface.act(SurfaceAction.SetText(s.root.children[2].ref, "x", true, false), s.id)
        assertIs<SurfaceError.Unsupported>((r as ActResult.Failed).error)
        assertTrue(backend.log.isEmpty())
    }

    @Test fun setTextOnEditableUsesBackendAndAppendsWhenNotClearing() = test {
        start()
        val s = surface.observe(ObserveOptions())
        surface.act(SurfaceAction.SetText(s.root.children[1].ref, "b", clear = false, submit = false), s.id)
        assertEquals("setText:ab", backend.log.last())
    }

    @Test fun setTextOnNonEditableIsUnsupported() = test {
        start()
        val s = surface.observe(ObserveOptions())
        assertIs<ActResult.Failed>(surface.act(SurfaceAction.SetText(s.root.children[0].ref, "x", true, false), s.id))
    }

    @Test fun staleAfterNewObserveAfterActionAndAfterPackageChange() = test {
        start()
        val a = surface.observe(ObserveOptions())
        surface.observe(ObserveOptions())
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), a.id))
        val b = surface.observe(ObserveOptions())
        surface.act(SurfaceAction.TapRef(ElementRef("e1")), b.id)
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), b.id))
        val c = surface.observe(ObserveOptions())
        backend.pkg = "com.other"
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), c.id))
    }

    @Test fun unknownRef() = test {
        start()
        val s = surface.observe(ObserveOptions())
        assertEquals(ActResult.Failed(SurfaceError.RefNotFound(ElementRef("e99"))), surface.act(SurfaceAction.TapRef(ElementRef("e99")), s.id))
    }

    @Test fun secureWindowHasNoScreenshotNoTreeAndRefusesActions() = test {
        start()
        backend.screen = ScreenResult.Secure
        val s = surface.observe(ObserveOptions(includeScreenshot = true))
        assertNull(s.screenshot)
        assertTrue(s.root.children.isEmpty())
        assertEquals(ActResult.Failed(SurfaceError.SecureWindow), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        // Cambiando app la protezione cade.
        backend.pkg = "com.other"; backend.screen = ScreenResult.Unavailable
        assertTrue(surface.observe(ObserveOptions()).root.children.isNotEmpty())
    }

    @Test fun screenshotReturnedWhenAvailable() = test {
        start()
        backend.screen = ScreenResult.Image(10, 20, "UE5H")
        assertNotNull(surface.observe(ObserveOptions(includeScreenshot = true)).screenshot)
    }

    @Test fun serviceDisconnectedMidSession() = test {
        start()
        val s = surface.observe(ObserveOptions())
        backend.connected = false
        assertEquals(ActResult.Failed(SurfaceError.ServiceDisconnected), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        assertFailsWith<ObserveFailedException> { surface.observe(ObserveOptions()) }
    }

    @Test fun navigateUnsupportedScrollAndBackWork() = test {
        start()
        val s = surface.observe(ObserveOptions())
        assertIs<ActResult.Failed>(surface.act(SurfaceAction.Navigate("https://x.org"), s.id))
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.Scroll(Direction.DOWN, 0.5f, null), s.id))
        assertEquals("swipe:DOWN", backend.log.last())
        val s2 = surface.observe(ObserveOptions())
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.Back, s2.id))
        assertEquals("back", backend.log.last())
    }
}
