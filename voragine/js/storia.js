/* Sceneggiatura. Ogni battuta: [chi, testo]. L'audio sta in voci/<scena>_<numero>.mp3 (vedi strumenti/voci.py) */
const NOMI={M:'Mirta',B:'Bricco',D:'Il campanaro',O:'Dolfo',E:'Ersilia',N:'La donna che sorride',V:'Nives',T:'Tullio',G:'Il Guardiano',X:'Una voce nel bosco'};
const SCENE={
c1_inizio:[['M',"Eccola. La Voragine. Nonna Ersilia l'ha disegnata tutta. Tutta, tranne l'ultimo foglio."],['B',"E sette anni fa è scesa a finirlo. Senza dirti niente."],['M',"Mi ha lasciato te. E questo disegno: lei sull'orlo, che tiene per mano due bambini."],['B',"Una sei tu. E l'altro?"],['M',"Non lo so. Io sono sempre stata sola."],['B',"Mirta... scendere è gratis. È risalire che costa. Ogni strato si tiene un ricordo."],['M',"Allora scrivo tutto. Se dimentico qualcosa, me lo rileggi tu."],['B',"Prima però mi servono sei semi di luce, o mi spengo. E non guardare in su. Quello là non ci ha mai tolto gli occhi di dosso."]],
c1_fine:[['B',"Oh, che caldo! Aspetta... mi è tornata una cosa. Una canzone. Dormi, dormi, che il fondo è lontano..."],['M',"Dove l'hai sentita?"],['B',"Non lo so. Perché?"],['M',"Perché me la cantava la nonna. Solo a me."],['B',"Allora andiamo a chiederglielo. L'argano è laggiù, sull'orlo."]],
v1:[['B',"Sai che di notte parli nel sonno? Conti fino a due."],['M',"Solo fino a due?"],['B',"Sì. E poi piangi."]],
d1:[['B',"Stiamo cadendo!"],['M',"Stiamo scendendo. È diverso!"]],
c2_inizio:[['M',"Gli alberi crescono a testa in giù."],['B',"Magari sono gli unici dritti."],['M',"Qui la nonna ha calcato forte la matita. Senti: nel bosco non rispondere a chi ti chiama. Nemmeno se è lui."],['B',"Lui chi?"],['M',"Non lo dice."]],
c2_eco:[['X',"Mirta? Mirta, aspettami! Non correre!"],['B',"Hai sentito? Sembrava..."],['M',"Sembrava la tua voce, Bricco."],['B',"Io non ho aperto bocca."],['M',"È un'eco. Ruba le voci di chi è passato di qui. Stammi dietro!"]],
c2_fine:[['B',"Ripeteva una cosa sola. Mirta, aspettami."],['M',"Io qui non ci sono mai stata."],['B',"Il bosco dice di sì."],['M',"Senti? Campane. Vengono da sotto."]],
v2:[['B',"E se fossi io, quello che dimentica le cose?"],['M',"Tu ricordi a memoria tutte le mie liste."],['B',"Sì. Ma non ricordo di essere nato."]],
d2:[['B',"Quanto manca?"],['M',"La nonna ha scritto: parecchio. Sottolineato."]],
c3_inizio:[['D',"Piano, piccola. Quaggiù ogni passo suona."],['M',"Cerco una donna. Ersilia, la cartografa."],['D',"Ersilia... Una notte salì di corsa, con una bambina in braccio. Gridava un nome. E a ogni gradino lo gridava più piano."],['M',"Che nome?"],['D',"Io ho dimenticato persino il mio. Ma le campane ricordano tutto. Ascoltale, e ripeti. Forse ce lo dicono loro."]],
c3_giusto:[['O',"La grande! La senti? Dolfo, Dolfo... Sono io! Mi chiamo Dolfo!"],['M',"Piacere, Dolfo. E la bambina? Come si chiamava?"],['O',"Aveva gli occhi tuoi."],['B',"Mirta... ho freddo. Non vedo più bene."],['O',"Il Pozzo spegne i fuochi piccoli. Nel bosco c'è resina che lo riaccende. Ma dovresti risalire. E risalire, lo sai, costa."]],
c3_risali:[['B',"Sono acceso! Mirta? Perché piangi?"],['M',"La voce della nonna. So che cantava. Lo so, l'ho scritto. Ma non la sento più."],['B',"Dormi, dormi, che il fondo è lontano... Ecco. Adesso la tengo io per te."]],
c3_resta:[['M',"Prendili. Tutti quelli che ti servono."],['B',"Ma sono ricordi di qualcuno."],['M',"Anche tu sei qualcuno."]],
v3:[['M',"Una bambina in braccio. Con i miei occhi."],['B',"Forse eri tu."],['M',"Allora perché la nonna gridava un altro nome?"]],
d3:[['M',"Bricco, parlami. Così so che ci sei."],['B',"Ci sono! Sono quello che urla!"]],
c4_inizio:[['N',"Benvenuti! Qui stiamo tutti bene. Voi chi siete? No, no. Non importa."],['M',"E voi, chi siete?"],['T',"Una spedizione. Credo. C'è scritto sulla porta."],['B',"Sorridono tutti allo stesso modo. Mirta, andiamo via."],['M',"Aspetta. Quelle pietre hanno i segni della mappa. Se le giro come nel disegno, forse ricordano."]],
c4_fine:[['V',"Nives. Io sono Nives! Avevo una sorella, a Cornice. Le avevo detto: torno per cena."],['T',"Quattordici anni. Abbiamo camminato in tondo per quattordici anni."],['M',"Mi dispiace. Vuole che le giri di nuovo? Che torni tutto come prima?"],['V',"No. Fa male. Ma è mio."],['T',"Ragazza, guarda il registro. Ersilia, sette anni fa. Scesi in tre. Risaliti in due."],['M',"In tre?"]],
v4:[['B',"Scesi in tre. La nonna, tu... e un altro."],['M',"Me lo ricorderei, Bricco."],['B',"È proprio questo che mi fa paura."]],
d4:[['M',"Vedo delle luci."],['B',"Sono occhi?"],['M',"Spero di no."]],
c5_inizio:[['G',"Ridammelo."],['B',"Il Guardiano! Ci ha seguiti fin qui!"],['M',"Che cosa? Che cosa ti ho preso?"],['G',"Quello che brucia."],['M',"Bricco, dietro di me. Non ti tocca nessuno."]],
c5_colpo:[['G',"Perché?"],['B',"Mirta, ferma. Non sta attaccando. Sta tremando."]],
c5_meta:[['M',"Non li mangia, i ricordi. Li raccoglie quando cadono, e li tiene al caldo. Come fai tu."],['B',"Allora portiamogli gli altri. E poi... poi gli chiedo di me."]],
c5_fine:[['G',"Novemila voci. Le ho tenute tutte. Me ne manca una."],['B',"La mia, vero?"],['G',"Una donna me la chiese in ginocchio. Era fredda, piccola. Lei le fece un corpo di rame, perché non si spegnesse."],['B',"Mirta. Io non sono uno che ha perso i ricordi. Io sono un ricordo."],['M',"Di chi? Bricco, di chi?"],['G',"Lei è laggiù. Disegna ancora. Chiedilo a lei."]],
d5:[['B',"Se scopri di chi sono... mi vuoi bene lo stesso?"],['M',"Dammi la mano, scemo."]],
c6_inizio:[['E',"Attenta a dove metti i piedi. Lì non ho ancora finito il pavimento."],['M',"Nonna!"],['E',"Come sei cresciuta. E hai portato lui fin qui. Tutti e due. Insieme."],['M',"Chi è Bricco, nonna? Chi è il bambino del disegno?"]],
c6_senza:[['M',"Quella voce. Dovrei conoscerla. Perché non la conosco?"]],
c6_canto:[['B',"Mirta, ascolta me. Dormi, dormi, che il fondo è lontano... Te l'avevo detto che la tenevo io."],['M',"È lei. È la sua voce!"]],
c6_verita:[['E',"Avevi sei anni. Eravate in due, sempre in due. Una mattina siete scesi a vedere il fondo, per farmi una sorpresa."],['E',"Vi ho cercati per nove giorni. Ho trovato te, che dormivi. Lui era andato a cercare aiuto. Più giù."],['E',"Ti ho portata su in braccio. A ogni strato lo chiamavi più piano. E sull'orlo mi hai chiesto: nonna, perché piangi?"],['M',"No. No, io me lo ricorderei. Un fratello me lo ricorderei!"],['E',"L'hai pagato tu, il conto. Tutto. Era il più bello che avevi."],['E',"Sono tornata a cercarlo. C'era rimasto solo questo: il ricordo che avevi di lui. Gli ho fatto un corpo, e una stufa, perché stesse al caldo. E l'ho mandato da te."],['B',"E come si chiamava?"],['E',"Lo chiamavi Bricco. Perché aveva sempre le mani calde."],['M',"Sei tu. Sei sempre stato tu."],['E',"Adesso ascoltatemi. Se smetto di disegnare, il fondo si cancella, e con lui tutto quello che c'è sopra. Qualcuno deve finire questo foglio."]],
fine_a:[['M',"Dammi la matita, nonna. Adesso tocca a me."],['E',"Di sopra non saprò più chi sei."],['M',"Te lo scrivo sul retro. Come hai fatto tu."],['B',"Io resto con lei. L'ultima volta sono andato a cercare aiuto. Stavolta non mi muovo."]],
fine_b:[['B',"L'altra volta hai pagato tu. Stavolta vi porto su io."],['M',"Bricco, no. Non saprai più niente. Non saprai più chi sono!"],['B',"Allora me lo racconti. Dall'inizio. Mi piacciono, gli inizi."],['B',"Buongiorno. Che bella luce. Tu chi sei?"],['M',"Sono tua sorella."]],
fine_c:[['G',"Vi rendo tutto. Tutte le voci. Adesso posso chiudere la bocca."],['M',"Bricco... avevi una coperta gialla. E avevi paura dei tuoni. E mi facevi contare fino a due, per saltare insieme!"],['B',"Uno..."],['M',"Due!"],['E',"Guardate. Il foglio finisce qui. E sotto, sotto c'è il cielo."],['B',"Come lo chiamiamo, questo posto?"],['M',"Casa."]],
/* vedute: ci si affaccia e il mondo si apre */
w1a:[['M',"Da qui si vedono tutti gli strati. Uno dentro l'altro, come scatole."],['B',"E noi andiamo nella più piccola?"],['M',"Nella più grande. È solo lontana."]],
w1b:[['B',"Quelle lucine sono Cornice?"],['M',"Sì. La terza finestra è la mia. Ho lasciato la lampada accesa."]],
w2a:[['M',"Quello è l'albero più vecchio del bosco. Le sue radici toccano il cielo."],['B',"Allora il cielo è la sua terra."]],
w2b:[['B',"Se cade una foglia da qui, dove va?"],['M',"In su. Guarda bene."]],
w3a:[['B',"Quella campana è grande come una piazza."],['M',"La nonna ha scritto: suona una volta sola, quando qualcuno torna a casa."]],
w3b:[['M',"Senti che silenzio."],['B',"Non è silenzio. È quello che c'è prima del suono."]],
w4a:[['B',"Chi le ha costruite, tutte quelle scale?"],['M',"Gente che voleva risalire senza pagare."]],
w4b:[['M',"Se chiudo gli occhi, mi sembra di esserci già stata."],['B',"Allora tienili aperti."]],
w5a:[['B',"Mirta, guarda. Sta nuotando nell'aria."],['M',"Piano. Non svegliamola."]],
w5b:[['M',"Questo lo disegno due volte. Una per la mappa, e una per me."]],
w6a:[['B',"Qui la nonna ha disegnato il mare."],['M',"Lei il mare non l'ha mai visto."]],
/* quando i semi non bastano: la storia non si ferma */
c6_manca:[['E',"Non c'è fretta. La matita la tengo ferma io. Andate a cercare gli altri ricordi, e poi tornate qui."],['M',"Torniamo presto, nonna. Promesso."]],
c6_torna:[['E',"Eccovi. Il foglio vi ha aspettato."]],
c6_dono:[['M',"Queste cose le abbiamo trovate insieme. Bastano?"],['E',"Ricordano più di quanto sembri. Sì, tesoro. Bastano."]],
gridi:[['M',"Prendi questo!"],['M',"Via di qui!"],['M',"Ahia!"],['M',"Vai!"],['B',"Attenta, Mirta!"],['B',"Guarda, un seme!"],['X',"Mirta, aspettami!"],['M',"Forza, andiamo!"]]
};
const CAPITOLI=[
 {nome:"L'Orlo",m:40},{nome:"Bosco d'ambra",m:1240},{nome:'Pozzo delle campane',m:2600},{nome:'Le scale vuote',m:3900},{nome:'Mare di luci',m:5600},{nome:'Il foglio bianco',m:7000}];
const FINALI={a:['La matita','Ersilia risale a Cornice senza sapere chi è, con un foglio in tasca. Ogni primavera, dal fondo, arriva una mappa nuova. In un angolo ci sono sempre due bambini.'],
 b:['Dall\'inizio','Il fondo si cancella piano, con gentilezza. A Cornice un bambino di rame ascolta ogni sera la stessa storia, e ogni sera chiede come va a finire. Mirta non salta mai una parola.'],
 c:['Fino a due','Il Guardiano chiude la bocca per la prima volta. Le novemila voci risalgono tutte insieme, e a Cornice qualcuno, all\'improvviso, ricorda un nome.']};
if(typeof module!='undefined')module.exports={SCENE};
