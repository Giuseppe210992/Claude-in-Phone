package app.cip.llm.anthropic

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
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.seconds

class AnthropicLlmClientTest {
    private val server = FakeAnthropicServer()
    private val client = AnthropicLlmClient.create("sk-ant-api03-chiave-finta", server.baseUrl)

    @AfterTest fun tearDown() = server.close()

    private val tapTool = ToolDefinition(
        "tap", "Tocca un elemento.",
        buildJsonObject {
            put("type", "object")
            putJsonObject("properties") {
                putJsonObject("snapshot_id") { put("type", "string"); put("description", "id") }
                putJsonObject("ref") { put("type", "string"); put("description", "ref") }
            }
            putJsonArray("required") { add(JsonPrimitive("snapshot_id")) }
            put("additionalProperties", false)
        },
    )

    private fun request(messages: List<LlmMessage> = listOf(LlmMessage.User(listOf(UserBlock.Text("ciao"))))) = LlmRequest(
        model = "claude-opus-5-5", system = "Sistema stabile", tools = listOf(tapTool), messages = messages,
        effort = Effort.HIGH, maxOutputTokens = 2048, sessionId = SessionId("s-segreto"),
    )

    private fun run(r: LlmRequest = request()) = runBlocking { client.stream(r).toList() }
    private fun body(i: Int = 0): JsonObject = Json.parseToJsonElement(server.seen[i].body).jsonObject

    @Test fun streamsTextThenToolCallThenUsageAndStop() {
        server.enqueue(FakeAnthropicServer.textAndToolUse())
        val ev = run()
        assertEquals(listOf("Clicco ", "su Contatti."), ev.filterIsInstance<LlmEvent.TextDelta>().map { it.text })
        val done = ev.filterIsInstance<LlmEvent.ToolCallCompleted>().single()
        assertEquals("toolu_1", done.id)
        assertEquals("tap", done.name)
        assertEquals(buildJsonObject { put("snapshot_id", "s1"); put("ref", "e1") }, Json.parseToJsonElement(done.inputJson))
        assertEquals(LlmEvent.Usage(120, 42, 80), ev.filterIsInstance<LlmEvent.Usage>().single())
        assertEquals(LlmEvent.Stopped(StopReason.TOOL_USE, "msg_1"), ev.last())
    }

    @Test fun requestHasTheRequiredShape() {
        server.enqueue(FakeAnthropicServer.plainText("ok"))
        run()
        val s = server.seen.single()
        assertEquals("/v1/messages", s.path)
        // L'SDK sceglie l'intestazione di autenticazione (x-api-key o Bearer): qui conta che la chiave arrivi, e solo lì.
        val auth = s.headers["x-api-key"] ?: s.headers["authorization"]!!.removePrefix("Bearer ")
        assertEquals("sk-ant-api03-chiave-finta", auth)
        assertFalse("sk-ant" in s.body)
        assertTrue("server-side-fallback-2026-07-01" in s.headers["anthropic-beta"]!!)
        val b = body()
        assertEquals("claude-opus-5-5", b["model"]!!.jsonPrimitive.content)
        assertTrue(b["stream"]!!.jsonPrimitive.boolean)
        assertEquals(2048, b["max_tokens"]!!.jsonPrimitive.content.toInt())
        assertEquals("high", b["output_config"]!!.jsonObject["effort"]!!.jsonPrimitive.content)
        assertEquals("auto", b["tool_choice"]!!.jsonObject["type"]!!.jsonPrimitive.content)
        assertEquals("default", b["fallbacks"]!!.jsonPrimitive.content)
        val tool = b["tools"]!!.jsonArray.single().jsonObject
        assertTrue(tool["strict"]!!.jsonPrimitive.boolean)
        assertTrue(tool["eager_input_streaming"]!!.jsonPrimitive.boolean)
        assertFalse(tool["input_schema"]!!.jsonObject["additionalProperties"]!!.jsonPrimitive.boolean)
        assertEquals("snapshot_id", tool["input_schema"]!!.jsonObject["required"]!!.jsonArray.single().jsonPrimitive.content)
        // Niente parametri che questi modelli rifiutano, e il sessionId non lascia mai il dispositivo.
        listOf("temperature", "top_p", "top_k", "thinking").forEach { assertFalse(it in b, it) }
        assertFalse("s-segreto" in s.body)
    }

    @Test fun systemAndToolsAreIdenticalAcrossCalls() {
        repeat(2) { server.enqueue(FakeAnthropicServer.plainText("ok")) }
        run(); run(request(listOf(LlmMessage.User(listOf(UserBlock.Text("altro"))))))
        assertEquals(body(0)["system"], body(1)["system"])
        assertEquals(body(0)["tools"], body(1)["tools"])
    }

    @Test fun toolResultsImagesAndAssistantTurnsAreConverted() {
        server.enqueue(FakeAnthropicServer.plainText("ok"))
        run(request(listOf(
            LlmMessage.User(listOf(UserBlock.Text("obiettivo"))),
            LlmMessage.Assistant("provo", listOf(ToolUse("toolu_9", "tap", buildJsonObject { put("snapshot_id", "s1") }))),
            LlmMessage.User(listOf(
                UserBlock.ToolResult("toolu_9", "tap eseguito", false),
                UserBlock.Image(MaskedImage(2, 2, "image/png", "QUJD")),
            )),
        )))
        val msgs = body()["messages"]!!.jsonArray.map { it.jsonObject }
        assertEquals(listOf("user", "assistant", "user"), msgs.map { it["role"]!!.jsonPrimitive.content })
        val assistant = msgs[1]["content"]!!.jsonArray.map { it.jsonObject }
        assertEquals(listOf("text", "tool_use"), assistant.map { it["type"]!!.jsonPrimitive.content })
        assertEquals("toolu_9", assistant[1]["id"]!!.jsonPrimitive.content)
        val last = msgs[2]["content"]!!.jsonArray.map { it.jsonObject }
        assertEquals("tool_result", last[0]["type"]!!.jsonPrimitive.content)
        assertEquals("toolu_9", last[0]["tool_use_id"]!!.jsonPrimitive.content)
        assertEquals("image", last[1]["type"]!!.jsonPrimitive.content)
        assertEquals("QUJD", last[1]["source"]!!.jsonObject["data"]!!.jsonPrimitive.content)
    }

    @Test fun theFullPreviousResponseIsSentBackWhenKnown() {
        server.enqueue(FakeAnthropicServer.textAndToolUse())
        val first = run()
        val ref = (first.last() as LlmEvent.Stopped).responseRef
        server.enqueue(FakeAnthropicServer.plainText("fine"))
        run(request(listOf(
            LlmMessage.User(listOf(UserBlock.Text("obiettivo"))),
            LlmMessage.Assistant("diverso da quello vero", emptyList(), ref),
            LlmMessage.User(listOf(UserBlock.ToolResult("toolu_1", "ok", false))),
        )))
        val assistant = body(1)["messages"]!!.jsonArray[1].jsonObject["content"]!!.jsonArray.map { it.jsonObject }
        assertEquals("Clicco su Contatti.", assistant[0]["text"]!!.jsonPrimitive.content)
        assertEquals("tap", assistant[1]["name"]!!.jsonPrimitive.content)
    }

    @Test fun refusalMapsToStoppedRefusalWithoutAResponseRef() {
        server.enqueue(FakeAnthropicServer.plainText("no", stop = "refusal"))
        assertEquals(LlmEvent.Stopped(StopReason.REFUSAL, null), run().last())
    }

    @Test fun maxTokensIsReported() {
        server.enqueue(FakeAnthropicServer.plainText("tagliato", stop = "max_tokens"))
        assertEquals(StopReason.MAX_TOKENS, (run().last() as LlmEvent.Stopped).reason)
    }

    @Test fun httpErrorsAreClassifiedAndNeverEchoTheMessage() {
        val cases = listOf(
            FakeAnthropicServer.error(401, "authentication_error") to LlmError.Unauthorized,
            FakeAnthropicServer.error(429, "rate_limit_error", mapOf("retry-after" to "7")) to LlmError.RateLimited(7.seconds),
            FakeAnthropicServer.error(529, "overloaded_error") to LlmError.Overloaded(null),
            FakeAnthropicServer.error(400, "invalid_request_error") to LlmError.BadRequest("HTTP 400"),
            FakeAnthropicServer.error(402, "billing_error") to LlmError.QuotaExhausted,
        )
        cases.forEach { (reply, expected) ->
            server.enqueue(reply)
            val ev = run()
            assertEquals(listOf<LlmEvent>(LlmEvent.Failed(expected)), ev)
            assertFalse("segreto-xyz" in ev.toString())
        }
    }

    @Test fun theSdkDoesNotRetryOnItsOwn() {
        server.enqueue(FakeAnthropicServer.error(529, "overloaded_error"))
        server.enqueue(FakeAnthropicServer.plainText("ok"))
        assertIs<LlmEvent.Failed>(run().single())
        assertEquals(1, server.seen.size)
    }

    @Test fun connectionFailureIsANetworkError() {
        val dead = AnthropicLlmClient.create("k", "http://127.0.0.1:1")
        val ev = runBlocking { dead.stream(request()).toList() }
        assertEquals(LlmEvent.Failed(LlmError.Network("io")), ev.single())
    }

    @Test fun interruptedSseMidStreamDoesNotLookLikeASuccess() {
        server.enqueue(FakeAnthropicServer.Reply(200, "event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"id\":\"m\",\"type\":\"message\",\"role\":\"assistant\",\"model\":\"x\",\"content\":[],\"stop_reason\":null,\"stop_sequence\":null,\"usage\":{\"input_tokens\":1,\"output_tokens\":1}}}\n\n"))
        val last = run().last()
        assertFalse(last is LlmEvent.Stopped && last.reason == StopReason.END_TURN, "uno stream senza fine non può risultare END_TURN")
    }

    @Test fun apiKeyNeverAppearsInEvents() {
        server.enqueue(FakeAnthropicServer.plainText("ok"))
        assertFalse(run().toString().contains("sk-ant"))
        assertNull(null)
        @Suppress("UNUSED_VARIABLE") val unused: JsonArray? = null
    }
}
