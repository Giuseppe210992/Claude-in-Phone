package it.voragine.gioco;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import org.json.JSONObject;

/** Mostra il gioco, che sta tutto dentro l'app. Esce dal telefono solo la rete delle stanze con gli amici (Firebase). */
public class Gioco extends Activity {
  /* un indirizzo sempre uguale: i salvataggi restano legati a questo */
  static final String CASA = "https://voragine.localhost/";
  private WebView web;
  private long indietro;
  private PermissionRequest microfono;
  /* vero mentre il gioco e' sullo schermo: le chiamate si vedono gia' li' dentro */
  static volatile boolean davanti;

  @Override protected void onCreate(Bundle stato) {
    super.onCreate(stato);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xff10222e);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    s.setSupportZoom(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return fuori(r.getUrl()) ? null : dallApp(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith(CASA); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      /* il microfono, solo per la pagina del gioco e solo quando chi gioca accende la voce */
      @Override public void onPermissionRequest(final PermissionRequest r) {
        boolean voce = CASA.startsWith(r.getOrigin().toString()) && r.getResources().length == 1 && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r.getResources()[0]);
        if (!voce) { r.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(r.getResources()); return; }
        if (microfono != null) microfono.deny();
        microfono = r;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 2);
      }
    });
    web.addJavascriptInterface(new Telefono(), "Telefono");
    setContentView(web);
    schermoIntero();
    web.loadUrl(CASA + "index.html");
  }

  /** Quello che il gioco puo' chiedere al telefono. La pagina e' sempre quella dentro l'app: shouldOverrideUrlLoading blocca le altre */
  private class Telefono {
    /** I dati della stanza in cui ascoltare le chiamate */
    @JavascriptInterface public void ascolta(String dati) {
      try {
        JSONObject j = new JSONObject(dati);
        String db = j.getString("db");
        if (!fuori(Uri.parse(db)) || !j.getString("stanza").matches("[A-HJ-NP-Z2-9]{6}") || j.getString("gettone").length() < 20) return;
        Ascolto.pref(Gioco.this).edit().putString("dati", j.toString()).apply();
      } catch (Exception e) { return; }
      runOnUiThread(new Runnable() { @Override public void run() { Ascolto.avvia(Gioco.this); } });
    }

    @JavascriptInterface public void spegni() {
      runOnUiThread(new Runnable() { @Override public void run() { Ascolto.spegni(Gioco.this); } });
    }

    /** Iscrive il telefono al campanello di Google: la risposta arriva a CAMPANELLO.pronto(dati, errore) */
    @JavascriptInterface public void campanello() {
      runOnUiThread(new Runnable() { @Override public void run() {
        Campanello.provaArrivata = new Runnable() { @Override public void run() { dillo("prova()"); } };
        Campanello.iscrivi(Gioco.this, new Campanello.Esito() {
          @Override public void fatto(String dati, String errore) { dillo("pronto(" + (dati == null ? "null" : JSONObject.quote(dati)) + "," + (errore == null ? "null" : JSONObject.quote(errore)) + ")"); }
        });
      } });
    }

    /** Suona il campanello di un amico: la risposta arriva a CAMPANELLO.esito(chi, codice) */
    @JavascriptInterface public void suona(final String uid, final String dati, final String chi, final double ora, final boolean prova) {
      new Thread() { @Override public void run() {
        int k;
        try { k = Campanello.suona(new JSONObject(dati), chi, (long) ora, prova); } catch (Exception e) { k = 0; }
        dillo("esito(" + JSONObject.quote(uid) + "," + k + ")");
      } }.start();
    }

    /** Google non riconosce piu' questo telefono: la prossima iscrizione parte da capo */
    @JavascriptInterface public void campanelloNuovo() { Campanello.daCapo(Gioco.this); }

    @JavascriptInterface public boolean campanelloVa() { return Campanello.funziona(Gioco.this); }

    @JavascriptInterface public boolean notifichePermesse() { return Build.VERSION.SDK_INT < 24 || ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled(); }

    /** La pagina del telefono con le regole di questa app: avvio automatico, batteria, notifiche */
    @JavascriptInterface public void impostazioni() {
      runOnUiThread(new Runnable() { @Override public void run() {
        try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (RuntimeException e) { /* schermata che manca */ }
      } });
    }

    /** La voce degli amici esce dall'altoparlante, o dalle cuffie se ci sono; i tasti del volume regolano quella */
    @JavascriptInterface public void voce(final boolean si) {
      runOnUiThread(new Runnable() { @Override public void run() { altoparlante(si); } });
    }

    /** Il permesso per le notifiche, poi quello per restare acceso mentre il telefono riposa */
    @JavascriptInterface public void permessi() {
      runOnUiThread(new Runnable() { @Override public void run() {
        Ascolto.canali(Gioco.this);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
          requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        else riposo();
      } });
    }
  }

  private void dillo(final String x) {
    runOnUiThread(new Runnable() { @Override public void run() { if (!isDestroyed()) web.evaluateJavascript("window.CAMPANELLO&&CAMPANELLO." + x, null); } });
  }

  @SuppressWarnings("deprecation")
  private void altoparlante(boolean si) {
    AudioManager a = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    setVolumeControlStream(si ? AudioManager.STREAM_VOICE_CALL : AudioManager.USE_DEFAULT_STREAM_TYPE);
    if (!si) return;
    for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
      int t = d.getType();
      if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == 22 /* cuffie USB */ || t == 26 /* cuffie Bluetooth LE */) return;
    }
    if (a.getMode() == AudioManager.MODE_IN_COMMUNICATION && !a.isSpeakerphoneOn()) a.setSpeakerphoneOn(true);
  }

  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) {
    super.onRequestPermissionsResult(q, p, r);
    if (q == 1) riposo();
    if (q == 2 && microfono != null) {
      if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) microfono.grant(microfono.getResources()); else microfono.deny();
      microfono = null;
    }
  }

  private void riposo() {
    PowerManager m = (PowerManager) getSystemService(POWER_SERVICE);
    if (m.isIgnoringBatteryOptimizations(getPackageName())) return;
    try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
    catch (RuntimeException e) { /* alcuni telefoni non hanno questa schermata */ }
  }

  /* gli unici indirizzi esterni permessi: accesso anonimo e stanze */
  private static boolean fuori(Uri u) {
    String h = u.getHost();
    return "https".equals(u.getScheme()) && h != null && (h.equals("identitytoolkit.googleapis.com") || h.equals("securetoken.googleapis.com")
      || h.endsWith(".firebasedatabase.app") || h.endsWith(".firebaseio.com"));
  }

  private WebResourceResponse dallApp(Uri u) {
    String p = u.getPath();
    if (u.toString().startsWith(CASA) && p != null && p.length() > 1) {
      try { return new WebResourceResponse(tipo(p), testo(p) ? "utf-8" : null, getAssets().open("gioco" + p)); }
      catch (IOException e) { /* file che non c'e': risposta vuota qui sotto */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Assente", null, new ByteArrayInputStream(new byte[0]));
  }

  private static boolean testo(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".css"); }

  private static String tipo(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".mp3")) return "audio/mpeg";
    if (p.endsWith(".webp")) return "image/webp";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }

  private void schermoIntero() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
      | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
      | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean ha) { super.onWindowFocusChanged(ha); if (ha) schermoIntero(); }
  @Override protected void onPause() { davanti = false; web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); davanti = true; web.onResume(); ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(2); }
  @Override protected void onDestroy() { Campanello.provaArrivata = null; web.destroy(); super.onDestroy(); }

  /* un tocco sbagliato su Indietro non deve chiudere la partita */
  @Override public void onBackPressed() {
    long ora = System.currentTimeMillis();
    if (ora - indietro < 2500) { finish(); return; }
    indietro = ora;
    Toast.makeText(this, "Premi ancora Indietro per uscire", Toast.LENGTH_SHORT).show();
  }
}
