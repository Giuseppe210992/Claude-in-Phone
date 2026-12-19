package app.cip.surface.accessibility

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.MaskedImage
import app.cip.core.model.NodeFlag
import app.cip.core.model.Snapshot
import app.cip.core.model.SnapshotId
import app.cip.core.model.SurfaceKind
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction
import app.cip.surface.api.SurfaceCapabilities
import app.cip.surface.api.SurfaceError
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.datetime.Instant

/** L'osservazione non è riuscita (servizio spento, fuori sessione, nessuna finestra): il runtime la porta in ERROR. */
class ObserveFailedException(message: String) : app.cip.surface.api.SurfaceFailureException(message)

/**
 * Superficie sull'albero di accessibilità: controlla Chrome e qualunque altra app, senza DOM.
 * Difese: fuori sessione/senza consenso non fa nulla; password non scrivibile; finestre protette non lette né toccate.
 */
class AccessibilitySurface(
    private val backend: () -> AccessibilityBackend?,
    private val gate: SessionGate,
    private val now: () -> Instant,
) : Surface {

    override val kind: SurfaceKind = SurfaceKind.ACCESSIBILITY
    override val capabilities = SurfaceCapabilities(dom = false, screenshot = true, openUrl = false, coordinates = true)

    private val lock = Mutex()
    private var counter = 0
    private var latest: SnapshotId? = null
    private var latestPackage: String? = null
    private var nodes: Map<ElementRef, AxNode> = emptyMap()
    private var secure = false
    private var securePackage: String? = null

    private fun ready(): AccessibilityBackend {
        if (!gate.allowed) throw ObserveFailedException("accessibilità non autorizzata: serve il consenso e una sessione avviata dall'utente")
        val b = backend()
        if (b == null || !b.connected) throw ObserveFailedException("servizio di accessibilità non attivo")
        return b
    }

    override suspend fun observe(options: ObserveOptions): Snapshot = lock.withLock {
        val b = ready()
        // Lo screenshot va tentato PRIMA dell'albero: è l'unico modo di sapere che la finestra è protetta.
        val shot = if (options.includeScreenshot) b.screenshot() else null
        // Subito dopo un cambio di app il sistema può non avere ancora una finestra attiva: si riprova per ~3 s.
        var window = b.window()
        var tries = 0
        while (window == null && tries++ < 6) { delay(500); window = b.window() }
        window ?: throw ObserveFailedException("nessuna finestra attiva: passa all'app da controllare e riprova")
        if (shot is ScreenResult.Secure) { secure = true; securePackage = window.packageName }
        else if (securePackage != window.packageName) { secure = false; securePackage = null }

        val id = SnapshotId("s${++counter}")
        val tree = if (secure) SerializedTree(emptyRoot(window), emptyMap(), false)
        else NodeTreeSerializer.serialize(window, options.maxNodes)
        latest = id
        latestPackage = window.packageName
        nodes = tree.nodes
        Snapshot(
            id = id,
            source = SurfaceKind.ACCESSIBILITY,
            packageName = window.packageName,
            root = tree.root,
            screenshot = (shot as? ScreenResult.Image)?.let { MaskedImage(it.width, it.height, "image/png", it.pngBase64) },
            takenAt = now(),
            truncated = tree.truncated,
        )
    }

    /** Finestra protetta: solo la radice, senza figli né testo. */
    private fun emptyRoot(window: AxWindow) = ElementNode(
        ref = ElementRef("e0"), role = "document", label = window.packageName, bounds = window.root.bounds,
        flags = setOf(NodeFlag.SENSITIVE),
    )

    override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult = lock.withLock {
        if (!gate.allowed) return ActResult.Failed(SurfaceError.ServiceDisconnected)
        val b = backend()
        if (b == null || !b.connected) return ActResult.Failed(SurfaceError.ServiceDisconnected)
        when (action) {
            is SurfaceAction.Navigate -> return ActResult.Failed(SurfaceError.Unsupported("navigate: l'accessibilità non apre indirizzi, usa il browser interno"))
            SurfaceAction.Back -> { latest = null; return if (b.back()) ActResult.Ok() else ActResult.Failed(SurfaceError.Unsupported("back")) }
            else -> Unit
        }
        if (latest != snapshotId) return ActResult.Failed(SurfaceError.StaleSnapshot)
        val current = b.window() ?: return ActResult.Failed(SurfaceError.ServiceDisconnected)
        if (current.packageName != latestPackage) return ActResult.Failed(SurfaceError.StaleSnapshot)
        if (secure) return ActResult.Failed(SurfaceError.SecureWindow)

        val outcome = when (action) {
            is SurfaceAction.TapRef -> {
                val n = nodes[action.ref] ?: return ActResult.Failed(SurfaceError.RefNotFound(action.ref))
                val ok = if (n.clickable && b.click(n)) true else b.tap(n.bounds.centerX(), n.bounds.centerY())
                result(ok, "tap")
            }
            is SurfaceAction.TapPoint -> result(b.tap(action.x, action.y), "tap")
            is SurfaceAction.SetText -> {
                val n = nodes[action.ref] ?: return ActResult.Failed(SurfaceError.RefNotFound(action.ref))
                // Doppia difesa oltre la policy: mai scrivere in un campo password.
                if (n.password) return ActResult.Failed(SurfaceError.Unsupported("SetText: campo password"))
                if (!n.editable) return ActResult.Failed(SurfaceError.Unsupported("SetText: il campo non è modificabile"))
                val text = if (action.clear) action.text else (n.text.orEmpty() + action.text)
                result(b.setText(n, text), "set_text")
            }
            is SurfaceAction.Scroll -> {
                val ref = action.ref
                if (ref != null) {
                    val n = nodes[ref] ?: return ActResult.Failed(SurfaceError.RefNotFound(ref))
                    result(b.scroll(n, action.direction), "scroll")
                } else result(b.swipeScroll(action.direction, action.amount), "scroll")
            }
            is SurfaceAction.Navigate, SurfaceAction.Back -> error("gestite sopra")
        }
        // Qualunque azione riuscita cambia la schermata: lo snapshot non vale più, il modello deve ri-osservare.
        if (outcome is ActResult.Ok) latest = null
        return outcome
    }

    private fun result(ok: Boolean, what: String): ActResult =
        if (ok) ActResult.Ok() else ActResult.Failed(SurfaceError.Unsupported("$what: il sistema ha rifiutato l'azione"))

    private fun app.cip.core.model.Rect.centerX() = (left + right) / 2
    private fun app.cip.core.model.Rect.centerY() = (top + bottom) / 2
}
