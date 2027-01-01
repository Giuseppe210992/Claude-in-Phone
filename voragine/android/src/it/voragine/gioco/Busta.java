package it.voragine.gioco;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPrivateKeySpec;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/** Le notifiche che passano da Google, chiuse in una busta che solo il telefono giusto sa aprire (Web Push: RFC 8291, 8188 e 8292).
    Qui non c'e' niente di Android: si prova anche su un computer. */
class Busta {
  static final String SPORTELLO = "https://fcm.googleapis.com/fcm/send/";
  private static final SecureRandom CASO = new SecureRandom();

  /* ---------- base64 per indirizzi, senza riempitivi: java.util.Base64 manca sui telefoni piu' vecchi ---------- */
  private static final String AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  static String b64(byte[] d) {
    StringBuilder s = new StringBuilder();
    for (int i = 0; i < d.length; i += 3) {
      int n = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
      s.append(AB.charAt(n >> 18)).append(AB.charAt(n >> 12 & 63));
      if (i + 1 < d.length) s.append(AB.charAt(n >> 6 & 63));
      if (i + 2 < d.length) s.append(AB.charAt(n & 63));
    }
    return s.toString();
  }
  static byte[] da64(String s) {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    int n = 0, q = 0;
    for (char c : s.toCharArray()) {
      int v = AB.indexOf(c);
      if (v < 0) throw new IllegalArgumentException("base64");
      n = n << 6 | v; q += 6;
      if (q >= 8) { q -= 8; o.write(n >> q & 255); }
    }
    return o.toByteArray();
  }

  /* ---------- chiavi sulla curva P-256 ---------- */
  private static ECParameterSpec curva;
  private static synchronized ECParameterSpec curva() throws GeneralSecurityException {
    if (curva == null) curva = ((ECPublicKey) coppia().getPublic()).getParams();
    return curva;
  }
  static KeyPair coppia() throws GeneralSecurityException {
    KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
    g.initialize(new ECGenParameterSpec("secp256r1"), CASO);
    return g.generateKeyPair();
  }
  private static byte[] lungo32(BigInteger n) {
    byte[] b = n.toByteArray(), r = new byte[32];
    int l = Math.min(32, b.length);
    System.arraycopy(b, b.length - l, r, 32 - l, l);
    return r;
  }
  /** punto pubblico in 65 byte */
  static byte[] punto(PublicKey k) {
    ECPoint w = ((ECPublicKey) k).getW();
    return unisci(new byte[]{4}, lungo32(w.getAffineX()), lungo32(w.getAffineY()));
  }
  static byte[] segreto(PrivateKey k) { return lungo32(((ECPrivateKey) k).getS()); }
  static PublicKey pubblica(byte[] p) throws GeneralSecurityException {
    if (p.length != 65 || p[0] != 4) throw new GeneralSecurityException("punto");
    ECPoint w = new ECPoint(new BigInteger(1, Arrays.copyOfRange(p, 1, 33)), new BigInteger(1, Arrays.copyOfRange(p, 33, 65)));
    return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(w, curva()));
  }
  static PrivateKey privata(byte[] s) throws GeneralSecurityException {
    return KeyFactory.getInstance("EC").generatePrivate(new ECPrivateKeySpec(new BigInteger(1, s), curva()));
  }

  static byte[] unisci(byte[]... p) {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    for (byte[] x : p) o.write(x, 0, x.length);
    return o.toByteArray();
  }
  private static byte[] testo(String s) {
    try { return s.getBytes("UTF-8"); } catch (IOException e) { throw new IllegalStateException(e); }
  }
  private static byte[] hmac(byte[] k, byte[]... d) throws GeneralSecurityException {
    Mac m = Mac.getInstance("HmacSHA256");
    m.init(new SecretKeySpec(k, "HmacSHA256"));
    for (byte[] x : d) m.update(x);
    return m.doFinal();
  }
  /* chiave e numero del messaggio, uguali per chi chiude e per chi apre */
  private static byte[][] chiavi(PrivateKey mia, byte[] altro, byte[] chiRiceve, byte[] chiManda, byte[] auth, byte[] sale) throws GeneralSecurityException {
    KeyAgreement a = KeyAgreement.getInstance("ECDH");
    a.init(mia);
    a.doPhase(pubblica(altro), true);
    byte[] uno = {1};
    byte[] ikm = hmac(hmac(auth, a.generateSecret()), testo("WebPush: info\0"), chiRiceve, chiManda, uno);
    byte[] prk = hmac(sale, ikm);
    return new byte[][]{Arrays.copyOf(hmac(prk, testo("Content-Encoding: aes128gcm\0"), uno), 16), Arrays.copyOf(hmac(prk, testo("Content-Encoding: nonce\0"), uno), 12)};
  }

  static byte[] chiudi(byte[] dati, byte[] chiRiceve, byte[] auth) throws GeneralSecurityException {
    byte[] sale = new byte[16];
    CASO.nextBytes(sale);
    return chiudi(dati, chiRiceve, auth, coppia(), sale);
  }
  static byte[] chiudi(byte[] dati, byte[] chiRiceve, byte[] auth, KeyPair usa, byte[] sale) throws GeneralSecurityException {
    return chiudi(dati, chiRiceve, auth, usa.getPrivate(), punto(usa.getPublic()), sale);
  }
  static byte[] chiudi(byte[] dati, byte[] chiRiceve, byte[] auth, PrivateKey usa, byte[] mio, byte[] sale) throws GeneralSecurityException {
    byte[][] k = chiavi(usa, chiRiceve, chiRiceve, mio, auth, sale);
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(k[0], "AES"), new GCMParameterSpec(128, k[1]));
    return unisci(sale, new byte[]{0, 0, 16, 0, 65}, mio, c.doFinal(unisci(dati, new byte[]{2})));
  }
  static byte[] apri(byte[] busta, PrivateKey mia, byte[] mioPunto, byte[] auth) throws GeneralSecurityException {
    if (busta.length < 21 + 65 + 17 || busta[20] != 65) throw new GeneralSecurityException("busta");
    byte[] manda = Arrays.copyOfRange(busta, 21, 86);
    byte[][] k = chiavi(mia, manda, mioPunto, manda, auth, Arrays.copyOf(busta, 16));
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(k[0], "AES"), new GCMParameterSpec(128, k[1]));
    byte[] r = c.doFinal(busta, 86, busta.length - 86);
    int n = r.length - 1;
    while (n >= 0 && r[n] == 0) n--;
    if (n < 0 || r[n] != 2) throw new GeneralSecurityException("fine");
    return Arrays.copyOf(r, n);
  }

  /** La firma che Google controlla: la chiave e' quella con cui il telefono si e' iscritto */
  static String firma(byte[] segreto, byte[] punto, long ora) throws GeneralSecurityException {
    String x = b64(testo("{\"typ\":\"JWT\",\"alg\":\"ES256\"}")) + "." + b64(testo("{\"aud\":\"https://fcm.googleapis.com\",\"exp\":" + (ora / 1000 + 6 * 3600) + ",\"sub\":\"mailto:gioco@example.com\"}"));
    Signature s = Signature.getInstance("SHA256withECDSA");
    s.initSign(privata(segreto));
    s.update(testo(x));
    byte[] d = s.sign();
    /* da DER a due numeri di 32 byte */
    int i = d[1] < 0 ? 3 : 2, lr = d[i + 1];
    BigInteger r = new BigInteger(Arrays.copyOfRange(d, i + 2, i + 2 + lr));
    int j = i + 2 + lr, ls = d[j + 1];
    return "vapid t=" + x + "." + b64(unisci(lungo32(r), lungo32(new BigInteger(Arrays.copyOfRange(d, j + 2, j + 2 + ls))))) + ", k=" + b64(punto);
  }

  /** Consegna a Google. Torna il codice della risposta: 201 preso in carico, 404 o 410 telefono che non c'e' piu' */
  static int spedisci(String indirizzo, String punto, String auth, String segretoFirma, String puntoFirma, String messaggio, long ora) throws IOException, GeneralSecurityException {
    byte[] corpo = chiudi(testo(messaggio), da64(punto), da64(auth));
    HttpURLConnection c = (HttpURLConnection) new URL(SPORTELLO + indirizzo).openConnection();
    try {
      c.setConnectTimeout(15000); c.setReadTimeout(15000); c.setDoOutput(true); c.setRequestMethod("POST");
      c.setRequestProperty("Authorization", firma(da64(segretoFirma), da64(puntoFirma), ora));
      c.setRequestProperty("Content-Encoding", "aes128gcm");
      c.setRequestProperty("Content-Type", "application/octet-stream");
      c.setRequestProperty("TTL", "600");
      /* senza questo un telefono che riposa la riceverebbe solo piu' tardi */
      c.setRequestProperty("Urgency", "high");
      c.setFixedLengthStreamingMode(corpo.length);
      OutputStream w = c.getOutputStream();
      w.write(corpo); w.close();
      int k = c.getResponseCode();
      InputStream i = k >= 400 ? c.getErrorStream() : c.getInputStream();
      if (i != null) i.close();
      return k;
    } finally { c.disconnect(); }
  }
}
