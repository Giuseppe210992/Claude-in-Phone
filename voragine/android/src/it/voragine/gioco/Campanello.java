package it.voragine.gioco;

import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;
import java.security.KeyPair;
import java.security.SecureRandom;
import org.json.JSONObject;

/** Il campanello: Google tiene sveglia una linea sola per tutto il telefono e sveglia quest'app quando un amico chiama, anche a gioco chiuso.
    Il telefono si iscrive da solo con una chiave sua: non serve nessun file di Firebase e nessun segreto nel gioco. */
public class Campanello extends BroadcastReceiver {
  private static final String GMS = "com.google.android.gms", ISCRIVI = "com.google.android.c2dm.intent.REGISTER";

  interface Esito { void fatto(String dati, String errore); }

  /* chi sta guardando il gioco vuole sapere che la prova e' arrivata */
  static volatile Runnable provaArrivata;
  private static Esito aspetta;

  /* ---------- le chiavi di questo telefono: nascono la prima volta e restano qui ---------- */
  private static SharedPreferences chiavi(Context c) throws Exception {
    SharedPreferences p = c.getSharedPreferences("campanello", Context.MODE_PRIVATE);
    if (p.getString("id", null) == null) {
      KeyPair m = Busta.coppia(), f = Busta.coppia();
      SecureRandom r = new SecureRandom();
      byte[] a = new byte[16], i = new byte[9];
      r.nextBytes(a); r.nextBytes(i);
      p.edit().putString("s", Busta.b64(Busta.segreto(m.getPrivate()))).putString("k", Busta.b64(Busta.punto(m.getPublic()))).putString("a", Busta.b64(a))
        .putString("fs", Busta.b64(Busta.segreto(f.getPrivate()))).putString("fk", Busta.b64(Busta.punto(f.getPublic()))).putString("id", Busta.b64(i).replace('-', 'x').replace('_', 'y')).commit();
    }
    return p;
  }

  /** Si iscrive da Google. Va chiamato dal filo principale; l'esito arriva una volta sola */
  static void iscrivi(final Context contesto, final Esito poi) {
    final Context c = contesto.getApplicationContext();
    final Handler h = new Handler(Looper.getMainLooper());
    final SharedPreferences p;
    try { p = chiavi(c); } catch (Exception e) { poi.fatto(null, "chiavi"); return; }
    final boolean[] finito = {false};
    final ServiceConnection[] filo = {null};
    final Esito una = new Esito() {
      @Override public void fatto(String gettone, String errore) {
        if (finito[0]) return;
        finito[0] = true; aspetta = null;
        if (filo[0] != null) try { c.unbindService(filo[0]); } catch (RuntimeException e) { /* gia' staccato */ }
        if (errore != null) { poi.fatto(null, errore); return; }
        try {
          p.edit().putString("e", gettone).apply();
          poi.fatto(new JSONObject().put("e", gettone).put("k", p.getString("k", "")).put("a", p.getString("a", "")).put("v", p.getString("fs", "")).put("w", p.getString("fk", "")).toString(), null);
        } catch (Exception e) { poi.fatto(null, "dati"); }
      }
    };
    final Messenger risposta = new Messenger(new Handler(Looper.getMainLooper()) {
      @Override public void handleMessage(Message m) {
        Bundle d = m.getData();
        if (d == null || d.getBoolean("unsupported", false)) { una.fatto(null, "servizi di Google vecchi"); return; }
        Bundle r = d.getBundle("data");
        /* alcune versioni rispondono qui, altre con un messaggio a parte (onReceive) */
        if (r == null || r.getString("registration_id") == null) { String e = r == null ? null : r.getString("error"); if (e != null) una.fatto(null, e); return; }
        String g = gettone(r.getString("registration_id"));
        una.fatto(g, g == null ? "risposta" : null);
      }
    });
    aspetta = una;
    filo[0] = new ServiceConnection() {
      @Override public void onServiceConnected(ComponentName n, IBinder b) {
        String v = p.getString("fk", ""), t = "wp:" + p.getString("id", "");
        Bundle x = new Bundle();
        x.putString("scope", "GCM"); x.putString("sender", v); x.putString("subscription", v); x.putString("X-subscription", v);
        x.putString("subtype", t); x.putString("X-subtype", t); x.putString("kid", "0:" + p.getString("id", ""));
        Bundle d = new Bundle();
        d.putBoolean("oneWay", false); d.putString("pkg", c.getPackageName()); d.putBundle("data", x);
        Message m = Message.obtain();
        m.what = 1; m.arg1 = 1; m.replyTo = risposta; m.setData(d);
        try { new Messenger(b).send(m); } catch (RemoteException e) { una.fatto(null, "linea"); }
      }
      @Override public void onServiceDisconnected(ComponentName n) { }
      @Override public void onNullBinding(ComponentName n) { una.fatto(null, "servizi di Google assenti"); }
    };
    try {
      if (!c.bindService(new Intent(ISCRIVI).setPackage(GMS), filo[0], Context.BIND_AUTO_CREATE)) { una.fatto(null, "servizi di Google assenti"); return; }
    } catch (RuntimeException e) { una.fatto(null, "servizi di Google assenti"); return; }
    h.postDelayed(new Runnable() { @Override public void run() { una.fatto(null, "Google non risponde"); } }, 20000);
  }

  /* "0:mio nome:gettone" */
  private static String gettone(String x) {
    String[] p = x.split(":", 3);
    return p.length == 3 && p[2].matches("[A-Za-z0-9_:\\-]{20,600}") ? p[2] : null;
  }

  /** Suona il campanello di un telefono. Sulla rete: mai dal filo principale */
  static int suona(JSONObject o, String chi, long ora, boolean prova) throws Exception {
    String e = o.getString("e");
    if (!e.matches("[A-Za-z0-9_:\\-]{20,600}")) return 400;
    return Busta.spedisci(e, o.getString("k"), o.getString("a"), o.getString("v"), o.getString("w"), new JSONObject().put("c", chi).put("t", ora).put("p", prova ? 1 : 0).toString(), System.currentTimeMillis());
  }

  @Override public void onReceive(Context c, Intent i) {
    String a = i.getAction();
    if ("com.google.android.c2dm.intent.REGISTRATION".equals(a)) {
      String r = i.getStringExtra("registration_id"), g = r == null ? null : gettone(r);
      Esito s = aspetta;
      if (g != null && s != null) s.fatto(g, null);
      return;
    }
    if (!"com.google.android.c2dm.intent.RECEIVE".equals(a)) return;
    SharedPreferences p = c.getSharedPreferences("campanello", Context.MODE_PRIVATE);
    byte[] b = i.getByteArrayExtra("rawData");
    if (b == null || !("wp:" + p.getString("id", "-")).equals(i.getStringExtra("subtype"))) return;
    try {
      JSONObject j = new JSONObject(new String(Busta.apri(b, Busta.privata(Busta.da64(p.getString("s", ""))), Busta.da64(p.getString("k", "")), Busta.da64(p.getString("a", ""))), "UTF-8"));
      /* la strada di Google funziona su questo telefono: il servizio sempre acceso non serve piu' */
      if (!p.getBoolean("va", false)) { p.edit().putBoolean("va", true).apply(); Ascolto.riposa(c); }
      if (j.optInt("p") == 1) { Runnable r = provaArrivata; if (r != null) r.run(); return; }
      if (Ascolto.pref(c).getString("dati", null) == null) return;
      String n = j.optString("c", "Un amico");
      Ascolto.squilla(c, n.length() > 14 ? n.substring(0, 14) : n, j.optLong("t", System.currentTimeMillis()));
    } catch (Exception e) { /* non era per noi, o e' rovinata */ }
  }

  static void daCapo(Context c) { c.getSharedPreferences("campanello", Context.MODE_PRIVATE).edit().remove("id").commit(); }

  static boolean funziona(Context c) { return c.getSharedPreferences("campanello", Context.MODE_PRIVATE).getBoolean("va", false); }
}
