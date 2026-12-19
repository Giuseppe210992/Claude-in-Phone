package app.cip.surface.webview.android

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.Base64
import app.cip.core.model.MaskedImage
import app.cip.core.model.Rect
import app.cip.core.policy.ScreenshotMasker
import java.io.ByteArrayOutputStream

/** Annerisce le regioni sensibili di uno screenshot PNG. Se non riesce restituisce null: lo screenshot viene scartato. */
class BitmapScreenshotMasker : ScreenshotMasker {
    override fun mask(image: MaskedImage, regions: List<Rect>): MaskedImage? = runCatching {
        val bytes = Base64.decode(image.base64, Base64.DEFAULT)
        val source = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return null
        val bmp = source.copy(Bitmap.Config.ARGB_8888, true)
        if (bmp !== source) source.recycle()
        val canvas = Canvas(bmp)
        val paint = Paint().apply { color = Color.BLACK; style = Paint.Style.FILL }
        regions.forEach { canvas.drawRect(it.left.toFloat(), it.top.toFloat(), it.right.toFloat(), it.bottom.toFloat(), paint) }
        val out = ByteArrayOutputStream()
        bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
        val result = MaskedImage(bmp.width, bmp.height, "image/png", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
        bmp.recycle()
        result
    }.getOrNull()
}
