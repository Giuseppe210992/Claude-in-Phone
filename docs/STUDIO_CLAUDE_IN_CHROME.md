# Studio: come funziona Claude in Chrome e cosa prendere per Claude in Phone

Fonti: documentazione ufficiale Anthropic (support.claude.com, articoli "Get started with Claude in Chrome",
"Claude in Chrome permissions guide", "Use Claude in Chrome safely"; code.claude.com/docs/en/chrome), più due
articoli di terzi (notavello.com, giugno 2026; CSO Online, maggio 2026, sulla falla "ClaudeBleed").
Il pacchetto dell'estensione (versione 1.0.120) è stato scaricato e letto come file (manifest e nomi/descrizioni dei
tool); **non è stato eseguito**, perché l'uso richiede l'accesso a un account Claude. Il comportamento descritto è
quello documentato, non osservato. Nessun codice dell'estensione è stato copiato nel progetto.

## 1. Come è fatta

| Aspetto | Claude in Chrome | Claude in Phone oggi |
| --- | --- | --- |
| Dove vive | Pannello laterale di Chrome, accanto alla pagina | Schermata "Agente" con browser interno, o servizio di Accessibilità |
| Come legge la pagina | `scripting` per il testo; **screenshot** della scheda come percezione principale | Istantanea del DOM con riferimenti (`ref`) + screenshot mascherato opzionale |
| Come agisce | permesso `debugger` (Chrome DevTools Protocol): click, digitazione, screenshot reali | JS da asset fissi nel WebView; `performAction`/gesture con l'Accessibilità |
| Schede | Gruppo di schede dedicato e colorato; più schede insieme | Una sola pagina |
| Extra | console e richieste di rete, download, notifiche, attività pianificate, scorciatoie ("/"), registrazione di un flusso, suggerimenti per sito | — |
| Login | L'utente fa il login; oppure 1Password / modulo sicuro: la password non entra mai nel contesto | La password non viene mai scritta dall'agente (SetText su campo password = non supportato) |

## 1b. Dal pacchetto (v1.0.120)

- Manifest V3, service worker in background; permesso `<all_urls>`; `debugger` per agire, `scripting` per leggere.
- Uno script di contenuto in **tutte le pagine e tutti i frame** costruisce l'albero di accessibilità; un secondo mostra
  un **indicatore visivo dell'agente** sulla pagina (cursore animato/evidenziazione) mentre lavora.
- `externally_connectable` aperto a `claude.ai`: è il canale della falla "ClaudeBleed" (vedi sotto).
- Scorciatoie da tastiera: apri/chiudi pannello e **"Stop Claude"** come comando dedicato.
- Tool esposti al modello (per nome): `read_page` (albero di accessibilità con riferimenti, filtro "solo elementi
  interattivi", profondità e focus su un `ref_id`, troncamento a 50.000 caratteri con nota della dimensione reale),
  `get_page_text` (solo il testo principale, per leggere articoli), `form_input` (valori nei campi per riferimento),
  `computer` (mouse, tastiera, screenshot, coordinate), `navigate`, `file_upload`, `upload_image`, gestione schede del
  gruppo (`tabs_context`, `tabs_create`, chiusura), `read_console_messages`, `read_network_requests`,
  `javascript_tool` (JS arbitrario nella pagina), `gif_creator` (registrazione), `resize_window`,
  `update_plan` (piano con domini e approccio da approvare: dopo l'approvazione niente richieste su quei domini).

Cosa ne segue per noi: il nostro modello (istantanea con `ref`, coordinate come ripiego, JS solo da asset fissi) è
la stessa idea di `read_page` + `form_input`/`computer`, ma più chiusa: **non aggiungere un tool JS arbitrario**.
Da aggiungere invece: filtro "solo interattivi" e focus su un ramo dell'istantanea (meno token, risposte più rapide),
un tool "solo testo della pagina" per le letture, e l'indicatore visivo dell'elemento su cui l'agente agisce.

## 2. Permessi e sicurezza (la parte più utile da copiare)

- **Tre modalità**: *Manuale* (approvi ogni azione; nel pannello classico prima approvi un **piano** con l'elenco dei
  siti e dei passi, e l'agente non esce da quei siti senza chiedere), *Automatica* (ogni azione è controllata da un
  classificatore di sicurezza; se viene bloccata troppe volte torna in Manuale), *Salta approvazioni*.
- **Permesso per sito** a tre scelte: "Consenti questa azione", "Consenti sempre su questo sito", "Nega", con una
  pagina che elenca i siti approvati e permette di revocarli.
- **Azioni protette, sempre confermate** in qualunque modalità: download, inserimento di dati sensibili, concessione di
  autorizzazioni, cancellazioni permanenti, modifica dei permessi.
- **Azioni vietate** in qualunque modalità: acquisti e transazioni, creazione di account, carte/documenti d'identità,
  trading, aggirare CAPTCHA, eseguire istruzioni trovate in email o pagine web.
- **Siti**: categorie bloccate (adulti, pirateria); i siti finanziari chiedono sempre permesso.
- **Difese contro la prompt injection**: un classificatore sul contenuto in ingresso e uno su ogni azione prima che
  parta. Non vede password, carte e codici OTP digitati.
- **Lezione "ClaudeBleed"** (CSO Online): l'estensione si fidava dell'*origine* (claude.ai) di chi le mandava comandi,
  non del contesto reale, così un'altra estensione senza permessi poteva pilotarla. Regola per noi: nessuna interfaccia
  che riceve comandi dall'esterno senza autenticazione.
  Verificato ora: nessun `addJavascriptInterface`, `SessionService` non esportato, il servizio di Accessibilità è
  protetto da `BIND_ACCESSIBILITY_SERVICE`, `MainActivity` esportata solo come launcher e non legge dati dall'Intent.
  Da mantenere così: niente deep link o Intent che avviino un compito.

## 3. Cosa abbiamo già in linea con l'estensione

Conferma sulle azioni sensibili, oscuramento di password/carte/IBAN/OTP prima del prompt, liste di siti vietati e
consentiti, contenuto della pagina dentro delimitatori `<page_content>`, STOP (pulsante, notifica, volume, overlay),
registro delle sessioni.

## 4. Cosa prendere, in ordine di valore

1. **Piano approvabile prima di partire** (modalità Manuale): il modello propone passi e siti, l'utente sceglie
   "Approva piano" o "Modifica"; dopo l'approvazione l'agente resta su quei siti e chiede per gli altri.
2. **Permesso per sito a tre scelte** al posto della lista di testo, con la pagina "Siti approvati" e la revoca.
3. **Elenco esplicito di azioni protette e vietate** nel `PolicyEngine`, allineato a quello sopra (cancellazioni
   permanenti, download, autorizzazioni, creazione account, acquisti: vietati, non solo confermati).
4. **Passaggio del login all'utente**: quando la pagina chiede credenziali l'agente si ferma con "Accedi tu, poi
   premi Continua", invece di provarci.
5. **Notifica** quando l'agente finisce o aspetta una conferma (il servizio in primo piano c'è già).
6. **Scorciatoie**: prompt salvati richiamabili con "/".
6b. **Istantanea più leggera**: opzione "solo elementi interattivi", focus su un `ref`, tool "solo testo" per leggere
    (prompt più corti: utile anche per i tempi di risposta di Gemini).
6c. **Indicatore visivo** nel WebView sull'elemento che l'agente sta per toccare.
**Stato (19/12/2026):** i punti 1–6c sono implementati: `propose_plan` + `PlanRule` (piano obbligatorio di default),
permesso per sito a tre scelte (`ConfirmPrompt.siteHost`, siti fidati in Impostazioni), `ProhibitedActionRule`
(CAPTCHA, creazione account) e parole protette aggiunte (download, autorizzazioni, installazioni), domanda non
bloccante con «Fatto, continua», notifiche di avviso, scorciatoie «/», `read_context` con `interactive_only` e `ref`,
`get_page_text`, riquadro arancione in `actions.js`. Restano i punti 7.

7. Più avanti: modalità Automatica con un secondo controllo di ogni azione da parte del modello, attività
   pianificate, più schede, registrazione di un flusso.

Il punto 7 (controllo automatico delle azioni) è quello che rende l'estensione veloce senza essere cieca; costa una
chiamata al modello in più per azione, da valutare insieme ai costi e ai limiti di Gemini gratuito.
