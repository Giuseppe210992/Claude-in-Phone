package app.cip.surface.webview

import app.cip.core.model.Direction
import app.cip.core.model.ElementRef
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.core.policy.PolicyConfig
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceError
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.Instant
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class WebViewSurfaceTest {

    private class FakePage : WebPage {
        override var epoch = 0
        override var url: String? = "https://example.org/"
        val scripts = mutableListOf<String>()
        val loaded = mutableListOf<String>()
        var canGoBack = true
        var nextSnapshot: String? = SNAPSHOT
        var nextAct: String? = """{"ok":true}"""
        var bumpEpochOnAct = false
        var bumpEpochOnSnapshot = false

        override suspend fun evaluate(script: String): String? {
            scripts += script
            val isSnapshot = script.startsWith("(/*SNAPSHOT*/")
            if (isSnapshot) { if (bumpEpochOnSnapshot) epoch++; return nextSnapshot?.let(::quote) }
            if (bumpEpochOnAct) epoch++
            return nextAct?.let(::quote)
        }

        override suspend fun awaitLoaded(timeoutMs: Long) = Unit
        override suspend fun load(url: String) { loaded += url; epoch++ }
        override suspend fun goBack(): Boolean { if (canGoBack) epoch++; return canGoBack }
        override suspend fun capture(): PageCapture? = PageCapture(1080, 1920, "UE5H")

        private fun quote(s: String) = Json.encodeToString(JsonPrimitive.serializer(), JsonPrimitive(s))
    }

    /** Corpo sospeso che ritorna sempre Unit: JUnit 5 ignora i test con tipo di ritorno diverso da void. */
    private fun test(block: suspend () -> Unit) = runBlocking { block() }

    private val page = FakePage()
    private val surface = WebViewSurface(
        page = page,
        guard = NavigationGuard { PolicyConfig(denyHosts = setOf("bank.example")) },
        scripts = { name -> if (name == ScriptSource.SNAPSHOT) "/*SNAPSHOT*/function(a){}" else "/*ACTIONS*/function(a){}" },
        now = { Instant.fromEpochSeconds(1_700_000_000) },
    )

    private suspend fun observe(opts: ObserveOptions = ObserveOptions()) = surface.observe(opts)

    @Test fun observeReturnsSnapshotWithFreshIdsAndMetadata() = test {
        val a = observe()
        val b = observe()
        assertEquals(SurfaceKind.WEBVIEW, a.source)
        assertEquals("https://e.test/", a.url)
        assertNotEquals(a.id, b.id)
        assertEquals(listOf("e1", "e2"), a.root.children.map { it.ref.value })
        assertNull(a.screenshot)
        assertEquals(Instant.fromEpochSeconds(1_700_000_000), a.takenAt)
    }

    @Test fun truncatedFlagIsPropagated() = test {
        page.nextSnapshot = SNAPSHOT.replace("\"truncated\":false", "\"truncated\":true")
        assertTrue(observe().truncated)
    }

    @Test fun screenshotOnlyWhenRequested() = test {
        val s = observe(ObserveOptions(includeScreenshot = true))
        assertEquals("image/png", s.screenshot?.mimeType)
        assertEquals(1080, s.screenshot?.width)
    }

    @Test fun observeFailsLoudlyWhenScriptCannotRun() = test {
        page.nextSnapshot = null
        assertFailsWith<ObserveFailedException> { observe() }
    }

    @Test fun observeFailsIfDocumentChangedWhileReading() = test {
        page.bumpEpochOnSnapshot = true
        assertFailsWith<ObserveFailedException> { observe() }
    }

    @Test fun actWithOldSnapshotIsStaleAndNeverTouchesThePage() = test {
        val first = observe()
        observe()
        val before = page.scripts.size
        val r = surface.act(SurfaceAction.TapRef(ElementRef("e1")), first.id)
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), r)
        assertEquals(before, page.scripts.size)
    }

    @Test fun actBeforeAnyObserveIsStale() = test {
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), SnapshotId("s1")))
    }

    @Test fun actAfterNewDocumentIsStale() = test {
        val s = observe()
        page.epoch++ // l'utente o la pagina hanno navigato
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
    }

    @Test fun tapGoesToActionsScriptWithSnapshotIdAndRef() = test {
        val s = observe()
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        val call = page.scripts.last()
        assertTrue(call.startsWith("(/*ACTIONS*/"))
        val args = literalArgs(call)
        assertEquals("tap", args.str("op"))
        assertEquals("e1", args.str("ref"))
        assertEquals(s.id.value, args.str("snapshotId"))
    }

    @Test fun setTextPassesTextAsDataAndFlags() = test {
        val s = observe()
        val text = "'); alert(1); ('"
        surface.act(SurfaceAction.SetText(ElementRef("e2"), text, clear = true, submit = true), s.id)
        val args = literalArgs(page.scripts.last())
        assertEquals("setText", args.str("op"))
        assertEquals(text, args.str("text"))
        assertEquals("true", args.str("submit"))
    }

    @Test fun scrollMapsDirectionAndAmount() = test {
        val s = observe()
        surface.act(SurfaceAction.Scroll(Direction.DOWN, 0.5f, null), s.id)
        val args = literalArgs(page.scripts.last())
        assertEquals("scroll", args.str("op"))
        assertEquals("down", args.str("direction"))
    }

    @Test fun pageReportsStaleOrMissingRef() = test {
        val s = observe()
        page.nextAct = """{"ok":false,"error":"stale"}"""
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        page.nextAct = """{"ok":false,"error":"ref_not_found","ref":"e1"}"""
        assertEquals(ActResult.Failed(SurfaceError.RefNotFound(ElementRef("e1"))), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        page.nextAct = """{"ok":false,"error":"il campo è disabilitato"}"""
        assertIs<SurfaceError.Unsupported>((surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id) as ActResult.Failed).error)
    }

    @Test fun scriptFailureWithoutNavigationIsServiceDisconnectedButNavigationMeansStale() = test {
        val s = observe()
        page.nextAct = null
        assertEquals(ActResult.Failed(SurfaceError.ServiceDisconnected), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        page.bumpEpochOnAct = true
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
    }

    @Test fun tapThatNavigatesInvalidatesTheSnapshot() = test {
        val s = observe()
        page.bumpEpochOnAct = true
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
    }

    @Test fun navigateToDeniedHostIsRefusedAndNeverLoaded() = test {
        val s = observe()
        val r = surface.act(SurfaceAction.Navigate("https://www.bank.example/login"), s.id)
        assertIs<ActResult.Failed>(r)
        assertTrue(page.loaded.isEmpty())
        // lo snapshot corrente resta valido: non è successo nulla
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
    }

    @Test fun navigateToJavascriptSchemeIsRefused() = test {
        val r = surface.act(SurfaceAction.Navigate("javascript:alert(1)"), SnapshotId("s1"))
        assertIs<ActResult.Failed>(r)
        assertTrue(page.loaded.isEmpty())
    }

    @Test fun allowedNavigationLoadsAndInvalidates() = test {
        val s = observe()
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.Navigate("https://example.org/next"), s.id))
        assertEquals(listOf("https://example.org/next"), page.loaded)
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
    }

    @Test fun backWorksAndInvalidates() = test {
        val s = observe()
        assertEquals(ActResult.Ok(), surface.act(SurfaceAction.Back, s.id))
        assertEquals(ActResult.Failed(SurfaceError.StaleSnapshot), surface.act(SurfaceAction.TapRef(ElementRef("e1")), s.id))
        page.canGoBack = false
        assertIs<ActResult.Failed>(surface.act(SurfaceAction.Back, s.id))
    }

    @Test fun injectedScriptsAreOnlyTheAssets() = test {
        val s = observe()
        surface.act(SurfaceAction.SetText(ElementRef("e2"), "x", true, false), s.id)
        assertTrue(page.scripts.all { it.startsWith("(/*SNAPSHOT*/function(a){})(") || it.startsWith("(/*ACTIONS*/function(a){})(") })
        assertFalse(page.scripts.any { "alert" in it })
    }

    private fun literalArgs(script: String): JsonObject {
        val open = script.indexOf("})(") + 3
        return Json.parseToJsonElement(script.substring(open, script.length - 1)) as JsonObject
    }

    private fun JsonObject.str(key: String) = (this[key] as JsonPrimitive).content

    private companion object {
        const val SNAPSHOT = """{"v":1,"url":"https://e.test/","truncated":false,"root":{"r":"e0","role":"document","l":"T","b":[0,0,1080,1920],"f":[],"c":[
            {"r":"e1","role":"button","l":"Ok","b":[0,0,10,10],"f":["CLICKABLE"],"c":[]},
            {"r":"e2","role":"textbox","l":"Q","b":[0,20,10,30],"f":["EDITABLE"],"c":[]}]}}"""
    }
}
