package it.menufurbo.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;

import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

/** Mostra la pagina dell'app e le presta il lettore di codici a barre. */
public class MainActivity extends Activity {
    private static final String PAGINA = "https://appassets.androidplatform.net/assets/index.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        web = new WebView(this);
        FrameLayout base = new FrameLayout(this);
        base.addView(web);
        base.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return insets;
        });
        setContentView(base);

        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        final WebViewAssetLoader file = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return file.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !PAGINA.equals(r.getUrl().toString()); // si resta sempre nell'app
            }
        });
        web.setWebChromeClient(new WebChromeClient()); // serve per le conferme della pagina
        web.addJavascriptInterface(new Ponte(), "Android");
        web.loadUrl(PAGINA);
    }

    private final class Ponte {
        @JavascriptInterface
        public void scan() {
            runOnUiThread(MainActivity.this::leggiCodice);
        }
    }

    private void leggiCodice() {
        GmsBarcodeScannerOptions opzioni = new GmsBarcodeScannerOptions.Builder()
                .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A)
                .enableAutoZoom()
                .build();
        GmsBarcodeScanning.getClient(this, opzioni).startScan()
                .addOnSuccessListener(b -> rispondi(b.getRawValue()))
                .addOnFailureListener(e -> rispondi(null));
    }

    private void rispondi(String codice) {
        String cifre = codice == null ? "" : codice.replaceAll("[^0-9]", "");
        web.evaluateJavascript("window.onBarcode && window.onBarcode('" + cifre + "')", null);
    }
}
