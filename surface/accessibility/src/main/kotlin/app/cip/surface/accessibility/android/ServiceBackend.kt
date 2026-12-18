package app.cip.surface.accessibility.android

import android.accessibilityservice.AccessibilityService
import android.os.Bundle
import android.view.accessibility.AccessibilityNodeInfo
import app.cip.core.model.Direction
import app.cip.surface.accessibility.AccessibilityBackend
import app.cip.surface.accessibility.AxNode
import app.cip.surface.accessibility.AxWindow
import app.cip.surface.accessibility.ScreenResult

/** Backend reale sul servizio di accessibilità. Le chiamate sui nodi vanno fatte sul thread principale del servizio. */
class ServiceBackend(private val service: AccessibilityService) : AccessibilityBackend {
    private val gestures = GestureDispatcher(service)
    private val capture = ScreenCapture(service)

    @Volatile override var connected: Boolean = true
        private set

    fun markDisconnected() { connected = false }

    override fun window(): AxWindow? {
        val root = service.rootInActiveWindow ?: return null
        return AxWindow(root.packageName?.toString(), AccessibilityNodeAx(root))
    }

    private fun info(node: AxNode) = (node as? AccessibilityNodeAx)?.info

    override fun click(node: AxNode): Boolean = info(node)?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true

    override fun setText(node: AxNode, text: String): Boolean {
        val args = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text) }
        return info(node)?.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args) == true
    }

    override fun scroll(node: AxNode, direction: Direction): Boolean {
        val action = when (direction) {
            Direction.DOWN, Direction.RIGHT -> AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
            Direction.UP, Direction.LEFT -> AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
        }
        return info(node)?.performAction(action) == true
    }

    override suspend fun tap(x: Int, y: Int) = gestures.tap(x, y)
    override suspend fun swipeScroll(direction: Direction, amount: Float) = gestures.swipeScroll(direction, amount)
    override fun back(): Boolean = service.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK)
    override suspend fun screenshot(): ScreenResult = capture.capture()
}
