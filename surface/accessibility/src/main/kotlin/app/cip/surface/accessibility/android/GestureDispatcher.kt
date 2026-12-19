package app.cip.surface.accessibility.android

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import app.cip.core.model.Direction
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/** Tap e scroll con `dispatchGesture`. Restituisce true solo se il sistema ha completato il gesto. */
class GestureDispatcher(private val service: AccessibilityService) {

    suspend fun tap(x: Int, y: Int): Boolean {
        val path = Path().apply { moveTo(x.toFloat(), y.toFloat()) }
        return dispatch(path, durationMs = 50)
    }

    suspend fun swipeScroll(direction: Direction, amount: Float): Boolean {
        val m = service.resources.displayMetrics
        val cx = m.widthPixels / 2f
        val cy = m.heightPixels / 2f
        val dx = m.widthPixels * amount.coerceIn(0.1f, 0.9f) / 2f
        val dy = m.heightPixels * amount.coerceIn(0.1f, 0.9f) / 2f
        // Scorrere "giù" significa far salire il contenuto: il dito va dal basso verso l'alto.
        val (fx, fy, tx, ty) = when (direction) {
            Direction.DOWN -> listOf(cx, cy + dy, cx, cy - dy)
            Direction.UP -> listOf(cx, cy - dy, cx, cy + dy)
            Direction.RIGHT -> listOf(cx + dx, cy, cx - dx, cy)
            Direction.LEFT -> listOf(cx - dx, cy, cx + dx, cy)
        }
        val path = Path().apply { moveTo(fx, fy); lineTo(tx, ty) }
        return dispatch(path, durationMs = 300)
    }

    private suspend fun dispatch(path: Path, durationMs: Long): Boolean = suspendCancellableCoroutine { cont ->
        val gesture = GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, durationMs)).build()
        val accepted = service.dispatchGesture(
            gesture,
            object : AccessibilityService.GestureResultCallback() {
                override fun onCompleted(g: GestureDescription?) { if (cont.isActive) cont.resume(true) }
                override fun onCancelled(g: GestureDescription?) { if (cont.isActive) cont.resume(false) }
            },
            null,
        )
        if (!accepted && cont.isActive) cont.resume(false)
    }
}
