package app.cip.core.audit

import app.cip.core.model.audit.AuditEntry
import kotlinx.serialization.json.Json

/** AuditEntry ⇄ JSON. Una sola configurazione per tutti i backend di persistenza. */
object AuditCodec {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = false }

    fun encode(entry: AuditEntry): String = json.encodeToString(AuditEntry.serializer(), entry)

    fun decode(text: String): AuditEntry = json.decodeFromString(AuditEntry.serializer(), text)
}
