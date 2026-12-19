package app.cip.core.model

import kotlinx.serialization.Serializable

/** Rettangolo in pixel di schermo. Tipo proprio per non dipendere da android.graphics.Rect. */
@Serializable
data class Rect(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    init {
        require(right >= left && bottom >= top) { "Rect non valido: $this" }
    }

    val width: Int get() = right - left
    val height: Int get() = bottom - top

    fun contains(x: Int, y: Int): Boolean = x in left until right && y in top until bottom
}

@Serializable
enum class Direction { UP, DOWN, LEFT, RIGHT }
