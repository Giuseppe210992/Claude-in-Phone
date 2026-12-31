package it.voragine.gioco;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Mostra il gioco, che sta tutto dentro l'app. Esce dal telefono solo la rete delle stanze con gli amici (Firebase). */
public class Gioco extends Activity {
  /* un indirizzo sempre uguale: i salvataggi restano legati a questo */
  static final String CASA = "https://voragine.localhost/";
  private WebView web;
  private long indietro;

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
    setContentView(web);
    schermoIntero();
    web.loadUrl(CASA + "index.html");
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
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /* un tocco sbagliato su Indietro non deve chiudere la partita */
  @Override public void onBackPressed() {
    long ora = System.currentTimeMillis();
    if (ora - indietro < 2500) { finish(); return; }
    indietro = ora;
    Toast.makeText(this, "Premi ancora Indietro per uscire", Toast.LENGTH_SHORT).show();
  }
}
