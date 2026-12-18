package app.cip.llm.fake

import app.cip.llm.api.LlmClient
import app.cip.llm.api.LlmError
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmRequest
import app.cip.llm.api.StopReason
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Client finto: a ogni chiamata a `stream` restituisce il copione successivo. Registra le richieste.
 * Esaurito il copione emette `Failed(BadRequest)`, così un test che chiama troppe volte fallisce in modo evidente.
 */
class ScriptedLlmClient(scripts: List<List<LlmEvent>>, override val provider: String = "fake") : LlmClient {
    private val queue = ArrayDeque(scripts)
    val requests = CopyOnWriteArrayList<LlmRequest>()

    override fun stream(request: LlmRequest): Flow<LlmEvent> = flow {
        requests += request
        val script = synchronized(queue) { queue.removeFirstOrNull() }
        if (script == null) emit(LlmEvent.Failed(LlmError.BadRequest("copione esaurito"))) else script.forEach { emit(it) }
    }

    companion object {
        /** Risposta con una chiamata tool. */
        fun toolCall(id: String, name: String, inputJson: String, ref: String? = null): List<LlmEvent> = listOf(
            LlmEvent.ToolCallStarted(id, name),
            LlmEvent.ToolCallCompleted(id, name, inputJson),
            LlmEvent.Usage(100, 20, 0),
            LlmEvent.Stopped(StopReason.TOOL_USE, ref),
        )

        fun text(text: String, ref: String? = null): List<LlmEvent> = listOf(
            LlmEvent.TextDelta(text),
            LlmEvent.Usage(100, 10, 0),
            LlmEvent.Stopped(StopReason.END_TURN, ref),
        )

        fun failure(error: LlmError): List<LlmEvent> = listOf(LlmEvent.Failed(error))
    }
}
