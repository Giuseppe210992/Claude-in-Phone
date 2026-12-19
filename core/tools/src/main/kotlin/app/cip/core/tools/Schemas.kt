package app.cip.core.tools

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Costruttori di schemi nel sottoinsieme di JSON Schema che [SchemaValidator] sa verificare. */
internal object Schemas {

    fun obj(properties: Map<String, JsonObject> = emptyMap(), required: List<String> = emptyList()): JsonObject = buildJsonObject {
        put("type", "object")
        put("properties", JsonObject(properties))
        put("required", JsonArray(required.map(::JsonPrimitive)))
        put("additionalProperties", false)
    }

    fun string(description: String, minLength: Int? = null, maxLength: Int? = null, pattern: String? = null, enum: List<String>? = null): JsonObject =
        buildJsonObject {
            put("type", "string")
            put("description", description)
            if (enum != null) put("enum", JsonArray(enum.map(::JsonPrimitive)))
            if (minLength != null) put("minLength", minLength)
            if (maxLength != null) put("maxLength", maxLength)
            if (pattern != null) put("pattern", pattern)
        }

    fun integer(description: String, minimum: Int? = null, maximum: Int? = null): JsonObject = buildJsonObject {
        put("type", "integer")
        put("description", description)
        if (minimum != null) put("minimum", minimum)
        if (maximum != null) put("maximum", maximum)
    }

    fun number(description: String, minimum: Double? = null, maximum: Double? = null): JsonObject = buildJsonObject {
        put("type", "number")
        put("description", description)
        if (minimum != null) put("minimum", minimum)
        if (maximum != null) put("maximum", maximum)
    }

    fun boolean(description: String): JsonObject = buildJsonObject {
        put("type", "boolean")
        put("description", description)
    }
}

/** Errore di decodifica di un input già valido per lo schema ma incoerente (es. tap con ref e coordinate insieme). */
class InvalidToolInput(message: String) : IllegalArgumentException(message)

internal fun JsonObject.str(name: String): String? = (this[name] as? JsonPrimitive)?.takeIf { it.isString }?.content
internal fun JsonObject.bool(name: String): Boolean? = (this[name] as? JsonPrimitive)?.takeIf { !it.isString }?.content?.toBooleanStrictOrNull()
internal fun JsonObject.int(name: String): Int? = (this[name] as? JsonPrimitive)?.takeIf { !it.isString }?.content?.toIntOrNull()
internal fun JsonObject.double(name: String): Double? = (this[name] as? JsonPrimitive)?.takeIf { !it.isString }?.content?.toDoubleOrNull()

