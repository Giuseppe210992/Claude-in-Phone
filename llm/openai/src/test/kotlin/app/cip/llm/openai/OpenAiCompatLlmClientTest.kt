package app.cip.llm.openai

import app.cip.core.model.MaskedImage
import app.cip.core.model.SessionId
import app.cip.llm.api.Effort
import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmMessage
import app.cip.llm.api.LlmRequest
import app.cip.llm.api.StopReason
import app.cip.llm.api.ToolDefinition
import app.cip.llm.api.ToolUse
import app.cip.llm.api.UserBlock
import com.sun.net.httpserver.HttpServer
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.net.InetSocketAddress
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.LinkedBlockingQueue
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.seconds

private const val KEY = "AIza-chiave-finta-123"

class OpenAiCompatLlmClientTest {
    private class Reply(val status: Int, val body: String, val headers: Map<String, String> = emptyMap())
    private class Seen(val path: String, val auth: String?, val body: String)

    private val replies = LinkedBlockingQueue<Reply>()
    private val seen = CopyOnWriteArrayList<Seen>()
    private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        createContext("/") { ex ->
            seen += Seen(ex.requestURI.path, ex.requestHeaders.getFirst("Authorization"), ex.requestBody.readBytes().toString(Charsets.UTF_8))
            val r = replies.poll() ?: Reply(500, "{}")
            r.headers.forEach { (k, v) -> ex.responseHeaders.add(k, v) }
            ex.responseHeaders.add("content-type", if (r.status == 200) "text/event-stream" else "application/json")
            val bytes = r.body.toByteArray()
            ex.sendResponseHeaders(r.status, bytes.size.toLong())
            ex.responseBody.use { it.write(bytes) }
        }
        start()
    }
    private val base = "http://127.0.0.1:${server.address.port}/v1beta/openai"
    private val client = OpenAiCompatLlmClient.gemini(KEY, base)

    @AfterTest fun stop() = server.stop(0)

    private fun sse(vararg chunks: String) = chunks.joinToString("") { "data: $it\n\n" } + "data: [DONE]\n\n"
    private fun test(block: suspend () -> Unit) = runBlocking { block() }

    private fun request(messages: List<LlmMessage> = listOf(LlmMessage.User(listOf(UserBlock.Text("ciao"))))) = LlmRequest(
        model = "gemini-3.8-flash", system = "sistema",
        tools = listOf(ToolDefinition("tap", "Tocca un elemento", buildJsonObject { put("type", "object") })),
        messages = messages, effort = Effort.MEDIUM, maxOutputTokens = 512, sessionId = SessionId("s1"),
    )

    private val textReply = Reply(200, sse(
        """{"choices":[{"index":0,"delta":{"role":"assistant","content":"Ciao "}}]}""",
        """{"choices":[{"index":0,"delta":{"content":"mondo"},"finish_reason":"stop"}]}""",
        """{"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":7,"prompt_tokens_details":{"cached_tokens":40}}}""",
    ))

    @Test fun `testo in streaming, uso e arresto`() = test {
        replies.add(textReply)
        val ev = client.stream(request()).toList()
        assertEquals(listOf("Ciao ", "mondo"), ev.filterIsInstance<LlmEvent.TextDelta>().map { it.text })
        assertEquals(LlmEvent.Usage(100, 7, 40), ev.filterIsInstance<LlmEvent.Usage>().single())
        val stop = ev.last()
        assertIs<LlmEvent.Stopped>(stop)
        assertEquals(StopReason.END_TURN, stop.reason)
    }

    @Test fun `la richiesta ha endpoint, chiave solo nell'intestazione, strumenti e streaming`() = test {
        replies.add(textReply)
        client.stream(request()).toList()
        val s = seen.single()
        assertEquals("/v1beta/openai/chat/completions", s.path)
        assertEquals("Bearer $KEY", s.auth)
        assertFalse(s.body.contains(KEY))
        val b = Json.parseToJsonElement(s.body).jsonObject
        assertEquals("gemini-3.8-flash", b["model"]!!.jsonPrimitive.content)
        assertEquals("true", b["stream"]!!.jsonPrimitive.content)
        assertEquals("auto", b["tool_choice"]!!.jsonPrimitive.content)
        assertEquals("tap", b["tools"]!!.jsonArray[0].jsonObject["function"]!!.jsonObject["name"]!!.jsonPrimitive.content)
        assertEquals("system", b["messages"]!!.jsonArray[0].jsonObject["role"]!!.jsonPrimitive.content)
    }

    @Test fun `chiamata a tool a pezzi, firma del provider conservata e rimandata`() = test {
        replies.add(Reply(200, sse(
            """{"choices":[{"delta":{"tool_calls":[{"index":0,"id":"c1","type":"function","function":{"name":"tap","arguments":"{\"ref\":"},"extra_content":{"google":{"thought_signature":"SIG123"}}}]}}]}""",
            """{"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\"e1\"}"}}]},"finish_reason":"tool_calls"}]}""",
        )))
        val ev = client.stream(request()).toList()
        val done = ev.filterIsInstance<LlmEvent.ToolCallCompleted>().single()
        assertEquals("c1", done.id)
        assertEquals("""{"ref":"e1"}""", done.inputJson)
        val stop = ev.last() as LlmEvent.Stopped
        assertEquals(StopReason.TOOL_USE, stop.reason)

        replies.add(textReply)
        val followUp = request(listOf(
            LlmMessage.User(listOf(UserBlock.Text("clicca"))),
            LlmMessage.Assistant("", listOf(ToolUse("c1", "tap", JsonObject(emptyMap()))), stop.responseRef),
            LlmMessage.User(listOf(UserBlock.ToolResult("c1", "fatto", isError = false))),
        ))
        client.stream(followUp).toList()
        val sent = Json.parseToJsonElement(seen.last().body).jsonObject["messages"]!!.jsonArray
        val asst = sent[2].jsonObject
        assertTrue(asst["tool_calls"]!!.jsonArray[0].toString().contains("SIG123"))
        val tool = sent[3].jsonObject
        assertEquals("tool", tool["role"]!!.jsonPrimitive.content)
        assertEquals("c1", tool["tool_call_id"]!!.jsonPrimitive.content)
        assertEquals("tap", tool["name"]!!.jsonPrimitive.content)
    }

    @Test fun `senza id ne indice due chiamate parallele restano distinte`() = test {
        replies.add(Reply(200, sse(
            """{"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"name":"tap","arguments":"{\"ref\":\"a\"}"}}]}}]}""",
            """{"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"name":"tap","arguments":"{\"ref\":\"b\"}"}}]},"finish_reason":"stop"}]}""",
        )))
        val ev = client.stream(request()).toList()
        val calls = ev.filterIsInstance<LlmEvent.ToolCallCompleted>()
        assertEquals(2, calls.size)
        assertEquals(2, calls.map { it.id }.toSet().size)
        assertEquals(listOf("""{"ref":"a"}""", """{"ref":"b"}"""), calls.map { it.inputJson })
        assertEquals(StopReason.TOOL_USE, (ev.last() as LlmEvent.Stopped).reason)
    }

    @Test fun `risultato errore, immagine e testo vanno nei messaggi giusti`() = test {
        replies.add(textReply)
        val img = MaskedImage(1, 1, "image/png", "QUJD")
        client.stream(request(listOf(
            LlmMessage.Assistant("", listOf(ToolUse("c1", "tap", JsonObject(emptyMap())))),
            LlmMessage.User(listOf(UserBlock.ToolResult("c1", "boom", isError = true), UserBlock.Text("vedi"), UserBlock.Image(img))),
        ))).toList()
        val sent = Json.parseToJsonElement(seen.single().body).jsonObject["messages"]!!.jsonArray
        assertEquals("ERRORE: boom", sent[2].jsonObject["content"]!!.jsonPrimitive.content)
        val user = sent[3].jsonObject
        assertEquals("user", user["role"]!!.jsonPrimitive.content)
        assertTrue(user["content"]!!.jsonArray[1].toString().contains("data:image/png;base64,QUJD"))
    }

    @Test fun `errori HTTP mappati senza far trapelare il corpo`() = test {
        suspend fun fail(r: Reply): LlmError {
            replies.add(r)
            return (client.stream(request()).toList().single() as LlmEvent.Failed).error
        }
        val auth = fail(Reply(400, """[{"error":{"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}]"""))
        assertEquals(LlmError.Unauthorized, auth)
        assertEquals(LlmError.Unauthorized, fail(Reply(403, "{}")))
        val limited = fail(Reply(429, """{"error":"segreto-xyz"}""", mapOf("Retry-After" to "7"))) as LlmError.RateLimited
        assertEquals(7.seconds, limited.retryAfter)
        assertIs<LlmError.Overloaded>(fail(Reply(503, "{}")))
        val bad = fail(Reply(400, """{"error":"segreto-xyz"}""")) as LlmError.BadRequest
        assertFalse(bad.summary.contains("segreto-xyz"))
        assertFalse(bad.summary.contains(KEY))
    }

    @Test fun `stream interrotto prima della fine e' un errore di rete`() = test {
        replies.add(Reply(200, """data: {"choices":[{"delta":{"content":"par"}}]}""" + "\n\n"))
        val ev = client.stream(request()).toList()
        val failed = ev.last() as LlmEvent.Failed
        assertTrue(failed.error.retryable)
    }

    @Test fun `Gemini invia reasoning_effort, il client generico no`() = test {
        replies.add(textReply); replies.add(textReply)
        client.stream(request()).toList()
        OpenAiCompatLlmClient("x", base, KEY).stream(request()).toList()
        assertEquals("medium", Json.parseToJsonElement(seen[0].body).jsonObject["reasoning_effort"]!!.jsonPrimitive.content)
        assertNull(Json.parseToJsonElement(seen[1].body).jsonObject["reasoning_effort"])
    }

    @Test fun `la diagnosi fa tre prove con tempi e risultati, senza la chiave`() = test {
        replies.add(Reply(200, """{"object":"list","data":[{"id":"models/gemini-3.8-flash"},{"id":"models/gemini-3.5-flash-lite"}]}"""))
        replies.add(Reply(200, """{"choices":[{"message":{"role":"assistant","content":"OK"}}]}"""))
        replies.add(Reply(429, """{"error":{"message":"quota esaurita","status":"RESOURCE_EXHAUSTED"}}"""))
        val out = client.probe("gemini-3.8-flash")
        val lines = out.lines()
        assertEquals(3, lines.size, out)
        assertTrue(lines[0].startsWith("1) ") && "HTTP 200" in lines[0] && "2 modelli; gemini-3.8-flash presente" in lines[0], out)
        assertTrue(lines[1].startsWith("2) gemini-3.5-flash-lite") && "HTTP 200" in lines[1] && lines[1].endsWith("OK"), out)
        assertTrue(lines[2].startsWith("3) gemini-3.8-flash (ragionamento low)") && "HTTP 429" in lines[2] && "RESOURCE_EXHAUSTED" in lines[2], out)
        assertFalse(out.contains(KEY))
        assertEquals(listOf("/v1beta/openai/models", "/v1beta/openai/chat/completions", "/v1beta/openai/chat/completions"), seen.map { it.path })
        assertFalse("reasoning_effort" in seen[1].body)
        assertTrue("reasoning_effort" in seen[2].body)
    }

    @Test fun `la diagnosi del servizio generico ha due prove e nessun ragionamento`() = test {
        replies.add(Reply(200, """{"data":[{"id":"agnes-2.5"}]}"""))
        replies.add(Reply(200, """{"choices":[{"message":{"role":"assistant","content":"OK"}}]}"""))
        val out = OpenAiCompatLlmClient("custom", base, KEY).probe("agnes-2.5")
        assertEquals(2, out.lines().size, out)
        assertTrue(out.lines()[1].startsWith("2) agnes-2.5: HTTP 200"), out)
        assertFalse("reasoning_effort" in seen.last().body)
    }

    @Test fun `solo HTTPS tranne in locale, chiave non vuota`() {
        assertFailsWith<IllegalArgumentException> { OpenAiCompatLlmClient("x", "http://esempio.it/v1", "k") }
        assertFailsWith<IllegalArgumentException> { OpenAiCompatLlmClient.gemini(" ") }
        assertNull(runCatching { OpenAiCompatLlmClient("x", "https://esempio.it/v1", "k") }.exceptionOrNull())
    }

    @Test fun `toString del client non contiene la chiave`() {
        assertFalse(client.toString().contains(KEY))
    }
}
