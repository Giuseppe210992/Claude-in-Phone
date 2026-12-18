package app.cip.surface.accessibility

/** Consenso esplicito dell'utente alla schermata informativa. Implementazione persistente nell'app. */
interface ConsentStore {
    val granted: Boolean
}

/**
 * Il servizio di accessibilità lavora SOLO dentro una sessione avviata dall'utente e dopo il consenso.
 * Fuori da qui non legge né agisce, anche se il sistema lo tiene acceso.
 */
class SessionGate(private val consent: ConsentStore) {
    @Volatile var sessionActive: Boolean = false
        private set

    val allowed: Boolean get() = consent.granted && sessionActive

    /** @return false se manca il consenso: la sessione non parte. */
    fun begin(): Boolean {
        if (!consent.granted) return false
        sessionActive = true
        return true
    }

    fun end() {
        sessionActive = false
    }
}
