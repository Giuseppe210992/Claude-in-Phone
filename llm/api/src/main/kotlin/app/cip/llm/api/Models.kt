package app.cip.llm.api

import app.cip.core.model.MaskedImage
import app.cip.core.model.SessionId
import kotlinx.serialization.json.JsonObject

/** Un tool come lo vede il modello. `llm:api` non conosce `core:tools`: la conversione sta in `core:agent`. */
data class ToolDefinition(val name: String, val description: String, val inputSchema: JsonObject)

enum class Effort { LOW, MEDIUM, HIGH }

data class ToolUse(val id: String, val name: String, val input: JsonObject)

/** Blocchi di un messaggio utente. Il testo qui è già redatto. */
sealed interface UserBlock {
    data class Text(val text: String) : UserBlock
    data class Image(val image: MaskedImage) : UserBlock
    data class ToolResult(val toolUseId: String, val content: String, val isError: Boolean) : UserBlock
}

sealed interface LlmMessage {
    /** I `ToolResult` vanno prima degli altri blocchi: lo garantisce il PromptBuilder. */
    data class User(val blocks: List<UserBlock>) : LlmMessage

    /**
     * Risposta del modello. [responseRef] è il riferimento opaco restituito da `LlmEvent.Stopped`: l'adattatore lo usa
     * per rimandare al provider la risposta completa e invariata (blocchi thinking compresi). Se manca o è sconosciuto,
     * l'adattatore ricostruisce il messaggio da [text] e [toolUses].
     */
    data class Assistant(val text: String, val toolUses: List<ToolUse>, val responseRef: String? = null) : LlmMessage
}

data class LlmRequest(
    val model: String,
    /** Identico byte per byte tra le chiamate (cache): niente orari né id. */
    val system: String,
    /** Ordine stabile (cache). */
    val tools: List<ToolDefinition>,
    val messages: List<LlmMessage>,
    val effort: Effort,
    val maxOutputTokens: Int,
    /** Per budget e audit: non viene mai inviato al provider. */
    val sessionId: SessionId,
) {
    init {
        require(maxOutputTokens > 0) { "maxOutputTokens deve essere positivo" }
    }
}
