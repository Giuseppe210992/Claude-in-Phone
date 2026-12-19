package app.cip.core.audit

import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.UndoHint

/** Uno step dello storico: l'azione eseguita e se si può annullare. */
class ReplayStep(val entry: AuditEntry, val index: Int) {
    val undo: UndoHint? get() = entry.undo
    val undoable: Boolean get() = entry.result?.isError == false && undo.let { it != null && it != UndoHint.NotUndoable }
}

/** Ricostruisce dall'audit la sequenza di azioni eseguite e quelle annullabili. Non esegue nulla. */
object ReplayPlanner {
    /** Nome dell'evento del runtime che segna l'esecuzione di un tool (AgentEvent.Executed). */
    const val EXECUTED = "Executed"

    /** Solo le voci in cui un tool è stato davvero eseguito: la stessa chiamata compare anche nelle voci successive (verifica). */
    fun steps(entries: List<AuditEntry>): List<ReplayStep> =
        entries.filter { it.event == EXECUTED && it.toolCall != null && it.result != null }
            .sortedBy { it.at }
            .mapIndexed { i, e -> ReplayStep(e, i + 1) }

    /** Annullabili dal più recente: l'ordine in cui vanno annullati. */
    fun undoable(entries: List<AuditEntry>): List<ReplayStep> = steps(entries).filter { it.undoable }.reversed()

    /**
     * Istruzione in linguaggio naturale per un'nuova sessione dell'agente che annulla lo step.
     * Passa dal runtime (policy, conferme, audit) invece di toccare la superficie: l'annullamento non scavalca le difese.
     * I valori sono già redatti nell'audit.
     */
    fun undoPrompt(step: ReplayStep): String? = when (val u = step.undo) {
        is UndoHint.RestoreText -> "Annulla l'azione precedente: nel campo ${u.ref.value} rimetti il valore «${u.previous}»."
        UndoHint.NavigateBack -> "Annulla l'azione precedente: torna alla pagina precedente."
        UndoHint.NotUndoable, null -> null
    }
}
