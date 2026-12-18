package app.cip.llm.api

import app.cip.core.model.SessionId
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.serialization.json.JsonObject

val SESSION = SessionId("s1")

fun req(session: SessionId = SESSION) = LlmRequest(
    model = "m", system = "sys", tools = emptyList(),
    messages = listOf(LlmMessage.User(listOf(UserBlock.Text("ciao")))),
    effort = Effort.MEDIUM, maxOutputTokens = 100, sessionId = session,
)

/** Client a copione con eventi o eccezioni, per provare i decoratori senza dipendere da llm:fake. */
class StepClient(private vararg val steps: () -> Flow<LlmEvent>) : LlmClient {
    override val provider = "step"
    var calls = 0
    override fun stream(request: LlmRequest): Flow<LlmEvent> = steps[minOf(calls++, steps.size - 1)]()
}

fun events(vararg e: LlmEvent): () -> Flow<LlmEvent> = { flow { e.forEach { emit(it) } } }
fun throwing(e: Exception): () -> Flow<LlmEvent> = { flow { throw e } }
val OK = arrayOf<LlmEvent>(LlmEvent.TextDelta("ok"), LlmEvent.Usage(10, 5, 0), LlmEvent.Stopped(StopReason.END_TURN))
@Suppress("unused") val EMPTY: JsonObject = JsonObject(emptyMap())
