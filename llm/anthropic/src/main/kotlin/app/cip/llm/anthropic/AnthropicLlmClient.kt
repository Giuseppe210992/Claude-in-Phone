package app.cip.llm.anthropic

import app.cip.llm.api.LlmClient
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmRequest
import com.anthropic.client.AnthropicClient
import com.anthropic.client.okhttp.AnthropicOkHttpClient
import com.anthropic.helpers.BetaMessageAccumulator
import com.anthropic.models.beta.messages.BetaMessage
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.flow
import java.util.Collections

/**
 * Client LLM sull'SDK ufficiale (endpoint beta, streaming sempre). Retry a 0: li fa `RetryingLlmClient`.
 * Ricorda le ultime risposte complete per rimandarle invariate (cache dei blocchi thinking): è per sessione.
 */
class AnthropicLlmClient internal constructor(private val sdk: AnthropicClient, private val keep: Int = 64) : LlmClient {
    override val provider = "anthropic"

    private val responses: MutableMap<String, BetaMessage> = Collections.synchronizedMap(
        object : LinkedHashMap<String, BetaMessage>(16, 0.75f, false) {
            override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, BetaMessage>?) = size > keep
        },
    )

    override fun stream(request: LlmRequest): Flow<LlmEvent> = flow {
        val params = try {
            AnthropicMapper.toParams(request) { responses[it] }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            emit(LlmEvent.Failed(app.cip.llm.api.LlmError.BadRequest("richiesta non costruibile")))
            return@flow
        }
        val acc = BetaMessageAccumulator.create()
        val deltas = ArrayList<String>()
        var failure: Throwable? = null
        var message: BetaMessage? = null
        try {
            sdk.beta().messages().createStreaming(params).use { stream ->
                for (event in stream) {
                    acc.accumulate(event)
                    event.contentBlockDelta().ifPresent { d -> d.delta().text().ifPresent { deltas += it.text() } }
                    if (deltas.isNotEmpty()) {
                        deltas.forEach { emit(LlmEvent.TextDelta(it)) }
                        deltas.clear()
                    }
                }
            }
            // Lancia IllegalStateException se lo stream si è interrotto prima di message_stop.
            message = acc.message()
        } catch (e: CancellationException) {
            throw e
        } catch (e: IllegalStateException) {
            failure = java.io.IOException("stream interrotto")
        } catch (e: Exception) {
            failure = e
        }
        if (failure != null) {
            emit(LlmEvent.Failed(AnthropicMapper.toError(failure)))
            return@flow
        }
        val complete = message ?: return@flow
        val ref = complete.id()
        responses[ref] = complete
        AnthropicMapper.toEvents(complete, ref).forEach { emit(it) }
    }.flowOn(Dispatchers.IO)

    companion object {
        /** [baseUrl] solo per i test (server locale). */
        fun create(apiKey: String, baseUrl: String? = null): AnthropicLlmClient {
            val b = AnthropicOkHttpClient.builder().apiKey(apiKey).maxRetries(0)
            if (baseUrl != null) b.baseUrl(baseUrl)
            return AnthropicLlmClient(b.build())
        }
    }
}
