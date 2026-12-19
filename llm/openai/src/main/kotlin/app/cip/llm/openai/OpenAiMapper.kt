package app.cip.llm.openai

import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmMessage
import app.cip.llm.api.LlmRequest
import app.cip.llm.api.StopReason
import app.cip.llm.api.UserBlock
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/** Traduzione tra i tipi di `llm:api` e il formato chat/completions. Nessun I/O: si prova senza rete. */
internal object OpenAiMapper {
    /**
     * [rawToolCalls]: tool_calls originali di una risposta precedente (con i campi extra del provider, come le firme di
     * ragionamento di Gemini 3), cercati per `responseRef`. Se mancano, il messaggio si ricostruisce da testo e tool use.
     */
    fun toBody(request: LlmRequest, reasoningEffort: Boolean = false, rawToolCalls: (String) -> List<JsonObject>?): JsonObject = buildJsonObject {
        put("model", request.model)
        if (reasoningEffort) put("reasoning_effort", request.effort.name.lowercase())
        put("stream", true)
        putJsonObject("stream_options") { put("include_usage", true) }
        put("max_tokens", request.maxOutputTokens)
        putJsonArray("messages") {
            add(buildJsonObject { put("role", "system"); put("content", request.system) })
            val names = HashMap<String, String>()
            request.messages.forEach { m ->
                when (m) {
                    is LlmMessage.User -> userMessages(m).forEach { add(withToolName(it, names)) }
                    is LlmMessage.Assistant -> {
                        val stored = m.responseRef?.let(rawToolCalls).orEmpty().associateBy { (it["id"] as? JsonPrimitive)?.content }
                        m.toolUses.forEach { names[it.id] = it.name }
                        add(assistant(m, stored))
                    }
                }
            }
        }
        if (request.tools.isNotEmpty()) {
            putJsonArray("tools") {
                request.tools.forEach { t ->
                    add(buildJsonObject {
                        put("type", "function")
                        putJsonObject("function") {
                            put("name", t.name)
                            put("description", t.description)
                            put("parameters", t.inputSchema)
                        }
                    })
                }
            }
            // Solo "auto": con le API compatibili le scelte forzate sono la parte meno uniforme.
            put("tool_choice", "auto")
        }
    }

    private fun withToolName(message: JsonObject, names: Map<String, String>): JsonObject {
        if ((message["role"] as? JsonPrimitive)?.content != "tool") return message
        val name = names[(message["tool_call_id"] as? JsonPrimitive)?.content] ?: return message
        return JsonObject(message + ("name" to JsonPrimitive(name)))
    }

    /** I risultati dei tool sono messaggi `tool` separati; testo e immagini vanno in un messaggio utente dopo di essi. */
    private fun userMessages(m: LlmMessage.User): List<JsonObject> {
        val out = ArrayList<JsonObject>()
        val parts = ArrayList<JsonObject>()
        m.blocks.forEach { b ->
            when (b) {
                is UserBlock.ToolResult -> out += buildJsonObject {
                    put("role", "tool")
                    put("tool_call_id", b.toolUseId)
                    put("content", if (b.isError) "ERRORE: ${b.content}" else b.content)
                }
                is UserBlock.Text -> parts += buildJsonObject { put("type", "text"); put("text", b.text) }
                is UserBlock.Image -> parts += buildJsonObject {
                    put("type", "image_url")
                    putJsonObject("image_url") { put("url", "data:${b.image.mimeType};base64,${b.image.base64}") }
                }
            }
        }
        if (parts.isNotEmpty()) out += buildJsonObject { put("role", "user"); put("content", JsonArray(parts)) }
        return out
    }

    private fun assistant(m: LlmMessage.Assistant, stored: Map<String?, JsonObject>): JsonObject = buildJsonObject {
        put("role", "assistant")
        if (m.text.isNotEmpty()) put("content", m.text) else if (m.toolUses.isEmpty()) put("content", "") else put("content", JsonNull)
        if (m.toolUses.isNotEmpty()) {
            put("tool_calls", buildJsonArray {
                m.toolUses.forEach { u ->
                    add(stored[u.id] ?: buildJsonObject {
                        put("id", u.id)
                        put("type", "function")
                        putJsonObject("function") { put("name", u.name); put("arguments", u.input.toString()) }
                    })
                }
            })
        }
    }

    fun stopReason(finish: String?, hasToolCalls: Boolean): StopReason = when {
        hasToolCalls -> StopReason.TOOL_USE // alcune API rispondono "stop" anche quando chiamano un tool
        finish == "length" -> StopReason.MAX_TOKENS
        finish == "content_filter" -> StopReason.REFUSAL
        finish == "stop" || finish == null -> StopReason.END_TURN
        else -> StopReason.OTHER
    }

    /** Mai il corpo della risposta di errore: puo' contenere pezzi della richiesta. */
    fun httpError(status: Int, retryAfterHeader: String?, bodyHintsBadKey: Boolean): LlmError = when {
        status == 401 || status == 403 || bodyHintsBadKey -> LlmError.Unauthorized
        status == 429 -> LlmError.RateLimited(retryAfter(retryAfterHeader))
        status == 408 || status in 500..599 -> LlmError.Overloaded(retryAfter(retryAfterHeader))
        status == 402 -> LlmError.QuotaExhausted
        status == 404 -> LlmError.BadRequest("modello o indirizzo non trovato (HTTP 404)")
        else -> LlmError.BadRequest("rifiutata dal provider (HTTP $status)")
    }

    private fun retryAfter(h: String?): Duration? = h?.trim()?.toLongOrNull()?.takeIf { it in 0..3600 }?.seconds

    fun JsonElement?.str(): String? = (this as? JsonPrimitive)?.takeIf { it !is JsonNull }?.content
}
