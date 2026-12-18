package app.cip.surface.accessibility

import app.cip.core.model.Direction
import app.cip.core.model.Rect

class FakeNode(
    override val className: String? = "android.view.View",
    override val text: String? = null,
    override val contentDescription: String? = null,
    override val hint: String? = null,
    override val bounds: Rect = Rect(0, 0, 100, 40),
    override val clickable: Boolean = false,
    override val editable: Boolean = false,
    override val scrollable: Boolean = false,
    override val focused: Boolean = false,
    override val password: Boolean = false,
    override val enabled: Boolean = true,
    override val visible: Boolean = true,
    override val heading: Boolean = false,
    override val checked: Boolean? = null,
    override val children: List<AxNode> = emptyList(),
) : AxNode

class FakeBackend(var root: AxNode, var pkg: String? = "com.android.chrome") : AccessibilityBackend {
    override var connected = true
    var screen: ScreenResult = ScreenResult.Unavailable
    var clickOk = true
    val log = mutableListOf<String>()
    override fun window() = if (connected) AxWindow(pkg, root) else null
    override fun click(node: AxNode): Boolean { log += "click:${node.text}"; return clickOk }
    override fun setText(node: AxNode, text: String): Boolean { log += "setText:$text"; return true }
    override fun scroll(node: AxNode, direction: Direction): Boolean { log += "scroll:${node.text}:$direction"; return true }
    override suspend fun tap(x: Int, y: Int): Boolean { log += "tap:$x,$y"; return true }
    override suspend fun swipeScroll(direction: Direction, amount: Float): Boolean { log += "swipe:$direction"; return true }
    override fun back(): Boolean { log += "back"; return true }
    override suspend fun screenshot() = screen
}

class FakeConsent(override var granted: Boolean) : ConsentStore
