package app.cip.surface.webview.android

import android.content.Context
import app.cip.surface.webview.ScriptSource

/** Legge gli script da `assets/cip/`. Unica sorgente di codice JavaScript iniettato nelle pagine. */
class AssetScriptSource(context: Context) : ScriptSource {
    private val assets = context.applicationContext.assets
    private val cache = HashMap<String, String>()

    @Synchronized
    override fun load(name: String): String =
        cache.getOrPut(name) { assets.open(name).bufferedReader(Charsets.UTF_8).use { it.readText() } }
}
