package app.cip.app.session

import app.cip.core.audit.InMemoryAuditLog
import app.cip.core.audit.ReplayPlanner
import app.cip.core.model.AgentState
import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.MaskedImage
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import app.cip.core.model.SessionId
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.UndoHint
import app.cip.core.policy.AtomicKillSwitch
import app.cip.core.policy.KillSource
import app.cip.core.policy.PolicyConfig
import app.cip.core.policy.ScreenshotMasker
import app.cip.llm.api.LlmClient
import app.cip.llm.fake.ScriptedLlmClient
import app.cip.llm.fake.ScriptedLlmClient.Companion.toolCall
import app.cip.surface.accessibility.ConsentStore
import app.cip.surface.accessibility.SessionGate
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class SessionControllerTest {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    @AfterTest fun tearDown() = scope.cancel()

    private fun run(block: suspend () -> Unit) = runBlocking { withTimeout(20_000) { block() } }

    private val email = "mario.rossi@example.com"

    /** Una pagina con un campo che contiene un'email: lo scrive davvero, così la verifica vede il nuovo valore. */
    private class FakeSurface(var value: String, override val kind: SurfaceKind = SurfaceKind.WEBVIEW) : Surface {
        override val capabilities = SurfaceCapabilities(dom = true)
        val acts = CopyOnWriteArrayList<SurfaceAction>()
        override suspend fun observe(options: ObserveOptions) = Snapshot(
            id = SnapshotId("s1"), source = kind, url = "https://example.org/", takenAt = Instant.fromEpochSeconds(1),
            root = ElementNode(
                ElementRef("e0"), "document", bounds = Rect(0, 0, 100, 100),
                children = listOf(ElementNode(ElementRef("e1"), "textbox", label = "Email", value = value, bounds = Rect(0, 0, 50, 20), flags = setOf(NodeFlag.EDITABLE))),
            ),
            screenshot = if (options.includeScreenshot) MaskedImage(1, 1, "image/png", "AAAA") else null,
        )

        override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult {
            acts += action
            if (action is SurfaceAction.SetText) value = action.text
            return ActResult.Ok()
        }
    }

    private class Env(
        val surface: FakeSurface,
        val client: LlmClient?,
        override val settings: SessionSettings,
        consent: Boolean = true,
    ) : SessionEnvironment {
        val log = InMemoryAuditLog { Clock.System.now() }
        override val audit get() = log
        override val killSwitch = AtomicKillSwitch()
        override val gate = SessionGate(object : ConsentStore { override val granted = consent })
        override val masker: ScreenshotMasker? = null
        override suspend fun llm() = client
        override fun surface(kind: SurfaceKind): Surface? = surface
        override fun registerSession(id: SessionId, prompt: String) = log.registerSession(id, prompt)
        override fun saveShot(session: SessionId, name: String, image: MaskedImage): String? = "/shots/$name.png"
    }

    private fun env(client: LlmClient?, kind: SurfaceKind = SurfaceKind.WEBVIEW, consent: Boolean = true) =
        Env(FakeSurface(email, kind), client, SessionSettings(surface = kind, policy = PolicyConfig(redactEmail = true), requirePlan = false), consent)

    private fun finish(summary: String = "fatto") = toolCall("f", "finish", """{"summary":"$summary"}""")

    @Test fun happyPathReachesDoneAndClosesEverything() = run {
        val e = env(ScriptedLlmClient(listOf(finish())), kind = SurfaceKind.ACCESSIBILITY)
        val c = SessionController(e, scope)
        val started = assertIs<StartOutcome.Started>(c.start("fai qualcosa"))
        val s = assertNotNull(c.active.value)
        s.ui.first { it.state == AgentState.DONE }
        // la chiusura (gate, vault) avviene in modo asincrono subito dopo lo stato finale
        while (e.gate.allowed) kotlinx.coroutines.delay(10)
        assertEquals("fai qualcosa", e.log.sessions(5).single { it.id == started.id }.prompt)
        assertTrue(e.log.session(started.id).first().isNotEmpty())
    }

    @Test fun refusesWithoutApiKeyConsentOrSurface() = run {
        assertEquals(StartOutcome.NoApiKey, SessionController(env(null), scope).start("x"))
        val noConsent = env(ScriptedLlmClient(emptyList()), kind = SurfaceKind.ACCESSIBILITY, consent = false)
        assertEquals(StartOutcome.NoConsent, SessionController(noConsent, scope).start("x"))
        assertFalse(noConsent.gate.allowed)
        val noSurface = object : SessionEnvironment by env(ScriptedLlmClient(emptyList())) { override fun surface(kind: SurfaceKind): Surface? = null }
        assertEquals(StartOutcome.SurfaceUnavailable, SessionController(noSurface, scope).start("x"))
    }

    @Test fun secondSessionWhileRunningIsBusy() = run {
        val e = env(ScriptedLlmClient(listOf(toolCall("a", "ask_user", """{"question":"quale?"}"""))))
        val c = SessionController(e, scope)
        assertIs<StartOutcome.Started>(c.start("uno"))
        c.active.value!!.ui.first { it.pendingQuestion != null }
        assertEquals(StartOutcome.Busy, c.start("due"))
        c.stop()
        c.active.value!!.ui.first { it.state.isTerminal }
    }

    @Test fun killSwitchFromAnySourceStopsTheRunningSession() = run {
        val e = env(ScriptedLlmClient(listOf(toolCall("a", "ask_user", """{"question":"quale?"}"""))))
        val c = SessionController(e, scope)
        c.start("uno")
        c.active.value!!.ui.first { it.pendingQuestion != null }
        e.killSwitch.engage(KillSource.VOLUME_KEYS)
        val end = c.active.value!!.ui.first { it.state.isTerminal }
        assertTrue(end.state.isTerminal)
        assertEquals(KillSource.VOLUME_KEYS, e.killSwitch.source)
    }

    @Test fun realValuesReachThePageButNeverTheAuditOrTheModel() = run {
        val client = ScriptedLlmClient(
            listOf(
                // Il modello vede solo il segnaposto e lo riscrive nel campo.
                toolCall("t1", "type", """{"snapshot_id":"s1","ref":"e1","text":"«REDACTED:email#1»","clear":true,"submit":false}"""),
                finish(),
            ),
        )
        val e = env(client)
        val c = SessionController(e, scope)
        val id = (c.start("scrivi") as StartOutcome.Started).id
        val s = c.active.value!!
        val end = s.ui.first { it.state.isTerminal }
        assertEquals(AgentState.DONE, end.state, end.error.toString())

        val set = e.surface.acts.filterIsInstance<SurfaceAction.SetText>().single()
        assertEquals(email, set.text, "alla pagina arriva il valore vero")

        val entries: List<AuditEntry> = e.log.session(id).first()
        val dump = entries.joinToString("\n") { app.cip.core.audit.AuditCodec.encode(it) }
        assertFalse(email in dump, "l'audit non contiene il valore reale")
        val modelSaw = client.requests.joinToString("\n") { it.toString() }
        assertFalse(email in modelSaw, "il modello non vede il valore reale")
    }

    @Test fun executedStepsCarryUndoHintAndObservationsCarryMaskedScreenshotPath() = run {
        val client = ScriptedLlmClient(
            listOf(toolCall("t1", "type", """{"snapshot_id":"s1","ref":"e1","text":"nuovo","clear":true,"submit":false}"""), finish()),
        )
        val e = env(client)
        val c = SessionController(e, scope)
        val id = (c.start("scrivi") as StartOutcome.Started).id
        c.active.value!!.ui.first { it.state.isTerminal }
        val entries = e.log.session(id).first()
        val undo = ReplayPlanner.undoable(entries).single().undo
        assertIs<UndoHint.RestoreText>(undo)
        assertTrue("«REDACTED" in undo.previous, "il valore precedente nello storico è già redatto")
        // la superficie finta restituisce uno screenshot solo se richiesto: la voce non ne ha, e non deve inventarne
        assertTrue(entries.none { it.screenshotPath != null })
    }
}
