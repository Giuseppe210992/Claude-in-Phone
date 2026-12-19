package app.cip.app.session

import app.cip.core.model.SnapshotId
import app.cip.core.policy.RedactionVault
import app.cip.surface.api.ActResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import app.cip.surface.api.SurfaceAction

/**
 * Il modello vede solo segnaposto («REDACTED:email#1»…). Quando ne scrive uno in un campo, il valore vero viene
 * rimesso QUI, dopo la decisione della policy e prima dell'azione sulla pagina: il valore reale non torna mai al modello
 * né nell'audit (che registra la chiamata con il segnaposto). Le password non sono nel vault: restano segnaposto.
 */
class VaultResolvingSurface(private val delegate: Surface, private val vault: RedactionVault) : Surface by delegate {
    override suspend fun observe(options: ObserveOptions) = delegate.observe(options)

    override suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult {
        val resolved = if (action is SurfaceAction.SetText) action.copy(text = vault.restore(action.text)) else action
        return delegate.act(resolved, snapshotId)
    }
}
