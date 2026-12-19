package app.cip.core.agent

import app.cip.core.model.ElementNode
import app.cip.core.model.Snapshot
import kotlinx.serialization.json.Json
import java.security.MessageDigest

/** Impronta del contenuto di uno snapshot (già redatto), senza id né orario: serve all'audit e a vedere se è cambiato. */
internal fun Snapshot.contentHash(): String {
    val canonical = Json.encodeToString(ElementNode.serializer(), root) + "|" + url + "|" + packageName
    val digest = MessageDigest.getInstance("SHA-256").digest(canonical.toByteArray(Charsets.UTF_8))
    return digest.joinToString("") { "%02x".format(it) }.take(16)
}
