# Piano

- Un solo file `index.html`; listino nel codice (`PRICES.conad`, `PRICES.pam`), una o più confezioni per ingrediente: `[quantità, prezzo, prodotto]`.
- Precedenza: prezzo inserito dall'utente, listino della catena, stima (l'altra catena).
- `buy(ingrediente, fabbisogno, catena)` cerca la combinazione di confezioni più economica.
- Costo "consumato" = spesa x usato / comprato.
- Scelte e prezzi utente in `localStorage`.
- Verifica con Playwright a 390 px.
