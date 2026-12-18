package app.cip.core.agent

import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive

/**
 * Esito della verifica di una postcondizione.
 * [ok] = false solo per un fallimento definito (es. il campo non contiene il testo scritto): conta come errore.
 * Un semplice "non vedo cambiamenti" resta ok = true con una nota, perché molti tap legittimi non cambiano la pagina.
 */
data class VerifyOutcome(val ok: Boolean, val note: String)

fun interface Verifier {
    /** [before] è l'ultimo snapshot osservato prima dell'azione. */
    suspend fun verify(call: ToolCall, result: ToolResult, before: Snapshot): VerifyOutcome
}

/** Ri-osserva la superficie e controlla la postcondizione del tool. Per i tool senza postcondizione non osserva. */
class PostconditionVerifier(private val observer: Observer) : Verifier {

    override suspend fun verify(call: ToolCall, result: ToolResult, before: Snapshot): VerifyOutcome = when (call.name) {
        "tap" -> verifyTap(before)
        "type" -> verifyType(call)
        "open_url" -> verifyOpenUrl(call)
        else -> VerifyOutcome(ok = true, note = "")
    }

    private suspend fun verifyTap(before: Snapshot): VerifyOutcome {
        val after = observer.observe()
        val changed = after.url != before.url || after.contentHash() != before.contentHash()
        return if (changed) {
            VerifyOutcome(true, "La pagina è cambiata.")
        } else {
            VerifyOutcome(true, "Nessun cambiamento visibile dopo il tap: potrebbe non aver avuto effetto.")
        }
    }

    private suspend fun verifyType(call: ToolCall): VerifyOutcome {
        val ref = call.input["ref"]?.jsonPrimitive?.contentOrNull
        val text = call.input["text"]?.jsonPrimitive?.contentOrNull
        val submitted = call.input["submit"]?.jsonPrimitive?.contentOrNull == "true"
        if (ref == null || text == null) return VerifyOutcome(true, "")
        val after = observer.observe()
        val node = after.root.walk().firstOrNull { it.ref.value == ref }
            ?: return VerifyOutcome(
                true,
                if (submitted) "Invio eseguito: la pagina è cambiata." else "Campo non ritrovato nella nuova osservazione (i riferimenti possono cambiare).",
            )
        val value = node.value
        return if (value == text || value?.contains(REDACTED_MARK) == true) {
            VerifyOutcome(true, "Il campo contiene il testo scritto.")
        } else {
            VerifyOutcome(false, "Il campo $ref non contiene il testo atteso dopo la scrittura.")
        }
    }

    private suspend fun verifyOpenUrl(call: ToolCall): VerifyOutcome {
        val expected = call.input["url"]?.jsonPrimitive?.contentOrNull?.let(::hostOf) ?: return VerifyOutcome(true, "")
        val actualUrl = observer.observe().url ?: return VerifyOutcome(true, "Indirizzo corrente non disponibile.")
        val actual = hostOf(actualUrl)
        return if (actual == expected) {
            VerifyOutcome(true, "Aperto $actual.")
        } else {
            VerifyOutcome(false, "Atteso $expected ma la pagina è su $actual (reindirizzamento o blocco).")
        }
    }

    private fun hostOf(url: String): String =
        url.substringAfter("://").substringBefore('/').substringBefore('?').substringBefore(':').removePrefix("www.").lowercase()

    private companion object {
        const val REDACTED_MARK = "«REDACTED:"
    }
}
