package app.cip.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import app.cip.app.CipApp
import app.cip.app.MainActivity
import app.cip.app.ui.chat.describe
import app.cip.core.model.AgentState
import app.cip.app.session.ActiveSession
import app.cip.core.policy.KillSource
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/**
 * Tiene viva la sessione in primo piano e mostra due modi di fermarla anche fuori dall'app: l'azione STOP della
 * notifica e, se l'utente ha concesso "mostra sopra altre app", un pulsante STOP fluttuante.
 * Non ha logica d'agente: chiama solo `SessionController.stop`.
 */
class SessionService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var overlay: Button? = null
    private var job: Job? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val app = application as CipApp
        if (intent?.action == ACTION_STOP) {
            app.controller.stop(KillSource.NOTIFICATION)
            return START_NOT_STICKY
        }
        startInForeground(notification("Sessione in corso"))
        showOverlay(app)
        job?.cancel()
        job = scope.launch {
            app.controller.active.collectLatest { session -> if (session != null) follow(session) else stopSelf() }
        }
        return START_NOT_STICKY
    }

    private suspend fun follow(session: ActiveSession) {
        var last: AgentState? = null
        session.ui.collect { ui ->
            val changed = ui.state != last
            last = ui.state
            if (ui.state.isTerminal) {
                if (changed) alert(
                    if (ui.state == AgentState.DONE) "Compito completato" else "Sessione terminata",
                    ui.summary ?: ui.error?.describe() ?: "Apri l'app per i dettagli.",
                )
                stopSelf()
                return@collect
            }
            if (changed && ui.state == AgentState.AWAITING_CONFIRMATION) alert("Serve la tua conferma", "Apri l'app per approvare o rifiutare.")
            if (changed && ui.state == AgentState.AWAITING_USER) alert("L'agente ti fa una domanda", "Apri l'app per rispondere.")
            notify(notification("Sessione in corso: ${ui.state.name.lowercase()} · passo ${ui.stepCount}"))
        }
    }

    /** Avviso che si vede anche con l'app in background: fine compito, conferma o domanda in attesa. */
    private fun alert(title: String, text: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel(ALERT_CHANNEL, "Avvisi dell'agente", NotificationManager.IMPORTANCE_HIGH))
        val open = PendingIntent.getActivity(
            this, 2, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val n = Notification.Builder(this, ALERT_CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(text.take(200))
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        runCatching { manager.notify(ALERT_ID, n) }
    }

    private fun startInForeground(n: Notification) {
        if (Build.VERSION.SDK_INT >= 34) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        else startForeground(NOTIF_ID, n)
    }

    private fun notify(n: Notification) = getSystemService(NotificationManager::class.java).notify(NOTIF_ID, n)

    private fun notification(text: String): Notification {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel(CHANNEL, "Sessioni dell'agente", NotificationManager.IMPORTANCE_LOW))
        val stop = PendingIntent.getService(
            this, 1, Intent(this, SessionService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_media_pause)
            .setContentTitle("Claude in Phone")
            .setContentText(text)
            .setOngoing(true)
            .addAction(Notification.Action.Builder(null, "STOP", stop).build())
            .build()
    }

    private fun showOverlay(app: CipApp) {
        if (overlay != null || !Settings.canDrawOverlays(this)) return
        val button = Button(this).apply {
            text = "STOP"
            setOnClickListener { app.controller.stop(KillSource.OVERLAY) }
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT,
        ).apply { gravity = Gravity.TOP or Gravity.END }
        runCatching { getSystemService(WindowManager::class.java).addView(button, params); overlay = button }
    }

    override fun onDestroy() {
        overlay?.let { v -> runCatching { getSystemService(WindowManager::class.java).removeView(v) } }
        overlay = null
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        const val ACTION_STOP = "app.cip.app.STOP"
        private const val CHANNEL = "session"
        private const val NOTIF_ID = 42
        private const val ALERT_CHANNEL = "alerts"
        private const val ALERT_ID = 43

        fun start(context: Context) {
            context.startForegroundService(Intent(context, SessionService::class.java))
        }
    }
}
