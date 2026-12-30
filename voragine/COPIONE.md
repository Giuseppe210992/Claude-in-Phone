# Voragine: copione

Storia originale. Dal riassunto di riferimento prende solo l'impianto (una discesa a strati, un prezzo per chi risale, qualcuno che aspetta in fondo): personaggi, luoghi, regole ed eventi sono diversi.

## Il mondo
- **Cornice**: la città costruita sull'orlo. Vive di quello che le corde tirano su.
- **La Voragine**: cinque strati conosciuti. Il sesto è un foglio bianco.
- **Il Debito**: scendere è gratis, risalire costa. A ogni strato risalito si perde un ricordo.
- **I semi di luce**: ricordi lasciati da chi è risalito. Scaldano Bricco e riaccendono pezzi di storia.

## I personaggi
- **Mirta**, cartografa: annota tutto perché ha paura di dimenticare.
- **Bricco**, stufetta di rame: è risalito da solo e non sa più perché.
- **Nonna Ersilia**: ha disegnato cinque strati, poi non è tornata.
- **Dolfo**, campanaro del terzo strato: è risalito troppe volte e non ricorda il proprio nome. Glielo dice la sua campana.
- **Il Guardiano**: la bestia sospesa sul vuoto. Sembra una minaccia, ma inghiotte i ricordi perduti per custodirli.

## I capitoli
| | Strato | Cosa succede | Cosa si impara a fare |
|---|---|---|---|
| 1 | L'Orlo (40 m) | Prologo. Bricco si scalda con sei semi e ricorda Ersilia | Muoversi, saltare, raccogliere |
| 2 | Bosco d'ambra (1.240 m) | Gli alberi crescono verso il basso. Primo scontro, con un predatore che imita le voci | Piccone, schivata, luce di Bricco |
| 3 | Pozzo delle campane (2.600 m) | Dolfo mette alla prova Mirta. Per salvare Bricco lei risale di uno strato e dimentica la voce della nonna | Corde, scelta: risalire o no |
| 4 | Le scale vuote (3.900 m) | Una spedizione intera vive qui, felice, senza sapere chi è | Enigmi con la mappa |
| 5 | Mare di luci (5.600 m) | Il Guardiano li insegue. Mirta capisce che protegge i ricordi e smette di combatterlo | Scontro che si vince senza colpire |
| 6 | Il foglio bianco | Ersilia è qui: se smette di disegnare, il fondo si cancella | Scelta finale |

## I finali
1. **Restare**: Mirta prende la matita, Ersilia risale senza ricordi ma viva.
2. **Risalire insieme**: il foglio resta bianco. Bricco porta su i ricordi di entrambe, al prezzo dei propri.
3. **Finire il disegno** (servono 30 semi su 40): il Guardiano restituisce ciò che custodiva e il Debito finisce.

## Com'è nel gioco

Il testo recitato è in `js/storia.js`: è l'unica fonte, da lì nascono sia i dialoghi sia le voci.

| Strato | Cosa si fa |
|---|---|
| L'Orlo | Raccogliere i sei semi sulla terrazza |
| Bosco d'ambra | Tre scontri con gli Echi, che usano la voce di Mirta |
| Pozzo delle campane | Ripetere la sequenza di Dolfo, saltando sulle lastre sospese. Poi la scelta: risalire e perdere la voce della nonna, o dare 5 semi |
| Le scale vuote | Orientare quattro pietre come nella mappa. I semi sono in cima alle scale |
| Mare di luci | Schivare e riportare quattro ricordi al Guardiano. Colpirlo non serve |
| Il foglio bianco | Trovare Ersilia e scegliere il finale |

- Tra uno strato e l'altro c'è una caduta libera con cinque semi.
- Semi in tutto: 40. Il finale "Finisci il foglio" ne chiede 30.
- Se si perde il ricordo della voce, le battute di Ersilia restano mute e il suo nome non compare.
- Per rifare le voci dopo aver cambiato un testo: `strumenti/voci.py`. Motore: Supertonic 3 tramite sherpa-onnx. Voci sintetiche, quasi senza spostare l'altezza.
- Le persone (corpi, volti, vestiti) vengono dai dati di MakeHuman, licenza CC0. `strumenti/crea.py` le costruisce, `strumenti/cast.py` descrive ognuna: età, tratti, capelli, abiti. I file pronti sono in `umani/`.
- I movimenti sono in `js/moto.js`: piedi e mani si calcolano dal punto da raggiungere (prato, manico, vela). Soffi, isole, reliquie e cristalli sono in `js/scoperte.js`.
