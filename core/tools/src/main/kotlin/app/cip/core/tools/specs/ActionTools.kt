package app.cip.core.tools.specs

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import app.cip.core.model.RiskLevel
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolResult
import app.cip.core.tools.InvalidToolInput
import app.cip.core.tools.Schemas
import app.cip.core.tools.Tool
import app.cip.core.tools.ToolContext
import app.cip.core.tools.ToolErrorCode
import app.cip.core.tools.ToolSpec
import app.cip.core.tools.bool
import app.cip.core.tools.int
import app.cip.core.tools.raised
import app.cip.core.tools.str
import app.cip.core.tools.toResult
import app.cip.core.tools.toolError
import app.cip.surface.api.SurfaceAction
import kotlinx.serialization.json.JsonObject
import kotlin.time.Duration.Companion.seconds

object TapTool : Tool<TapTool.Input> {
    data class Input(val ref: String?, val x: Int?, val y: Int?, val snapshotId: String)

    override val spec = ToolSpec(
        name = "tap",
        description = "Tocca un elemento tramite il suo ref (preferito), oppure un punto con x e y se l'elemento non ha ref.",
        inputSchema = Schemas.obj(
            mapOf(
                "snapshot_id" to Schemas.string(SNAPSHOT_ID_DESC, minLength = 1, maxLength = 80),
                "ref" to Schemas.string("Ref dell'elemento, es. e12.", minLength = 1, maxLength = 40),
                "x" to Schemas.integer("Coordinata x in pixel (alternativa a ref).", minimum = 0, maximum = 20000),
                "y" to Schemas.integer("Coordinata y in pixel (alternativa a ref).", minimum = 0, maximum = 20000),
            ),
            required = listOf("snapshot_id"),
        ),
        baseRisk = RiskLevel.INPUT,
        timeout = 5.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject): Input {
        val ref = input.str("ref")
        val x = input.int("x")
        val y = input.int("y")
        val point = x != null || y != null
        if (ref != null && point) throw InvalidToolInput("indica ref oppure x e y, non entrambi")
        if (ref == null && (x == null || y == null)) throw InvalidToolInput("indica ref oppure entrambe le coordinate x e y")
        return Input(ref, x, y, input.str("snapshot_id") ?: throw InvalidToolInput("snapshot_id mancante"))
    }

    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? {
        if (input.ref != null) return snapshot.find(ElementRef(input.ref))
        val x = input.x ?: return null
        val y = input.y ?: return null
        // L'elemento cliccabile più profondo che contiene il punto.
        return snapshot.root.walk().filter { NodeFlag.CLICKABLE in it.flags && it.bounds.contains(x, y) }.lastOrNull()
    }

    /** Un tap a coordinate è meno controllabile di un tap su ref: sale di un livello. */
    override fun riskOf(input: Input): RiskLevel = if (input.ref == null) spec.baseRisk.raised() else spec.baseRisk

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        val action = if (input.ref != null) {
            SurfaceAction.TapRef(ElementRef(input.ref))
        } else {
            if (!ctx.surface.capabilities.coordinates) {
                return toolError(ctx.callId, ToolErrorCode.UNSUPPORTED, "questa superficie non accetta tap a coordinate: usa un ref.")
            }
            SurfaceAction.TapPoint(input.x!!, input.y!!)
        }
        return ctx.act(action, input.snapshotId, "tap eseguito: richiama read_context per vedere l'effetto.")
    }
}

object TypeTool : Tool<TypeTool.Input> {
    data class Input(val ref: String, val text: String, val snapshotId: String, val clear: Boolean, val submit: Boolean)

    override val spec = ToolSpec(
        name = "type",
        description = "Scrive testo in un campo modificabile. Non scrive mai in campi password o sensibili: in quel caso chiedi all'utente.",
        inputSchema = Schemas.obj(
            mapOf(
                "snapshot_id" to Schemas.string(SNAPSHOT_ID_DESC, minLength = 1, maxLength = 80),
                "ref" to Schemas.string("Ref del campo.", minLength = 1, maxLength = 40),
                "text" to Schemas.string("Testo da scrivere.", maxLength = 4000),
                "clear" to Schemas.boolean("Svuota il campo prima di scrivere (default true)."),
                "submit" to Schemas.boolean("Invia il campo dopo la scrittura (default false)."),
            ),
            required = listOf("snapshot_id", "ref", "text"),
        ),
        baseRisk = RiskLevel.INPUT,
        timeout = 10.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Input(
        ref = input.str("ref") ?: throw InvalidToolInput("ref mancante"),
        text = input.str("text") ?: throw InvalidToolInput("text mancante"),
        snapshotId = input.str("snapshot_id") ?: throw InvalidToolInput("snapshot_id mancante"),
        clear = input.bool("clear") ?: true,
        submit = input.bool("submit") ?: false,
    )

    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = snapshot.find(ElementRef(input.ref))

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        val node = ctx.snapshot.find(ElementRef(input.ref))
        if (node != null && (NodeFlag.PASSWORD in node.flags || NodeFlag.SENSITIVE in node.flags)) {
            return toolError(ctx.callId, ToolErrorCode.SENSITIVE_FIELD, "il campo è sensibile: chiedi all'utente di compilarlo.")
        }
        return ctx.act(
            SurfaceAction.SetText(ElementRef(input.ref), input.text, input.clear, input.submit),
            input.snapshotId,
            "testo inserito.",
        )
    }
}

object OpenUrlTool : Tool<OpenUrlTool.Input> {
    data class Input(val url: String)

    override val spec = ToolSpec(
        name = "open_url",
        description = "Apre un indirizzo http o https nel browser.",
        inputSchema = Schemas.obj(
            mapOf("url" to Schemas.string("Indirizzo completo, http o https.", minLength = 8, maxLength = 2000, pattern = "^https?://")),
            required = listOf("url"),
        ),
        baseRisk = RiskLevel.NAVIGATE,
        timeout = 20.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject): Input {
        val url = input.str("url") ?: throw InvalidToolInput("url mancante")
        val host = url.substringAfter("://", "").substringBefore('/').substringBefore('?').substringBefore('#')
        if (host.isBlank()) throw InvalidToolInput("url senza host")
        return Input(url)
    }

    override fun targetOf(input: Input, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Input, ctx: ToolContext): ToolResult {
        if (!ctx.surface.capabilities.openUrl) {
            return toolError(ctx.callId, ToolErrorCode.UNSUPPORTED, "questa superficie non può aprire indirizzi.")
        }
        return when (val r = ctx.surface.act(SurfaceAction.Navigate(input.url), ctx.snapshot.id)) {
            is app.cip.surface.api.ActResult.Ok -> ToolResult.ok(ctx.callId, "pagina aperta: richiama read_context.", 0)
            is app.cip.surface.api.ActResult.Failed -> r.error.toResult(ctx.callId)
        }
    }
}

object BackTool : Tool<Unit> {
    override val spec = ToolSpec(
        name = "back",
        description = "Torna alla schermata o alla pagina precedente.",
        inputSchema = Schemas.obj(),
        baseRisk = RiskLevel.NAVIGATE,
        timeout = 5.seconds,
        supportedSurfaces = ALL_SURFACES,
    )

    override fun decode(input: JsonObject) = Unit
    override fun targetOf(input: Unit, snapshot: Snapshot): ElementNode? = null

    override suspend fun run(input: Unit, ctx: ToolContext): ToolResult =
        ctx.act(SurfaceAction.Back, ctx.snapshot.id.value, "indietro eseguito: richiama read_context.")
}
