# Modello di minaccia

Ambito: l'agente legge pagine e schermate non fidate e agisce per conto dell'utente. Le difese reali sono la policy
e la conferma utente, non le istruzioni al modello.

| # | Minaccia | Difesa | Dove | Limite noto |
|---|---|---|---|---|
| T1 | Prompt injection: la pagina convince il modello a pagare, inviare, cancellare | Ogni chiamata passa da `PolicyEngine`; le irreversibili richiedono conferma; il rischio effettivo è `max(base, bersaglio)` | `core:policy` rules 3, 4, 6 | Un'azione dannosa con parole fuori dizionario non è riconosciuta: dizionario configurabile |
| T2 | Il modello dichiara "sicuro" per abbassare il rischio | Le regole leggono solo nome tool, ref, coordinate, `submit`, `url`; mai campi dichiarati dal modello | `PolicyRequest` | — |
| T3 | Fuga di password, OTP, carte verso il provider LLM | `Redactor` prima di ogni prompt: password sempre mascherate, carte (Luhn), IBAN (mod 97), OTP vicino a una parola chiave, email/telefono se attivi | `DefaultRedactor` | Dati sensibili in forme non riconosciute (es. carta con testo in mezzo) passano |
| T4 | Fuga via screenshot | Lo screenshot esce solo con albero completo e un `ScreenshotMasker`; altrimenti è scartato | `DefaultRedactor.maskScreenshot` | Il masker reale è in WP6/WP7 |
| T5 | L'agente scrive in campi sensibili | `SensitiveFieldRule` nega; `TypeTool` rifiuta anche se la policy lasciasse passare | policy + `core:tools` | — |
| T6 | Siti o app vietati (banca, impostazioni, installer) | `DomainRule` nega ogni azione tranne `back`/`ask_user`/`finish`; `DefaultRedactor` non mostra la pagina al modello | `DomainRule`, `PageBlocklist` | Denylist vuota di default: la decide l'utente |
| T7 | Un bug in una regola lascia passare tutto | Eccezione in una regola → `Deny` (fail-closed) | `PolicyEngine` | — |
| T8 | L'agente impazzisce o l'utente cambia idea | `KillSwitch`: nessuna nuova azione dopo `engage`; in-flight cancellato | `AtomicKillSwitch` + `ToolExecutor` | Il gesto già consegnato al sistema non si richiama |
| T9 | Segreti nei log/audit | Il `RedactionVault` è solo in memoria, `toString` non stampa valori, non è serializzabile; i messaggi di errore non riportano valori | `RedactionVault` | — |
| T10 | Azioni su uno stato superato (la pagina è cambiata) | `snapshot_id` obbligatorio in `tap`/`type` | `core:tools` | — |

Fuori ambito v1: attaccante con root sul telefono, malware che legge la memoria del processo, compromissione del
provider LLM.
