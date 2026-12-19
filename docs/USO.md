# Claude in Phone — installazione e uso

App Android che fa da assistente agentico "stile Claude in Chrome": osserva una pagina, pianifica micro-azioni e le esegue con tool espliciti, chiedendo conferma per le operazioni sensibili.

> Stato: compila e passa test e CI, ma **non è mai stata provata su un telefono reale**. Aspettati bug; segnalali con passi e schermata.

## 1. Installare l'APK
1. Dal telefono apri **https://github.com/Giuseppe210992/Claude-in-Phone/releases/tag/latest-apk** e scarica `claude-in-phone.apk` (si aggiorna a ogni build riuscita del ramo `wp6-webview`).
2. Apri il file. Android chiederà di consentire l'installazione da questa fonte (Chrome/File): consenti.
3. Se compare "Play Protect", scegli *Installa comunque*: l'APK è firmato con una chiave di progetto non pubblicata sul Play Store.
4. Requisiti: Android 8.0 (API 26) o superiore. Gli aggiornamenti si installano sopra la versione precedente (firma stabile).

## 2. Primo avvio
- Scheda **Impostazioni** → **Provider**: scegli *Anthropic (Claude)* oppure *Google (Gemini)*. Ogni provider ha la sua chiave e il suo modello.
- Campo *Chiave…* → incolla la chiave API → **Salva**. La chiave è cifrata con il KeyStore del telefono e non viene mai scritta nel log.
- Anthropic: chiave da console.anthropic.com → API Keys; modelli `claude-opus-5-5` (default) o `claude-sonnet-5-5` (più veloce ed economico).
- Altro (compatibile OpenAI): per un gateway personale o servizi come FreeLLMAPI. Inserisci indirizzo base https (quello prima di `/chat/completions`), nome esatto del modello e chiave; **Prova connessione** controlla elenco modelli e una risposta minima. Il modello deve supportare gli strumenti (tool calling).
- Gemini: chiave da **aistudio.google.com/apikey** (Google AI Studio); modelli `gemini-3.5-flash-lite` (default, il più leggero), `gemini-3.8-flash`, `gemini-3.7-flash` (`gemini-2.5-flash` non è più disponibile ai nuovi utenti). Con il livello gratuito Google può usare i contenuti inviati per migliorare i suoi prodotti e i limiti di richieste sono bassi: per pagine sensibili usa un progetto a pagamento o Claude. L'app oscura password, carte, IBAN e OTP prima dell'invio, ma il resto della pagina viene inviato.
- Gemini è collegato tramite l'endpoint di compatibilità OpenAI di Google ed è **provato solo con test su un server simulato**, non con la vera API: se un modello non chiama gli strumenti o dà errore, segnalalo con il testo mostrato dall'app.
- *Siti vietati* / *Siti consentiti*: lista nera (blocco totale) e lista bianca (fuori elenco chiede conferma). *Nascondi gli indirizzi email al modello* oscura le email nel prompt. Password, carte, IBAN e codici OTP vengono sempre oscurati.
- Limiti di spesa integrati: 400k token per sessione, 2M al giorno.

## 3. Usarla come "Claude in Chrome" (modalità browser interno — consigliata)
1. Scheda **Agente**: apri una pagina con la barra indirizzi (**Vai**) nel browser interno; l'agente vede il DOM reale della pagina.
2. Scrivi in *Cosa devo fare?* un compito, es. "cerca il prezzo di X su questo sito e dimmi il più basso", poi **Avvia**.
   Scrivendo **/** compaiono le tue *scorciatoie* (richieste salvate, es. `/riassumi`): toccane una per inserirla.
3. **Piano da approvare**: prima di toccare o scrivere qualcosa l'agente ti mostra *Approvi il piano?* con i siti su cui
   agirà e i passi. **Approva** e lavora da solo su quei siti; se deve andare altrove te lo chiede di nuovo.
   Leggere la pagina non richiede il piano. Si disattiva in Impostazioni (*Chiedi di approvare il piano*).
4. **Permessi per sito**: quando la richiesta riguarda solo il sito compaiono tre scelte: **Consenti questa volta**,
   **Sempre su <sito>** (ricordato in Impostazioni → *Siti sempre consentiti*; cancella la riga per revocare) e **Nega**.
5. **Azioni protette** (acquisti, pagamenti, invio di moduli, cancellazioni, download, autorizzazioni, installazioni):
   chiedono sempre *Confermi questa azione?*, anche dentro un piano approvato e sui siti "sempre consentiti".
   **Azioni vietate** all'agente: password, codici, carte e documenti, risolvere CAPTCHA, creare account.
6. Se serve **accedere** a un sito, risolvere un CAPTCHA o rispondere a una domanda, compare il riquadro *L'agente chiede*
   sotto il browser: il browser resta usabile, quindi accedi tu nella pagina e poi tocca **Fatto, continua**
   (oppure scrivi la risposta e **Rispondi**).
7. Mentre agisce, l'elemento toccato o compilato si illumina per un attimo di arancione nella pagina.
8. Con l'app in background ricevi una **notifica** quando il compito è finito, quando serve una conferma o quando
   l'agente ti fa una domanda: toccala per tornare all'app.
9. **STOP** ferma subito la sessione (vedi sotto).

Limite: il browser interno non ha i tuoi login/cookie di Chrome; accedi ai siti dentro l'app.

## 4. Modalità Accessibilità (per agire su Chrome reale o altre app)
1. Impostazioni → *Informativa e consenso* → **Consenti** (leggi l'informativa).
2. Impostazioni di Android → Accessibilità → app scaricate → **Claude in Phone** → attiva. Il servizio agisce solo mentre una sessione è attiva e solo con il consenso dato.
3. Qui non c'è il DOM: l'agente lavora sull'albero dei nodi dello schermo (meno preciso). I campi password non vengono mai riempiti. Revoca in qualsiasi momento con **Revoca consenso**.

## 5. Fermare l'agente (kill-switch)
- Pulsante **STOP** nell'app.
- Azione **STOP** nella notifica della sessione (servizio in primo piano).
- **Volume giù + volume su** insieme (con il servizio di accessibilità attivo).
- Opzionale: pulsante STOP flottante (concedi *Mostra sopra altre app* a Claude in Phone).

## 6. Storico e "Annulla"
Scheda **Storico**: ogni sessione ha un registro append-only con i passi eseguiti (schermate con dati oscurati). **Annulla** avvia una *nuova* sessione che prova a invertire i passi: passa dalle stesse politiche e conferme e **non è un rollback garantito**.

## 7. Cosa NON è garantito
Mai eseguita su dispositivo: WebView, servizio di accessibilità, notifica/overlay STOP, KeyStore, SQLite e UI vanno verificati. Libreria `anthropic-java` su API 26 non verificata. Build release senza minificazione (R8 spento di proposito).

## 8. Segnalare un problema
Indica: modello Android e versione, modalità (browser/accessibilità), cosa hai chiesto, cosa è successo e lo stato mostrato. Non incollare mai la chiave API.
