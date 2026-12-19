package app.cip.core.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/**
 * Esito di un tool, restituito al modello come tool_result.
 * [content] è il testo per il modello: breve, utile, senza dati sensibili.
 */
@Serializable
data class ToolResult(
    val callId: String,
    val isError: Boolean,
    val content: String,
    val data: JsonObject? = null,
    val durationMs: Long,
) {
    companion object {
        fun ok(callId: String, content: String, durationMs: Long, data: JsonObject? = null) =
            ToolResult(callId, isError = false, content = content, data = data, durationMs = durationMs)

        fun error(callId: String, content: String, durationMs: Long) =
            ToolResult(callId, isError = true, content = content, durationMs = durationMs)
    }
}
