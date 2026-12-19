package app.cip.llm.anthropic

import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.LinkedBlockingQueue

/** Server HTTP locale che parla il protocollo SSE dell'API: prova l'SDK vero senza rete né chiavi reali. */
class FakeAnthropicServer : AutoCloseable {
    data class Reply(val status: Int, val body: String, val headers: Map<String, String> = emptyMap())
    data class Seen(val path: String, val headers: Map<String, String>, val body: String)

    private val replies = LinkedBlockingQueue<Reply>()
    val seen = CopyOnWriteArrayList<Seen>()
    private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        createContext("/") { ex ->
            val body = ex.requestBody.readBytes().toString(Charsets.UTF_8)
            seen += Seen(ex.requestURI.path, ex.requestHeaders.entries.associate { it.key.lowercase() to it.value.joinToString(",") }, body)
            val r = replies.poll() ?: Reply(500, """{"type":"error","error":{"type":"api_error","message":"vuoto"}}""")
            r.headers.forEach { (k, v) -> ex.responseHeaders.add(k, v) }
            ex.responseHeaders.add("content-type", if (r.status == 200) "text/event-stream" else "application/json")
            val bytes = r.body.toByteArray()
            ex.sendResponseHeaders(r.status, bytes.size.toLong())
            ex.responseBody.use { it.write(bytes) }
        }
        start()
    }
    val baseUrl: String get() = "http://127.0.0.1:${server.address.port}"

    fun enqueue(reply: Reply) = replies.add(reply)
    override fun close() = server.stop(0)

    companion object {
        private fun sse(vararg events: Pair<String, String>) = events.joinToString("") { (n, d) -> "event: $n\ndata: $d\n\n" }

        private fun start(id: String) =
            "message_start" to """{"type":"message_start","message":{"id":"$id","type":"message","role":"assistant","model":"claude-opus-5-5","content":[],"stop_reason":null,"stop_sequence":null,"usage":{"input_tokens":120,"output_tokens":1,"cache_read_input_tokens":80}}}"""

        private fun end(stop: String, out: Int) = arrayOf(
            "message_delta" to """{"type":"message_delta","delta":{"stop_reason":"$stop","stop_sequence":null},"usage":{"output_tokens":$out}}""",
            "message_stop" to """{"type":"message_stop"}""",
        )

        fun textAndToolUse(id: String = "msg_1", inputJson: String = """{"snapshot_id":"s1","ref":"e1"}""") = Reply(200, sse(
            start(id),
            "content_block_start" to """{"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}""",
            "content_block_delta" to """{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Clicco "}}""",
            "content_block_delta" to """{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"su Contatti."}}""",
            "content_block_stop" to """{"type":"content_block_stop","index":0}""",
            "content_block_start" to """{"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_1","name":"tap","input":{}}}""",
            "content_block_delta" to """{"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":${com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(inputJson.take(10))}}}""",
            "content_block_delta" to """{"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":${com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(inputJson.drop(10))}}}""",
            "content_block_stop" to """{"type":"content_block_stop","index":1}""",
            *end("tool_use", 42),
        ))

        fun plainText(text: String, stop: String = "end_turn", id: String = "msg_2") = Reply(200, sse(
            start(id),
            "content_block_start" to """{"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}""",
            "content_block_delta" to """{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"$text"}}""",
            "content_block_stop" to """{"type":"content_block_stop","index":0}""",
            *end(stop, 5),
        ))

        fun error(status: Int, type: String, headers: Map<String, String> = emptyMap()) =
            Reply(status, """{"type":"error","error":{"type":"$type","message":"testo che non deve comparire: segreto-xyz"}}""", headers)
    }
}
