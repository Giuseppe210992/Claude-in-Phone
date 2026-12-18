# ADR 0001: due superfici (WebView e Accessibilità) dietro un'unica interfaccia

- Stato: accettata (WP1)
- Data: 2026-12-18

## Contesto

L'obiettivo è un assistente che, come Claude in Chrome, si aggancia alla pagina e agisce in autonomia. Su Android
un'app di terze parti non può leggere il DOM dell'app Chrome né iniettarvi script, e Chrome per Android non supporta
estensioni.

## Decisione

Due implementazioni dell'interfaccia `Surface` (modulo `surface:api`):

1. `WebViewSurface`: browser interno all'app con accesso al DOM tramite script propri. È l'equivalente diretto di
   Claude in Chrome e il default per i compiti web.
2. `AccessibilitySurface`: `AccessibilityService` che osserva l'albero di accessibilità di qualunque app, Chrome
   compreso, e agisce con azioni di accessibilità e gesti.

Il ciclo agente, la policy e i tool conoscono solo `Surface`: non sanno quale implementazione è attiva.

## Conseguenze

- Nel browser interno la fedeltà è alta. Nell'app Chrome si lavora sull'albero di accessibilità: niente DOM,
  niente cookie, niente JS, nessuna cattura delle finestre protette (`FLAG_SECURE`).
- Il servizio di accessibilità richiede consenso esplicito, su Android 13+ lo sblocco delle "impostazioni con
  restrizioni" per le app installate fuori dal Play Store, e limita la distribuzione sul Play Store. La v1 si
  distribuisce come APK.
- Una terza superficie futura (es. relay con browser remoto) si aggiunge senza toccare `core:*`.
