package app.cip.llm.openai

import app.cip.llm.api.LlmClient
import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmRequest
import app.cip.llm.openai.OpenAiMapper.str
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.job
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.util.Collections
import java.util.concurrent.atomic.AtomicLong

/**
 * Client per `POST {baseUrl}/chat/completions` in streaming (SSE). Retry a 0: li fa `RetryingLlmClient`.
 * La chiave viaggia solo nell'intestazione Authorization e non compare in nessun messaggio d'errore.
 */
class OpenAiCompatLlmClient(
    override val provider: String,
    baseUrl: String,
    private val apiKey: String,
    private val reasoningEffort: Boolean = false,
    private val keep: Int = 64,
) : LlmClient {
    private val endpoint: URI = URI.create(baseUrl.trimEnd('/') + "/chat/completions")
    private val json = Json { ignoreUnknownKeys = true }
    private val ids = AtomicLong()

    init {
        require(apiKey.isNotBlank()) { "chiave vuota" }
        val host = endpoint.host.orEmpty()
        require(endpoint.scheme == "https" || host == "127.0.0.1" || host == "localhost") {
            "solo HTTPS (HTTP ammesso unicamente in locale)"
        }
    }

    private val rawCalls: MutableMap<String, List<JsonObject>> = Collections.synchronizedMap(
        object : LinkedHashMap<String, List<JsonObject>>(16, 0.75f, false) {
            override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, List<JsonObject>>?) = size > keep
        },
    )

    private class Call(var id: String?, var name: String?, val args: StringBuilder = StringBuilder(), var extra: JsonObject? = null)

    override fun stream(request: LlmRequest): Flow<LlmEvent> = flow {
        val body = OpenAiMapper.toBody(request, reasoningEffort) { rawCalls[it] }.toString().toByteArray(Charsets.UTF_8)
        val conn = (endpoint.toURL().openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15_000
            readTimeout = 90_000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $apiKey")
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Accept", "text/event-stream")
        }
        // Chiudere la connessione da un altro thread e' l'unico modo di interrompere una lettura bloccata.
        val handle = currentCoroutineContext().job.invokeOnCompletion { if (it != null) conn.disconnect() }
        try {
            conn.outputStream.use { it.write(body) }
            val status = conn.responseCode
            if (status != 200) {
                val hint = runCatching {
                    conn.errorStream?.bufferedReader()?.use { r -> r.readText().take(4000) }.orEmpty()
                }.getOrDefault("").let { it.contains("API key not valid") || it.contains("API_KEY_INVALID") }
                emit(LlmEvent.Failed(OpenAiMapper.httpError(status, conn.getHeaderField("Retry-After"), hint)))
                return@flow
            }
            val calls = ArrayList<Call>()
            val byIndex = HashMap<Int, Call>()
            val text = StringBuilder()
            var finish: String? = null
            var usage: LlmEvent.Usage? = null
            var done = false
            conn.inputStream.bufferedReader(Charsets.UTF_8).use { reader ->
                while (true) {
                    val line = reader.readLine() ?: break
                    if (!line.startsWith("data:")) continue
                    val data = line.removePrefix("data:").trim()
                    if (data == "[DONE]") { done = true; break }
                    val chunk = runCatching { json.parseToJsonElement(data).jsonObject }.getOrNull() ?: continue
                    chunk["usage"]?.let { u ->
                        val o = (u as? JsonObject) ?: return@let
                        val cached = (o["prompt_tokens_details"] as? JsonObject)?.get("cached_tokens")?.let { (it as? JsonPrimitive)?.intOrNull } ?: 0
                        usage = LlmEvent.Usage(
                            (o["prompt_tokens"] as? JsonPrimitive)?.intOrNull ?: 0,
                            (o["completion_tokens"] as? JsonPrimitive)?.intOrNull ?: 0,
                            cached,
                        )
                    }
                    val choice = ((chunk["choices"] as? JsonArray)?.firstOrNull() as? JsonObject) ?: continue
                    choice["finish_reason"].str()?.let { finish = it }
                    val delta = choice["delta"] as? JsonObject ?: continue
                    delta["content"].str()?.takeIf { it.isNotEmpty() }?.let { text.append(it); emit(LlmEvent.TextDelta(it)) }
                    (delta["tool_calls"] as? JsonArray)?.forEach { el ->
                        val tc = el as? JsonObject ?: return@forEach
                        val fn = tc["function"] as? JsonObject
                        val name = fn?.get("name").str()?.takeIf { it.isNotEmpty() }
                        val idx = (tc["index"] as? JsonPrimitive)?.intOrNull ?: calls.lastIndex.coerceAtLeast(0)
                        var call = byIndex[idx]
                        // Un nome nuovo sullo stesso indice = una seconda chiamata (alcune API riusano l'indice 0).
                        if (call == null || (name != null && call.name != null)) {
                            call = Call(null, null).also { calls += it }
                            byIndex[idx] = call
                        }
                        tc["id"].str()?.takeIf { it.isNotEmpty() }?.let { call.id = it }
                        if (name != null) call.name = name
                        fn?.get("arguments").str()?.let { call.args.append(it) }
                        (tc["extra_content"] as? JsonObject)?.let { call.extra = it }
                    }
                }
            }
            if (!done && finish == null) {
                emit(LlmEvent.Failed(LlmError.Network("stream interrotto")))
                return@flow
            }
            val finished = calls.filter { it.name != null }.map { c ->
                val id = c.id ?: "call_${ids.incrementAndGet()}"
                Triple(id, c.name!!, c)
            }
            finished.forEach { (id, name, c) ->
                emit(LlmEvent.ToolCallStarted(id, name))
                emit(LlmEvent.ToolCallCompleted(id, name, c.args.toString().ifBlank { "{}" }))
            }
            usage?.let { emit(it) }
            val ref = "oa_${ids.incrementAndGet()}"
            if (finished.isNotEmpty()) {
                rawCalls[ref] = finished.map { (id, name, c) ->
                    buildJsonObject {
                        put("id", id)
                        put("type", "function")
                        putJsonObject("function") { put("name", name); put("arguments", c.args.toString().ifBlank { "{}" }) }
                        c.extra?.let { put("extra_content", it) }
                    }
                }
            }
            emit(LlmEvent.Stopped(OpenAiMapper.stopReason(finish, finished.isNotEmpty()), ref))
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            currentCoroutineContext().ensureActive()
            // Solo il tipo di eccezione: il messaggio puo' contenere l'indirizzo o altro.
            emit(LlmEvent.Failed(LlmError.Network(if (e is IOException) "connessione" else "interno")))
        } finally {
            handle.dispose()
            conn.disconnect()
        }
    }.flowOn(Dispatchers.IO)

    /**
     * Diagnosi: una richiesta minima senza strumenti, con il racconto di dove si ferma (rete, intestazioni, corpo).
     * Mostra solo cio' che serve a capire: stato HTTP, tempi, e il testo d'errore del server (mai la chiave).
     */
    suspend fun probe(model: String): String = withContext(Dispatchers.IO) {
        val t0 = System.nanoTime()
        fun ms() = (System.nanoTime() - t0) / 1_000_000
        val body = buildJsonObject {
            put("model", model)
            put("max_tokens", 256)
            if (reasoningEffort) put("reasoning_effort", "low")
            putJsonArray("messages") { add(buildJsonObject { put("role", "user"); put("content", "Rispondi solo: OK") }) }
        }.toString().toByteArray(Charsets.UTF_8)
        val conn = (endpoint.toURL().openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"; connectTimeout = 15_000; readTimeout = 60_000; doOutput = true
            setRequestProperty("Authorization", "Bearer $apiKey"); setRequestProperty("Content-Type", "application/json")
        }
        try {
            conn.outputStream.use { it.write(body) }
            val status = conn.responseCode
            val headersAt = ms()
            val text = (if (status in 200..299) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() }.orEmpty()
            val reply = runCatching {
                json.parseToJsonElement(text).jsonObject["choices"]
                    ?.let { (it as JsonArray).firstOrNull() as? JsonObject }
                    ?.get("message")?.let { (it as? JsonObject)?.get("content").str() }
            }.getOrNull()
            val shown = (reply ?: text).replace(Regex("\\s+"), " ").take(300)
            "HTTP $status · intestazioni dopo $headersAt ms · risposta completa dopo ${ms()} ms\n$shown"
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            "Errore dopo ${ms()} ms: ${e::class.simpleName}: ${e.message.orEmpty().take(150)}"
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        const val GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"

        /** [baseUrl] solo per i test (server locale). */
        fun gemini(apiKey: String, baseUrl: String = GEMINI_BASE_URL) =
            OpenAiCompatLlmClient("gemini", baseUrl, apiKey, reasoningEffort = true)
    }
}
