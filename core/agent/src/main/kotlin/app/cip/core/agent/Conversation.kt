package app.cip.core.agent

import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult

/**
 * Cronologia neutra rispetto al provider. Il PromptBuilder (WP5) la converte in messaggi LLM.
 * Tutto ciò che contiene è già redatto.
 */
sealed interface ConversationItem {
    data class UserPrompt(val text: String) : ConversationItem
    data class Observation(val snapshot: Snapshot) : ConversationItem

    /** Una risposta del modello: testo e chiamate tool, nell'ordine in cui le ha emesse. */
    data class ModelTurn(val text: String, val calls: List<ToolCall>) : ConversationItem

    /** Esiti dei tool di una stessa risposta del modello, da restituire insieme in un solo messaggio. */
    data class ToolResults(val results: List<ToolResult>) : ConversationItem
}
