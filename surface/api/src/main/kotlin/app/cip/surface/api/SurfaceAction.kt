package app.cip.surface.api

import app.cip.core.model.Direction
import app.cip.core.model.ElementRef

/** Azioni primitive che una superficie sa eseguire. */
sealed interface SurfaceAction {
    data class TapRef(val ref: ElementRef) : SurfaceAction
    data class TapPoint(val x: Int, val y: Int) : SurfaceAction
    data class SetText(val ref: ElementRef, val text: String, val clear: Boolean, val submit: Boolean) : SurfaceAction
    data class Scroll(val direction: Direction, val amount: Float, val ref: ElementRef?) : SurfaceAction
    data class Navigate(val url: String) : SurfaceAction
    data object Back : SurfaceAction
}
