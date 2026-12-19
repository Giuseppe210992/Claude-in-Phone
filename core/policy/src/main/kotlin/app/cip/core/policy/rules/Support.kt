package app.cip.core.policy.rules

import app.cip.core.model.ConfirmPrompt
import app.cip.core.model.ElementNode
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.policy.PageBlocklist
import kotlinx.serialization.json.JsonPrimitive

internal object Tools {
    const val TAP = "tap"
    const val TYPE = "type"
    const val OPEN_URL = "open_url"
    const val BACK = "back"
    const val ASK_USER = "ask_user"
    const val FINISH = "finish"
    const val PROPOSE_PLAN = "propose_plan"

    /** Tool che non toccano la pagina: restano consentiti anche su pagine bloccate (propose_plan passa comunque dalla conferma di PlanRule). */
    val ALWAYS_ALLOWED = setOf(BACK, ASK_USER, FINISH, PROPOSE_PLAN)
}

internal fun ToolCall.stringArg(name: String): String? = (input[name] as? JsonPrimitive)?.takeIf { it.isString }?.content
internal fun ToolCall.boolArg(name: String): Boolean = (input[name] as? JsonPrimitive)?.content == "true"
internal fun ToolCall.hasArg(name: String): Boolean = input[name] != null

/** Descrizione per la ConfirmSheet. Usa solo testo già redatto dello snapshot. */
internal fun confirmPrompt(call: ToolCall, target: ElementNode?, snapshot: Snapshot): ConfirmPrompt {
    val label = target?.label ?: target?.value
    val domain = PageBlocklist.hostOf(call.stringArg("url")) ?: PageBlocklist.hostOf(snapshot.url) ?: snapshot.packageName
    val action = when (call.name) {
        Tools.TAP -> "Toccare"
        Tools.TYPE -> if (call.boolArg("submit")) "Scrivere e inviare" else "Scrivere"
        Tools.OPEN_URL -> "Aprire ${call.stringArg("url") ?: "una pagina"}"
        else -> call.name
    }
    return ConfirmPrompt(action = action, target = label, domain = domain)
}

internal fun parentOf(root: ElementNode, target: ElementNode): ElementNode? =
    root.walk().firstOrNull { p -> p.children.any { it.ref == target.ref } }

/** Parole intere, minuscole, da etichetta o valore. */
internal fun words(text: String?): List<String> =
    text?.lowercase()?.split(Regex("[^\\p{L}\\p{N}]+"))?.filter { it.isNotEmpty() } ?: emptyList()
