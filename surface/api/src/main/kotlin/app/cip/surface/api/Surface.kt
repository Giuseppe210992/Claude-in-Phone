package app.cip.surface.api

import app.cip.core.model.SnapshotId
import app.cip.core.model.Snapshot
import app.cip.core.model.SurfaceKind

data class ObserveOptions(
    val includeScreenshot: Boolean = false,
    /** Oltre questo numero di nodi l'albero viene tagliato e lo snapshot è marcato `truncated`. */
    val maxNodes: Int = 1500,
) {
    init {
        require(maxNodes > 0) { "maxNodes deve essere positivo" }
    }
}

sealed interface ActResult {
    data class Ok(val detail: String? = null) : ActResult
    data class Failed(val error: SurfaceError) : ActResult
}

/**
 * Superficie osservata e controllata (browser interno o servizio di accessibilità).
 *
 * `observe` restituisce uno snapshot NON redatto: lo redige il Redactor prima che arrivi al modello.
 * Ogni `act` porta lo snapshotId su cui il modello ha deciso; se non è più l'ultimo, fallisce con StaleSnapshot.
 */
interface Surface {
    val kind: SurfaceKind
    val capabilities: SurfaceCapabilities
    suspend fun observe(options: ObserveOptions): Snapshot
    suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult
}

/**
 * Osservazione impossibile. Il messaggio è sempre un testo fisso della superficie (mai contenuto della pagina):
 * il runtime può quindi mostrarlo all'utente.
 */
open class SurfaceFailureException(message: String) : RuntimeException(message)
