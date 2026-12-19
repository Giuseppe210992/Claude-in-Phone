package app.cip.surface.api

import app.cip.core.model.ElementRef

/** Errori attesi di una superficie: sono valori, non eccezioni. */
sealed interface SurfaceError {
    /** Lo snapshotId dell'azione non è più l'ultimo: bisogna ri-osservare. */
    data object StaleSnapshot : SurfaceError

    data class RefNotFound(val ref: ElementRef) : SurfaceError

    /** FLAG_SECURE o contenuto protetto: la superficie non può né leggere né agire. */
    data object SecureWindow : SurfaceError

    data object ServiceDisconnected : SurfaceError

    data class Unsupported(val action: String) : SurfaceError
}
