package app.cip.llm.api

import java.security.GeneralSecurityException
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** Dove finiscono i byte cifrati (file privato, DataStore...). Non vede mai la chiave in chiaro. */
interface BlobStorage {
    suspend fun read(): ByteArray?
    suspend fun write(bytes: ByteArray)
    suspend fun clear()
}

/** Cifra e decifra. Su Android la chiave è custodita dall'AndroidKeyStore (WP8); qui c'è l'implementazione JCE. */
interface SecretBox {
    fun seal(plain: ByteArray): ByteArray

    /** Lancia [GeneralSecurityException] se i dati sono alterati o la chiave è diversa. */
    fun open(sealed: ByteArray): ByteArray
}

class AesGcmSecretBox(key: ByteArray, private val random: SecureRandom = SecureRandom()) : SecretBox {
    private val keySpec: SecretKeySpec

    init {
        require(key.size == 16 || key.size == 32) { "la chiave AES deve essere di 16 o 32 byte" }
        keySpec = SecretKeySpec(key.copyOf(), "AES")
    }

    override fun seal(plain: ByteArray): ByteArray {
        val iv = ByteArray(IV_BYTES).also(random::nextBytes)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, keySpec, GCMParameterSpec(TAG_BITS, iv))
        return iv + cipher.doFinal(plain)
    }

    override fun open(sealed: ByteArray): ByteArray {
        if (sealed.size <= IV_BYTES) throw GeneralSecurityException("dati cifrati non validi")
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, keySpec, GCMParameterSpec(TAG_BITS, sealed.copyOfRange(0, IV_BYTES)))
        return cipher.doFinal(sealed, IV_BYTES, sealed.size - IV_BYTES)
    }

    override fun toString() = "AesGcmSecretBox"

    private companion object {
        const val IV_BYTES = 12
        const val TAG_BITS = 128
    }
}

/** Salva la chiave API solo cifrata. Se i dati non si aprono (alterati, chiave persa) `load` restituisce null. */
class ApiKeyStore(private val storage: BlobStorage, private val box: SecretBox) {
    suspend fun save(apiKey: String) {
        require(apiKey.isNotBlank()) { "chiave vuota" }
        storage.write(box.seal(apiKey.trim().toByteArray(Charsets.UTF_8)))
    }

    suspend fun load(): String? {
        val sealed = storage.read() ?: return null
        return try {
            String(box.open(sealed), Charsets.UTF_8)
        } catch (_: GeneralSecurityException) {
            null
        }
    }

    suspend fun clear() = storage.clear()

    override fun toString() = "ApiKeyStore"
}
