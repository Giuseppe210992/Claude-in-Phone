package app.cip.surface.accessibility

import app.cip.core.policy.KillSwitch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Stato del servizio (attivo/no) osservabile dall'app. */
class ServiceConnectionState {
    private val state = MutableStateFlow(false)
    val connected: StateFlow<Boolean> = state.asStateFlow()
    fun set(value: Boolean) { state.value = value }
}

/**
 * Punto d'incontro tra il servizio (istanziato dal sistema) e l'app. Il servizio vi registra il suo backend
 * quando si connette e lo toglie quando si disconnette.
 */
object AccessibilityHub {
    val connection = ServiceConnectionState()
    @Volatile var backend: AccessibilityBackend? = null
    @Volatile var killSwitch: KillSwitch? = null
}
