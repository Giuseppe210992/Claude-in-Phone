package app.cip.app.session

import app.cip.core.audit.ReplayPlanner
import app.cip.core.model.ElementRef
import app.cip.core.model.MaskedImage
import app.cip.core.model.SessionId
import app.cip.core.model.Snapshot
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.AuditLog
import app.cip.core.model.audit.SessionSummary
import app.cip.core.model.audit.UndoHint
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull

/**
 * Decoratore dell'audit: aggiunge ciò che il riduttore non sa — il percorso dello screenshot già mascherato e il
 * suggerimento di annullamento. Il valore precedente di un campo viene dallo snapshot già REDATTO.
 */
class AuditEnricher(
    private val delegate: AuditLog,
    /** Ultimo snapshot redatto visto dal modello. */
    private val lastSnapshot: () -> Snapshot?,
    private val saveShot: (SessionId, String, MaskedImage) -> String?,
) : AuditLog {

    override suspend fun append(entry: AuditEntry) = delegate.append(enrich(entry))

    override fun session(id: SessionId): Flow<List<AuditEntry>> = delegate.session(id)

    override suspend fun sessions(limit: Int): List<SessionSummary> = delegate.sessions(limit)

    private fun enrich(e: AuditEntry): AuditEntry = when (e.event) {
        "Observed" -> {
            val shot = lastSnapshot()?.screenshot
            if (shot != null) e.copy(screenshotPath = saveShot(e.sessionId, e.stepId.value, shot)) else e
        }
        ReplayPlanner.EXECUTED -> e.copy(undo = undoFor(e))
        else -> e
    }

    private fun undoFor(e: AuditEntry): UndoHint {
        val call = e.toolCall ?: return UndoHint.NotUndoable
        if (e.result?.isError != false) return UndoHint.NotUndoable
        return when (call.name) {
            "open_url", "back" -> UndoHint.NavigateBack
            "type" -> {
                val ref = (call.input["ref"] as? JsonPrimitive)?.contentOrNull ?: return UndoHint.NotUndoable
                val before = lastSnapshot()?.find(ElementRef(ref)) ?: return UndoHint.NotUndoable
                // Un campo sensibile o password non si "ripristina": il valore vero non è nello snapshot.
                if (before.flags.any { it.name == "PASSWORD" || it.name == "SENSITIVE" }) UndoHint.NotUndoable
                else UndoHint.RestoreText(before.ref, before.value.orEmpty())
            }
            else -> UndoHint.NotUndoable
        }
    }
}
