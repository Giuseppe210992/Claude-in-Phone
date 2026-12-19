package app.cip.core.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/** Chiamata di un tool chiesta dal modello. [input] è già stato validato contro lo schema del tool. */
@Serializable
data class ToolCall(
    /** Id assegnato dal provider LLM; lega la chiamata al suo tool_result. */
    val id: String,
    val name: String,
    val input: JsonObject,
)
