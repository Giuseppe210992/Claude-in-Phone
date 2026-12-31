# Voragine: copione

Storia originale. Dal riassunto di riferimento prende solo l'impianto (una discesa a strati, un prezzo per chi risale, qualcuno che aspetta in fondo): personaggi, luoghi, regole ed eventi sono diversi.

## Il mondo
- **Cornice**: la città costruita sull'orlo. Vive di quello che le corde tirano su.
- **La Voragine**: cinque strati conosciuti. Il sesto è un foglio bianco.
- **Il Debito**: scendere è gratis, risalire costa. A ogni strato risalito si perde un ricordo.
- **I semi di luce**: ricordi lasciati da chi è risalito. Scaldano Bricco e riaccendono pezzi di storia.

## Il mistero (contiene tutto il finale)
Mirta crede di essere figlia unica. Nel disegno lasciato da nonna Ersilia, però, i bambini sono due.
A sei anni è scesa nella Voragine con il fratellino. Ersilia li ha cercati per nove giorni e ha ritrovato solo lei. Riportandola su, a ogni strato la bambina lo chiamava più piano: il Debito le ha preso proprio lui.
Ersilia è tornata a cercarlo e ha trovato soltanto il ricordo che ne aveva Mirta. Per non farlo spegnere gli ha fatto un corpo di rame con una stufa nel petto, e l'ha mandato da lei. È Bricco.

Gli indizi, strato per strato: i due bambini nel disegno, la ninna nanna che Bricco conosce, l'eco che chiama Mirta per nome, la bambina in braccio vista da Dolfo, il registro con tre scesi e due risaliti, il Guardiano che rivuole "quello che brucia".

## I personaggi
- **Mirta**, cartografa: annota tutto perché ha paura di dimenticare. Non sa che ha già dimenticato.
- **Bricco**, bambino di rame: casco con lampada, occhiali tondi, una stufa nel petto. Ricorda le liste di Mirta ma non di essere nato.
- **Nonna Ersilia**: ha disegnato cinque strati, poi sette anni fa è scesa a finire l'ultimo.
- **Dolfo**, campanaro del terzo strato: è risalito troppe volte e non ricorda il proprio nome. Glielo dice la sua campana.
- **Nives e Tullio**: una spedizione che da quattordici anni gira in tondo, felice perché non ricorda.
- **Il Guardiano**: la bestia sospesa sul vuoto. Sembra una minaccia, ma raccoglie i ricordi caduti e li tiene al caldo.

## I capitoli
| | Strato | Cosa succede | Cosa si impara a fare |
|---|---|---|---|
| 1 | L'Orlo (40 m) | Prologo. Bricco si scalda con sei semi e ricorda una ninna nanna che non dovrebbe conoscere | Muoversi, saltare, raccogliere |
| 2 | Bosco d'ambra (1.240 m) | Gli alberi crescono verso il basso. Primo scontro, con un predatore che ruba le voci: ha quella di Bricco | Piccone, schivata, luce di Bricco |
| 3 | Pozzo delle campane (2.600 m) | Dolfo mette alla prova Mirta. Per salvare Bricco lei risale di uno strato e dimentica la voce della nonna | Corde, scelta: risalire o no |
| 4 | Le scale vuote (3.900 m) | Una spedizione intera vive qui, felice, senza sapere chi è | Enigmi con la mappa |
| 5 | Mare di luci (5.600 m) | Il Guardiano li insegue. Mirta capisce che protegge i ricordi e smette di combatterlo | Scontro che si vince senza colpire |
| 6 | Il foglio bianco | Ersilia racconta la verità su Bricco. Se smette di disegnare, il fondo si cancella | Scelta finale |

## I finali
1. **Restare**: Mirta prende la matita e Bricco resta con lei. Ersilia risale senza ricordi ma viva.
2. **Risalire insieme**: stavolta il conto lo paga Bricco. Arriva in cima senza sapere chi è, e Mirta glielo racconta.
3. **Finire il disegno** (servono 30 semi): il Guardiano restituisce tutto, anche il fratello, e il Debito finisce.

## Com'è nel gioco

Il testo recitato è in `js/storia.js`: è l'unica fonte, da lì nascono sia i dialoghi sia le voci.

| Strato | Cosa si fa |
|---|---|
| L'Orlo | Raccogliere i sei semi sulla terrazza |
| Bosco d'ambra | Tre scontri con gli Echi, che chiamano Mirta con la voce di Bricco |
| Pozzo delle campane | Ripetere la sequenza di Dolfo, saltando sulle lastre sospese. Poi la scelta: risalire e perdere la voce della nonna, o dare 5 semi |
| Le scale vuote | Orientare quattro pietre come nella mappa. I semi sono in cima alle scale |
| Mare di luci | Schivare e riportare quattro ricordi al Guardiano. Colpirlo non serve |
| Il foglio bianco | Trovare Ersilia e scegliere il finale |

- Tra uno strato e l'altro c'è una caduta libera con cinque semi.
- Semi in tutto: 73. Il finale "Finisci il foglio" ne chiede 30.

## Oltre i ponti

Ogni strato ha altre terre raggiungibili con ponti di corda (tre, due nel foglio bianco). Lì si trovano semi sparsi, una luce da rincorrere, un nido di Echi e i belvedere.

| Strato | La meraviglia sospesa nel vuoto |
|---|---|
| L'Orlo | Un arco di roccia con la cascata e l'arcobaleno |
| Bosco d'ambra | Il più vecchio degli alberi rovesciati, con le foglie che cadono in su |
| Pozzo delle campane | Una campana grande come una piazza |
| Le scale vuote | Una scala a spirale che sale e non arriva |
| Mare di luci | Una balena di luce che gira piano nel vuoto |
| Il foglio bianco | Il mare disegnato a matita, con le barchette di carta |

- **Affacciati**: da fermi sull'orlo, la vista esce nel vuoto e scende per tutto l'abisso. Trascinando si guarda dove si vuole. Le 11 vedute dei belvedere danno un seme ciascuna.

## Da Ersilia non finisce mai per forza

- **Cerca altri ricordi**: Ersilia aspetta. Si sceglie lo strato e Bricco indica i semi che mancano; dall'argano si torna da lei.
- **Offri le reliquie**: ognuna vale tre semi, se bastano a coprire quelli che mancano.
- Dopo un finale, e dalla mappa, ogni strato si può esplorare liberamente o rivivere da capo.
- Se si perde il ricordo della voce, Ersilia all'inizio è muta e senza nome. Poi Bricco canta la ninna nanna che ha custodito, e la voce torna.
- Lungo la strada, una volta per capitolo, Mirta e Bricco parlano fra loro senza fermare il gioco (scene `v1`-`v4`).
- Voci: motore Qwen3-TTS (licenza Apache 2.0). Le voci sono inventate, non copiate da persone reali: `strumenti/voci.py` prima le crea da una descrizione, poi fa recitare a ognuna le sue battute più volte e tiene la presa migliore.
- Le persone sono costruite dal codice in `js/pupazzi.js`, in stile anime: circa tre teste d'altezza per Mirta e Bricco, cinque per gli adulti, occhi e bocca disegnati che cambiano espressione. In `TIPI` ci sono misure, colori e vestiti di ognuno. Nessun modello da scaricare.
- La corsa di Mirta e Bricco è disegnata a mano in `js/moto.js` (`corpoCorsa`, `gambeCorsa`): i movimenti registrati da adulti stavano male su corpi con la testa grande.
- I movimenti di camminata, corsa, salto, capriola, attesa e conversazione sono riprese di persone vere, dalla raccolta della Carnegie Mellon University (mocap.cs.cmu.edu, creata con fondi NSF EIA-0196217), libera anche per usi derivati. `strumenti/movimenti.py` le adatta ai nostri corpi e scrive `js/riprese.js`. `js/moto.js` le mescola e calcola il resto: colpi, guardia, vela, piedi sul terreno. Soffi, isole, reliquie e cristalli sono in `js/scoperte.js`.
- L'app Android si costruisce con `android/costruisci.sh`: il gioco sta tutto dentro l'APK e funziona senza internet. La chiave di firma non è nel repository, che è pubblico: serve sempre la stessa per aggiornare l'app senza disinstallarla.
