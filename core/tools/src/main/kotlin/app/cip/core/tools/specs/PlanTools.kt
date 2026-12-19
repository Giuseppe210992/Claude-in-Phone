package app.cip.core.tools.specs

import app.cip.core.model.ApprovedPlan
import app.cip.core.model.ElementNode
import app.cip.core.model.PlanBook
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolResult
import app.cip.core.tools.InvalidToolInput
import app.cip.core.tools.Schemas
import app.cip.core.tools.Tool
import app.cip.core.tools.ToolContext
import app.cip.core.tools.ToolSpec
import app.cip.core.tools.str
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.time.Duration.Companion.seconds

/**
 * Propone all'utente il piano (siti + passi). La policy chiede sempre conferma: `run` gira solo dopo l'approvazione
 * e registra il piano nel [PlanBook] della sessione.
 */
class ProposePlanTool(private val book: PlanBook) : Tool<ProposePlanTool.Input> {
    data class Input(val domains: List<String>, val steps: String)

    override val spec = ToolSpec(
        name = NAME,
        description = "Propone all'utente il piano prima di agire: i siti che visiterai e i passi, in breve. " +
            "Attende l'approvazione; dopo agisci solo su quei siti.",
        inputSchema = Schemas.obj(
            mapOf(
                "domains" to Schemas.string("Siti su cui agirai, separati da virgola (es. \"amazon.it, ebay.it\").", minLength = 3, maxLength = 400),
                "steps" to Schemas.string("Passi previsti, numerati, uno per riga.", minLength = 1, maxLength = 1500),
            ),
            required = listOf("domains", "steps"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 1.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject): Input {
        val domains = PlanBook.parseDomains(input.str("domains") ?: throw InvalidToolInput("domains mancante"))
        if (domains.isEmpty()) throw InvalidToolInput("domains: indica almeno un sito valido (es. amazon.it)")
        return Input(domains, input.str("steps") ?: throw InvalidToolInput("steps mancante"))
    }

    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        book.approve(ApprovedPlan(input.domains, input.steps))
        return ToolResult.ok(
            ctx.callId,
            "piano approvato dall'utente. Siti: ${input.domains.joinToString(", ")}. Procedi seguendo i passi.",
            durationMs = 0,
            data = buildJsonObject { put("domains", input.domains.joinToString(",")) },
        )
    }

    companion object {
        const val NAME = "propose_plan"
    }
}
