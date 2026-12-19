package app.cip.surface.accessibility

/** Riconosce volume giù + volume su premuti insieme (entro [windowMs]). Puro: l'orario arriva dall'evento. */
class VolumeChordDetector(private val windowMs: Long = 600) {
    private var downAt = NONE
    private var upAt = NONE

    /** @return true quando l'accordo è completato. Non consuma i tasti. */
    fun onKey(keyCode: Int, isDown: Boolean, timeMs: Long): Boolean {
        when (keyCode) {
            VOLUME_DOWN -> downAt = if (isDown) timeMs else NONE
            VOLUME_UP -> upAt = if (isDown) timeMs else NONE
            else -> return false
        }
        if (!isDown) return false
        val other = if (keyCode == VOLUME_DOWN) upAt else downAt
        return other != NONE && kotlin.math.abs(timeMs - other) <= windowMs
    }

    companion object {
        const val VOLUME_UP = 24
        const val VOLUME_DOWN = 25
        private const val NONE = Long.MIN_VALUE
    }
}
