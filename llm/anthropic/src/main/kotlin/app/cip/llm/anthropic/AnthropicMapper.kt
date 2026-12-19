package app.cip.llm.anthropic

import app.cip.llm.api.Effort
import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmMessage
import app.cip.llm.api.LlmRequest
import app.cip.llm.api.StopReason
import app.cip.llm.api.ToolDefinition
import app.cip.llm.api.UserBlock
import com.anthropic.core.JsonValue
import com.anthropic.errors.AnthropicException
import com.anthropic.errors.AnthropicIoException
import com.anthropic.errors.AnthropicServiceException
import com.anthropic.models.beta.AnthropicBeta
import com.anthropic.models.beta.messages.BetaBase64ImageSource
import com.anthropic.models.beta.messages.BetaContentBlockParam
import com.anthropic.models.beta.messages.BetaImageBlockParam
import com.anthropic.models.beta.messages.BetaMessage
import com.anthropic.models.beta.messages.BetaOutputConfig
import com.anthropic.models.beta.messages.BetaTextBlockParam
import com.anthropic.models.beta.messages.BetaTool
import com.anthropic.models.beta.messages.BetaToolChoiceAuto
import com.anthropic.models.beta.messages.BetaToolResultBlockParam
import com.anthropic.models.beta.messages.BetaToolUseBlockParam
import com.anthropic.models.beta.messages.MessageCreateParams
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/** Conversioni tra i tipi neutri di `llm:api` e quelli dell'SDK. Nessuna rete: tutto verificabile con test locali. */
internal object AnthropicMapper {
    const val FALLBACK_BETA = "server-side-fallback-2026-07-01"

    /**
     * @param assistantFor risposta completa del modello, se nota, da rimandare invariata (blocchi thinking compresi).
     */
    fun toParams(request: LlmRequest, assistantFor: (String) -> BetaMessage?): MessageCreateParams {
        val b = MessageCreateParams.builder()
            .model(request.model)
            .maxTokens(request.maxOutputTokens.toLong())
            .system(request.system)
            .toolChoice(BetaToolChoiceAuto.builder().build()) // le forme forzate danno 400 su questi modelli
            .outputConfig(BetaOutputConfig.builder().effort(effort(request.effort)).build())
            .addBeta(AnthropicBeta.of(FALLBACK_BETA))
            .fallbacksDefault()
        request.tools.forEach { b.addTool(tool(it)) }
        request.messages.forEach { m ->
            when (m) {
                is LlmMessage.User -> b.addUserMessageOfContentBlockParams(m.blocks.map(::userBlock))
                is LlmMessage.Assistant -> {
                    val full = m.responseRef?.let(assistantFor)
                    if (full != null) b.addMessage(full) else b.addAssistantMessageOfContentBlockParams(rebuilt(m))
                }
            }
        }
        return b.build()
    }

    private fun effort(e: Effort) = when (e) {
        Effort.LOW -> BetaOutputConfig.Effort.LOW
        Effort.MEDIUM -> BetaOutputConfig.Effort.MEDIUM
        Effort.HIGH -> BetaOutputConfig.Effort.HIGH
    }

    private fun tool(d: ToolDefinition): BetaTool {
        val props = (d.inputSchema["properties"] as? JsonObject) ?: JsonObject(emptyMap())
        val propsBuilder = BetaTool.InputSchema.Properties.builder()
        props.forEach { (k, v) -> propsBuilder.putAdditionalProperty(k, toJsonValue(v)) }
        val schema = BetaTool.InputSchema.builder()
            .properties(propsBuilder.build())
            .required((d.inputSchema["required"] as? JsonArray)?.map { (it as JsonPrimitive).content } ?: emptyList())
            .putAdditionalProperty("additionalProperties", JsonValue.from(false))
            .build()
        return BetaTool.builder()
            .name(d.name)
            .description(d.description)
            .inputSchema(schema)
            .strict(true)
            .eagerInputStreaming(true)
            .build()
    }

    private fun userBlock(b: UserBlock): BetaContentBlockParam = when (b) {
        is UserBlock.Text -> BetaContentBlockParam.ofText(BetaTextBlockParam.builder().text(b.text).build())
        is UserBlock.Image -> BetaContentBlockParam.ofImage(
            BetaImageBlockParam.builder().source(
                BetaBase64ImageSource.builder().data(b.image.base64).mediaType(mediaType(b.image.mimeType)).build(),
            ).build(),
        )
        is UserBlock.ToolResult -> BetaContentBlockParam.ofToolResult(
            BetaToolResultBlockParam.builder().toolUseId(b.toolUseId).content(b.content).isError(b.isError).build(),
        )
    }

    private fun mediaType(mime: String) = when (mime) {
        "image/jpeg" -> BetaBase64ImageSource.MediaType.IMAGE_JPEG
        "image/gif" -> BetaBase64ImageSource.MediaType.IMAGE_GIF
        "image/webp" -> BetaBase64ImageSource.MediaType.IMAGE_WEBP
        else -> BetaBase64ImageSource.MediaType.IMAGE_PNG
    }

    /** Ricostruzione senza la risposta originale (sessione ripresa): perde i blocchi thinking, che vanno scartati. */
    private fun rebuilt(m: LlmMessage.Assistant): List<BetaContentBlockParam> = buildList {
        if (m.text.isNotBlank()) add(BetaContentBlockParam.ofText(BetaTextBlockParam.builder().text(m.text).build()))
        m.toolUses.forEach { u ->
            val input = BetaToolUseBlockParam.Input.builder()
            u.input.forEach { (k, v) -> input.putAdditionalProperty(k, toJsonValue(v)) }
            add(BetaContentBlockParam.ofToolUse(BetaToolUseBlockParam.builder().id(u.id).name(u.name).input(input.build()).build()))
        }
    }

    fun toJsonValue(e: JsonElement): JsonValue = JsonValue.from(plain(e))

    private fun plain(e: JsonElement): Any? = when (e) {
        is JsonNull -> null
        is JsonPrimitive -> when {
            e.isString -> e.content
            e.content == "true" -> true
            e.content == "false" -> false
            e.content.toLongOrNull() != null -> e.content.toLong()
            else -> e.content.toDouble()
        }
        is JsonArray -> e.map(::plain)
        is JsonObject -> e.mapValues { plain(it.value) }
    }

    /** Eventi di una risposta completa. I tool_use escono dopo il testo, nell'ordine emesso dal modello. */
    fun toEvents(message: BetaMessage, ref: String?): List<LlmEvent> = buildList {
        message.content().forEach { block ->
            block.toolUse().ifPresent { tu ->
                add(LlmEvent.ToolCallStarted(tu.id(), tu.name()))
                add(LlmEvent.ToolCallCompleted(tu.id(), tu.name(), jsonText(tu._input())))
            }
        }
        val u = message.usage()
        add(LlmEvent.Usage(u.inputTokens().toInt(), u.outputTokens().toInt(), u.cacheReadInputTokens().orElse(0L).toInt()))
        val stop = message.stopReason().map { it.asString() }.orElse("")
        add(LlmEvent.Stopped(stopReason(stop), if (stop == "refusal") null else ref))
    }

    fun stopReason(s: String): StopReason = when (s) {
        "end_turn", "stop_sequence" -> StopReason.END_TURN
        "tool_use" -> StopReason.TOOL_USE
        "max_tokens" -> StopReason.MAX_TOKENS
        "refusal" -> StopReason.REFUSAL
        else -> StopReason.OTHER
    }

    private fun jsonText(v: JsonValue): String = fromJsonValue(v).toString()

    internal fun fromJsonValue(v: JsonValue): JsonElement {
        v.asObject().orElse(null)?.let { o -> return JsonObject(o.mapValues { fromJsonValue(it.value) }) }
        v.asArray().orElse(null)?.let { a -> return JsonArray(a.map(::fromJsonValue)) }
        v.asString().orElse(null)?.let { return JsonPrimitive(it) }
        v.asBoolean().orElse(null)?.let { return JsonPrimitive(it) }
        v.asNumber().orElse(null)?.let { return JsonPrimitive(it) }
        return JsonNull
    }

    /** Mai il messaggio dell'errore: potrebbe riportare parte della richiesta. */
    fun toError(t: Throwable): LlmError = when (t) {
        is AnthropicServiceException -> when (val code = t.statusCode()) {
            401, 403 -> LlmError.Unauthorized
            402 -> LlmError.QuotaExhausted
            429 -> LlmError.RateLimited(retryAfter(t))
            500, 502, 503, 504, 529 -> LlmError.Overloaded(retryAfter(t))
            else -> LlmError.BadRequest("HTTP $code")
        }
        is AnthropicIoException -> LlmError.Network("io")
        is AnthropicException -> LlmError.Network("risposta non valida")
        else -> LlmError.Network(t::class.simpleName ?: "errore")
    }

    private fun retryAfter(e: AnthropicServiceException): Duration? =
        e.headers().values("retry-after").firstOrNull()?.trim()?.toLongOrNull()?.takeIf { it in 0..3600 }?.seconds
}
