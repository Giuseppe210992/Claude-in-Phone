package app.cip.core.tools.specs

import app.cip.core.model.ElementNode
import app.cip.core.model.PlanBook
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolResult
import app.cip.core.tools.InvalidToolInput
import app.cip.core.tools.Schemas
import app.cip.core.tools.Tool
import app.cip.core.tools.ToolContext
import app.cip.core.tools.ToolErrorCode
import app.cip.core.tools.ToolRegistry
import app.cip.core.tools.ToolSpec
import app.cip.core.tools.str
import app.cip.core.tools.toolError
import kotlinx.serialization.json.JsonObject
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/** Il runtime gestisce questo tool (attende l'utente): `run` non deve mai essere chiamato. */
object AskUserTool : Tool<AskUserTool.Input> {
    data class Input(val question: String)

    override val spec = ToolSpec(
        name = "ask_user",
        description = "Fa una domanda all'utente e attende la risposta. Usalo se manca un'informazione, per password o dati sensibili, o se l'obiettivo è ambiguo.",
        inputSchema = Schemas.obj(
            mapOf("question" to Schemas.string("Domanda breve e chiara.", minLength = 1, maxLength = 500)),
            required = listOf("question"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = Duration.INFINITE,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(input.str("question") ?: throw InvalidToolInput("question mancante"))
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null
    override suspend fun run(input: Input, ctx: ToolContext): ToolResult =
        toolError(ctx.callId, ToolErrorCode.INTERNAL, "ask_user è gestito dal runtime.")
}

/** Il runtime gestisce questo tool (chiude la sessione): `run` non deve mai essere chiamato. */
object FinishTool : Tool<FinishTool.Input> {
    data class Input(val summary: String)

    override val spec = ToolSpec(
        name = "finish",
        description = "Termina il compito. Da usare da solo, quando l'obiettivo è raggiunto o non è raggiungibile; riassumi il risultato.",
        inputSchema = Schemas.obj(
            mapOf("summary" to Schemas.string("Riassunto del risultato per l'utente.", minLength = 1, maxLength = 2000)),
            required = listOf("summary"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 1.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(input.str("summary") ?: throw InvalidToolInput("summary mancante"))
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null
    override suspend fun run(input: Input, ctx: ToolContext): ToolResult =
        toolError(ctx.callId, ToolErrorCode.INTERNAL, "finish è gestito dal runtime.")
}

object DefaultTools {
    /** L'ordine è parte del contratto (cache del prompt): non cambiarlo senza aggiornare il golden file. */
    fun registry(plan: PlanBook = PlanBook(required = false)): ToolRegistry = ToolRegistry(
        listOf(
            ReadContextTool, FindTool, TapTool, TypeTool, ScrollTool, OpenUrlTool, BackTool, WaitTool, AskUserTool, FinishTool,
            GetPageTextTool, ProposePlanTool(plan),
        ),
    )
}
