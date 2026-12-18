package app.cip.core.tools

import app.cip.core.model.RiskLevel
import app.cip.core.model.SurfaceKind
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.time.Duration

/**
 * Contratto di un tool con il modello. Nome e schema sono stabili: cambiarli richiede di aggiornare
 * `tool_definitions.golden.json` in modo esplicito.
 */
data class ToolSpec(
    /** snake_case, stabile. */
    val name: String,
    val description: String,
    /** JSON Schema (sottoinsieme: vedi [SchemaValidator]) con `additionalProperties: false` e `required`. */
    val inputSchema: JsonObject,
    val baseRisk: RiskLevel,
    /** [Duration.INFINITE] per i tool che attendono l'utente. */
    val timeout: Duration,
    val supportedSurfaces: Set<SurfaceKind>,
) {
    /** Forma esportata, usata dal golden file e dall'adattatore LLM. L'ordine delle chiavi è fisso. */
    fun toJson(): JsonObject = buildJsonObject {
        put("name", name)
        put("description", description)
        put("input_schema", inputSchema)
        put("base_risk", baseRisk.name.lowercase())
        put("timeout_ms", if (timeout.isInfinite()) JsonNull else JsonPrimitive(timeout.inWholeMilliseconds))
        put("surfaces", JsonArray(supportedSurfaces.map { it.name.lowercase() }.sorted().map(::JsonPrimitive)))
    }
}
