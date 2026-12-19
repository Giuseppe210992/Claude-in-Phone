package app.cip.surface.accessibility.android

import android.graphics.Rect as AndroidRect
import android.os.Build
import android.view.accessibility.AccessibilityNodeInfo
import app.cip.core.model.Rect
import app.cip.surface.accessibility.AxNode

/** Adattatore di un [AccessibilityNodeInfo]. I figli si leggono al momento, ciascuno viene riciclato dopo l'uso del chiamante. */
class AccessibilityNodeAx(val info: AccessibilityNodeInfo) : AxNode {
    override val className: String? get() = info.className?.toString()
    override val text: String? get() = info.text?.toString()
    override val contentDescription: String? get() = info.contentDescription?.toString()
    override val hint: String? get() = info.hintText?.toString()
    override val bounds: Rect
        get() {
            val r = AndroidRect()
            info.getBoundsInScreen(r)
            return Rect(r.left, r.top, maxOf(r.left, r.right), maxOf(r.top, r.bottom))
        }
    override val clickable: Boolean get() = info.isClickable
    override val editable: Boolean get() = info.isEditable
    override val scrollable: Boolean get() = info.isScrollable
    override val focused: Boolean get() = info.isFocused
    override val password: Boolean get() = info.isPassword
    override val enabled: Boolean get() = info.isEnabled
    override val visible: Boolean get() = info.isVisibleToUser
    override val heading: Boolean get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.isHeading
    override val checked: Boolean? get() = if (info.isCheckable) info.isChecked else null

    // Materializzati una sola volta per nodo (il serializzatore legge la lista più volte).
    override val children: List<AxNode> by lazy {
        (0 until info.childCount).mapNotNull { i -> info.getChild(i)?.let(::AccessibilityNodeAx) }
    }
}
