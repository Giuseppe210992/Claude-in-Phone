package app.cip.llm.api

import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull

class ApiKeyStoreTest {
    private class MemoryBlob : BlobStorage {
        var bytes: ByteArray? = null
        override suspend fun read() = bytes
        override suspend fun write(bytes: ByteArray) { this.bytes = bytes }
        override suspend fun clear() { bytes = null }
    }

    private val key = ByteArray(32) { it.toByte() }
    private val secret = "sk-ant-test-0123456789"

    @Test fun roundTripAndNothingInTheClear() = runBlocking {
        val blob = MemoryBlob()
        val store = ApiKeyStore(blob, AesGcmSecretBox(key))
        store.save("  $secret ")
        assertEquals(secret, store.load())
        val stored = blob.bytes!!
        assertFalse(String(stored, Charsets.ISO_8859_1).contains("sk-ant"))
        assertFalse(String(stored, Charsets.ISO_8859_1).contains("0123456789"))
    }

    @Test fun sameKeyTwiceGivesDifferentCiphertexts() = runBlocking {
        val blob = MemoryBlob()
        val store = ApiKeyStore(blob, AesGcmSecretBox(key))
        store.save(secret); val a = blob.bytes!!.copyOf()
        store.save(secret)
        assert(!a.contentEquals(blob.bytes!!))
    }

    @Test fun tamperedOrForeignDataReadsAsNull() = runBlocking {
        val blob = MemoryBlob()
        ApiKeyStore(blob, AesGcmSecretBox(key)).save(secret)
        blob.bytes!![20] = (blob.bytes!![20].toInt() xor 1).toByte()
        assertNull(ApiKeyStore(blob, AesGcmSecretBox(key)).load())
        ApiKeyStore(blob, AesGcmSecretBox(key)).save(secret)
        assertNull(ApiKeyStore(blob, AesGcmSecretBox(ByteArray(32) { 9 })).load())
    }

    @Test fun clearAndEmptyStore() = runBlocking {
        val store = ApiKeyStore(MemoryBlob(), AesGcmSecretBox(key))
        assertNull(store.load())
        store.save(secret); store.clear()
        assertNull(store.load())
    }

    @Test fun rejectsBlankKeysAndBadKeySizes() {
        assertFailsWith<IllegalArgumentException> { AesGcmSecretBox(ByteArray(5)) }
        assertFailsWith<IllegalArgumentException> { runBlocking { ApiKeyStore(MemoryBlob(), AesGcmSecretBox(key)).save("  ") } }
    }

    @Test fun toStringNeverShowsSecrets() {
        assertFalse(ApiKeyStore(MemoryBlob(), AesGcmSecretBox(key)).toString().contains(secret))
    }
}
