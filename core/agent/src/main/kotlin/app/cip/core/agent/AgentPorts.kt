package app.cip.core.agent

import app.cip.core.model.AgentError
import app.cip.core.model.PolicyDecision
import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import kotlinx.coroutines.flow.Flow

/*
 * Porte del runtime. core:agent le definisce, gli altri moduli le implementano:
 *   Observer   <- superficie (WebView/Accessibilità) + Redactor      (WP4, WP6, WP7)
 *   Planner    <- LlmClient + PromptBuilder                          (WP5)
 *   PolicyGate <- validazione schema + PolicyEngine                  (WP3, WP4)
 *   ToolRunner <- ToolExecutor                                       (WP3)
 * Così il ciclo agente si prova con finti semplici, senza Android né provider.
 */

/** Osserva la superficie attiva e restituisce uno snapshot GIÀ REDATTO. Nessun percorso porta al modello dati grezzi. */
fun interface Observer {
    suspend fun observe(): Snapshot
}

data class PlanRequest(
    val history: List<ConversationItem>,
    val snapshot: Snapshot,
)

sealed interface PlanEvent {
    data class TextDelta(val text: String) : PlanEvent

    /**
     * Risposta completa. [calls] è vuoto se il modello ha solo risposto a parole (equivale a finire).
     * Gli input delle chiamate sono già stati letti dal flusso; la validazione contro lo schema avviene in PolicyGate.
     */
    data class Completed(val text: String, val calls: List<ToolCall>) : PlanEvent

    /** Rifiuto del modello, quota, rete esaurita dopo i retry: errore già sanitizzato dall'adattatore. */
    data class Failure(val error: AgentError) : PlanEvent
}

/** Chiede al modello il prossimo passo. Il flusso termina con Completed o Failure. */
fun interface Planner {
    fun plan(request: PlanRequest): Flow<PlanEvent>
}

/**
 * Valida l'input contro lo schema del tool e applica la policy. Un input non valido è un Deny con un messaggio
 * utile al modello. Non lancia per input errati: lancia solo per guasti interni (fail-closed: la sessione va in ERROR).
 */
fun interface PolicyGate {
    suspend fun evaluate(call: ToolCall, snapshot: Snapshot): PolicyDecision
}

/** Esegue un tool già approvato: applica timeout e kill-switch e mappa gli errori in ToolResult. */
fun interface ToolRunner {
    suspend fun execute(call: ToolCall, snapshot: Snapshot): ToolResult
}
