package app.cip.surface.webview

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/** Risultato grezzo dell'estrazione del DOM. */
class DomSnapshot(val url: String?, val root: ElementNode, val truncated: Boolean)

/** Esito di un'azione eseguita da `actions.js`. */
sealed interface DomActResult {
    data class Ok(val detail: String?) : DomActResult
    data object Stale : DomActResult
    data class RefNotFound(val ref: String) : DomActResult
    /** Elemento trovato ma l'azione non è applicabile (es. SetText su un pulsante). */
    data class Rejected(val reason: String) : DomActResult
}

/**
 * Compone gli script, li esegue e decodifica i risultati.
 *
 * Regola di non regressione: il testo JavaScript eseguito è SEMPRE un asset `cip/ (file .js)` invariato; ciò che varia
 * (id dello snapshot, ref, testo digitato dal modello) viaggia come LETTERALE JSON passato come argomento, mai come codice.
 */
class DomBridge(private val scripts: ScriptSource) {

    suspend fun snapshot(page: WebPage, snapshotId: String, maxNodes: Int, dpr: Double?): DomSnapshot? {
        val args = buildJsonObject {
            put("snapshotId", snapshotId)
            put("maxNodes", maxNodes)
            if (dpr != null) put("dpr", dpr)
        }
        val obj = runScript(page, ScriptSource.SNAPSHOT, args) ?: return null
        return decodeSnapshot(obj)
    }

    suspend fun act(page: WebPage, snapshotId: String, op: String, params: JsonObject): DomActResult? {
        val args = buildJsonObject {
            put("snapshotId", snapshotId)
            put("op", op)
            params.forEach { (k, v) -> put(k, v) }
        }
        val obj = runScript(page, ScriptSource.ACTIONS, args) ?: return null
        return decodeAct(obj)
    }

    private suspend fun runScript(page: WebPage, name: String, args: JsonObject): JsonObject? {
        val raw = page.evaluate(compose(scripts.load(name), args)) ?: return null
        return decodeEvaluateResult(raw)
    }

    companion object {
        private val json = Json { ignoreUnknownKeys = true }

        /** `(<asset>)(<args come letterale JSON>)`. L'asset è un'espressione `function(args) { ... }`. */
        fun compose(asset: String, args: JsonObject): String =
            "(" + asset.trim().trimEnd(';') + ")(" + jsLiteral(args) + ")"

        /**
         * JSON → letterale JavaScript sicuro. JSON è già un sottoinsieme valido di JS; si neutralizzano in più
         * U+2028/U+2029 (terminatori di riga validi in JSON ma storicamente non in JS) e `</` (per chi inietta in HTML).
         */
        fun jsLiteral(value: JsonElement): String =
            json.encodeToString(JsonElement.serializer(), value)
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029")
                .replace("</", "<\\/")

        /** `evaluateJavascript` restituisce il valore JSON-encoded: una stringa JSON se lo script ritorna JSON.stringify(...). */
        fun decodeEvaluateResult(raw: String): JsonObject? {
            val outer = runCatching { json.parseToJsonElement(raw) }.getOrNull() ?: return null
            val inner: JsonElement = when (outer) {
                is JsonPrimitive -> if (outer.isString) {
                    runCatching { json.parseToJsonElement(outer.content) }.getOrNull() ?: return null
                } else return null
                else -> outer
            }
            return inner as? JsonObject
        }

        fun decodeSnapshot(obj: JsonObject): DomSnapshot? {
            val rootObj = obj["root"] as? JsonObject ?: return null
            val root = decodeNode(rootObj) ?: return null
            return DomSnapshot(
                url = obj["url"].str(),
                root = root,
                truncated = (obj["truncated"] as? JsonPrimitive)?.booleanOrNull ?: false,
            )
        }

        fun decodeNode(o: JsonObject): ElementNode? {
            val ref = o["r"].str() ?: return null
            val b = (o["b"] as? JsonArray)?.map { it.jsonPrimitive.intOrNull ?: 0 }
            val bounds = if (b != null && b.size == 4) {
                // Rect richiede right >= left e bottom >= top: un DOM anomalo non deve far cadere l'osservazione.
                Rect(b[0], b[1], maxOf(b[0], b[2]), maxOf(b[1], b[3]))
            } else Rect(0, 0, 0, 0)
            val flags = (o["f"] as? JsonArray).orEmpty().mapNotNull { f ->
                f.str()?.let { name -> NodeFlag.entries.firstOrNull { it.name == name } }
            }.toSet()
            val children = (o["c"] as? JsonArray).orEmpty().mapNotNull { (it as? JsonObject)?.let(::decodeNode) }
            return ElementNode(
                ref = ElementRef(ref),
                role = o["role"].str() ?: "other",
                label = o["l"].str(),
                value = o["v"].str(),
                bounds = bounds,
                flags = flags,
                children = children,
            )
        }

        fun decodeAct(o: JsonObject): DomActResult? {
            val ok = (o["ok"] as? JsonPrimitive)?.booleanOrNull ?: return null
            if (ok) return DomActResult.Ok(o["detail"].str())
            return when (val error = o["error"].str()) {
                "stale" -> DomActResult.Stale
                "ref_not_found" -> DomActResult.RefNotFound(o["ref"].str().orEmpty())
                else -> DomActResult.Rejected(error ?: "errore sconosciuto")
            }
        }

        private fun JsonElement?.str(): String? = (this as? JsonPrimitive)?.takeIf { it !is JsonNull }?.contentOrNull
    }
}
