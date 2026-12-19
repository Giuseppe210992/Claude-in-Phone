package app.cip.surface.accessibility.android

import android.accessibilityservice.AccessibilityService
import android.annotation.TargetApi
import android.graphics.Bitmap
import android.os.Build
import android.util.Base64
import android.view.Display
import app.cip.surface.accessibility.ScreenResult
import kotlinx.coroutines.suspendCancellableCoroutine
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executor
import kotlin.coroutines.resume

/** `takeScreenshot` (API 30+). FLAG_SECURE si riconosce dall'errore del sistema, non dal contenuto. */
class ScreenCapture(private val service: AccessibilityService) {
    private val direct = Executor { it.run() }

    suspend fun capture(): ScreenResult {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return ScreenResult.Unavailable
        return captureApi30()
    }

    @TargetApi(Build.VERSION_CODES.R)
    private suspend fun captureApi30(): ScreenResult {
        return suspendCancellableCoroutine { cont ->
            service.takeScreenshot(
                Display.DEFAULT_DISPLAY,
                direct,
                object : AccessibilityService.TakeScreenshotCallback {
                    override fun onSuccess(result: AccessibilityService.ScreenshotResult) {
                        val r = runCatching {
                            val hw = Bitmap.wrapHardwareBuffer(result.hardwareBuffer, result.colorSpace)
                            val soft = hw?.copy(Bitmap.Config.ARGB_8888, false)
                            result.hardwareBuffer.close()
                            hw?.recycle()
                            soft?.let {
                                val out = ByteArrayOutputStream()
                                it.compress(Bitmap.CompressFormat.PNG, 100, out)
                                val img = ScreenResult.Image(it.width, it.height, Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
                                it.recycle()
                                img
                            }
                        }.getOrNull() ?: ScreenResult.Unavailable
                        if (cont.isActive) cont.resume(r)
                    }

                    override fun onFailure(errorCode: Int) {
                        val r = if (errorCode == AccessibilityService.ERROR_TAKE_SCREENSHOT_SECURE_WINDOW) ScreenResult.Secure else ScreenResult.Unavailable
                        if (cont.isActive) cont.resume(r)
                    }
                },
            )
        }
    }
}
