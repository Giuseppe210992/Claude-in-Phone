package app.cip.core.policy

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.concurrent.atomic.AtomicReference

enum class KillSource { OVERLAY, NOTIFICATION, VOLUME_KEYS, UI }

/**
 * Interruttore d'emergenza globale. Garanzia: nessuna nuova azione dopo `engage`.
 * Il gesto già consegnato al sistema non si può richiamare.
 */
interface KillSwitch {
    val engaged: StateFlow<Boolean>

    /** Sorgente della prima pressione, o null se non attivo. */
    val source: KillSource?

    /** Idempotente e non bloccante: può essere chiamato da qualunque thread. */
    fun engage(source: KillSource)

    /** Solo da un'azione esplicita dell'utente. */
    fun reset()
}

class AtomicKillSwitch : KillSwitch {
    private val state = MutableStateFlow(false)
    private val first = AtomicReference<KillSource?>(null)

    override val engaged: StateFlow<Boolean> = state.asStateFlow()
    override val source: KillSource? get() = first.get()

    override fun engage(source: KillSource) {
        first.compareAndSet(null, source)
        state.value = true
    }

    override fun reset() {
        first.set(null)
        state.value = false
    }
}
