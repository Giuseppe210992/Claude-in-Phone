# Menu Furbo

Menu della settimana e lista della spesa a **confezioni intere**, con i prezzi di Conad e Pam Panorama. Un solo file (`index.html`), senza server né account: i dati restano nel browser.

## Prezzi (letti il 25/12/2026, senza promozioni)
- **Conad**: spesaonline.conad.it senza negozio scelto. Dove il sito non mostra il prezzo (soprattutto freschi) si usa quello di Pam, segnato "stima".
- **Scontrini**: dove c'è anche il peso, il prezzo dello scontrino Conad sostituisce quello del sito (per ora la lattuga).
- **Pam**: Pam a Casa, zona 30038 (Spinea, VE).
- **in's**: pubblica solo i volantini. Fuori dal volantino è tutto stima finché non si inseriscono i prezzi dallo scontrino.
- **Volantini**: Conad City 10-31/12, Pam 17-31/12, in's 16-27/12/2026. Dopo la scadenza non si usano più. Valgono per il Lazio: l'app chiede la regione e altrove non le applica.

I prezzi nel proprio negozio possono essere diversi: ogni riga si corregge dalla lista della spesa.

## Dispensa
La scheda 🏠 tiene le quantità in casa: non finiscono nella spesa e il menu cerca di usarle. Si aggiornano a mano.

## Altri limiti
32 ricette, nessuna intelligenza artificiale. Le esclusioni per allergie si basano sugli ingredienti generici e non sostituiscono la lettura delle etichette.

Specifiche (Spec Kit): `specs/001-prezzi-veri/`.

## Spesa settimanale e scadenze

- Una spesa a settimana, nel giorno scelto; il menu parte da quel giorno.
- Ogni ingrediente ha limiti indicativi (chiuso dal giorno della spesa, dopo l'apertura, congelabile). Vale sempre l'etichetta. Carne macinata 24 ore e pollo 48 ore: CREA e Ministero della Salute; gli altri sono prudenziali.
- La dispensa parte vuota: si scrive a mano o da foto (lette da Claude sull'account di chi usa l'app, con conferma prima di salvare).

## App Android (APK)

- Codice in `android/`: mostra `index.html` in una WebView e aggiunge il lettore di codici a barre di Google (serve Google Play Services). Il prodotto si cerca su Open Food Facts.
- L'APK lo compila GitHub Actions (`.github/workflows/apk.yml`) e lo salva in `apk/menu-furbo.apk`.
- Firma: con il segreto `KEYSTORE_B64` (password e alias `menufurbo`) gli aggiornamenti si installano sopra. Senza, la firma cambia a ogni build e per aggiornare bisogna disinstallare.
- Prezzi e volantini: l'app scarica `data/prezzi.json` da questo ramo. Dopo aver cambiato i dati in `index.html`: `node tools/esporta-prezzi.js`, alzando `DATE`.
- La lettura da foto c'è solo nella versione dentro Claude.

## Più negozi e porzioni

- Con più negozi, ogni prodotto va dove costa meno con un prezzo vero; le stime non decidono. Si può fissare il negozio di un prodotto.
- Porzioni: pasta 80 g a persona consigliati; riso 80 g a persona; chi mangia più pasta vede salire gnocchi, pasta fresca, condimenti e (con l’interruttore) secondi e contorni. Ogni voce si corregge da «Porzioni».

## Ricettario

- 233 ricette scritte per l’app (piatti della cucina di casa; dosi e passaggi non provati in cucina).
- Ogni menu nuovo sorteggia una rosa di ricette ed esclude quelle degli ultimi 4 menu.
- Pasti all’italiana: primo a pranzo e secondo a cena (predefinito), primo e secondo a ogni pasto, oppure un piatto qualsiasi.
- «I nostri piatti»: i preferiti riempiono i posti del loro tipo, a giro (tutti, oppure tre su quattro). Con «molluschi in vaschetta» niente cozze e calamari freschi.
- Uova: 3 per una frittata in due, 1 a testa negli altri piatti; al massimo due piatti di uova a settimana. In Dispensa «+1» aggiunge una confezione.
