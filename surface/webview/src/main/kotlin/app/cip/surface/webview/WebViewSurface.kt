package app.cip.surface.webview

import app.cip.core.model.MaskedImage
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import app.cip.surface.api.SurfaceError
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.datetime.Instant
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** L'osservazione non è riuscita (pagina in navigazione, script non eseguibile): il runtime la trasforma in errore. */
class ObserveFailedException(message: String) : app.cip.surface.api.SurfaceFailureException(message)

/**
 * Superficie "browser interno": legge il DOM reale della WebView ed esegue azioni su ref stabili.
 *
 * - Ogni `observe` produce uno snapshot con id nuovo; `act` con un id diverso dall'ultimo, o dopo una nuova
 *   navigazione, fallisce con [SurfaceError.StaleSnapshot] senza toccare la pagina.
 * - Ogni navigazione passa da [NavigationGuard]; un indirizzo vietato non viene mai caricato.
 */
class WebViewSurface(
    private val page: WebPage,
    private val guard: NavigationGuard,
    scripts: ScriptSource,
    private val now: () -> Instant,
    /** Densità (px per CSS px) se nota alla piattaforma; altrimenti la ricava lo script. */
    private val density: () -> Double? = { null },
    private val loadTimeoutMs: Long = 5_000,
) : Surface {

    override val kind: SurfaceKind = SurfaceKind.WEBVIEW
    override val capabilities = SurfaceCapabilities(dom = true, screenshot = true, openUrl = true, coordinates = true)

    private val bridge = DomBridge(scripts)
    private val lock = Mutex()
    private var counter = 0
    private var latest: SnapshotId? = null
    private var latestEpoch = -1

    override suspend fun observe(options: ObserveOptions): Snapshot = lock.withLock {
        page.awaitLoaded(loadTimeoutMs)
        val id = SnapshotId("s${++counter}")
        val epoch = page.epoch
        val dom = bridge.snapshot(page, id.value, options.maxNodes, density())
            ?: throw ObserveFailedException("impossibile leggere la pagina")
        // Se la pagina ha cambiato documento durante la lettura, lo snapshot è già vecchio: meglio fallire che mentire.
        if (page.epoch != epoch) throw ObserveFailedException("la pagina è cambiata durante la lettura")
        latest = id
        latestEpoch = epoch
        Snapshot(
            id = id,
            source = SurfaceKind.WEBVIEW,
            url = dom.url ?: page.url,
            root = dom.root,
            screenshot = if (options.includeScreenshot) page.capture()?.let { MaskedImage(it.width, it.height, "image/png", it.pngBase64) } else null,
            takenAt = now(),
            truncated = dom.truncated,
        )
    }

    override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult = lock.withLock {
        when (action) {
            // Navigazione e "indietro" non dipendono da un ref: restano consentite anche con snapshot superato,
            // ma invalidano quello corrente.
            is SurfaceAction.Navigate -> navigate(action.url)
            SurfaceAction.Back -> {
                invalidate()
                if (page.goBack()) ActResult.Ok() else ActResult.Failed(SurfaceError.Unsupported("back: nessuna pagina precedente"))
            }
            else -> if (!isCurrent(snapshotId)) ActResult.Failed(SurfaceError.StaleSnapshot) else domAct(action, snapshotId)
        }
    }

    private fun isCurrent(id: SnapshotId) = latest == id && latestEpoch == page.epoch

    private fun invalidate() {
        latest = null
    }

    private suspend fun navigate(url: String): ActResult {
        when (val verdict = guard.check(url)) {
            is NavigationGuard.Verdict.Blocked -> return ActResult.Failed(SurfaceError.Unsupported("navigate: ${verdict.reason}"))
            NavigationGuard.Verdict.Allowed -> Unit
        }
        invalidate()
        page.load(url)
        return ActResult.Ok()
    }

    private suspend fun domAct(action: SurfaceAction, snapshotId: SnapshotId): ActResult {
        val (op, params) = when (action) {
            is SurfaceAction.TapRef -> "tap" to buildJsonObject { put("ref", action.ref.value) }
            is SurfaceAction.TapPoint -> "tapPoint" to buildJsonObject { put("x", action.x); put("y", action.y) }
            is SurfaceAction.SetText -> "setText" to buildJsonObject {
                put("ref", action.ref.value)
                put("text", action.text)
                put("clear", action.clear)
                put("submit", action.submit)
            }
            is SurfaceAction.Scroll -> "scroll" to buildJsonObject {
                put("direction", action.direction.name.lowercase())
                put("amount", action.amount)
                action.ref?.let { put("ref", it.value) }
            }
            is SurfaceAction.Navigate, SurfaceAction.Back -> error("gestite in act()")
        }
        val epoch = page.epoch
        val result = bridge.act(page, snapshotId.value, op, params)
            ?: return ActResult.Failed(if (page.epoch != epoch) SurfaceError.StaleSnapshot else SurfaceError.ServiceDisconnected)
        // Un tap può navigare: l'esito vale, ma lo snapshot è comunque da rifare.
        if (page.epoch != epoch) invalidate()
        return when (result) {
            is DomActResult.Ok -> ActResult.Ok(result.detail)
            DomActResult.Stale -> ActResult.Failed(SurfaceError.StaleSnapshot)
            is DomActResult.RefNotFound -> ActResult.Failed(SurfaceError.RefNotFound(app.cip.core.model.ElementRef(result.ref)))
            is DomActResult.Rejected -> ActResult.Failed(SurfaceError.Unsupported("${action::class.simpleName}: ${result.reason}"))
        }
    }

}
