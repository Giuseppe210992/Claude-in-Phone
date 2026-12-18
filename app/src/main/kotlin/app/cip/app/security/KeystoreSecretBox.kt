package app.cip.app.security

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import app.cip.llm.api.BlobStorage
import app.cip.llm.api.SecretBox
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** AES-GCM con chiave non esportabile nell'AndroidKeyStore: la chiave API su disco è inutilizzabile fuori da questa app. */
class KeystoreSecretBox(private val alias: String = "cip_api_key_v1") : SecretBox {

    private fun key(): SecretKey {
        val store = KeyStore.getInstance(PROVIDER).apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER)
        generator.init(
            KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        return generator.generateKey()
    }

    override fun seal(plain: ByteArray): ByteArray {
        val cipher = Cipher.getInstance(TRANSFORM)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        return cipher.iv + cipher.doFinal(plain) // l'IV è generato dal KeyStore (12 byte)
    }

    override fun open(sealed: ByteArray): ByteArray {
        if (sealed.size <= IV_BYTES) throw GeneralSecurityException("dati cifrati non validi")
        val cipher = Cipher.getInstance(TRANSFORM)
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, sealed.copyOfRange(0, IV_BYTES)))
        return cipher.doFinal(sealed, IV_BYTES, sealed.size - IV_BYTES)
    }

    override fun toString() = "KeystoreSecretBox"

    private companion object {
        const val PROVIDER = "AndroidKeyStore"
        const val TRANSFORM = "AES/GCM/NoPadding"
        const val IV_BYTES = 12
    }
}

/** Un file nel storage privato dell'app. Contiene solo byte già cifrati. */
class FileBlobStorage(private val file: File) : BlobStorage {
    override suspend fun read(): ByteArray? = withContext(Dispatchers.IO) { if (file.exists()) file.readBytes() else null }
    override suspend fun write(bytes: ByteArray) = withContext(Dispatchers.IO) { file.writeBytes(bytes) }
    override suspend fun clear() { withContext(Dispatchers.IO) { file.delete() } }
}
