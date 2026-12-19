package app.cip.core.tools

import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolCall
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

/** Registro immutabile dei tool. L'ordine è quello di costruzione, per tenere stabile la cache del prompt. */
class ToolRegistry(tools: List<Tool<*>>) {

    private val byName: Map<String, Tool<*>>
    private val ordered: List<Tool<*>> = tools.toList()

    init {
        require(ordered.map { it.spec.name }.toSet().size == ordered.size) { "nomi di tool duplicati" }
        ordered.forEach { validateSpec(it.spec) }
        byName = ordered.associateBy { it.spec.name }
    }

    sealed interface Bind {
        data class Ok(val call: BoundCall<*>) : Bind
        data class Failed(val code: ToolErrorCode, val message: String) : Bind
    }

    /** Le definizioni per il modello, sempre nello stesso ordine, solo per i tool che la superficie supporta. */
    fun definitions(surface: SurfaceKind): List<ToolSpec> =
        ordered.map { it.spec }.filter { surface in it.supportedSurfaces }

    fun resolve(name: String): Tool<*>? = byName[name]

    /** Controlla nome, schema e coerenza dell'input. Non esegue nulla. */
    fun bind(call: ToolCall): Bind {
        val tool = byName[call.name]
            ?: return Bind.Failed(ToolErrorCode.UNKNOWN_TOOL, "il tool '${call.name}' non esiste.")
        val errors = SchemaValidator.validate(tool.spec.inputSchema, call.input)
        if (errors.isNotEmpty()) {
            return Bind.Failed(ToolErrorCode.INVALID_INPUT, "input non valido per ${call.name}: " + errors.joinToString(" "))
        }
        return try {
            Bind.Ok(bindTyped(tool, call.input))
        } catch (e: InvalidToolInput) {
            Bind.Failed(ToolErrorCode.INVALID_INPUT, "input non valido per ${call.name}: ${e.message}")
        }
    }

    private fun <I : Any> bindTyped(tool: Tool<I>, input: JsonObject): BoundCall<I> = BoundCall(tool, tool.decode(input))

    private fun validateSpec(spec: ToolSpec) {
        require(Regex("^[a-z][a-z0-9_]*$").matches(spec.name)) { "nome di tool non snake_case: ${spec.name}" }
        require(spec.description.isNotBlank()) { "${spec.name}: descrizione vuota" }
        require(spec.supportedSurfaces.isNotEmpty()) { "${spec.name}: nessuna superficie supportata" }
        require(spec.timeout.isPositive()) { "${spec.name}: timeout non positivo" }
        val schema = spec.inputSchema
        require((schema["type"] as? JsonPrimitive)?.content == "object") { "${spec.name}: lo schema radice deve essere un oggetto" }
        require((schema["additionalProperties"] as? JsonPrimitive)?.content == "false") { "${spec.name}: manca additionalProperties: false" }
        val required = (schema["required"] as? JsonArray) ?: error("${spec.name}: manca required")
        val properties = schema["properties"] as? JsonObject ?: error("${spec.name}: manca properties")
        required.forEach { require((it as JsonPrimitive).content in properties) { "${spec.name}: required cita un campo assente: $it" } }
        SchemaValidator.requireSupported(schema, spec.name)
    }
}
