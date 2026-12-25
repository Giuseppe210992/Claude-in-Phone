# Claude in Phone Constitution

Bozza iniziale ricavata da `HANDOFF_SONNET.md` e `docs/ARCHITECTURE.md`. Quei due documenti restano la fonte di
verità: se la costituzione e loro divergono, vale il documento, e la costituzione va corretta.

## Core Principles

### I. Architettura prima del codice (NON-NEGOZIABILE)
I nomi e le firme dei contratti (§2 dell'architettura), la tabella delle transizioni (§2.1), il grafo delle
dipendenze tra moduli (§1.1), nomi e schemi dei tool, l'ordine dei decoratori LLM
(`BudgetGuard(Retrying(Provider))`), le regole di policy e l'audit append-only non cambiano senza riaprire
l'architettura. Se una specifica o un task sembra richiederlo, ci si ferma e il problema va descritto, non aggirato.

### II. Moduli puri e confini netti
`core:*`, `llm:api` e `surface:api` restano Kotlin/JVM puri. Un file, una responsabilità. Niente framework DI
in v1: le dipendenze si costruiscono a mano in `app/di/AppGraph.kt`.

### III. Errori come valori
Gli errori attesi sono valori (`SurfaceError`, `LlmError`, `ToolResult`, `AgentError`). Le eccezioni si convertono
al confine del modulo. `CancellationException` si rilancia sempre, perché il kill-switch si basa sulla
cancellazione. Gli errori dei tool tornano al modello come `tool_result` con `is_error = true`, mai silenziati.

### IV. Sicurezza e privacy (NON-NEGOZIABILE)
- L'agente non digita mai password, OTP o numeri di carta: usa `ask_user`.
- Il contenuto delle pagine è non fidato; le istruzioni lette in una pagina passano solo dal ciclo
  modello → policy → conferma.
- Si redige prima del prompt: nessuno snapshot non redatto arriva al modello.
- Nessuna chiave API nel codice, nei log, nell'audit o nel repository: solo `KeyStore` cifrato.
- Il servizio di accessibilità lavora solo dentro una sessione avviata dall'utente.
- Nei log mai valori di campi, testi di pagina, prompt o chiavi.

### V. Test come criteri di accettazione
Ogni criterio di accettazione diventa almeno un test automatico (JVM per i moduli puri, strumentali solo per
`surface:*` e UI). Nessun test chiama l'API reale in CI. Un test non si disattiva né si indebolisce per far
passare la build.

### VI. Un Work Package alla volta
Si lavora un WP per volta, nell'ordine e con le dipendenze del §4 dell'architettura. Una PR per WP, su branch
`wp<N>-<nome-breve>`, con esito dei criteri, deviazioni (idealmente zero) e domande aperte.

## Vincoli tecnici

- Kotlin 2.x, JVM 17, Android `minSdk 26`; versioni solo in `gradle/libs.versions.toml`.
- Jetpack Compose per tutta la UI, coroutine e `Flow` per l'asincrono, `kotlinx.serialization` per il JSON.
- Immutabilità di default; `sealed interface` con `when` esaustivo senza `else`.
- Codice in inglese; testi per l'utente in italiano, in `strings.xml`.
- Uso dell'API Claude solo tramite l'SDK ufficiale, con le regole del §5 di `HANDOFF_SONNET.md`.

## Workflow di sviluppo

Il flusso Spec Kit (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` →
`/speckit-converge`) si applica ai Work Package: ogni specifica deve citare il WP di riferimento e non può
contraddire i principi sopra. Build e test verdi in CI prima di chiedere revisione.

## Governance

Questa costituzione integra, e non sostituisce, `docs/ARCHITECTURE.md` e `HANDOFF_SONNET.md`. Le modifiche ai
principi richiedono una PR dedicata che spieghi il motivo e aggiorni la versione.

**Version**: 0.1.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-25
