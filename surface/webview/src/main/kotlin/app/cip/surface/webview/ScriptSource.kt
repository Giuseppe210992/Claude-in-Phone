package app.cip.surface.webview

/** Carica gli script `cip/ (file .js)`. Sono l'UNICO codice JavaScript che l'app inietta in una pagina. */
fun interface ScriptSource {
    fun load(name: String): String

    companion object {
        const val SNAPSHOT = "cip/snapshot.js"
        const val ACTIONS = "cip/actions.js"
    }
}
