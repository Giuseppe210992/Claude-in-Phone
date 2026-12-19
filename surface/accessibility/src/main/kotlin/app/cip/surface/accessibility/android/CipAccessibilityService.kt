package app.cip.surface.accessibility.android

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.KeyEvent
import android.view.accessibility.AccessibilityEvent
import app.cip.core.policy.KillSource
import app.cip.surface.accessibility.AccessibilityHub
import app.cip.surface.accessibility.VolumeChordDetector

/**
 * Servizio di sistema. Di per sé è inerte: non reagisce agli eventi e non legge nulla. Il lavoro vero lo fa
 * `AccessibilitySurface`, che rifiuta ogni richiesta fuori da una sessione avviata dall'utente dopo il consenso.
 * Unica funzione sempre attiva: volume giù + su inserisce il kill-switch.
 */
class CipAccessibilityService : AccessibilityService() {
    private var backend: ServiceBackend? = null
    private val chord = VolumeChordDetector()

    override fun onServiceConnected() {
        super.onServiceConnected()
        val b = ServiceBackend(this)
        backend = b
        AccessibilityHub.backend = b
        AccessibilityHub.connection.set(true)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) = Unit

    override fun onInterrupt() = Unit

    override fun onKeyEvent(event: KeyEvent): Boolean {
        val isDown = event.action == KeyEvent.ACTION_DOWN
        if (chord.onKey(event.keyCode, isDown, event.eventTime)) {
            AccessibilityHub.killSwitch?.engage(KillSource.VOLUME_KEYS)
        }
        return false // i tasti volume funzionano normalmente
    }

    override fun onUnbind(intent: Intent?): Boolean {
        disconnect()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        disconnect()
        super.onDestroy()
    }

    private fun disconnect() {
        backend?.markDisconnected()
        if (AccessibilityHub.backend === backend) AccessibilityHub.backend = null
        backend = null
        AccessibilityHub.connection.set(false)
    }
}
