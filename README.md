# Claude in Phone

Progetto per un agente Claude che lavora sul telefono, in modo simile a Claude in Chrome sul desktop.

## Stato

Repository inizializzato. La strada tecnica non è ancora stata scelta. Le opzioni:

- **A. App Android nativa** con servizio di accessibilità (controllo di schermo e browser del telefono, solo Android).
- **B. App mobile (PWA o nativa) con browser remoto** (un Chromium headless guidato dall'agente, il telefono mostra gli screenshot; iOS e Android).
- **C. App mobile di chat con strumenti web** (ricerca e lettura pagine, senza controllo diretto del browser).

Vincolo: Chrome su Android non supporta le estensioni, e iOS non ha un equivalente. Per questo l'estensione desktop non si porta sul telefono così com'è.
