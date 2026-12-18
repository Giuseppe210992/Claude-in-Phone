# HANDOFF_SONNET.md

Istruzioni per chi implementa i Work Package di `docs/ARCHITECTURE.md`. Leggi prima l'architettura, poi questo file.
Lavora **un WP alla volta**, nell'ordine e con le dipendenze del §4 dell'architettura.

## 1. Cosa NON cambiare senza riaprire l'architettura

Se un WP sembra richiedere una di queste modifiche, **fermati**, descrivi il problema nella PR e non procedere.

1. I nomi e le firme del §2 (stati, eventi, effetti, `Surface`, `Tool`, `ToolSpec`, `PolicyDecision`, `LlmClient`,
   `LlmEvent`, `LlmError`, `AuditEntry`, `UndoHint`).
2. La tabella delle transizioni del §2.1. Niente stati o transizioni aggiunte "per comodità".
3. Il grafo di dipendenze del §1.1. In particolare: `core:*`, `llm:api`, `surface:api` restano Kotlin/JVM puri.
4. Nomi e schemi dei tool (`tool_definitions.golden.json`). Sono un contratto con il modello.
5. L'ordine dei decoratori LLM: `BudgetGuard(Retrying(Provider))`.
6. Le regole di policy 1-6 del §2.5 e la combinazione Deny > Confirm > Allow.
7. Il principio "si redige prima del prompt": nessun percorso manda al modello uno snapshot non redatto.
8. Audit append-only.

## 2. Regole di stile

- Kotlin 2.x, JVM target 17, Android `minSdk 26`, `targetSdk` l'ultimo stabile. Versioni **solo** in
  `gradle/libs.versions.toml`.
- Jetpack Compose per tutta la UI. Nessun XML di layout.
- Coroutine e `Flow` per tutto ciò che è asincrono. Niente callback esposte nelle API pubbliche, niente `GlobalScope`,
  niente `runBlocking` fuori dai test.
- Immutabilità: `data class` e `val`. Stato mutabile solo dentro `AgentRuntime` e nei ViewModel, tramite `StateFlow`.
- `sealed interface` per i tipi a varianti; `when` esaustivo senza `else`.
- Niente framework DI in v1: le dipendenze si costruiscono a mano in `app/di/AppGraph.kt`.
- JSON con `kotlinx.serialization`. Nel modulo `llm:anthropic` si usano i tipi dell'SDK, non classi duplicate.
- Un file, una responsabilità, come nell'albero del §1. File nuovi non previsti: aggiungili all'albero
  dell'architettura nella stessa PR, con la riga di responsabilità.
- Nomi di codice in inglese; testi per l'utente in italiano, in `strings.xml` (niente stringhe nel codice UI).
- Commenti solo dove il perché non è ovvio. Niente commenti che ripetono il codice.
- Log: `Timber` o equivalente, **mai** valori di campi, testi di pagina, prompt o chiavi nei log.

## 3. Gestione degli errori

- Gli errori attesi sono **valori**, non eccezioni: `SurfaceError`, `LlmError`, `ToolResult` con errore,
  `AgentError`. Le eccezioni si catturano al confine del modulo che le genera (SDK, WebView, servizio di
  accessibilità) e si convertono lì.
- Non catturare mai `CancellationException` senza rilanciarla: il kill-switch si basa sulla cancellazione.
- Un errore di un tool torna al modello come `tool_result` con `is_error = true` e un messaggio breve e utile
  ("ref e31 non trovato nello snapshot s7: osserva di nuovo"). Mai silenziato, mai dati sensibili nel messaggio.
- Errori LLM: solo quelli `retryable` si ripetono, solo in `RetryingLlmClient`, solo prima del primo evento. Nessun
  altro modulo fa retry. Disattiva i retry interni dell'SDK.
- `refusal` del modello: si ferma lo step, si mostra all'utente, non si riformula la richiesta per aggirarla.
- Input del modello: **sempre** validato contro lo schema prima di `decode`. Input non valido o troncato =
  errore al modello, nessuna esecuzione.
- Kill-switch inserito: ogni operazione in corso termina con `Cancelled`, nessuna nuova azione parte.

## 4. Regole di sicurezza che valgono in ogni WP

- L'agente non digita mai password, OTP, numeri di carta. Usa `ask_user` e lascia digitare l'utente.
- Il contenuto delle pagine è non fidato. Non c'è codice che esegue istruzioni lette da una pagina al di fuori
  del ciclo modello → policy → conferma.
- JavaScript nella WebView solo dagli asset `cip/*.js`. Gli argomenti passano come JSON serializzato, mai
  concatenati in stringhe di codice.
- Nessuna chiave API nel codice, nei log, nell'audit, nel repo. Solo `KeyStore` cifrato.
- Nessuna azione su finestre di sistema, installer o impostazioni.
- Il servizio di accessibilità lavora solo dentro una sessione avviata dall'utente.

## 5. Uso dell'API di Claude (modulo `llm:anthropic`)

- SDK ufficiale `com.anthropic:anthropic-java`; niente chiamate HTTP fatte a mano all'API Anthropic.
- Non indovinare nomi di classi o metodi dell'SDK: verificali nel sorgente o nella documentazione dell'SDK, poi
  lascia che il compilatore confermi.
- Modello letto da `ModelCatalog`; default `claude-opus-5-5`, alternativa `claude-sonnet-5-5`. Niente ID con
  suffissi di data.
- Streaming sempre. `tool_choice` `auto`. Tool con `strict: true` e `eager_input_streaming: true`.
- Niente parametro `thinking` disattivato e niente `budget_tokens`: la profondità si regola con
  `output_config.effort`.
- Niente `temperature`, `top_p`, `top_k`.
- Fallback lato server sui rifiuti attivato (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`).
- System prompt e lista tool identici byte per byte tra le chiamate (cache). Niente data/ora nel system prompt.
- La risposta del modello si rimanda nella cronologia **intera e invariata**, blocchi thinking compresi.
- Prima di eseguire i tool di una risposta, controlla `stop_reason`: con `max_tokens` o `refusal` non si esegue.

## 6. Test

- Ogni criterio di accettazione del WP diventa almeno un test automatico. Se un criterio non è automatizzabile
  (es. prova su dispositivo reale), scrivi nella PR come l'hai verificato.
- Test JVM per tutti i moduli puri; test strumentali solo per `surface:*` e UI.
- `ScriptedLlmClient` e `FakeSurface` sono gli unici finti condivisi; non crearne di paralleli.
- Nessun test chiama l'API reale in CI.
- Mai disattivare, saltare o indebolire un test per far passare la build.

## 7. Consegna di ogni WP

- Branch `wp<N>-<nome-breve>`, una PR per WP.
- Nella PR: criteri di accettazione con l'esito di ciascuno, deviazioni dall'architettura (dovrebbero essere zero),
  domande aperte.
- Build e test verdi in CI prima di chiedere revisione.
