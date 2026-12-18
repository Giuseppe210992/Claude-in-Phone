# Claude in Phone

Progetto per un agente Claude che lavora sul telefono, in modo simile a Claude in Chrome sul desktop.

## Documenti

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): architettura v1 (moduli, contratti, flusso, Work Package).
- [`HANDOFF_SONNET.md`](HANDOFF_SONNET.md): regole per chi implementa i Work Package.

## Stato

Repository inizializzato. Strada scelta: **A, app Android nativa**. Le alternative restano documentate sotto.

- **A. App Android nativa (scelta)** con servizio di accessibilità (controllo di schermo e browser del telefono, solo Android).
- **B. App mobile (PWA o nativa) con browser remoto** (un Chromium headless guidato dall'agente, il telefono mostra gli screenshot; iOS e Android).
- **C. App mobile di chat con strumenti web** (ricerca e lettura pagine, senza controllo diretto del browser).

Vincolo: Chrome su Android non supporta le estensioni, e iOS non ha un equivalente. Per questo l'estensione desktop non si porta sul telefono così com'è.
