package app.cip.surface.api

/** Cosa sa fare una superficie. I tool controllano questi flag prima di agire. */
data class SurfaceCapabilities(
    /** Espone il DOM (solo WebView). */
    val dom: Boolean = false,
    val screenshot: Boolean = false,
    val openUrl: Boolean = false,
    /** Accetta tap a coordinate (fallback per canvas e nodi senza etichetta). */
    val coordinates: Boolean = false,
)
