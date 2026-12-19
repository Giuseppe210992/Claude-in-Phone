package app.cip.core.tools.specs

import app.cip.core.model.Direction
import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolResult
import app.cip.core.tools.InvalidToolInput
import app.cip.core.tools.Schemas
import app.cip.core.tools.SnapshotRenderer
import app.cip.core.tools.Tool
import app.cip.core.tools.ToolContext
import app.cip.core.tools.ToolErrorCode
import app.cip.core.tools.ToolSpec
import app.cip.core.tools.toolError
import app.cip.core.tools.bool
import app.cip.core.tools.double
import app.cip.core.tools.int
import app.cip.core.tools.str
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.SurfaceAction
import kotlinx.coroutines.delay
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.time.Duration.Companion.seconds

object ReadContextTool : Tool<ReadContextTool.Input> {
    data class Input(val includeScreenshot: Boolean, val maxNodes: Int, val interactiveOnly: Boolean = false, val ref: String? = null)

    override val spec = ToolSpec(
        name = "read_context",
        description = "Osserva la schermata o la pagina corrente e restituisce l'albero degli elementi con i loro ref e lo snapshot_id. " +
            "Chiamalo all'inizio e dopo ogni azione che cambia la vista.",
        inputSchema = Schemas.obj(
            mapOf(
                "include_screenshot" to Schemas.boolean("Allega anche uno screenshot mascherato (se la superficie lo supporta)."),
                "max_nodes" to Schemas.integer("Numero massimo di elementi da restituire.", minimum = 1, maximum = 2000),
                "interactive_only" to Schemas.boolean("Solo pulsanti, link, campi e titoli: lettura più leggera quando ti serve solo dove agire."),
                "ref" to Schemas.string("Restituisce solo questo elemento e ciò che contiene (es. un modulo o un elenco).", minLength = 1, maxLength = 40),
            ),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 5.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(
        input.bool("include_screenshot") ?: false,
        input.int("max_nodes") ?: 1500,
        input.bool("interactive_only") ?: false,
        input.str("ref"),
    )
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        // Con un ref si osserva l'albero intero (i ref sono dello snapshot) e si mostra solo quel ramo.
        val snap = ctx.observe(ObserveOptions(input.includeScreenshot, if (input.ref != null) 2000 else input.maxNodes))
        val focus = input.ref?.let {
            snap.find(ElementRef(it)) ?: return toolError(ctx.callId, ToolErrorCode.REF_NOT_FOUND, "ref $it non presente nell'osservazione attuale: richiama read_context senza ref.")
        }
        return ToolResult.ok(
            ctx.callId,
            SnapshotRenderer.render(snap, input.maxNodes, input.interactiveOnly, focus),
            durationMs = 0,
            data = buildJsonObject {
                put("snapshot_id", snap.id.value)
                put("truncated", snap.truncated)
                put("has_screenshot", snap.screenshot != null)
            },
        )
    }
}

object GetPageTextTool : Tool<GetPageTextTool.Input> {
    data class Input(val maxChars: Int)

    override val spec = ToolSpec(
        name = "get_page_text",
        description = "Restituisce solo il testo della pagina o schermata corrente, senza ref: usalo per leggere articoli, risultati o descrizioni. " +
            "Per agire serve comunque read_context.",
        inputSchema = Schemas.obj(
            mapOf("max_chars" to Schemas.integer("Numero massimo di caratteri (default 8000).", minimum = 500, maximum = 50000)),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 5.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(input.int("max_chars") ?: 8_000)
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        val snap = ctx.observe(ObserveOptions(maxNodes = 2000))
        return ToolResult.ok(ctx.callId, SnapshotRenderer.text(snap, input.maxChars), 0, buildJsonObject { put("snapshot_id", snap.id.value) })
    }
}

object FindTool : Tool<FindTool.Input> {
    data class Input(val query: String, val role: String?)

    private const val MAX_RESULTS = 20

    override val spec = ToolSpec(
        name = "find",
        description = "Cerca nell'ultimo snapshot gli elementi la cui etichetta o il cui valore contiene il testo indicato.",
        inputSchema = Schemas.obj(
            mapOf(
                "query" to Schemas.string("Testo da cercare (senza distinzione tra maiuscole e minuscole).", minLength = 1, maxLength = 200),
                "role" to Schemas.string("Limita a un ruolo (button, link, textbox, ...).", minLength = 1, maxLength = 40),
            ),
            required = listOf("query"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 2.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(input.str("query") ?: throw InvalidToolInput("query mancante"), input.str("role"))
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        val q = input.query.lowercase()
        val matches = ctx.snapshot.root.walk().filter { n ->
            (input.role == null || n.role == input.role) &&
                (n.label?.lowercase()?.contains(q) == true || n.value?.lowercase()?.contains(q) == true)
        }.toList()
        val shown = matches.take(MAX_RESULTS)
        val text = if (shown.isEmpty()) "nessun elemento trovato tra i controlli e le etichette. Il testo semplice della pagina non è qui: usa get_page_text per leggerlo, o scorri e richiama read_context." else
            shown.joinToString("\n") { SnapshotRenderer.line(it) } +
                if (matches.size > shown.size) "\n[altri ${matches.size - shown.size} risultati omessi]" else ""
        return ToolResult.ok(ctx.callId, text, 0, buildJsonObject { put("matches", matches.size) })
    }
}

object ScrollTool : Tool<ScrollTool.Input> {
    data class Input(val direction: Direction, val amount: Float, val ref: String?)

    override val spec = ToolSpec(
        name = "scroll",
        description = "Scorre la vista, o l'elemento indicato, di una frazione di schermata. Poi richiama read_context.",
        inputSchema = Schemas.obj(
            mapOf(
                "direction" to Schemas.string("Direzione.", enum = listOf("up", "down", "left", "right")),
                "amount" to Schemas.number("Frazione di schermata (default 1.0).", minimum = 0.1, maximum = 5.0),
                "ref" to Schemas.string("Elemento scorrevole; se omesso, la vista principale.", minLength = 1, maxLength = 40),
            ),
            required = listOf("direction"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 5.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject): Input {
        val dir = Direction.entries.firstOrNull { it.name.equals(input.str("direction"), ignoreCase = true) }
            ?: throw InvalidToolInput("direction non valida")
        return Input(dir, (input.double("amount") ?: 1.0).toFloat(), input.str("ref"))
    }

    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? =
        input.ref?.let { snapshot.find(ElementRef(it)) }

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult = ctx.act(
        SurfaceAction.Scroll(input.direction, input.amount, input.ref?.let { ElementRef(it) }),
        ctx.snapshot.id.value,
        "scorrimento eseguito: richiama read_context.",
    )
}

object WaitTool : Tool<WaitTool.Input> {
    data class Input(val seconds: Double, val untilText: String?)

    private const val POLL_MS = 500L

    override val spec = ToolSpec(
        name = "wait",
        description = "Attende fino a 10 secondi, oppure finché compare un testo nella vista. Usalo dopo caricamenti o animazioni.",
        inputSchema = Schemas.obj(
            mapOf(
                "seconds" to Schemas.number("Secondi massimi di attesa.", minimum = 0.0, maximum = 10.0),
                "until_text" to Schemas.string("Termina appena questo testo compare in un'etichetta o in un valore.", minLength = 1, maxLength = 200),
            ),
            required = listOf("seconds"),
        ),
        baseRisk = RiskLevel.READ,
        timeout = 12.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(input.double("seconds") ?: throw InvalidToolInput("seconds mancante"), input.str("until_text"))
    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        val total = (input.seconds * 1000).toLong()
        val needle = input.untilText?.lowercase()
        if (needle == null) {
            delay(total)
            return ToolResult.ok(ctx.callId, "attesa completata.", 0)
        }
        var waited = 0L
        while (true) {
            val snap = ctx.observe(ObserveOptions())
            if (snap.root.walk().any { it.label?.lowercase()?.contains(needle) == true || it.value?.lowercase()?.contains(needle) == true }) {
                return ToolResult.ok(ctx.callId, "testo comparso.", 0, buildJsonObject { put("snapshot_id", snap.id.value) })
            }
            if (waited >= total) break
            val step = minOf(POLL_MS, total - waited)
            delay(step)
            waited += step
        }
        return ToolResult.ok(ctx.callId, "il testo non è comparso entro il tempo indicato.", 0)
    }
}
