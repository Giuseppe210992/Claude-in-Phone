package app.cip.app.ui.chat

import app.cip.core.model.AgentError
import app.cip.core.model.BudgetKind

/** Testo leggibile per l'utente (al posto del toString della data class). */
fun AgentError.describe(): String = when (this) {
    is AgentError.Llm -> "modello: $message"
    is AgentError.Surface -> "pagina o app: $message"
    is AgentError.BudgetExceeded -> when (kind) {
        BudgetKind.STEPS -> "raggiunto il numero massimo di passi"
        BudgetKind.SESSION_TIME -> "raggiunto il tempo massimo della sessione"
        BudgetKind.CONSECUTIVE_ERRORS -> "troppi errori di fila"
        BudgetKind.TOKENS -> "raggiunto il limite di consumo del modello"
    }
    is AgentError.Internal -> "interno: $message"
    is AgentError.IllegalTransition -> "interno (stato ${from.name.lowercase()}, evento $event)"
}
