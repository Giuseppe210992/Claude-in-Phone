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
