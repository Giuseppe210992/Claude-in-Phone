package app.cip.surface.accessibility

import app.cip.core.model.Direction
import app.cip.core.model.Rect

/** Vista minima di un `AccessibilityNodeInfo`: tiene la logica della superficie lontana da Android e testabile sulla JVM. */
interface AxNode {
    val className: String?
    val text: String?
    val contentDescription: String?
    val hint: String?
    /** Coordinate di schermo in px. */
    val bounds: Rect
    val clickable: Boolean
    val editable: Boolean
    val scrollable: Boolean
    val focused: Boolean
    val password: Boolean
    val enabled: Boolean
    val visible: Boolean
    val heading: Boolean
    val checked: Boolean?
    val children: List<AxNode>
}

/** Finestra attiva: pacchetto e nodo radice. */
class AxWindow(val packageName: String?, val root: AxNode)

sealed interface ScreenResult {
    class Image(val width: Int, val height: Int, val pngBase64: String) : ScreenResult
    /** FLAG_SECURE: il sistema rifiuta lo screenshot. */
    data object Secure : ScreenResult
    /** API < 30, servizio senza permesso o errore: nessuno screenshot, nessuna conclusione sul contenuto. */
    data object Unavailable : ScreenResult
}

/** Ciò che il servizio di accessibilità sa fare. Implementazione Android: `ServiceBackend`. */
interface AccessibilityBackend {
    val connected: Boolean
    fun window(): AxWindow?
    fun click(node: AxNode): Boolean
    fun setText(node: AxNode, text: String): Boolean
    fun scroll(node: AxNode, direction: Direction): Boolean
    suspend fun tap(x: Int, y: Int): Boolean
    suspend fun swipeScroll(direction: Direction, amount: Float): Boolean
    fun back(): Boolean
    suspend fun screenshot(): ScreenResult
}
