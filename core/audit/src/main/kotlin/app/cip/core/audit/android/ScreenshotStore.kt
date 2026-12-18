package app.cip.core.audit.android

import android.content.Context
import android.util.Base64
import app.cip.core.model.MaskedImage
import java.io.File

/**
 * Salva SOLO screenshot già mascherati (il tipo [MaskedImage] non ha una forma non mascherata), nel
 * storage privato dell'app. Nessun backup: `allowBackup=false` nel manifest.
 */
class ScreenshotStore(context: Context) {
    private val root = File(context.applicationContext.filesDir, "shots")

    /** @return il percorso salvato nella voce di audit, o null se la scrittura fallisce (lo screenshot si perde, la sessione no). */
    fun save(sessionId: String, name: String, image: MaskedImage): String? = runCatching {
        val dir = File(root, safe(sessionId)).apply { mkdirs() }
        val file = File(dir, "${safe(name)}.png")
        file.writeBytes(Base64.decode(image.base64, Base64.DEFAULT))
        file.absolutePath
    }.getOrNull()

    /** Legge solo file dentro la cartella degli screenshot (il percorso arriva dal database). */
    fun read(path: String): ByteArray? = runCatching {
        val file = File(path).canonicalFile
        if (!file.path.startsWith(root.canonicalPath + File.separator)) null else file.readBytes()
    }.getOrNull()

    private fun safe(s: String) = s.replace(Regex("[^A-Za-z0-9_-]"), "_")
}
