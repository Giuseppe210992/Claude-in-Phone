# Claude in Phone: architettura

Stato: **v1 approvata**, con due correzioni ai contratti fatte nel WP1 (vedi §2.6 e §2.7).
Lingua: documentazione in italiano, identificatori di codice in inglese.
Package radice: `app.cip` (Claude-in-Phone).

## 0. Decisioni che reggono tutto il resto

### 0.1 Come "agganciarsi alla pagina" su Android

Su desktop Claude in Chrome legge il DOM e agisce da un'estensione. Su Android un'app di terze parti **non può**
iniettare script nell'app Chrome né leggerne il DOM: Chrome per Android non supporta estensioni. Ci sono due modi
reali per osservare e agire, e l'architettura li tiene entrambi dietro un'unica interfaccia `Surface`:

| Surface | Cosa vede | Come agisce | Fedeltà | Quando |
|---|---|---|---|---|
| **WebViewSurface** (browser interno all'app) | DOM vero, via `evaluateJavascript` | eventi DOM sintetici + `dispatchTouchEvent` | Alta: è l'equivalente diretto di Claude in Chrome | Default per i compiti web |
| **AccessibilitySurface** (`AccessibilityService`) | albero `AccessibilityNodeInfo` di qualunque app, Chrome compreso (Chrome espone il contenuto web come nodi) | `performAction` (click, set text, scroll) e `dispatchGesture` | Media: niente DOM, niente cookie, niente JS | Agire nell'app Chrome reale o in altre app |

Conseguenza: "come oggi su Chrome" si ottiene pienamente nel browser interno; nell'app Chrome si ottiene a livello di
albero di accessibilità, con limiti dichiarati (sotto).

Limiti noti dell'AccessibilitySurface, da non nascondere all'utente:
- Le schermate con `FLAG_SECURE` (banche, password) non si possono catturare; l'albero può essere parziale.
- `AccessibilityService.takeScreenshot` richiede API 30+ ed è limitato in frequenza.
- Da Android 13, un'app installata fuori dal Play Store deve passare per le "impostazioni con restrizioni" prima che
  l'utente possa attivare il servizio di accessibilità.
- Google Play limita l'uso di `AccessibilityService` per scopi diversi dall'accessibilità e richiede una
  dichiarazione e un consenso esplicito in app. Distribuzione prevista per la v1: installazione diretta (APK) o
  test interno, non pubblicazione pubblica.
- Alcune app bancarie rilevano i servizi di accessibilità attivi e si rifiutano di funzionare.

### 0.2 Dove gira il modello

- Il ciclo agente gira **sul telefono** (stato, policy, esecuzione, audit: tutto locale).
- Il modello è remoto e si raggiunge tramite `LlmClient`, interfaccia indipendente dal provider.
- Trasporto v1: chiave API dell'utente, salvata cifrata con Android Keystore (Tink + DataStore). Uso personale.
- Trasporto v2 (opzionale, modulo separato): **relay** server che custodisce la chiave. Necessario se l'app viene
  data ad altri: una chiave dentro l'APK è estraibile.
- Default modello: `claude-opus-5-5`, effort configurabile (`low` per micro-azioni, `medium` per pianificazione).
  Alternativa più veloce selezionabile: `claude-sonnet-5-5`. Il modello è un'impostazione, mai una costante sparsa.

### 0.3 Perché tool propri e non il "computer use" di Anthropic

Esiste uno strumento di computer use (`computer_toolset_20260801`) basato su coordinate pixel. Per la v1 usiamo
**tool propri basati su riferimenti a elementi** (`ref`), come fa Claude in Chrome con `read_page`:
- un `ref` punta a un nodo concreto, quindi la policy può ispezionare *che cosa* si sta per toccare (testo,
  tipo di campo, dominio) prima di permetterlo; con le sole coordinate non può;
- i riferimenti sono più stabili delle coordinate tra rotazioni, scroll e densità diverse;
- le coordinate restano come fallback esplicito (`tap` con `x,y`) per canvas e nodi senza etichetta, e sono
  sempre classificate a rischio più alto.

## 1. Albero del progetto

Progetto Gradle multi-modulo. I moduli `core:*` e `llm:api` sono **Kotlin/JVM puri** (niente Android), quindi
testabili con JUnit sulla JVM senza emulatore. Le dipendenze vanno solo verso il basso nella tabella del §1.1.

```
Claude-in-Phone/
├── README.md                                  Panoramica, stato, link ai documenti
├── HANDOFF_SONNET.md                          Regole di implementazione per l'esecutore dei WP
├── docs/
│   ├── ARCHITECTURE.md                        Questo documento
│   ├── THREAT_MODEL.md                        (WP4) minacce, prompt injection, dati sensibili, mitigazioni
│   └── adr/0001-surface-split.md              (WP1) decisione WebView + Accessibility dietro Surface
├── settings.gradle.kts                        Elenco moduli
├── build.gradle.kts                           Plugin e configurazione comune
├── gradle/libs.versions.toml                  Catalogo versioni, unica fonte delle versioni
├── .github/workflows/ci.yml                   Build, lint, test JVM su ogni push
│
├── core/model/                                [JVM] Tipi condivisi, nessuna logica
│   └── src/main/kotlin/app/cip/core/model/
│       ├── AgentState.kt                      Enum stati del ciclo agente
│       ├── AgentEvent.kt                      Eventi in ingresso al riduttore
│       ├── AgentEffect.kt                     Effetti richiesti dal riduttore al runtime
│       ├── Snapshot.kt                        Osservazione: albero elementi, url, screenshot opzionale
│       ├── ElementNode.kt                     Nodo osservato con ref, ruolo, testo, bounds, flag sensibilità
│       ├── ToolCall.kt                        Chiamata tool (id, nome, input JSON validato)
│       ├── ToolResult.kt                      Esito tool (ok/errore, payload, durata)
│       ├── PolicyDecision.kt                  Allow / Confirm / Deny con motivazione, ConfirmPrompt
│       ├── AgentError.kt                      Errori che portano la sessione in ERROR
│       ├── Geometry.kt                        Rect e Direction, senza dipendere da android.graphics
│       ├── RiskLevel.kt                       READ < NAVIGATE < INPUT < IRREVERSIBLE < SYSTEM
│       ├── Ids.kt                             SessionId, StepId, SnapshotId, ElementRef (value class)
│       └── audit/
│           ├── AuditEntry.kt                  Voce di audit e UndoHint
│           └── AuditLog.kt                    Interfaccia append-only e SessionSummary (implementata in core:audit)
│
├── core/agent/                                [JVM] Macchina a stati e orchestrazione
│   └── src/main/kotlin/app/cip/core/agent/
│       ├── AgentReducer.kt                    Funzione pura (State, Context, Event) -> Transition(State, Context, Effects)
│       ├── AgentContext.kt                    Dati portati tra gli eventi: step, errori, chiamata attiva, coda, tempo
│       ├── AgentRuntime.kt                    Esegue gli effetti, rimette in coda gli eventi, kill-switch, stato per la UI
│       ├── AgentPorts.kt                      Porte: Observer, Planner, PolicyGate, ToolRunner (implementate dagli altri moduli)
│       ├── Conversation.kt                    Cronologia neutra rispetto al provider
│       ├── AgentUiState.kt                    Stato osservabile dalla UI (conferme e domande in attesa, esito)
│       ├── AgentConfig.kt                     Limiti: maxSteps, timeout sessione, errori consecutivi
│       ├── Hashing.kt                         Impronta di uno snapshot redatto, per l'audit e per Verifier
│       ├── Verifier.kt                        Verifier e PostconditionVerifier: postcondizione dopo ogni azione
│       └── (PromptBuilder.kt                  Spostato al WP5: dipende da LlmRequest, che nasce lì)
│
├── core/tools/                                [JVM] Registro tool tipizzato
│   └── src/main/kotlin/app/cip/core/tools/
│       ├── ToolSpec.kt                        Contratto di un tool: nome, schema, rischio, timeout
│       ├── ToolRegistry.kt                    Registro immutabile, esporta le definizioni per l'LLM
│       ├── SchemaValidator.kt                 Valida l'input del modello contro lo schema JSON
│       ├── ToolExecutor.kt                    Esegue con timeout, controlla kill-switch, mappa errori
│       └── specs/
│           ├── ReadContextTool.kt             read_context: albero elementi, opz. screenshot
│           ├── FindTool.kt                    find: cerca elementi per testo/ruolo nell'ultimo snapshot
│           ├── TapTool.kt                     tap: su ref (preferito) o coordinate (fallback)
│           ├── TypeTool.kt                    type: testo in un campo ref, opz. clear e submit
│           ├── ScrollTool.kt                  scroll: direzione e quantità, opz. dentro un ref
│           ├── OpenUrlTool.kt                 open_url: naviga (solo WebView o intent verso Chrome)
│           ├── BackTool.kt                    back: navigazione indietro
│           ├── WaitTool.kt                    wait: attesa limitata o fino a condizione
│           ├── AskUserTool.kt                 ask_user: domanda all'utente, blocca il ciclo
│           └── FinishTool.kt                  finish: chiude il compito con un riepilogo
│
├── core/policy/                               [JVM] Guardrail
│   └── src/main/kotlin/app/cip/core/policy/
│       ├── PolicyEngine.kt                    Combina regole in una PolicyDecision
│       ├── rules/DomainRule.kt                Allowlist/denylist di domini e package app
│       ├── rules/RiskRule.kt                  Rischio del tool + rischio del bersaglio
│       ├── rules/IrreversibleActionRule.kt    Riconosce pagamento, invio, cancellazione, acquisto
│       ├── rules/SensitiveFieldRule.kt        Vieta di scrivere in password, OTP, carte
│       ├── Redactor.kt                        Sostituisce dati sensibili con segnaposto prima del prompt
│       ├── RedactionVault.kt                  Mappa segnaposto -> valore, solo in memoria, mai all'LLM
│       ├── SensitivePatterns.kt               Regex e controlli (Luhn, IBAN, OTP, email, telefono)
│       ├── KillSwitch.kt                      Stato atomico globale; ferma tutto entro 1 azione
│       └── PolicyConfig.kt                    Configurazione utente delle regole
│
├── core/audit/                                [Android lib] Persistenza sessioni
│   └── src/main/kotlin/app/cip/core/audit/
│       ├── RoomAuditLog.kt                    Implementazione Room dell'interfaccia AuditLog di core:model
│       ├── db/AuditDatabase.kt                Database Room
│       ├── db/SessionEntity.kt                Sessione: prompt, stato finale, modello, costo
│       ├── db/StepEntity.kt                   Step: stato, tool, decisione, esito, hash snapshot
│       ├── ScreenshotStore.kt                 Salva solo screenshot già mascherati, in storage privato
│       └── ReplayPlanner.kt                   Ricostruisce la sequenza e le azioni annullabili
│
├── llm/api/                                   [JVM] Contratto LLM indipendente dal provider
│   └── src/main/kotlin/app/cip/llm/api/
│       ├── LlmClient.kt                       stream(request): Flow<LlmEvent>
│       ├── LlmRequest.kt                      Messaggi, tool, modello, effort, limiti
│       ├── ToolDefinition.kt                  Nome, descrizione e schema di un tool, come li vede il modello
│       ├── LlmEvent.kt                        Delta testo, chiamata tool, uso token, stop, errore
│       ├── LlmMessage.kt                      Messaggi e blocchi neutri (testo, immagine, tool use/result)
│       ├── LlmError.kt                        Errori classificati: retryable, auth, quota, refusal
│       ├── RetryingLlmClient.kt               Decoratore: retry con backoff esponenziale e jitter
│       └── BudgetGuardLlmClient.kt            Decoratore: tetto di token/costo per sessione e giorno
│
├── llm/anthropic/                             [Android lib] Adattatore Claude
│   └── src/main/kotlin/app/cip/llm/anthropic/
│       ├── AnthropicLlmClient.kt              Implementa LlmClient con l'SDK ufficiale anthropic-java
│       ├── AnthropicMapper.kt                 Converte LlmRequest/LlmEvent <-> tipi SDK
│       ├── KeyStore.kt                        Chiave API cifrata con Keystore (Tink + DataStore)
│       └── ModelCatalog.kt                    Modelli ammessi e default, in un solo posto
│
├── llm/fake/                                  [JVM] LLM finto per test
│   └── src/main/kotlin/app/cip/llm/fake/ScriptedLlmClient.kt   Risponde con sequenze di eventi scritte nei test
│
├── llm/relay/                                 [Android lib, v2, opzionale] Client verso il relay
│   └── src/main/kotlin/app/cip/llm/relay/RelayLlmClient.kt     Stesso LlmClient, parla con il server relay
│
├── surface/api/                               [JVM] Contratto della superficie osservata
│   └── src/main/kotlin/app/cip/surface/api/
│       ├── Surface.kt                         observe(), act(), capabilities
│       ├── SurfaceAction.kt                   Azioni primitive: Tap, SetText, Scroll, Navigate, Back
│       ├── SurfaceCapabilities.kt             Cosa supporta (DOM, screenshot, open_url, coordinate)
│       └── SurfaceError.kt                    StaleRef, NotFound, Blocked, Timeout, Unsupported
│
├── surface/webview/                           [Android lib] Browser interno con accesso al DOM
│   ├── src/main/kotlin/app/cip/surface/webview/
│   │   ├── WebViewSurface.kt                  Implementa Surface su una WebView
│   │   ├── DomBridge.kt                       Chiama gli script JS e decodifica i risultati
│   │   ├── WebViewHost.kt                     Composable che ospita la WebView
│   │   └── NavigationGuard.kt                 Applica la policy dei domini a ogni navigazione
│   └── src/main/assets/cip/
│       ├── snapshot.js                        Estrae albero interattivo con ref stabili per snapshot
│       └── actions.js                         Click, set value con eventi input/change, scroll
│
├── surface/accessibility/                     [Android lib] Controllo di Chrome e altre app
│   ├── src/main/kotlin/app/cip/surface/accessibility/
│   │   ├── CipAccessibilityService.kt         Servizio di sistema; espone il nodo radice e i gesti
│   │   ├── AccessibilitySurface.kt            Implementa Surface sull'albero di accessibilità
│   │   ├── NodeTreeSerializer.kt              AccessibilityNodeInfo -> ElementNode con ref
│   │   ├── GestureDispatcher.kt               Tap e scroll via dispatchGesture
│   │   ├── ScreenCapture.kt                   takeScreenshot (API 30+), gestisce FLAG_SECURE
│   │   └── ServiceConnection.kt               Stato del servizio (attivo/no) come StateFlow
│   └── src/main/res/xml/accessibility_service_config.xml   Configurazione del servizio
│
├── app/                                       [Android app] UI e cablaggio
│   └── src/main/
│       ├── AndroidManifest.xml                Permessi, servizio, attività
│       └── kotlin/app/cip/app/
│           ├── CipApplication.kt              Avvio, grafo delle dipendenze
│           ├── di/AppGraph.kt                 Costruzione manuale delle dipendenze (niente framework DI in v1)
│           ├── MainActivity.kt                Unica Activity
│           ├── ui/chat/ChatScreen.kt          Prompt, stream della risposta, step in corso
│           ├── ui/chat/ChatViewModel.kt       Collega AgentRuntime alla UI
│           ├── ui/confirm/ConfirmSheet.kt     Conferma azioni sensibili, mostra bersaglio reale
│           ├── ui/browser/BrowserScreen.kt    Browser interno con overlay dell'agente
│           ├── ui/history/HistoryScreen.kt    Sessioni passate, step, replay
│           ├── ui/settings/SettingsScreen.kt  Chiave, modello, effort, allowlist/denylist
│           ├── ui/onboarding/AccessibilityConsentScreen.kt   Consenso esplicito prima di attivare il servizio
│           ├── overlay/KillSwitchOverlay.kt   Pulsante STOP sempre visibile sopra le altre app
│           └── notification/AgentNotification.kt  Servizio in foreground con azione STOP
│
└── relay/                                     [Server, v2, opzionale] Tiene la chiave lontana dal telefono
    ├── README.md                              Protocollo, deploy, autenticazione del dispositivo
    └── (implementazione decisa in v2)
```

### 1.1 Dipendenze tra moduli

| Modulo | Può dipendere da |
|---|---|
| `core:model` | nulla |
| `surface:api`, `llm:api` | `core:model` |
| `core:tools`, `core:policy` | `core:model`, `surface:api` |
| `core:agent` | `core:model` (compresa l'interfaccia `AuditLog`), `core:tools`, `core:policy`, `llm:api`, `surface:api` |
| `core:audit` | `core:model` |
| `llm:anthropic`, `llm:fake`, `llm:relay` | `llm:api` |
| `surface:webview` | `surface:api`, `core:model`, `core:policy` (UrlPolicy, ScreenshotMasker) |
| `surface:accessibility` | `surface:api`, `core:model`, `core:policy` (KillSwitch) |
| `app` | tutto |

Regola: `core:agent` non conosce né Android né Anthropic. Non importa mai `android.*` né `com.anthropic.*`.

## 2. Contratti e interfacce

Codice minimale, da considerare normativo per nomi e firme.

### 2.1 Stati, eventi, effetti

```kotlin
enum class AgentState {
    IDLE, OBSERVING, PLANNING, AWAITING_CONFIRMATION, EXECUTING, VERIFYING, DONE, ERROR,
    // Estensioni rispetto alla specifica, motivate:
    AWAITING_USER,   // ask_user: serve una risposta libera, non un sì/no
    CANCELLED,       // kill-switch o annullamento: distinto da ERROR per audit e UI
}

sealed interface AgentEvent {
    data class Start(val sessionId: SessionId, val prompt: String) : AgentEvent
    data class Observed(val snapshot: Snapshot) : AgentEvent              // già redatto
    data class ModelToolCall(val call: ToolCall) : AgentEvent              // già validato
    data class ModelFinished(val summary: String) : AgentEvent             // finish o end_turn
    data class PolicyDecided(val call: ToolCall, val decision: PolicyDecision) : AgentEvent
    data class UserConfirmed(val callId: String, val approved: Boolean) : AgentEvent
    data class UserAnswered(val callId: String, val answer: String) : AgentEvent
    data class Executed(val result: ToolResult) : AgentEvent
    data class Verified(val callId: String, val ok: Boolean, val note: String) : AgentEvent
    data class Failed(val error: AgentError) : AgentEvent
    data object Kill : AgentEvent
}

sealed interface AgentEffect {
    data object Observe : AgentEffect
    data class CallModel(val reason: String) : AgentEffect
    data class EvaluatePolicy(val call: ToolCall) : AgentEffect
    data class RequestConfirmation(val call: ToolCall, val decision: PolicyDecision.Confirm) : AgentEffect
    data class RequestUserInput(val callId: String, val question: String) : AgentEffect
    data class Execute(val call: ToolCall) : AgentEffect
    data class Verify(val call: ToolCall, val result: ToolResult) : AgentEffect
    data class ReturnToolResult(val result: ToolResult) : AgentEffect      // verso la cronologia LLM
    data class Audit(val entry: AuditEntry) : AgentEffect
    data object StopEverything : AgentEffect
}

data class Transition(val state: AgentState, val ctx: AgentContext, val effects: List<AgentEffect>)

interface AgentReducer {
    // Pura e deterministica. Il primo effetto è sempre l'Audit della transizione (uno per transizione, per costruzione).
    fun reduce(state: AgentState, ctx: AgentContext, event: AgentEvent): Transition
}
```

Tabella delle transizioni (normativa; ogni coppia non elencata produce `ERROR(IllegalTransition)`, tranne `Kill`):

| Da | Evento | A | Effetti principali |
|---|---|---|---|
| IDLE | Start | OBSERVING | Audit, Observe |
| OBSERVING | Observed | PLANNING | Audit, CallModel |
| PLANNING | ModelToolCall | PLANNING | EvaluatePolicy |
| PLANNING | PolicyDecided(Allow) | EXECUTING | Audit, Execute |
| PLANNING | PolicyDecided(Confirm) | AWAITING_CONFIRMATION | Audit, RequestConfirmation |
| PLANNING | PolicyDecided(Deny) | PLANNING | Audit, ReturnToolResult(errore "denied"), CallModel |
| PLANNING | ModelToolCall(ask_user) | AWAITING_USER | RequestUserInput |
| PLANNING | ModelFinished | DONE | Audit |
| AWAITING_CONFIRMATION | UserConfirmed(true) | EXECUTING | Audit, Execute |
| AWAITING_CONFIRMATION | UserConfirmed(false) | PLANNING | Audit, ReturnToolResult(errore "user_rejected"), CallModel |
| AWAITING_USER | UserAnswered | PLANNING | ReturnToolResult, CallModel |
| EXECUTING | Executed(ok) | VERIFYING | Audit, Verify |
| EXECUTING | Executed(errore) | OBSERVING | Audit, ReturnToolResult(errore), Observe |
| VERIFYING | Verified | OBSERVING | Audit, ReturnToolResult(esito + nota), Observe |
| qualsiasi non terminale | Kill | CANCELLED | StopEverything, Audit |
| qualsiasi non terminale | Failed | ERROR | StopEverything, Audit |

Regole fissate nel WP2 (completano la tabella):
- Gli stati terminali (DONE, ERROR, CANCELLED) sono assorbenti: nessun evento li cambia e non producono audit.
- `ModelToolCall` è ammesso anche in AWAITING_USER, **solo per mettere in coda**: le chiamate di una risposta
  arrivano insieme (il runtime le consegna come un unico gruppo di eventi) e la prima può essere `ask_user`.
- In OBSERVING, un `Observed` con chiamate ancora in coda porta all'esecuzione della prossima (PLANNING +
  EvaluatePolicy, oppure AWAITING_USER per `ask_user`) invece di richiamare il modello. Le osservazioni
  intermedie non vanno al modello: ci va solo l'ultima, dopo i risultati di tutte le chiamate.
- `finish` insieme ad altre chiamate (o più `finish`) non chiude il compito: riceve un risultato di errore e le
  altre chiamate proseguono. `finish` da sola o una risposta senza chiamate equivalgono a `ModelFinished`.
- La risposta libera di `ask_user` va al modello ma non entra nell'audit.
- Una verifica fallita (`Verified(ok=false)`) torna al modello come errore e conta negli errori consecutivi;
  "nessun cambiamento visibile" dopo un tap è solo una nota (ok = true).
- `ReturnToolResult` accumula i risultati; il runtime li consegna al modello in un solo gruppo.
- Gli errori dei coroutine di lavoro diventano `Failed(Internal)` con il solo tipo dell'eccezione, mai il messaggio.
- Se l'audit non è scrivibile la sessione si ferma (fail-closed).

Note:
- `read_context`, `find`, `wait` sono tool di sola lettura: la policy li approva sempre, ma passano comunque da
  `EvaluatePolicy` (nessuna scorciatoia nel riduttore).
- Più chiamate tool nella stessa risposta del modello vengono **eseguite in sequenza**, ognuna con la sua policy,
  e i risultati tornano al modello tutti insieme in un unico messaggio utente. Il riduttore tiene una coda
  `pendingCalls` in `AgentContext`. Un `Deny` o un rifiuto utente su una chiamata annulla le successive della
  stessa risposta (risultato `skipped_after_denial`).
- Limiti in `AgentConfig`: `maxSteps` (default 40), `sessionTimeout` (default 10 min), `maxConsecutiveErrors` (3).
  Superarli produce `Failed(BudgetExceeded)`.

### 2.2 Osservazione

```kotlin
@JvmInline value class ElementRef(val value: String)   // "e12", valido solo nello snapshot che l'ha generato

data class ElementNode(
    val ref: ElementRef,
    val role: String,               // button, link, textbox, checkbox, heading, image, other
    val label: String?,             // testo visibile o etichetta accessibile, già redatto
    val value: String?,             // valore corrente del campo, già redatto
    val bounds: Rect,               // coordinate schermo in px
    val flags: Set<NodeFlag>,       // CLICKABLE, EDITABLE, SCROLLABLE, FOCUSED, PASSWORD, SENSITIVE, DISABLED
    val children: List<ElementNode>,
)

data class Snapshot(
    val id: SnapshotId,
    val source: SurfaceKind,        // WEBVIEW | ACCESSIBILITY
    val url: String?,               // WebView: url corrente; Accessibility: null o package
    val packageName: String?,
    val root: ElementNode,
    val screenshot: MaskedImage?,   // solo se richiesto e consentito; già mascherato
    val takenAt: Instant,
    val truncated: Boolean,         // true se l'albero è stato tagliato per dimensione
)
```

### 2.3 Superficie

```kotlin
interface Surface {
    val kind: SurfaceKind
    val capabilities: SurfaceCapabilities
    suspend fun observe(options: ObserveOptions): Snapshot            // NON redatto: lo redige il Redactor
    suspend fun act(action: SurfaceAction, snapshotId: SnapshotId): ActResult
}

sealed interface SurfaceAction {
    data class TapRef(val ref: ElementRef) : SurfaceAction
    data class TapPoint(val x: Int, val y: Int) : SurfaceAction
    data class SetText(val ref: ElementRef, val text: String, val clear: Boolean, val submit: Boolean) : SurfaceAction
    data class Scroll(val direction: Direction, val amount: Float, val ref: ElementRef?) : SurfaceAction
    data class Navigate(val url: String) : SurfaceAction
    data object Back : SurfaceAction
}

sealed interface SurfaceError {
    data object StaleSnapshot : SurfaceError     // snapshotId non è più l'ultimo: ri-osservare
    data class RefNotFound(val ref: ElementRef) : SurfaceError
    data object SecureWindow : SurfaceError      // FLAG_SECURE o contenuto protetto
    data object ServiceDisconnected : SurfaceError
    data class Unsupported(val action: String) : SurfaceError
}
```

Regola dei riferimenti: ogni `act` porta lo `snapshotId` su cui il modello ha deciso. Se la superficie è cambiata
in modo incompatibile (ref assente o snapshot superato), `act` fallisce con `StaleSnapshot` invece di indovinare.

### 2.4 Tool

```kotlin
data class ToolSpec(
    val name: String,                 // snake_case, stabile: è parte del contratto con il modello
    val description: String,
    val inputSchema: JsonObject,      // JSON Schema con additionalProperties=false e required
    val baseRisk: RiskLevel,
    val timeout: Duration,
    val supportedSurfaces: Set<SurfaceKind>,
)

interface Tool<I : Any> {
    val spec: ToolSpec
    fun decode(input: JsonObject): I                                   // dopo la validazione schema
    fun targetOf(input: I, snapshot: Snapshot): ElementNode?           // per la policy
    suspend fun run(input: I, ctx: ToolContext): ToolResult
}

class ToolRegistry(tools: List<Tool<*>>) {
    fun definitions(surface: SurfaceKind): List<ToolSpec>             // ordine deterministico (cache del prompt)
    fun resolve(name: String): Tool<*>?
}
```

Catalogo v1:

| Tool | Input (sintesi) | Rischio base | Timeout |
|---|---|---|---|
| `read_context` | `include_screenshot: bool`, `max_nodes: int` | READ | 5 s |
| `find` | `query: string`, `role?: string` | READ | 2 s |
| `tap` | `ref` **oppure** `x,y`; `snapshot_id` | INPUT (coordinate: +1 livello) | 5 s |
| `type` | `ref`, `text`, `clear: bool`, `submit: bool`, `snapshot_id` | INPUT | 10 s |
| `scroll` | `direction`, `amount`, `ref?` | READ | 5 s |
| `open_url` | `url` | NAVIGATE | 20 s |
| `back` | nessuno | NAVIGATE | 5 s |
| `wait` | `seconds` (max 10) oppure `until_text` | READ | 12 s |
| `ask_user` | `question` | READ | nessuno (attende l'utente) |
| `finish` | `summary` | READ | 1 s |

### 2.5 Policy e guardrail

```kotlin
sealed interface PolicyDecision {
    val reasons: List<String>
    data class Allow(override val reasons: List<String>) : PolicyDecision
    data class Confirm(override val reasons: List<String>, val prompt: ConfirmPrompt) : PolicyDecision
    data class Deny(override val reasons: List<String>) : PolicyDecision
}

interface PolicyRule { fun evaluate(call: ToolCall, target: ElementNode?, snapshot: Snapshot): PolicyDecision }

class PolicyEngine(rules: List<PolicyRule>) {
    // Combinazione: un Deny vince sempre; altrimenti un Confirm vince su Allow.
    fun evaluate(call: ToolCall, target: ElementNode?, snapshot: Snapshot): PolicyDecision
}

interface Redactor {
    fun redact(snapshot: Snapshot): RedactedSnapshot   // testo e screenshot; registra i segnaposto nel vault
}

interface KillSwitch {
    val engaged: StateFlow<Boolean>
    fun engage(source: KillSource)                      // OVERLAY | NOTIFICATION | VOLUME_KEYS | UI
    fun reset()                                         // solo da azione esplicita dell'utente
}
```

Regole minime v1:
1. **Domini/app**: `open_url` e qualsiasi azione su una pagina il cui host è in denylist → `Deny`. Host fuori
   allowlist (se l'allowlist è attiva) → `Confirm`.
2. **Campi sensibili**: `type` su un nodo `PASSWORD` o `SENSITIVE` → `Deny` con messaggio al modello di usare
   `ask_user` per far digitare l'utente. L'agente non scrive mai password, OTP o numeri di carta.
3. **Azioni irreversibili**: `tap` o `type(submit=true)` su un bersaglio il cui testo (o quello del form) corrisponde
   al dizionario IT/EN (acquista, paga, ordina, invia, conferma, elimina, cancella, pubblica, trasferisci, buy, pay,
   send, delete, submit, confirm, transfer...) → `Confirm`. Il dizionario è configurabile ed estendibile.
4. **Coordinate**: `tap` con `x,y` → almeno `Confirm` se il punto non cade dentro un nodo cliccabile noto.
5. **Permessi di sistema**: qualunque azione su finestre di sistema (installer, impostazioni, dialog di permessi,
   package `com.android.settings`, `com.google.android.packageinstaller` e simili) → `Deny`.
6. Il modello non può abbassare il rischio: il rischio effettivo è `max(baseRisk, rischio del bersaglio)`.

Redazione (prima di ogni chiamata al modello):
- Valori dei campi password: sempre `«REDACTED:password»`.
- Numeri di carta (controllo Luhn), IBAN, codici OTP a 4-8 cifre vicino a "codice/OTP/code", e, se attivato
  nelle impostazioni, email e telefoni: sostituiti con `«REDACTED:<tipo>#n»`.
- Screenshot: rettangoli neri sopra i `bounds` dei nodi `PASSWORD`/`SENSITIVE`. Se la maschera non è
  determinabile (screenshot senza albero corrispondente), lo screenshot **non** viene inviato.
- La mappa segnaposto → valore resta in `RedactionVault`, solo in memoria, per mostrare all'utente il bersaglio
  reale nella `ConfirmSheet`. Non entra mai nel prompt né nell'audit.

Kill-switch:
- Tre sorgenti: pulsante STOP in overlay, azione STOP nella notifica, tasti volume (giù+su) tramite il servizio di
  accessibilità.
- `engage` imposta lo stato, cancella il `Job` della sessione e fa fallire subito ogni `act` successivo con
  `Cancelled`. Il gesto già inviato al sistema non si può richiamare: il limite garantito è "nessuna nuova azione
  dopo la pressione".

Prompt injection: il contenuto delle pagine è dato non fidato. Il system prompt lo dichiara e l'osservazione viene
inserita tra delimitatori (`<page_content>...</page_content>`), ma la difesa vera è la policy: qualunque cosa la
pagina convinca il modello a fare, passa comunque dalle regole 1-6 e dalla conferma utente.

### 2.6 Sessione e audit

`AuditEntry`, `UndoHint`, `AuditLog` e `SessionSummary` stanno in `core:model` (package `app.cip.core.model.audit`)
perché `core:agent`, modulo JVM puro, li usa. `core:audit` contiene solo l'implementazione Room.

```kotlin
data class AuditEntry(
    val sessionId: SessionId,
    val stepId: StepId,
    val at: Instant,
    val fromState: AgentState,
    val toState: AgentState,
    val event: String,                    // tipo evento, senza dati sensibili
    val toolCall: ToolCall?,              // input già redatto
    val decision: PolicyDecision?,
    val result: ToolResult?,
    val snapshotHash: String?,            // hash dello snapshot redatto
    val screenshotPath: String?,          // solo immagini mascherate
    val undo: UndoHint?,                  // come annullare, se possibile
)

sealed interface UndoHint {
    data class RestoreText(val ref: ElementRef, val previous: String) : UndoHint   // previous già redatto
    data object NavigateBack : UndoHint
    data object NotUndoable : UndoHint                                             // tap su "invia", pagamento...
}

interface AuditLog {
    suspend fun append(entry: AuditEntry)                    // append-only
    fun session(id: SessionId): Flow<List<AuditEntry>>
    suspend fun sessions(limit: Int): List<SessionSummary>
}
```

Replay e annullamento, con onestà sui limiti:
- **Replay** = rivedere la sessione step per step (stato, decisione, screenshot mascherato). Il replay *esecutivo*
  (rifare le azioni) è v2 e passa comunque da policy e conferme.
- **Annullamento** = solo per gli step con `UndoHint` diverso da `NotUndoable`: ripristino del testo di un campo,
  navigazione indietro. Un invio o un pagamento non sono annullabili e la UI lo dice.

### 2.7 Client LLM

```kotlin
interface LlmClient {
    val provider: String
    fun stream(request: LlmRequest): Flow<LlmEvent>          // cold flow; la cancellazione chiude la connessione
}

data class LlmRequest(
    val model: String,
    val system: String,                                       // stabile tra le chiamate (cache)
    val tools: List<ToolDefinition>,                          // ordine stabile (cache); convertito da ToolSpec in core:agent
    val messages: List<LlmMessage>,
    val effort: Effort,                                       // LOW | MEDIUM | HIGH
    val maxOutputTokens: Int,
    val sessionId: SessionId,                                 // per budget e audit, non inviato al provider
)

sealed interface LlmEvent {
    data class TextDelta(val text: String) : LlmEvent
    data class ToolCallStarted(val id: String, val name: String) : LlmEvent
    data class ToolCallCompleted(val id: String, val name: String, val inputJson: String) : LlmEvent
    data class Usage(val inputTokens: Int, val outputTokens: Int, val cacheReadTokens: Int) : LlmEvent
    data class Stopped(val reason: StopReason) : LlmEvent     // END_TURN | TOOL_USE | MAX_TOKENS | REFUSAL | OTHER
    data class Failed(val error: LlmError) : LlmEvent
}

sealed interface LlmError {
    val retryable: Boolean
    data class RateLimited(val retryAfter: Duration?) : LlmError { override val retryable = true }
    data class Overloaded(val retryAfter: Duration?) : LlmError { override val retryable = true }
    data class Network(val cause: String) : LlmError { override val retryable = true }
    data object Unauthorized : LlmError { override val retryable = false }
    data object QuotaExhausted : LlmError { override val retryable = false }
    data class Refused(val category: String?) : LlmError { override val retryable = false }
    data class BadRequest(val message: String) : LlmError { override val retryable = false }
}
```

`ToolDefinition(name, description, inputSchema)` vive in `llm:api`: `llm:api` non può dipendere da `core:tools`.
`core:tools` non può dipendere da `llm:api`: `ToolSpec` espone solo `toJson()`. La conversione `ToolSpec → ToolDefinition`
vive in `core:agent` (WP5, PromptBuilder).

Decoratori, sempre in quest'ordine: `BudgetGuardLlmClient(RetryingLlmClient(AnthropicLlmClient))`.
- `RetryingLlmClient`: solo errori `retryable`, solo se **nessun evento è ancora stato emesso** per quella
  richiesta (non si ripete uno stream a metà). Backoff esponenziale con jitter, rispetta `retryAfter`, massimo 3
  tentativi. Se l'SDK sottostante fa già retry, va configurato a 0 per non moltiplicare i tentativi.
- `BudgetGuardLlmClient`: blocca prima della chiamata se si supera il tetto di token per sessione o per giorno
  (impostazioni). Emette `Failed(QuotaExhausted)`.

Adattatore Anthropic (vincoli dell'API attuale, da rispettare):
- SDK ufficiale `com.anthropic:anthropic-java` (Kotlin usa l'SDK Java), streaming sempre.
- `tool_choice` solo `auto`: su `claude-opus-5-5` e `claude-sonnet-5-5` le forme forzate restituiscono 400.
  Tool definiti con `strict: true`.
- Thinking: non si disattiva su `claude-opus-5-5`; la profondità si regola con `output_config.effort`.
- Tool con `eager_input_streaming: true`; l'input completo va **sempre** validato contro lo schema prima di
  eseguirlo (può arrivare troncato). Prima di eseguire tool, controllare `stop_reason` per `max_tokens` e
  `refusal`.
- `stop_reason == refusal` → `LlmEvent.Stopped(REFUSAL)`; fallback lato server attivato (`fallbacks: "default"`,
  beta `server-side-fallback-2026-07-01`).
- Cache del prompt: system prompt e lista tool identici byte per byte tra le chiamate; niente timestamp nel system.
- Cronologia: si rimanda al modello il contenuto completo della risposta precedente (blocchi thinking compresi),
  senza modificarlo.
- Rischio da verificare nel WP5: l'SDK Java non è dichiarato per Android. Se non compila o non gira (minSdk,
  dipendenze), si passa al trasporto relay (`llm:relay`) senza toccare `llm:api`.

## 3. Flusso dati end-to-end

Esempio: "Cerca su questo sito il modulo contatti e compila nome ed email, ma non inviare".

1. **UI → runtime.** `ChatViewModel` crea la sessione e invia `Start(prompt)`. `AuditLog.append` registra la
   sessione. Stato `IDLE → OBSERVING`.
2. **Osservazione.** Il runtime chiama `Surface.observe()` sulla superficie attiva (WebView di default). La
   superficie restituisce uno `Snapshot` grezzo con ref per gli elementi interattivi.
3. **Redazione.** `Redactor.redact(snapshot)` sostituisce i dati sensibili, maschera lo screenshot, salva i
   segnaposto nel `RedactionVault`. Da qui in poi circola solo lo snapshot redatto. Evento `Observed`.
4. **Pianificazione.** `PromptBuilder` compone: system prompt fisso, definizioni tool (ordine stabile),
   cronologia, osservazione tra delimitatori. `LlmClient.stream` parte; la UI mostra i delta di testo.
   Stato `PLANNING`.
5. **Chiamata tool.** Arriva `ToolCallCompleted(tap, {ref:"e31", snapshot_id:"s7"})`. `SchemaValidator` controlla
   l'input; se non valido, torna al modello un `tool_result` di errore senza eseguire nulla.
6. **Policy.** `PolicyEngine.evaluate` risolve il bersaglio `e31` nello snapshot `s7` (bottone "Contatti"),
   applica le regole: rischio INPUT, dominio ammesso, non irreversibile → `Allow`. Audit.
   Se fosse stato il bottone "Invia" → `Confirm`: stato `AWAITING_CONFIRMATION`, `ConfirmSheet` mostra
   azione, bersaglio reale (dal vault), dominio e motivo; l'utente approva o rifiuta.
7. **Esecuzione.** `ToolExecutor` controlla il `KillSwitch`, applica il timeout, chiama
   `Surface.act(TapRef(e31), s7)`. Esito in `Executed`. Stato `EXECUTING → VERIFYING`.
8. **Verifica.** `Verifier` ri-osserva e controlla la postcondizione del tool (tap: snapshot cambiato o url
   cambiato; type: valore del campo uguale al testo; open_url: host atteso). Il risultato (con nota) torna al
   modello come `tool_result`. Stato `→ OBSERVING`, poi di nuovo `PLANNING`.
9. **Fine.** Il modello chiama `finish(summary)` oppure termina con `end_turn`. Stato `DONE`, riepilogo in chat,
   sessione chiusa nell'audit con costo in token.
10. **In qualsiasi momento** STOP → `Kill` → `CANCELLED`: nessuna azione successiva, connessione LLM chiusa.

## 4. Piano di implementazione: Work Package

Ordine: WP1 prima di tutto. Poi WP2, WP3, WP4, WP5 in parallelo. WP6 e WP7 dopo WP3. WP8 dopo WP2 e WP4.
Ogni WP si chiude con build verde, test verdi e una voce nel `CHANGELOG` della PR.

### WP1. Scheletro, moduli, modello dati
- **File**: `settings.gradle.kts`, `build.gradle.kts`, `gradle/libs.versions.toml`, `.github/workflows/ci.yml`,
  tutti i `build.gradle.kts` dei moduli del §1 (vuoti dove non serve codice), `core/model/**`,
  `docs/adr/0001-surface-split.md`.
- **Accettazione**:
  - `./gradlew build` e `./gradlew test` passano in CI.
  - `core:model`, `core:agent`, `core:tools`, `core:policy`, `llm:api`, `surface:api` sono moduli Kotlin/JVM
    (nessuna dipendenza Android): un test di build fallisce se uno di loro importa `android.*`.
  - I tipi del §2 esistono con i nomi esatti; test di serializzazione JSON round-trip per `ToolCall`, `ToolResult`,
    `Snapshot`.
- **Non-regressione**: nessuna. Fissa i nomi per tutti i WP successivi.

### WP2. Macchina a stati e runtime
- **File**: `core/agent/**`.
- **Accettazione**:
  - Test parametrico che copre **ogni riga** della tabella del §2.1 e verifica che ogni altra coppia
    (stato, evento) dia `ERROR(IllegalTransition)` (tranne `Kill`).
  - Test: `Kill` da ogni stato non terminale porta a `CANCELLED` con `StopEverything`.
  - Test: nessun percorso porta a `EXECUTING` senza un `PolicyDecided(Allow)` o `UserConfirmed(true)` per la
    stessa `callId`.
  - Test end-to-end del runtime con finti delle porte (`ScriptedPlanner`, `FakeObserver`, `FakePolicy`,
    `FakeTools`): un compito di 3 step arriva a `DONE`. Nel WP2 `llm:api`, `llm:fake` e le superfici non esistono
    ancora, quindi i finti stanno nei test di `core:agent`. Lo stesso scenario con `ScriptedLlmClient` si ripete
    nel WP5, quando l'adattatore `Planner` sopra `LlmClient` esiste.
  - `maxSteps`, `sessionTimeout`, `maxConsecutiveErrors` producono `ERROR(BudgetExceeded)`.
- **Non-regressione**: `AgentReducer.reduce` resta pura (nessun I/O, nessun orologio: il tempo entra come dato).

### WP3. Registro tool e validazione
- **File**: `core/tools/**`.
- **Accettazione**:
  - Ogni tool del catalogo ha uno schema con `additionalProperties: false` e `required`; un test confronta le
    definizioni esportate con un file golden `tool_definitions.golden.json`.
  - `SchemaValidator` rifiuta input con campi extra, tipi sbagliati, JSON troncato.
  - `ToolExecutor` restituisce `Timeout` allo scadere e `Cancelled` se il kill-switch è inserito prima o durante.
  - `definitions()` restituisce sempre lo stesso ordine (test su 100 chiamate).
- **Non-regressione**: nomi tool e schemi sono un contratto con il modello: cambiarli richiede di aggiornare il
  golden file in modo esplicito (`UPDATE_GOLDEN=1 ./gradlew :core:tools:test`).
- **Decisioni prese in WP3** (da rispettare in WP4–WP8):
  - Il contratto `Surface` (§2.3) vive in `surface:api`, creato qui perché i tool lo consumano.
  - Errori dei tool: `ToolErrorCode` con stringa stabile in `data.error_code` e in testa a `content`; i messaggi
    non contengono mai valori inseriti dall'utente né testo della pagina.
  - `ToolExecutor(registry, killed: StateFlow<Boolean>)`: WP4 passa `KillSwitch.engaged`. Un'eccezione inattesa
    diventa `internal` con solo il nome della classe.
  - `ask_user` e `finish` sono tool dichiarati ma gestiti dal runtime: il loro `run` restituisce `internal`.
  - `tap` a coordinate sale di un livello di rischio (`riskOf`) e richiede `capabilities.coordinates`.
  - `type` rifiuta nodi PASSWORD/SENSITIVE anche se la policy li lasciasse passare (difesa in profondità).
  - `tap`/`type` confrontano `snapshot_id` con l'ultimo snapshot redatto prima di agire.
  - `SnapshotRenderer` produce il testo di `read_context`: `[ref] ruolo "etichetta" valore="..." {flag}`.

### WP4. Policy, redazione, kill-switch
- **File**: `core/policy/**`, `docs/THREAT_MODEL.md`.
- **Accettazione**:
  - Tabella di test: per ogni regola 1-6 del §2.5 almeno un caso Allow, uno Confirm, uno Deny.
  - Combinazione: Deny vince su Confirm, Confirm vince su Allow.
  - Redactor: numeri di carta validi Luhn redatti, numeri non validi lasciati; IBAN IT redatti; password sempre
    redatte; nessun valore originale nello snapshot redatto (test che cerca le stringhe originali nell'output).
  - Screenshot: se manca l'albero corrispondente, `MaskedImage` è null.
  - `KillSwitch.engage` cambia lo stato in meno di 50 ms in test JVM e `ToolExecutor` non esegue nulla dopo.
- **Non-regressione**: la policy non legge mai campi che il modello può dichiarare su sé stesso per abbassare il
  rischio.
- **Decisioni prese in WP4** (deviazioni dal §2.5, da rispettare in WP5–WP8):
  - `PolicyRule.evaluate(PolicyRequest)` con `PolicyRequest(call, target, snapshot, baseRisk)`: il rischio base e il
    bersaglio li risolve chi chiama dal `BoundCall` (`core:policy` non dipende da `core:tools`). L'adattatore
    `PolicyGate` in `core:agent` (WP5) passa `bound.risk()` e `bound.target(snapshot)`.
  - `Redactor.redact(Snapshot): Snapshot` (non `RedactedSnapshot`) e `redactText`. Pagine in denylist o app di
    sistema non vengono mostrate al modello: la radice diventa un solo nodo «Contenuto bloccato».
  - Screenshot: l'annerimento richiede Bitmap, quindi `ScreenshotMasker` è un'interfaccia da implementare in
    WP6/WP7. Senza masker, o con albero troncato, lo screenshot è scartato.
  - `KillSwitch` ha anche `source`; `AtomicKillSwitch.engaged` va passato a `ToolExecutor` (test in `core:agent`).
  - Denylist vuota di default; `blockedPackages` ha i default di sistema. `confirmAtRisk` configurabile.
  - Una regola che lancia un'eccezione produce `Deny` (fail-closed).
  - Il dizionario irreversibile usa parole intere: «Ordina per prezzo» chiede conferma (falso positivo accettato).

### WP5. Client LLM
- **File**: `llm/api/**`, `llm/fake/**`, `llm/anthropic/**`.
- **Accettazione**:
  - `RetryingLlmClient`: test con client finto che fallisce 2 volte con `RateLimited` e poi riesce → un solo
    stream di successo; con errore dopo il primo evento → nessun retry.
  - `BudgetGuardLlmClient`: blocca la chiamata oltre il tetto.
  - `AnthropicMapper`: test di conversione per testo, immagine, tool_use, tool_result, stop reason `refusal`.
  - **Spike Android**: un test strumentale (o un'app di prova) dimostra che `AnthropicLlmClient` compila e fa una
    chiamata in streaming su un dispositivo API 26+. Se fallisce, il WP chiude documentando il motivo e apre il
    WP5b relay.
  - Nessuna chiave in chiaro: `KeyStore` salva solo dati cifrati (test su DataStore).
- **Non-regressione**: `llm:api` non importa mai `com.anthropic.*`.

- **Decisioni prese in WP5** (da rispettare in WP6–WP8):
  - `llm:anthropic` è un modulo **JVM** (kotlin-jvm, non android-library): l'SDK `anthropic-java` 3.25.0 vi si prova con test
    locali contro un server HTTP finto (12 test sul vero parsing SSE). Può importare `com.anthropic.*` ma non `android.*`
    (`checkNoAndroid`). Non è in `pureModules`.
  - **Spike Android: NON eseguito.** Qui non c'è un dispositivo. Verificato: l'SDK compila e parla correttamente su JVM.
    Aperto: Jackson/OkHttp su API 26 (serve `coreLibraryDesugaring` per `java.time`) e regole R8. Va provato come primo passo
    di WP8 (app di prova con una chiamata in streaming); se fallisce, si apre WP5b `llm:relay` senza toccare `llm:api`.
  - Il modello riceve sempre `tool_choice: auto`, tool `strict: true` e `eager_input_streaming: true`, `output_config.effort`,
    beta `server-side-fallback-2026-07-01` con `fallbacks: "default"`; mai `temperature/top_p/top_k` né `thinking` (test sul body).
    Il `sessionId` non lascia il dispositivo. `maxRetries(0)` sull'SDK: i retry li fa `RetryingLlmClient`.
  - Risposta completa invariata: `LlmEvent.Stopped.responseRef` identifica la risposta (id del messaggio); `AnthropicLlmClient` ne
    tiene le ultime 64 in memoria e le rimanda con `addMessage(BetaMessage)` (blocchi thinking compresi). Senza ref (sessione
    ripresa) ricostruisce da testo e tool_use. Per un rifiuto il ref non viene dato.
  - `LlmPlanner` (core:agent) è per sessione e lega il ref all'n-esimo `ModelTurn`: nessuna modifica a `ConversationItem` né al riduttore.
    `MAX_TOKENS` e `REFUSAL` → `PlanEvent.Failure`: con una risposta troncata o rifiutata non si eseguono mai tool.
    Un input tool che non è JSON valido diventa `{"_invalid_json": true}`: il `DefaultPolicyGate` lo nega con un messaggio
    al modello (un `back` troncato non parte).
  - `PromptBuilder`: obiettivo dell'utente fuori dai delimitatori, pagina dentro `<page_content>`; solo l'ultima osservazione è
    intera (le precedenti diventano una riga: il contesto resta piccolo, a costo di invalidare la cache oltre il prefisso
    system+tool, che resta stabile); il risultato di `read_context` non duplica l'albero.
  - `ApiKeyStore`: AES-GCM (`AesGcmSecretBox`) su un `BlobStorage` astratto, testato con storage in memoria (il test non
    trova la chiave nei byte salvati; dati alterati o chiave diversa → `null`). Deviazione dall'acceptance ("test su DataStore"):
    l'`AndroidKeystoreSecretBox` e il `BlobStorage` su file/DataStore sono codice Android di WP8.
  - L'SDK 3.25.0 invia `apiKey` come `Authorization: Bearer`; è comportamento suo, il test accetta entrambe le forme.
  - `core:agent` ha `llm:fake` solo come `testImplementation` (tabella `allowedProjectDeps` aggiornata).

### WP6. Superficie WebView (browser interno)
- **File**: `surface/webview/**`, `app/.../ui/browser/BrowserScreen.kt`.
- **Accettazione**:
  - Su una pagina di test locale (asset HTML): `observe()` restituisce i bottoni, i link e i campi con ref, ruolo,
    label e bounds corretti; ref stabili tra due osservazioni senza cambi del DOM.
  - `SetText` su un input React-like scatena gli eventi `input` e `change` (il valore resta dopo il re-render).
  - `act` con snapshot superato → `StaleSnapshot`.
  - `NavigationGuard` blocca un host in denylist anche se la navigazione parte da un redirect o da un link.
  - Albero oltre `max_nodes` → `truncated = true`, nessun crash.
- **Non-regressione**: JavaScript iniettato solo dagli asset `cip/` (file .js), mai costruito da stringhe del modello.

- **Decisioni prese in WP6** (da rispettare in WP7–WP8):
  - **Separazione logica/Android.** `WebViewSurface`, `DomBridge`, `NavigationGuard` e l'interfaccia `WebPage` non importano
    `android.*` e girano nei test JVM del modulo (31 test: guardia, decodifica, stale, scroll, navigazione, iniezione).
    Le classi Android (`android/AndroidWebPage`, `AssetScriptSource`, `BitmapScreenshotMasker`, `BrowserSession`,
    `WebViewHost`) sono compilate solo dalla CI; nessuna WebView reale è stata eseguita in questa sessione (nessun dispositivo).
  - **Script JS**: `snapshot.js` e `actions.js` sono espressioni `function (args)`; `DomBridge.compose` produce
    `(<asset>)(<args come letterale JSON>)`. Id snapshot, ref e testo del modello viaggiano SOLO come dati JSON
    (U+2028/2029 e `</` neutralizzati), mai come codice. Verifica locale con jsdom in `surface/webview/jstest/run.js`
    (10 test, NON in CI: `npm i jsdom && NODE_PATH=... node jstest/run.js`).
  - **Ref e stale**: i ref sono stabili (WeakMap elemento → `eN`, contatore per documento); il registro `window.__cip` è non
    scrivibile/non configurabile. Ogni `observe` crea `sN`; `act` con id diverso dall'ultimo, o dopo un cambio di documento
    (`WebPage.epoch`), dà `StaleSnapshot` senza toccare la pagina. `Navigate`/`Back` restano consentiti con snapshot superato
    e invalidano quello corrente. Un tap che naviga invalida lo snapshot.
  - **Bounds**: px dispositivo relativi alla WebView (CSS px × devicePixelRatio), non coordinate di schermo assolute.
    Alla UI/overlay (WP8) conviene sommare la posizione della WebView.
  - **NavigationGuard**: solo http/https (no javascript:, file:, intent:, data:, content:, blob:); host in `denyHosts` (e
    sottodomini) bloccati in `shouldOverrideUrlLoading` (link e redirect del frame principale) e, come rete di sicurezza, in
    `shouldInterceptRequest` (risposta 403). Le sotto-risorse (immagini, script, iframe) NON sono filtrate: limite noto.
    Riusa `UrlPolicy` (nuova facciata pubblica in `core:policy`) così guardia e `DomainRule` non divergono.
  - **Password**: mai estratta dal DOM (valore `null`, flag PASSWORD); `autocomplete` cc-/otp/password → SENSITIVE.
  - **Limiti noti**: pagina ostile può alterare prototipi/`getComputedStyle` e falsare lo snapshot (la difesa resta policy +
    conferma); iframe e shadow DOM chiuso non sono visitati (shadow DOM aperto sì); canvas senza etichetta richiedono
    `TapPoint`. `observe` fallisce con `ObserveFailedException` (eccezione, non valore: la firma di `Surface.observe` non ha
    un canale d'errore) se la pagina non risponde o cambia durante la lettura.
  - **ScreenshotMasker**: `BitmapScreenshotMasker` annerisce le regioni sul PNG; il collegamento a `DefaultRedactor` è in WP8.
  - Aggiunti: permesso `INTERNET`, libreria `compose-ui`, plugin compose nel modulo webview. `WebViewHost` è un
    `AndroidView` che ospita la WebView della `BrowserSession` (la WebView appartiene alla sessione, non al composable).

### WP7. Superficie Accessibilità
- **File**: `surface/accessibility/**`, `app/.../ui/onboarding/AccessibilityConsentScreen.kt`, `AndroidManifest.xml`.
- **Accettazione**:
  - Il servizio non si attiva senza aver mostrato la schermata di consenso (test UI).
  - Su Chrome con una pagina nota: `observe()` restituisce nodi con label e ref; `TapRef` apre il link giusto.
  - `SetText` usa `ACTION_SET_TEXT`; su nodi password restituisce `Unsupported` (doppia difesa oltre la policy).
  - Finestra con `FLAG_SECURE` → screenshot assente e `SurfaceError.SecureWindow` se richiesto.
  - Tasti volume giù+su inseriscono il kill-switch.
  - Servizio disattivato a metà sessione → `ServiceDisconnected` e sessione in `ERROR`, nessun crash.
- **Non-regressione**: nessun uso dell'accessibilità fuori da una sessione avviata dall'utente.

- **Decisioni prese in WP7** (da rispettare in WP8):
  - Stessa separazione di WP6: `AccessibilitySurface`, `NodeTreeSerializer`, `SessionGate`, `VolumeChordDetector` e le interfacce
    `AxNode`/`AccessibilityBackend` non importano `android.*` (22 test JVM). Le classi in `android/` (`ServiceBackend`,
    `CipAccessibilityService`, `GestureDispatcher`, `ScreenCapture`, `AccessibilityNodeAx`) sono verificate solo dalla CI:
    nessun servizio è mai stato eseguito su un dispositivo.
  - **Consenso e sessione**: `SessionGate.allowed = consenso && sessione avviata`. Senza, `observe` lancia `ObserveFailedException` e
    `act` dà `ServiceDisconnected`. `SessionGate.begin()` rifiuta se manca il consenso; il consenso si dà solo con il tocco su
    `AccessibilityConsentScreen`. Il servizio ignora tutti gli eventi (`onAccessibilityEvent` vuoto).
    **Test UI di consenso: non scritto** (richiede strumentazione su dispositivo); coperto dai test JVM della guardia.
  - **Ref**: `e1…` per snapshot; un `act` riuscito invalida lo snapshot (la schermata cambia), come un cambio di pacchetto.
  - **FLAG_SECURE**: si riconosce solo dall'errore di `takeScreenshot` (API 30+). Perciò lo screenshot si tenta PRIMA dell'albero;
    se la finestra è protetta, lo snapshot ha la sola radice (flag SENSITIVE) e ogni azione dà `SecureWindow` finché non cambia app.
    Senza richiesta di screenshot (o API < 30) la protezione non è rilevabile: limite noto.
  - **Password**: `SetText` su un nodo password → `Unsupported`; il testo di un campo password non entra mai nello snapshot né nell'etichetta.
  - **Kill-switch**: volume giù + su (entro 600 ms) chiamano `AccessibilityHub.killSwitch?.engage(VOLUME_KEYS)`; l'app (WP8) deve
    assegnare `AccessibilityHub.killSwitch`. I tasti non vengono consumati. Serve `canRequestFilterKeyEvents`.
  - `Navigate` non è supportato dalla superficie (usare il browser interno); `Back` sì. `TapRef` prova `ACTION_CLICK` e ripiega su un tap
    gestuale al centro. Il servizio disconnesso a metà sessione dà `ServiceDisconnected`; portare la sessione in `ERROR` spetta al runtime.
  - `surface:accessibility` dipende ora anche da `core:policy` (KillSwitch).

### WP8. Audit, UI, conferme, kill-switch visibile
- **File**: `core/audit/**`, `app/**` (chat, confirm, history, settings, overlay, notification).
- **Accettazione**:
  - Ogni transizione produce esattamente una `AuditEntry`; l'audit è append-only (nessun metodo di update/delete
    esposto).
  - Test che nessuna `AuditEntry` contiene valori presenti nel `RedactionVault`.
  - `ConfirmSheet` mostra azione, bersaglio reale, dominio, motivi; "Rifiuta" torna al modello come
    `user_rejected`.
  - Overlay STOP e azione STOP della notifica fermano una sessione in corso (test UI).
  - Storico: elenco sessioni, dettaglio step con screenshot mascherati, pulsante "Annulla" solo sugli step con
    `UndoHint` annullabile.
- **Non-regressione**: la UI non chiama mai `Surface` o `LlmClient` direttamente: passa da `AgentRuntime`.

- **Decisioni prese in WP8**:
  - **Audit senza Room**: `SqliteAuditLog` usa `SQLiteOpenHelper` (due tabelle, JSON per voce con `AuditCodec`): niente KSP/kapt da
    configurare. Deviazione dalla tabella dei file di §1 (`RoomAuditLog`, `db/*`): se serviranno query più ricche si passa a Room.
    Solo in aggiunta: esistono `append` e `registerSession` (ignora una sessione già nota); nessun UPDATE/DELETE. Non c'è cancellazione
    dello storico nemmeno per l'utente: va aggiunta con una decisione esplicita.
  - **Logica senza Android in `app/session`** (`SessionController`, `VaultResolvingSurface`, `AuditEnricher`): 6 test JVM (percorso
    completo, rifiuti, Busy, kill-switch da qualunque sorgente, nessuna fuga di valori reali verso modello e audit, hint di annullamento).
    ReplayPlanner/InMemoryAuditLog/AuditCodec sono in `core:audit` con 6 test JVM. Tutto il resto (`CipApp`, UI, servizio,
    Keystore, SQLite) è verificato solo dalla compilazione in CI: nessuna esecuzione su dispositivo.
  - **Segnaposto**: il modello scrive «REDACTED:…»; `VaultResolvingSurface` rimette il valore vero solo dentro `SetText`, dopo la policy.
    L'audit registra la chiamata con il segnaposto. Le risposte dell'utente a `ask_user` passano da `redactText` prima di tornare al modello.
    Il vault è azzerato a fine sessione.
  - **Annulla**: l'audit marca `UndoHint` solo sugli step `Executed` (type → `RestoreText` col valore PRECEDENTE già redatto,
    open_url/back → `NavigateBack`, altro → `NotUndoable`; mai per campi password/sensibili). "Annulla" avvia una NUOVA sessione dell'agente
    con un'istruzione in linguaggio naturale (`ReplayPlanner.undoPrompt`): passa da policy, conferme e audit, non tocca la superficie.
    Limite: è un tentativo del modello, non un rollback garantito.
  - **STOP**: un solo `AtomicKillSwitch`; sorgenti: pulsante in app (UI), azione della notifica (NOTIFICATION), pulsante fluttuante se è
    concesso "mostra sopra altre app" (OVERLAY), volume giù+su dal servizio di accessibilità (VOLUME_KEYS). `SessionController` ascolta
    `engaged` e ferma il runtime. **Non provato su dispositivo**; il test UI di overlay/notifica richiesto da WP8 non è scritto.
  - **Servizio in primo piano** `SessionService` (tipo `specialUse`, Android 14+) mostra la notifica con STOP e si chiude a sessione finita.
  - **Chiave API**: `KeystoreSecretBox` (AES-GCM, chiave non esportabile nell'AndroidKeyStore) + `FileBlobStorage`; mai in chiaro su disco.
    Tetto di token: 400k per sessione, 2M al giorno (in memoria, si azzera al riavvio: costanti in `AndroidSessionEnvironment`).
  - **Spike di `anthropic-java` su Android: ancora NON eseguito** (Jackson/OkHttp su API 26, R8). La build debug non fa minify; la release
    non è stata costruita né provata. Se fallisce all'avvio su dispositivo: WP5b `llm:relay`.
  - **Thread**: il controller gira su `Dispatchers.Default`; la WebView è creata all'avvio dell'activity (thread principale) e vive con il
    processo (`CipApp.browser`).
  - `WebViewHost` stacca la WebView dal vecchio genitore prima di riusarla (cambio scheda/rotazione).
  - Non fatto: strumentazione UI (Compose/Espresso), anteprima dei dati redatti nella schermata di conferma oltre al testo, ripresa di una
    sessione dopo la morte del processo, migrazioni del database (versione 1).

## 5. Fuori dalla v1 (deliberatamente)

- Replay esecutivo delle sessioni.
- Relay server (solo se l'SDK non gira su Android o se l'app va ad altri utenti).
- iOS.
- Uso dello strumento computer use di Anthropic.
- Esecuzione in background senza l'utente davanti.


## Decisioni prese: provider Gemini (`llm:openai`)

- Nuovo modulo JVM puro `llm:openai` (solo JDK `HttpURLConnection` + kotlinx-serialization): client per `POST {base}/chat/completions` in streaming SSE, riutilizzabile per qualunque API compatibile OpenAI (Gemini, FreeLLMAPI, Groq...). Dipende solo da `llm:api` e `core:model`.
- Gemini = `OpenAiCompatLlmClient.gemini(key)` su `https://generativelanguage.googleapis.com/v1beta/openai`. Solo HTTPS (HTTP ammesso unicamente su localhost per i test).
- Gemini 3 richiede di rimandare le firme di ragionamento dei tool call (`extra_content`): il client conserva i `tool_calls` originali per `responseRef` e li rimanda invariati.
- `tool_choice` sempre `auto`; nessun `reasoning_effort` inviato (meno parametri = meno incompatibilita').
- Errori: mai il corpo della risposta nei messaggi; HTTP 400 con "API key not valid" (come risponde Google) e' trattato come `Unauthorized`.
- App: `LlmProvider` nelle impostazioni, una chiave cifrata per provider (`api_key.bin`, `gemini_key.bin`), modello per provider.
- **Non verificato**: nessuna chiamata alla vera API Gemini (solo server simulato); comportamento dei modelli Gemini con i nostri tool.
