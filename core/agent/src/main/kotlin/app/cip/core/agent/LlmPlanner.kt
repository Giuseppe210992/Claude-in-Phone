package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.SessionId
import app.cip.core.model.ToolCall
import app.cip.core.tools.SchemaValidator
import app.cip.llm.api.Effort
import app.cip.llm.api.LlmClient
import app.cip.llm.api.LlmEvent
import app.cip.llm.api.LlmRequest
import app.cip.llm.api.StopReason
import app.cip.llm.api.ToolDefinition
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.util.concurrent.ConcurrentHashMap

/**
 * `Planner` basato su un [LlmClient]. Un'istanza per sessione: ricorda il riferimento opaco di ogni risposta
 * del modello, così che l'adattatore rimandi al provider la risposta completa e invariata.
 */
class LlmPlanner(
    private val client: LlmClient,
    private val sessionId: SessionId,
    private val model: String,
    private val tools: List<ToolDefinition>,
    private val effort: Effort = Effort.MEDIUM,
    private val maxOutputTokens: Int = 4096,
    private val system: String = SystemPrompt.TEXT,
) : Planner {
    private val refs = ConcurrentHashMap<Int, String>()

    override fun plan(request: PlanRequest): Flow<PlanEvent> = flow {
        val turn = request.history.count { it is ConversationItem.ModelTurn }
        val llmRequest = LlmRequest(
            model = model,
            system = system,
            tools = tools,
            messages = PromptBuilder.build(request.history) { refs[it] },
            effort = effort,
            maxOutputTokens = maxOutputTokens,
            sessionId = sessionId,
        )
        val text = StringBuilder()
        val calls = ArrayList<ToolCall>()
        var stop: StopReason? = null
        var ref: String? = null

        client.stream(llmRequest).collect { event ->
            when (event) {
                is LlmEvent.TextDelta -> { text.append(event.text); emit(PlanEvent.TextDelta(event.text)) }
                is LlmEvent.ToolCallStarted, is LlmEvent.Usage -> Unit
                is LlmEvent.ToolCallCompleted -> calls += ToolCall(event.id, event.name, parseInput(event.inputJson))
                is LlmEvent.Stopped -> { stop = event.reason; ref = event.responseRef }
                is LlmEvent.Failed -> {
                    emit(PlanEvent.Failure(AgentError.Llm(event.error.summary)))
                    return@collect
                }
            }
        }
        if (stop == null) return@flow  // già segnalato con Failure, o flusso interrotto: il runtime lo gestisce
        // Con una risposta troncata o rifiutata non si eseguono tool: l'input potrebbe essere incompleto.
        when (stop) {
            StopReason.MAX_TOKENS -> emit(PlanEvent.Failure(AgentError.Llm("risposta del modello troncata (max_tokens)")))
            StopReason.REFUSAL -> emit(PlanEvent.Failure(AgentError.Llm("il modello ha rifiutato la richiesta")))
            else -> {
                ref?.let { refs[turn] = it }
                emit(PlanEvent.Completed(text.toString(), calls))
            }
        }
    }

    private fun parseInput(json: String): JsonObject = when (val parsed = SchemaValidator.parseObject(json)) {
        is SchemaValidator.Parsed.Ok -> parsed.value
        // Marcatore che nessuno schema ammette: il PolicyGate nega la chiamata con un messaggio utile al modello.
        is SchemaValidator.Parsed.Invalid -> JsonObject(mapOf(INVALID_INPUT_KEY to JsonPrimitive(true)))
    }

    companion object {
        const val INVALID_INPUT_KEY = "_invalid_json"
    }
}
