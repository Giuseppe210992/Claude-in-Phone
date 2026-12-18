package app.cip.core.model

import kotlinx.datetime.Instant
import kotlinx.serialization.Serializable

@Serializable
enum class SurfaceKind { WEBVIEW, ACCESSIBILITY }

/** Immagine già mascherata: nessun campo sensibile è leggibile. Non esiste un tipo per immagini non mascherate. */
@Serializable
data class MaskedImage(
    val width: Int,
    val height: Int,
    val mimeType: String,
    val base64: String,
)

/** Un'osservazione della superficie attiva. */
@Serializable
data class Snapshot(
    val id: SnapshotId,
    val source: SurfaceKind,
    /** WebView: url corrente. Accessibilità: di norma null. */
    val url: String? = null,
    val packageName: String? = null,
    val root: ElementNode,
    val screenshot: MaskedImage? = null,
    val takenAt: Instant,
    /** true se l'albero è stato tagliato per dimensione. */
    val truncated: Boolean = false,
) {
    fun find(ref: ElementRef): ElementNode? = root.find(ref)
}
