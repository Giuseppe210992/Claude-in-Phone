package app.cip.core.tools

import app.cip.core.model.ElementNode
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import kotlinx.serialization.json.JsonObject

/**
 * Ciò che un tool può usare mentre gira.
 * [snapshot] è l'ultima osservazione RIDOTTA (redatta): è quella che ha visto il modello.
 * [observe] osserva di nuovo e restituisce uno snapshot già redatto: i tool non toccano mai dati grezzi.
 */
class ToolContext(
    val callId: String,
    val surface: Surface,
    val snapshot: Snapshot,
    val observe: suspend (ObserveOptions) -> Snapshot,
)

/** Un tool con input tipizzato [I]. */
interface Tool<I : Any> {
    val spec: ToolSpec

    /** Converte un input già valido per lo schema. Lancia [InvalidToolInput] se è incoerente. */
    fun decode(input: JsonObject): I

    /** L'elemento su cui agirà la chiamata, per la policy. Null se non c'è un bersaglio noto. */
    fun targetOf(input: I, snapshot: Snapshot): ElementNode?

    /** Rischio della chiamata: di norma `spec.baseRisk`, più alto se la chiamata è meno controllabile. */
    fun riskOf(input: I): RiskLevel = spec.baseRisk

    /** Esegue. Gli errori attesi sono valori ([toolError]), non eccezioni. La durata la imposta il [ToolExecutor]. */
    suspend fun run(input: I, ctx: ToolContext): ToolResult
}

/** Una chiamata con input già validato e decodificato: nasconde il tipo generico a chi la usa (policy, esecutore). */
class BoundCall<I : Any> internal constructor(private val tool: Tool<I>, private val input: I) {
    val spec: ToolSpec get() = tool.spec
    fun target(snapshot: Snapshot): ElementNode? = tool.targetOf(input, snapshot)
    fun risk(): RiskLevel = tool.riskOf(input)
    suspend fun run(ctx: ToolContext): ToolResult = tool.run(input, ctx)
}

internal fun RiskLevel.raised(): RiskLevel = RiskLevel.entries[minOf(ordinal + 1, RiskLevel.entries.lastIndex)]
