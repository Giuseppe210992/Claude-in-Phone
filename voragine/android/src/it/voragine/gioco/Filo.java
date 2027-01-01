package it.voragine.gioco;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONException;
import org.json.JSONObject;

/** Ascolta i messaggi di una stanza e riconosce le chiamate. Qui non c'e' niente di Android: si prova anche su un computer. */
class Filo {
  /* scritto cosi' anche in js/chiamate.js: se cambia di la', cambia di qua */
  static final Pattern CHIAMA = Pattern.compile("^\uD83D\uDCDE Chiamo (.{1,14}): (?:vieni|venite) .*");
  static final long FRESCA = 10 * 60 * 1000;

  interface Orecchio { void chiama(String chi, long quando); }

  static class Rifiutato extends IOException { Rifiutato(String x) { super(x); } }

  private final String db, coda, chiave, uid, stanza, nome, rinnovo, sportello;
  private final Orecchio o;
  private long ultima, scade, scarto;
  private String gettone;
  private volatile HttpURLConnection aperta;
  private volatile boolean fermo;

  /** db: indirizzo del database; rinnovo: il gettone dell'accesso anonimo; ultima: l'ora dell'ultima chiamata gia' detta */
  Filo(String db, String chiave, String uid, String rinnovo, String stanza, String nome, long ultima, String sportello, Orecchio o) {
    int q = db.indexOf('?');
    String d = q < 0 ? db : db.substring(0, q);
    this.db = d.endsWith("/") ? d : d + "/";
    this.coda = q < 0 ? "" : "&" + db.substring(q + 1);
    this.chiave = chiave; this.uid = uid; this.rinnovo = rinnovo; this.stanza = stanza; this.nome = nome.trim();
    this.ultima = ultima; this.sportello = sportello; this.o = o;
  }

  void ferma() { fermo = true; HttpURLConnection c = aperta; if (c != null) c.disconnect(); }

  private static String cod(String x) throws IOException { return URLEncoder.encode(x, "UTF-8"); }

  private static String tutto(InputStream i) throws IOException {
    if (i == null) return "";
    StringBuilder s = new StringBuilder();
    BufferedReader r = new BufferedReader(new InputStreamReader(i, "UTF-8"));
    for (String l; (l = r.readLine()) != null && s.length() < 200000;) s.append(l).append('\n');
    return s.toString();
  }

  /** Il gettone di accesso dura un'ora: qui se ne chiede uno nuovo quando serve */
  private void accedi() throws IOException, JSONException {
    if (gettone != null && System.currentTimeMillis() < scade - 120000) return;
    HttpURLConnection c = (HttpURLConnection) new URL(sportello + "?key=" + cod(chiave)).openConnection();
    try {
      c.setConnectTimeout(20000); c.setReadTimeout(20000); c.setDoOutput(true);
      c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
      OutputStream w = c.getOutputStream();
      w.write(("grant_type=refresh_token&refresh_token=" + cod(rinnovo)).getBytes("UTF-8")); w.close();
      int k = c.getResponseCode();
      if (k >= 400 && k < 500 && k != 429) throw new Rifiutato("accesso " + k);
      if (k != 200) throw new IOException("accesso " + k);
      JSONObject j = new JSONObject(tutto(c.getInputStream()));
      gettone = j.getString("id_token");
      scade = System.currentTimeMillis() + j.optLong("expires_in", 3600) * 1000;
    } finally { c.disconnect(); }
  }

  /** Resta collegato finche' la linea tiene. Torna quando cade: chi lo usa aspetta un po' e lo richiama */
  void ascolta() throws IOException, JSONException {
    accedi();
    if (fermo) return;
    HttpURLConnection c = (HttpURLConnection) new URL(db + "stanze/" + cod(stanza) + "/g.json?auth=" + cod(gettone) + "&orderBy=" + cod("\"$key\"") + "&limitToLast=5" + coda).openConnection();
    aperta = c;
    try {
      c.setRequestProperty("Accept", "text/event-stream");
      c.setConnectTimeout(20000);
      /* il server si fa sentire ogni trenta secondi: oltre i novanta la linea e' morta */
      c.setReadTimeout(90000);
      int k = c.getResponseCode();
      if (k == 401 || k == 403) { gettone = null; throw new Rifiutato("stanza " + k); }
      if (k != 200) throw new IOException("stanza " + k);
      long ora = c.getDate();
      scarto = ora > 0 ? ora - System.currentTimeMillis() : 0;
      BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
      String tipo = "";
      for (String l; !fermo && (l = r.readLine()) != null;) {
        if (l.startsWith("event:")) tipo = l.substring(6).trim();
        else if (l.startsWith("data:")) {
          if (tipo.equals("put") || tipo.equals("patch")) leggi(new JSONObject(l.substring(5).trim()), tipo.equals("patch"));
          else if (tipo.equals("auth_revoked") || tipo.equals("cancel")) { gettone = null; return; }
        }
      }
    } finally { aperta = null; c.disconnect(); }
  }

  private void leggi(JSONObject e, boolean unione) {
    String p = e.optString("path", "/");
    JSONObject d = e.optJSONObject("data");
    if (d == null) return;
    if (!p.equals("/")) { messaggio(d); return; }
    List<String> k = new ArrayList<String>();
    for (Iterator<String> i = d.keys(); i.hasNext();) k.add(i.next());
    Collections.sort(k);
    for (String x : k) { JSONObject m = d.optJSONObject(x); if (m != null) messaggio(m); }
  }

  private void messaggio(JSONObject m) {
    String x = m.optString("x"), n = m.optString("n", "Un amico");
    long t = m.optLong("t");
    if (t <= ultima || uid.equals(m.optString("u"))) return;
    Matcher g = CHIAMA.matcher(x);
    if (!g.matches()) return;
    String a = g.group(1).trim();
    if (!a.equals("tutti") && !a.equalsIgnoreCase(nome)) return;
    ultima = t;
    if (System.currentTimeMillis() + scarto - t > FRESCA) return;
    o.chiama(n.length() > 14 ? n.substring(0, 14) : n, t);
  }
}
