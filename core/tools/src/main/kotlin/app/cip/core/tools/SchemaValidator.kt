package app.cip.core.tools

import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

/**
 * Valida un input contro un sottoinsieme stretto di JSON Schema:
 * `type` (object, string, integer, number, boolean), `properties`, `required`, `additionalProperties: false`,
 * `enum`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `description`.
 *
 * I messaggi di errore dicono QUALE campo è sbagliato e perché, mai il VALORE: l'input può contenere
 * testo digitato dall'utente o letto dalla pagina e l'errore torna al modello e all'audit.
 */
object SchemaValidator {

    private val supportedKeywords = setOf(
        "type", "properties", "required", "additionalProperties", "enum",
        "minimum", "maximum", "minLength", "maxLength", "pattern", "description",
    )

    sealed interface Parsed {
        data class Ok(val value: JsonObject) : Parsed
        data class Invalid(val message: String) : Parsed
    }

    /** Legge un JSON grezzo (es. l'input di un tool_use). Un JSON troncato o non-oggetto è rifiutato. */
    fun parseObject(raw: String): Parsed {
        val element = try {
            Json.parseToJsonElement(raw)
        } catch (_: SerializationException) {
            return Parsed.Invalid("JSON non valido o troncato.")
        } catch (_: IllegalArgumentException) {
            return Parsed.Invalid("JSON non valido o troncato.")
        }
        return (element as? JsonObject)?.let { Parsed.Ok(it) } ?: Parsed.Invalid("l'input deve essere un oggetto JSON.")
    }

    /** Elenco degli errori; vuoto se l'input è valido. */
    fun validate(schema: JsonObject, value: JsonElement): List<String> {
        val errors = mutableListOf<String>()
        check(schema, value, "input", errors)
        return errors
    }

    /** Fallisce se lo schema usa parole chiave che il validatore non verifica: così non diventano garanzie false. */
    fun requireSupported(schema: JsonObject, path: String = "schema") {
        val unknown = schema.keys - supportedKeywords
        require(unknown.isEmpty()) { "$path usa parole chiave non supportate: ${unknown.sorted()}" }
        (schema["properties"] as? JsonObject)?.forEach { (name, sub) ->
            requireSupported(sub as? JsonObject ?: error("$path.$name non è uno schema"), "$path.$name")
        }
    }

    private fun check(schema: JsonObject, value: JsonElement, path: String, errors: MutableList<String>) {
        when (val type = (schema["type"] as? JsonPrimitive)?.content) {
            "object" -> checkObject(schema, value, path, errors)
            "string" -> checkString(schema, value, path, errors)
            "integer" -> checkNumber(schema, value, path, errors, integer = true)
            "number" -> checkNumber(schema, value, path, errors, integer = false)
            "boolean" -> if (!(value is JsonPrimitive && !value.isString && value.content.toBooleanStrictOrNull() != null)) {
                errors += "$path: atteso boolean."
            }
            else -> error("$path: tipo di schema non supportato: $type")
        }
    }

    private fun checkObject(schema: JsonObject, value: JsonElement, path: String, errors: MutableList<String>) {
        if (value !is JsonObject) {
            errors += "$path: atteso oggetto."
            return
        }
        val properties = schema["properties"] as? JsonObject ?: JsonObject(emptyMap())
        val required = (schema["required"] as? JsonArray)?.map { (it as JsonPrimitive).content }.orEmpty()
        required.filter { it !in value }.forEach { errors += "$path: campo obbligatorio mancante '$it'." }
        if ((schema["additionalProperties"] as? JsonPrimitive)?.content == "false") {
            value.keys.filter { it !in properties }.sorted().forEach { errors += "$path: campo non previsto '$it'." }
        }
        for ((name, element) in value) {
            val sub = properties[name] as? JsonObject ?: continue
            check(sub, element, "$path.$name", errors)
        }
    }

    private fun checkString(schema: JsonObject, value: JsonElement, path: String, errors: MutableList<String>) {
        if (!(value is JsonPrimitive && value.isString)) {
            errors += "$path: atteso string."
            return
        }
        val text = value.content
        (schema["enum"] as? JsonArray)?.let { allowed ->
            val values = allowed.map { (it as JsonPrimitive).content }
            if (text !in values) errors += "$path: valore non ammesso (ammessi: ${values.joinToString(", ")})."
        }
        (schema["minLength"] as? JsonPrimitive)?.content?.toIntOrNull()?.let { if (text.length < it) errors += "$path: lunghezza minima $it." }
        (schema["maxLength"] as? JsonPrimitive)?.content?.toIntOrNull()?.let { if (text.length > it) errors += "$path: lunghezza massima $it." }
        (schema["pattern"] as? JsonPrimitive)?.content?.let { if (!Regex(it).containsMatchIn(text)) errors += "$path: formato non valido." }
    }

    private fun checkNumber(schema: JsonObject, value: JsonElement, path: String, errors: MutableList<String>, integer: Boolean) {
        val primitive = value as? JsonPrimitive
        val number = primitive?.takeIf { !it.isString }?.content?.let { if (integer) it.toLongOrNull()?.toDouble() else it.toDoubleOrNull() }
        if (primitive == null || primitive.isString || number == null || number.isNaN() || number.isInfinite()) {
            errors += "$path: atteso ${if (integer) "integer" else "number"}."
            return
        }
        (schema["minimum"] as? JsonPrimitive)?.content?.toDoubleOrNull()?.let { if (number < it) errors += "$path: minimo ${format(it)}." }
        (schema["maximum"] as? JsonPrimitive)?.content?.toDoubleOrNull()?.let { if (number > it) errors += "$path: massimo ${format(it)}." }
    }

    private fun format(d: Double): String = if (d == d.toLong().toDouble()) d.toLong().toString() else d.toString()
}
