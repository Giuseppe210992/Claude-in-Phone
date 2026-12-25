# Specifica: prezzi veri e confezioni intere

**Stato**: implementata | **Data**: 2026-12-25

## Richiesta
Usare i prezzi del proprio supermercato (Conad, in's, Pam Panorama). Il costo di un piatto non deve far credere che si compri a grammi: si compra a pacchi.

## Storie utente
1. (P1) Scelgo il supermercato e vedo il totale calcolato con le sue confezioni.
2. (P1) Apro una ricetta e vedo cosa devo comprare, quanto pago, quanto ne consumo e quanto avanza.
3. (P1) Capisco quali prezzi sono veri e quali stimati.
4. (P2) Correggo un prezzo con quello dello scontrino e resta salvato.
5. (P2) Confronto lo stesso menu tra le catene.

## Requisiti
- FR-1 Totale = somma delle confezioni intere più convenienti che coprono il fabbisogno.
- FR-2 Ogni riga mostra confezioni, prodotto, quantità usata e avanzo.
- FR-3 Ogni prezzo ha un'origine: online, tuo, stima.
- FR-4 Il riepilogo dice quanto del totale è stimato.
- FR-5 Le promozioni a scadenza non entrano nei prezzi di base: stanno nei volantini, con date, e scadono da sole.
- FR-6 La dispensa (quantità in casa) si sottrae dalla spesa e resta anche ricominciando.

## Limiti noti
- Gli scontrini non riportano il peso: un prezzo entra nel listino solo se la quantità è certa.
- Conad: prezzi del sito senza negozio scelto; molti freschi senza prezzo (stima con prezzo Pam).
- Pam: prezzi di Pam a Casa, zona 30038 (Spinea, VE).
- in's: pubblica solo i volantini, nessun listino: tutto è stima finché l'utente non inserisce i prezzi.
