package it.voragine.gioco;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;
import org.json.JSONObject;

/** Riserva del Campanello: resta acceso a gioco chiuso, in ascolto della stanza. Serve solo finche' la strada di Google non ha dimostrato di funzionare. */
public class Ascolto extends Service {
  static final String PREF = "ascolto", QUIETO = "ascolto", SQUILLO = "chiamate";
  private static final int FISSA = 1, CHIAMATA = 2;
  private Giro giro;
  private ConnectivityManager.NetworkCallback rete;

  static SharedPreferences pref(Context c) { return c.getSharedPreferences(PREF, MODE_PRIVATE); }

  static void avvia(Context c) {
    if (pref(c).getString("dati", null) == null || Campanello.funziona(c)) return;
    Intent i = new Intent(c, Ascolto.class);
    try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); }
    catch (RuntimeException e) { /* il telefono non lo permette adesso: si riprova alla prossima sveglia o aprendo il gioco */ }
    sveglia(c, true);
  }

  static void spegni(Context c) { pref(c).edit().remove("dati").apply(); riposa(c); }

  /** smette di ascoltare, ma le chiamate restano volute */
  static void riposa(Context c) {
    sveglia(c, false);
    c.stopService(new Intent(c, Ascolto.class));
  }

  /* ogni quarto d'ora circa si controlla che sia ancora acceso */
  private static void sveglia(Context c, boolean si) {
    AlarmManager a = (AlarmManager) c.getSystemService(ALARM_SERVICE);
    PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Riavvio.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (si) a.setInexactRepeating(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + AlarmManager.INTERVAL_FIFTEEN_MINUTES, AlarmManager.INTERVAL_FIFTEEN_MINUTES, p);
    else a.cancel(p);
  }

  static void canali(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager m = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
    NotificationChannel q = new NotificationChannel(QUIETO, "In ascolto", NotificationManager.IMPORTANCE_MIN);
    q.setShowBadge(false);
    NotificationChannel s = new NotificationChannel(SQUILLO, "Chiamate degli amici", NotificationManager.IMPORTANCE_HIGH);
    s.enableVibration(true);
    s.setVibrationPattern(new long[]{0, 250, 120, 250, 120, 400});
    m.createNotificationChannel(q);
    m.createNotificationChannel(s);
  }

  @SuppressWarnings("deprecation")
  private static Notification.Builder carta(Context c, String canale) {
    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, canale) : new Notification.Builder(c);
    Intent i = new Intent(c, Gioco.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    return b.setSmallIcon(R_ICONA).setColor(0xff2f7d6a)
      .setContentIntent(PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
  }

  private static final int R_ICONA = android.R.drawable.stat_sys_phone_call;

  @Override public void onCreate() {
    super.onCreate();
    canali(this);
    startForeground(FISSA, carta(this, QUIETO).setContentTitle("Voragine").setContentText("In ascolto: gli amici possono chiamarti").setOngoing(true).build());
    /* appena torna internet si riprova subito, senza aspettare */
    rete = new ConnectivityManager.NetworkCallback() {
      @Override public void onAvailable(Network n) { Giro g = giro; if (g != null) g.subito(); }
    };
    try { if (Build.VERSION.SDK_INT >= 24) ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).registerDefaultNetworkCallback(rete); }
    catch (RuntimeException e) { rete = null; }
  }

  @Override public int onStartCommand(Intent i, int f, int id) {
    String d = pref(this).getString("dati", null);
    if (d == null) { stopSelf(); return START_NOT_STICKY; }
    if (giro == null || !giro.isAlive() || !giro.dati.equals(d)) {
      if (giro != null) giro.ferma();
      giro = new Giro(d);
      giro.start();
    }
    return START_STICKY;
  }

  @Override public void onDestroy() {
    if (giro != null) giro.ferma();
    if (rete != null) try { ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).unregisterNetworkCallback(rete); } catch (RuntimeException e) { /* gia' tolto */ }
    super.onDestroy();
  }

  @Override public IBinder onBind(Intent i) { return null; }

  /** La stessa chiamata puo' arrivare per due strade: suona una volta sola */
  static synchronized void squilla(Context c, String chi, long quando) {
    if (quando <= pref(c).getLong("ultima", 0) + 15000) return;
    pref(c).edit().putLong("ultima", quando).apply();
    /* chi sta giocando vede gia' l'avviso dentro il gioco */
    if (Gioco.davanti) return;
    canali(c);
    Notification n = carta(c, SQUILLO).setContentTitle(chi + " ti sta chiamando nel gioco").setContentText("Tocca per raggiungere la stanza")
      .setAutoCancel(true).setWhen(quando).setShowWhen(true).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PUBLIC).build();
    ((NotificationManager) c.getSystemService(NOTIFICATION_SERVICE)).notify(CHIAMATA, n);
  }

  /** Il giro continuo: si collega, ascolta, e se cade aspetta un po' di piu' ogni volta */
  private class Giro extends Thread {
    final String dati;
    private volatile boolean fermo;
    private Filo filo;
    private final Object campanello = new Object();
    private long attesa = 5000;

    Giro(String dati) { super("ascolto"); this.dati = dati; }

    void ferma() { fermo = true; final Filo f = filo; subito(); if (f != null) new Thread() { @Override public void run() { f.ferma(); } }.start(); }

    void subito() { synchronized (campanello) { attesa = 5000; campanello.notifyAll(); } }

    @Override public void run() {
      try {
        JSONObject j = new JSONObject(dati);
        filo = new Filo(j.getString("db"), j.getString("chiave"), j.getString("uid"), j.getString("gettone"), j.getString("stanza"), j.optString("nome"),
          pref(Ascolto.this).getLong("ultima", 0), "https://securetoken.googleapis.com/v1/token", new Filo.Orecchio() {
            @Override public void chiama(String chi, long quando) { if (!fermo) squilla(Ascolto.this, chi, quando); }
          });
      } catch (Exception e) { stopSelf(); return; }
      while (!fermo) {
        long da = SystemClock.elapsedRealtime();
        boolean no = false;
        try { filo.ascolta(); } catch (Filo.Rifiutato e) { no = true; } catch (Exception e) { /* linea caduta */ }
        if (fermo) return;
        if (SystemClock.elapsedRealtime() - da > 60000) attesa = 5000;
        synchronized (campanello) {
          try { campanello.wait(no ? Math.max(attesa, 300000) : attesa); } catch (InterruptedException e) { return; }
          attesa = Math.min(attesa * 2, 300000);
        }
      }
    }
  }
}
