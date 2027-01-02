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

## I quaderni perduti di Ersilia

Quaranta spedizioni in luoghi nuovi, accanto alla storia. Ogni quaderno si apre quando lo strato corrispondente è finito. Una spedizione ha cinque prove, poi una pagina di diario letta da Ersilia. Il gioco ricorda a che prova si è arrivati.

| Prova | Cosa si fa |
|---|---|
| Ricordi sparsi | raccogliere luci sparse su tutte le terre |
| La luce che scappa | rincorrere una luce da una terra all'altra prima che si spenga |
| Il fuoco che cammina | portare il fuoco di lanterna in lanterna prima che muoia; ogni lanterna accesa diventa una nuova fonte |
| Il branco | ondate di Echi, anche rosa (veloci) e azzurri (sputano inchiostro: si schiva o si respinge col piccone) |
| Le campane del foglio | ripetere a memoria una sequenza che si allunga |
| Le pietre legate | girare le pietre verso il vuoto; ognuna gira anche la vicina |
| Chi si è perso | trovare chi si è perso, poi le sue tre cose, poi tornare |
| Acqua e fuoco | Bricco dice freddo o caldo finché si trova dove scavare |
| La vecchia torre | salire la scala a chiocciola di una torre di pietra, saltando dove è crollata |
| Pioggia di piume | restare in un cerchio di luce mentre piovono penne |
| Il capobranco | un Eco enorme che chiama aiuto due volte |

- **Inchiostro**: tre gocce nascoste in ogni foglio, più quelle date dalle prove. Al Banco di Ersilia diventano lanterne, colpi più forti, vela, schivata e fuoco più lungo.
- Le prove diventano più difficili foglio dopo foglio. L'ottavo foglio di ogni quaderno finisce con il capobranco.

### Quaderno delle corde

1. **Due mulini** (ricordi sparsi, acqua e fuoco, il fuoco che cammina, la luce che scappa, il branco). «Primo giorno. Berta dice che una corda è una promessa lunga. Io ho riso. Poi mi sono calata, e non ho riso più.»
2. **La terrazza storta** (le campane del foglio, il branco, chi si è perso, la vecchia torre, ricordi sparsi). «Berta annoda con tre dita, perché le altre due le ha lasciate a un argano. Dice che così sbaglia meno.»
3. **Orlo di sera** (le pietre legate, il fuoco che cammina, acqua e fuoco, la luce che scappa, il branco). «Oggi ho disegnato il primo mulino. Berta l'ha guardato e ha detto: manca il vento. Aveva ragione. L'ho aggiunto.»
4. **Vento contrario** (pioggia di piume, ricordi sparsi, la vecchia torre, le campane del foglio, chi si è perso). «Abbiamo litigato. Io volevo scendere ancora, lei no. Quando Berta tace, la corda smette di tremare.»
5. **Il ponte di Berta** (il fuoco che cammina, il branco, le pietre legate, la luce che scappa, ricordi sparsi). «Berta intreccia un suo capello in ogni corda. Così, dice, se cadi ti tengo anche quando dormo.»
6. **Le tre dita** (acqua e fuoco, chi si è perso, pioggia di piume, la vecchia torre, il branco). «Le ho chiesto perché non scende mai. Mi ha risposto: qualcuno deve essere lì, quando tiri due volte.»
7. **Corda spezzata** (le campane del foglio, la luce che scappa, il fuoco che cammina, le pietre legate, il branco). «Oggi la corda si è spezzata. Io no. Berta mi ha trovata prima del buio, e non ha detto: te l'avevo detto.»
8. **L'ultimo nodo** (ricordi sparsi, la vecchia torre, pioggia di piume, acqua e fuoco, il capobranco). «Berta è vecchia, adesso. Mi ha dato l'ultima corda e mi ha detto: questa non serve per scendere. Serve per tornare.»

### Quaderno delle foglie

1. **La prima resina** (il branco, acqua e fuoco, il fuoco che cammina, la luce che scappa, la vecchia torre). «Nel bosco ho incontrato Anselmo. Raccoglie la resina e parla da solo. Solo che, ogni tanto, il bosco gli risponde.»
2. **Radici in cielo** (chi si è perso, le pietre legate, ricordi sparsi, pioggia di piume, il branco). «Anselmo aveva una moglie, Irma. Cantava mentre lavorava. Un'eco le ha rubato la voce, una mattina di nebbia.»
3. **La voce di Irma** (la vecchia torre, le campane del foglio, acqua e fuoco, il branco, il fuoco che cammina). «Gli altri li cacciano, gli Echi. Anselmo no. Dice: quello là ha ancora la voce di Irma. Non lo tocca nessuno.»
4. **Pane caldo** (la luce che scappa, ricordi sparsi, le pietre legate, chi si è perso, pioggia di piume). «Gli porta da mangiare ogni sera. L'Eco canta, e lui piange. Non so chi dei due abbia più fame.»
5. **Il bosco che risponde** (acqua e fuoco, il branco, la vecchia torre, il fuoco che cammina, le campane del foglio). «Gli ho chiesto se non fa male. Ha detto: fa male come il pane caldo. Lo tieni in mano lo stesso.»
6. **Foglie in su** (pioggia di piume, la luce che scappa, il branco, ricordi sparsi, le pietre legate). «Stanotte l'Eco ha detto una cosa che Irma non aveva mai detto. Ha detto: Anselmo, vai a casa.»
7. **La valigia** (il fuoco che cammina, chi si è perso, la vecchia torre, acqua e fuoco, il branco). «Anselmo non ci crede. Dice che gli Echi ripetono e basta. Però ha fatto la valigia.»
8. **L'ultimo albero** (le pietre legate, ricordi sparsi, pioggia di piume, le campane del foglio, il capobranco). «È partito all'alba. L'Eco lo ha seguito fino all'ultimo albero, in silenzio. Poi ha cantato. Una volta sola, e piano.»

### Quaderno dei suoni

1. **Mani sul bronzo** (le campane del foglio, la vecchia torre, ricordi sparsi, il branco, acqua e fuoco). «Ho conosciuto Lucilla, che fonde le campane. È sorda dalla nascita. Appoggia la mano sul bronzo, e sorride.»
2. **Il difetto** (la luce che scappa, il fuoco che cammina, le pietre legate, pioggia di piume, chi si è perso). «Dice che ogni campana ha un difetto, e che il difetto è il suo nome. Senza, sarebbe solo una pentola.»
3. **Tre giorni di ascolto** (il branco, la vecchia torre, le campane del foglio, acqua e fuoco, ricordi sparsi). «Mi ha insegnato ad ascoltare con la pancia. Ci ho messo tre giorni. Il quarto, ho sentito arrivare la pioggia.»
4. **Carbone** (il fuoco che cammina, la luce che scappa, chi si è perso, il branco, le pietre legate). «C'è un ragazzo che le porta il carbone. Si chiama Dolfo. Lui parla sempre, lei non sente mai. Vanno d'accordissimo.»
5. **La piazza vuota** (ricordi sparsi, pioggia di piume, la vecchia torre, le campane del foglio, il branco). «Lucilla vuole fondere una campana per chi non torna. Grande come una piazza. Le ho chiesto dove la metterà. Ha guardato il vuoto.»
6. **Cucchiai e medaglie** (le pietre legate, acqua e fuoco, il fuoco che cammina, il branco, la luce che scappa). «In cento hanno portato il bronzo: chiavi, cucchiai, medaglie. Una bambina ha portato un campanellino. Lucilla l'ha messo per ultimo.»
7. **Nessuno respira** (la vecchia torre, ricordi sparsi, pioggia di piume, chi si è perso, le campane del foglio). «Stanotte l'hanno appesa. Nessuno respirava. Lucilla ha messo la mano sul bronzo e ha detto: aspetta. Aspetta.»
8. **La campana che aspetta** (il fuoco che cammina, il branco, la vecchia torre, le pietre legate, il capobranco). «Non ha ancora suonato. Lucilla dice che va bene così. Una campana che aspetta è una porta lasciata aperta.»

### Quaderno dei passi

1. **Il primo gradino** (la vecchia torre, le pietre legate, il branco, ricordi sparsi, il fuoco che cammina). «Ottavio costruisce scale. Vuole risalire senza pagare: gradini così bassi che la voragine non se ne accorga.»
2. **Trecento** (acqua e fuoco, la luce che scappa, le campane del foglio, pioggia di piume, il branco). «Ha fatto i conti su un muro intero. Servono un milione di gradini. Ne ha posati trecento. È di ottimo umore.»
3. **La parola forchetta** (chi si è perso, la vecchia torre, il fuoco che cammina, le pietre legate, ricordi sparsi). «Ogni sera sale, e ogni sera dimentica una cosa piccola. Ieri il sale. Oggi la parola forchetta.»
4. **Chi impara a camminare** (pioggia di piume, il branco, la vecchia torre, la luce che scappa, acqua e fuoco). «Gli ho detto di smettere. Mi ha risposto: a casa c'è mio figlio che impara a camminare. Un gradino lo devo fare anch'io.»
5. **Costruire in tanti** (ricordi sparsi, le campane del foglio, il branco, le pietre legate, chi si è perso). «Altri si sono messi a costruire con lui. Nessuno chiede più dove porta la scala. Ci si vuole bene, e si sale.»
6. **Scherzavo** (il fuoco che cammina, la vecchia torre, pioggia di piume, acqua e fuoco, le campane del foglio). «Oggi Ottavio mi ha chiesto chi sono. Poi ha riso, e ha detto: scherzavo. Non scherzava.»
7. **Lo stesso nome** (la luce che scappa, il branco, la vecchia torre, chi si è perso, le pietre legate). «Ha inciso un nome su ogni gradino, sempre lo stesso. Dice che non sa di chi è, ma che gli viene bene.»
8. **La mano che saluta** (acqua e fuoco, ricordi sparsi, il fuoco che cammina, la vecchia torre, il capobranco). «La scala non arriva da nessuna parte. Però, se la guardi dal fondo, sembra una mano che saluta.»

### Quaderno delle luci

1. **Il faro** (pioggia di piume, il fuoco che cammina, ricordi sparsi, la vecchia torre, acqua e fuoco). «Quaggiù c'è un faro, e nel faro c'è Nora. Accende la luce per barche che non esistono. Ancora, dice lei.»
2. **Novemila** (il branco, chi si è perso, le campane del foglio, le pietre legate, la luce che scappa). «Nora conta le luci del mare, ogni notte. Dice che sono novemila, e che ogni tanto ne arriva una nuova.»
3. **Quello che cade** (la vecchia torre, pioggia di piume, acqua e fuoco, il branco, il fuoco che cammina). «Le ho chiesto che cosa sono. Mi ha detto: quello che la gente lascia cadere quando risale. Qualcuno le raccoglie. Non io.»
4. **Un respiro nel buio** (ricordi sparsi, le pietre legate, chi si è perso, la vecchia torre, pioggia di piume). «Chi, allora? Nora ha spento il faro. Nel buio, qualcosa di grande ha respirato, molto piano.»
5. **Troppo grande** (le campane del foglio, il fuoco che cammina, il branco, la luce che scappa, acqua e fuoco). «Non ne ho avuto paura. Ne ho avuto pena. È così grande, e nessuno gli ha mai detto grazie.»
6. **La ninna nanna** (la vecchia torre, chi si è perso, pioggia di piume, ricordi sparsi, le pietre legate). «La balena è arrivata stasera. Nora dice che è una ninna nanna, cantata da così tante persone che ha imparato a nuotare.»
7. **Una notte al faro** (le pietre legate, il branco, acqua e fuoco, la vecchia torre, il fuoco che cammina). «Nora mi ha chiesto di tenere acceso il faro, per una notte. Adesso lo so, perché lo fa. Per non essere l'unica a guardare.»
8. **Più giù** (pioggia di piume, ricordi sparsi, le campane del foglio, la vecchia torre, il capobranco). «Vado più giù. Lascio qui i miei quaderni. Se li trovi tu, vuol dire che sei scesa a cercarmi. E allora, tesoro, sono già meno sola.»

## Il rifugio (costruire, da soli o con gli amici)
Fuori dalla storia: una terrazza libera con quattro terre attorno (bosco, cava, pozze d'argilla, giardino di cristallo).
- **Raccogliere**: il piccone su alberi, sassi, cespugli, argilla, rame e cristalli. Ricrescono dopo due minuti.
- **Costruire**: solo oggetti già fatti (`js/blocchi.js`), divisi in Ripari, Arredo, Luci e Fuori. Muri, mattoni e pezzi sciolti non si costruiscono più; quelli già messi restano e, tolti, tornano materiale.
- **Ripari**: tenda, capanna, casa. Uno sceglie quale e dove: nasce un cantiere trasparente. Il materiale lo porta chiunque, e il riparo diventa vero quando c'è tutto.
- **Zaino**: quello che si toglie, proprio o di un amico, va nello zaino di chi lo toglie e si rimette gratis.
- **Mappa** (`js/mappa.js`): terreno, amici, oggetti, cantieri, materiali. Si ingrandisce e si trascina.
- **Oggetti che servono**: porta, baule, letto (si riparte da lì), cartello, campana, lanterna. Il giorno dura quindici minuti.
- **Amici**: stanza con codice di sei caratteri, fino a otto persone, otto personaggi. Chat per tutta la stanza o per una persona sola (`js/chat.js`): i messaggi privati stanno nella cassetta di chi li riceve e si cancellano appena arrivano.
- **Stanza di casa**: `STANZA=ABC234 android/costruisci.sh ...` la mette nell'APK e chi lo installa entra senza codice. Non va scritta nel repository, che è pubblico.
- **Voci**: spente di base, si accendono dal menu.
- **Rete**: `js/rete.js` su Firebase Realtime Database con accesso anonimo; indirizzo in `js/rete-dati.js`, regole da incollare in `rete/regole.json`. Da soli si salva sul telefono.

## Anno zero e i cinquanta anelli (versione 3.2)
- **Inizio.** Dieci domande concrete: ogni risposta vale per un mestiere solo, il risultato cita le risposte date e l'ultima parola spetta a chi gioca. Si decide il mestiere (Costruttore, Mago, Domatore, Medico del Seicento, Medico del Duemila, Meccanico, Acrobata, Cartografo). Poi parte il filmato personale: nome, volto, mestiere e risposte cambiano scene e frasi. È recitato in 3D dal personaggio di chi gioca (`regia.js`), non più fatto di immagini. Finisce sull'orlo, con l'urlo del buco.
- **L'Orlo.** Il prato intorno alla voragine (nel codice si chiama ancora isola). Tasche vuote. Quattro passi: riparo, materiale, fuoco, argano. Solo allora si scende.
- **Anelli.** Cinquanta, a dieci regni. In ognuno: una raccolta, una prova diversa, una terza prova che cambia (un riparo nuovo, una vecchia casa da aggiustare, le provviste, oppure un agguato all'argano), l'argano da costruire. Poi ci si cala col sediolino. Con l'animaletto dell'anello si parla quando si vuole: dopo la prima volta ha frasi nuove (`PAROLE`). Ogni dieci anelli un guardiano più forte, nove villaggi con mercato e anziano, un libro di magia, una bestia volante da domare.
- **La notte.** Ogni anello ha il suo giorno di quindici minuti, uguale per chi è lì (`notte.js`, chiave `zw…`). Si arriva all'alba. Di notte escono mostri, più grossi e più numerosi a ogni anello. Per costruire l'argano bisogna aver passato una notte al riparo: la tenda regge fino all'anello 10, la capanna fino al 25, la casa fino al 50; con un Costruttore nell'anello reggono molto più in basso, e lui paga metà materiale. Si fa mattina quando dormono tutti.
- **L'argano e il sediolino.** Non si scende più volando (`argano.js`). Accanto a ogni argano pronto aspetta una sedia di legno appesa a una fune: ci si siede, il braccio la porta sul vuoto, la fune si srotola cigolando e si arriva seduti nell'anello sotto. Si risale allo stesso modo. Gli amici vedono chi scende.
- **La pioggia.** In ogni giorno di quindici minuti cade una volta, mai per più di un terzo del tempo (in media un quarto), insieme per tutti (`pioggia.js`). Negli anelli secchi dura uno o due minuti, nel regno del ghiaccio è neve.
- **Scendere e risalire.** L'argano sull'orlo ha cavalletto, traversa, carrucole e manovelle che girano. Per risalire c'è una stazione: palco di assi, sediolino, rullo e un contrappeso di pietre che scende mentre chi è seduto sale. Ci si arriva anche dall'alto. Davanti all'argano, alla stazione e sui ponti non si costruisce; quello che c'era già si può togliere prima di partire e torna nello zaino.
- **Da dove escono le voci.** Android 13 e successivi: canale della chiamata, tenuto sull'altoparlante o sulle cuffie finché dura la voce. Android 12 e precedenti: insieme ai suoni del gioco. Si cambia da Menu, Voce, "Non senti gli amici?", che dice anche se la voce arriva al telefono.
- **Ogni gesto ha il suo attrezzo (`gesti.js`).** Canna con lenza e galleggiante per pescare, accetta per gli alberi, falcetto per i cespugli, pala per l'argilla, piccone per pietra, metalli e mostri, martello per costruire, tazza, secchio, mestolo, sacchetto dei semi. Chi aspetta la mattina si corica sulla stuoia. Gli amici vedono gli stessi gesti.
- **Paesaggi.** Ogni anello ha il suo (`paesaggi.js`), e due vicini non si somigliano mai: radura, bosco fitto, prateria, pietraia, macchia, terra spoglia. Cambiano alberi, sassi, cespugli, erba e colore della terra; nei regni aridi c'è solo legna secca, nel ghiaccio i pini. I fiumi scorrono in quindici anelli su cinquanta: 1, 2, 4, 6, 7, 8, 10, 12, 14, 21, 24, 32, 43, 46, 47. Altrove si beve la pioggia o si scava un pozzo. Ovunque restano almeno cinque alberi, cinque sassi e tre cespugli con le bacche. All'arrivo il gioco dice com'è il posto.
- **Cibo e acqua.** Calano solo negli anelli. Frutti e semi dai cespugli con le bacche, verdure dall'orto (un seme, un'acqua, cinque minuti), pesci dal ruscello, piatti caldi dal fuoco o dal camino di capanne e case. L'acqua piovana raccolta nel barile e quella del pozzo si bevono subito. **L'acqua di fiume no**: bevuta così dà mal di pancia (una lanterna in meno, mai l'ultima, niente corsa e più sete per due minuti e mezzo). Va bollita sul fuoco o passata nel filtro di ghiaia, sabbia e carbone; per la zuppa e per l'orto va bene com'è. Guariscono un piatto caldo, una notte di sonno o un Medico. A zero si perde una lanterna ogni mezzo minuto, mai l'ultima. Prima di scendere il gioco avvisa chi ha poche provviste.
- **Vecchie case.** Ogni cinque anelli dal 3 (3, 8, 13…): muri bassi, camino e pozzo già lì, più della metà del materiale già messo.
- **Gente di passaggio.** Agli anelli 3, 6, 9, 12, 17, 22, 27, 33, 38 e 44 (`TIZI`): avvisano di quello che viene dopo e lasciano qualcosa.
- **Mercati.** Il primo è all'anello 8, poi 10, 15 e così via fino al 45. Al 5 il banco è vuoto. Baratto o monete antiche. Tre armature (dagli anelli 8, 15 e 30) fermano uno, due o tre colpi al giorno.
- **Luccichii.** Non in tutti gli anelli e non tutti i giorni: monete antiche, rame, cristallo, ferro di stella, viveri.
- **Caratteristiche.** Forza, Agilità, Resistenza, Magia, Costruzione, Carisma, da 1 a 10. Crescono facendo. Il mestiere dà tre punti di vantaggio.
- **Oggetti da indossare.** Ventiquattro, tra cappelli, occhiali e mantelli, accanto ai resti o negli zaini abbandonati. Gli amici li vedono.
- **Aspetto.** Lo specchio (`aspetto.js`): 11 tagli, colori, occhi, pelle, segni, vestiti, casco o fascia. Sta tutto in un numero solo, l'undicesimo della posizione, e gli amici lo vedono.
- **Visi.** Testa costruita come nelle tavole da disegno anime: cranio tondo, fronte, incavo tra gli occhi, naso all'insù, labbra e mento (`LINEA` e `NASO` in `pupazzi.js`), occhi bassi e larghi.
- **Chi sei.** Nello specchio: femmina o maschio, altezza, grandezza e distanza degli occhi, colore delle labbra, bocca, naso, sopracciglia, statura, forma del viso. Sono in coda allo stesso numero (`VISO_A`). In rete viaggiano nel dodicesimo numero della posizione, a turno con gli animali: chi ha una versione vecchia vede il personaggio senza questi ritocchi.
- **Animali.** Dodici specie normali in quattro colori (`animali.js`), sull'Orlo e nei primi cinque anelli. Con 3 fibra fanno amicizia (il Domatore non ne ha bisogno). Ne seguono fino a tre, gli altri aspettano sull'Orlo; in tutto venti. Nome e compagnia dal Menu, Animali. A terra camminano sui passi di chi guida, ponti compresi; da fermi si accucciano; coi mostri vicini stanno dietro. In volo vola solo chi ha le ali o galleggia nell'aria, gli altri salgono in groppa.
- **Animali del profondo.** Dal sesto anello in giù ogni regno ne ha due tutti suoi (`strani.js`), e quelli normali diventano sempre più rari: due strani su sei al sesto, tutti dal quarantunesimo. Acque: gattopesce, assolotto lucente. Nuvole: pecora nuvola, coniglio aquilone. Sabbia: volpe clessidra, scarabeo del sole. Funghi: riccio fungaio, rospo lanterna. Ghiaccio: cervo di brina, pinguino cometa. Ferro: topo a molla, gufo orologio (segna l'ora vera dell'anello). Fuoco: salamandra di brace, pulcino di fenice. Ossa: cucciolo d'altri tempi, gatto di nebbia. Sogni: volpe dei sogni, balena tascabile. Ognuno mangia qualcosa di suo: fibra, argilla, legno, rame o cristallo.
- **La torre.** Negli anelli 4, 6, 15, 17, 28, 39 e 41 c'è una torre di pietra (`torre.js`), sempre nello stesso posto per tutti: scala a chiocciola con ringhiera, qualche gradino crollato da saltare, terrazza con i merli. In cima, Guarda accende una luce verde sul posto scelto. Camminando non si cade: si vola giù solo saltando.
- **Bussare.** Alle case dei villaggi si bussa (`incontri.js`): qualcuno apre, la prima volta regala qualcosa, di notte rimanda al riparo.
- **Bestie del cielo.** Da fermi, quando una passa sopra, Fischia la fa scendere accanto. Si accarezza, e con 5 fibra ci si sale. La vedono atterrare anche gli amici.
- **Vita.** Non c'è un numero massimo di cadute. Una lanterna ogni 45 secondi se cibo e acqua sono sopra la metà e non ci sono mostri. Toccando le lanterne si legge tutto.
- **Volo.** In sella si parte già in aria e si va ovunque, anche sul vuoto tra gli isolotti. La quota resta quella; Sali e Scendi la cambiano, e vicino al terreno la bestia si alza da sola. Alcune bestie libere girano tra gli isolotti per conto loro.
- **Corri.** Tasto che resta acceso (tasto R sul computer). Vale anche in volo.
- **Chiamate.** «Chiama un amico» è un messaggio della stanza con una forma fissa (`chiamate.js`). Chi gioca vede un avviso grande. A gioco chiuso arriva una notifica vera, dalla linea di Google del telefono: ogni telefono si iscrive con una chiave sua e lascia il suo campanello nella stanza (`d/`); chi chiama lo suona (`Campanello.java`, `Busta.java`). Finché una prova non è arrivata davvero, resta acceso anche il vecchio ascolto (`Ascolto.java`). In Opzioni, «Prova la notifica» dice quale passo non va. Se l'app viene chiusa con «Termina» dalle impostazioni, Android blocca ogni notifica finché non si riapre.
- **Un mondo solo.** Chi sta nella stessa stanza vede gli stessi animali, mostri, alberi, tesori e abitanti (`insieme.js`). Quello che si muove da solo segue l'orologio della stanza; i mostri li guida chi è nell'anello da più tempo e, se esce, continua un altro. Prove, argani e tesori valgono per tutti, anche senza squadra e per chi entra dopo.
- **Voce.** Il tasto Voce c'è solo in compagnia (`voce.js`): un tocco per entrare, un altro per il muto, si esce dal Menu. I telefoni si parlano direttamente; se la rete non lo permette la voce passa dalla stanza, con circa mezzo secondo di ritardo. Fuori dal gioco il microfono è spento.
- **Squadre.** Da 2 a 10 persone; il numero lo cambia chiunque nella squadra, in ogni momento. Il campo base chiede 30 legno, 20 pietra e 10 fibra a testa, ma conta il totale. L'argano lo costruisce uno solo e vale per tutta la stanza. Le prove finite da uno valgono per tutti. Si scende solo quando tutti sono arrivati nell'anello; chi manca da tre giorni non blocca gli altri.
- **File.** `mondi.js` testi, `discesa50.js` anelli, `abilita.js` caratteristiche, `vestiti.js` oggetti, `squadra.js` squadre, `annozero.js` filmato, Orlo e finali, `ritocchi.js` Milo, `paesaggi.js` boschi, pietraie e fiumi, `strani.js` gli animali del profondo, `argano.js` il sediolino e la stazione, `gesti.js` gli attrezzi in mano, `pioggia.js` pioggia e acqua, `notte.js` notte, viveri, orti, ruscelli, gente e mercato. Le squadre usano le chiavi `zy…`, i progressi di tutti `zx…`, l'Orlo è il luogo numero 60. Dalla 2.5 `rete/regole.json` ha rami nuovi (`v`, `w`, `f`, `q`, `d`): vanno incollati in Firebase. La 2.6 usa le stesse regole.

### Il finale (da non leggere prima di giocare)
Ogni cinque anelli finiti si accende una fiamma del Lume: nove fiamme aprono l'anello 50. In fondo il Divoratore non va ucciso ma capito: chiede che cosa hanno in comune quelli che ha chiamato. Ognuno, la sera prima, aveva lasciato una luce accesa per qualcuno che non era tornato. Ogni filmato iniziale contiene quella luce. Dopo la risposta ciascuno si sveglia a casa propria e, in un finale diverso per mestiere, quel qualcuno torna.
