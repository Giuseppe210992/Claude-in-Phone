/* Sceneggiatura. Ogni battuta: [chi, testo]. L'audio sta in voci/<scena>_<numero>.mp3 (vedi strumenti/voci.py) */
const NOMI={M:'Mirta',B:'Bricco',D:'Il campanaro',O:'Dolfo',E:'Ersilia',N:'La donna che sorride',V:'Nives',T:'Tullio',G:'Il Guardiano',X:'Mirta?'};
const SCENE={
c1_inizio:[['M',"Eccola. La Voragine. Nonna Ersilia l'ha disegnata tutta, tranne l'ultimo foglio."],['B',"Io quel foglio l'ho visto. Credo. Ero spento."],['M',"Sul retro c'è la sua calligrafia. Non risalire a prendermi. Vieni a finire il disegno."],['B',"Scendere è gratis. È risalire che costa: ogni strato si tiene un ricordo."],['M',"Allora segniamo tutto. Se dimentico qualcosa, me lo rileggi tu."],['B',"Mi servono sei semi di luce per scaldarmi. E non fissare il Guardiano. Lui sta già fissando noi."]],
c1_fine:[['B',"Caldo! Adesso ricordo una cosa. La nonna è scesa con me."],['M',"E tu sei risalito da solo?"],['B',"Sì. Per questo non so più il perché."],['M',"Andiamo a chiederglielo. L'argano è laggiù, sull'orlo."]],
d1:[['B',"Stiamo cadendo!"],['M',"Stiamo scendendo. È diverso!"]],
c2_inizio:[['M',"Gli alberi crescono a testa in giù."],['B',"Loro dicono lo stesso di noi."],['M',"La nonna ha scritto: nel bosco, non rispondere a chi ti chiama."]],
c2_eco:[['X',"Bricco? Dove sei? Aiutami!"],['B',"Mirta, hai parlato?"],['M',"No. Quella non sono io."],['X',"Non sono io. Non sono io."],['M',"È un'eco che morde. Stammi dietro!"]],
c2_fine:[['B',"Hai vinto. L'ho detto io, o l'hai detto tu?"],['M',"L'hai detto tu."],['B',"Meno male."],['M',"Senti? Campane. Vengono da sotto."]],
d2:[['B',"Quanto manca?"],['M',"La nonna ha scritto: parecchio."]],
c3_inizio:[['D',"Chi suona, scende. Chi sbaglia, aspetta. Io aspetto da... non me lo ricordo."],['M',"Lei ha conosciuto Ersilia, la cartografa?"],['D',"Sono risalito nove volte. Ogni volta ho lasciato qualcosa. L'ultima, il mio nome."],['D',"Ascolta le mie campane e ripetile. Poi si vedrà."]],
c3_giusto:[['O',"Giusto. Giusto! La grande dice sempre: Dolfo, Dolfo. Sono io! Mi chiamo Dolfo!"],['M',"Piacere, Dolfo."],['B',"Mirta... ho freddo. La fiamma si abbassa."],['O',"Il Pozzo spegne i fuochi piccoli. Nel bosco, di sopra, c'è resina che lo riaccende. Ma risalire costa."]],
c3_risali:[['B',"Sono acceso! Mirta? Perché piangi?"],['M',"La voce della nonna. Com'era? So che cantava. Ma non la sento più."],['B',"Allora canto io. Male, ma canto."]],
c3_resta:[['M',"Prendi i semi. Tutti quelli che ti servono."],['B',"Ma erano ricordi di qualcuno."],['M',"Adesso ne fanno uno nuovo."]],
d3:[['M',"Bricco, parlami. Così so che ci sei."],['B',"Ci sono! Sono quello che urla!"]],
c4_inizio:[['N',"Benvenuti! Qui stiamo tutti bene. Voi chi siete? No, non importa."],['M',"E voi, chi siete?"],['T',"Una spedizione. Credo. C'è scritto sulla porta."],['B',"Sorridono tutti allo stesso modo. Non mi piace."],['M',"Quelle pietre hanno i segni della mappa. Se le giro come sul foglio della nonna, forse ricordano."]],
c4_fine:[['V',"Nives. Io sono Nives! Avevo una sorella, a Cornice."],['T',"Abbiamo camminato in tondo per quattordici anni."],['V',"Fa male, ricordare."],['M',"Vuole che giri di nuovo le pietre?"],['V',"No. Lasciale così. Grazie."]],
d4:[['M',"Vedo delle luci."],['B',"Sono occhi?"],['M',"Spero di no."]],
c5_inizio:[['G',"Ridatemeli."],['B',"Il Guardiano! Ci ha seguiti fin qui."],['M',"Ho il piccone. Non ho paura. Quasi."]],
c5_colpo:[['G',"Perché?"],['B',"Mirta, ferma. Non sta attaccando. Sta tremando."]],
c5_meta:[['M',"Non li mangia, i ricordi. Li tiene al caldo. Come fai tu, Bricco."],['B',"Allora portiamogli gli altri."]],
c5_fine:[['G',"Novemila voci. Le ho tenute tutte."],['M',"Anche quella di Ersilia?"],['G',"Lei non l'ha persa. È ancora lì sotto. Disegna."]],
d5:[['B',"Mirta, qui non c'è più niente."],['M',"Non è niente. È carta."]],
c6_inizio:[['E',"Attenta a dove metti i piedi. Lì non ho ancora finito il pavimento."],['M',"Nonna!"],['E',"Sei cresciuta. O forse ti ho sempre disegnata piccola io."],['B',"Signora Ersilia. Ha ancora il mio coperchio di scorta?"],['E',"Se smetto di disegnare, il fondo si cancella. E con lui tutto quello che c'è sopra. Per questo non sono tornata."],['M',"E se finissimo il foglio?"],['E',"Per finirlo servono i ricordi di tutti. Altrimenti resta una sola matita, e una sola mano."]],
c6_senza:[['M',"Quella voce. Dovrei conoscerla. Perché non la conosco?"]],
fine_a:[['M',"Dammi la matita, nonna. Adesso tocca a me."],['E',"Di sopra non saprò più chi sei."],['M',"Te lo scrivo sul retro."],['B',"Io resto. Una stufa serve, dove si disegna."]],
fine_b:[['B',"Vi porto su io. E il conto lo pago io."],['M',"Bricco, no. Non saprai più niente."],['B',"Allora mi racconterai tutto dall'inizio. Mi piacciono, gli inizi."],['B',"Buongiorno. Io sono una stufa?"],['M',"La migliore."]],
fine_c:[['G',"Vi rendo tutto. Adesso posso chiudere la bocca."],['E',"Guarda, Mirta. Il foglio finisce qui. E qui sotto c'è il cielo."],['M',"Come lo chiamiamo, questo posto?"],['B',"Arrivati."]],
gridi:[['M',"Prendi!"],['M',"Via di qui!"],['M',"Ahi!"],['M',"Oplà!"],['B',"Attenta!"],['B',"Un seme!"],['X',"Aiutami!"],['M',"Forza!"]]
};
const CAPITOLI=[
 {nome:"L'Orlo",m:40},{nome:"Bosco d'ambra",m:1240},{nome:'Pozzo delle campane',m:2600},{nome:'Le scale vuote',m:3900},{nome:'Mare di luci',m:5600},{nome:'Il foglio bianco',m:7000}];
const FINALI={a:['La matita','Ersilia risale a Cornice senza sapere chi è, con un foglio in tasca. Ogni primavera, dal fondo, arriva una mappa nuova.'],
 b:['Dall\'inizio','Il fondo si cancella piano, con gentilezza. A Cornice una stufa di rame ascolta la stessa storia ogni sera, e ogni sera chiede come va a finire.'],
 c:['Arrivati','Il Guardiano chiude la bocca per la prima volta. Le novemila voci risalgono tutte insieme, e a Cornice qualcuno, all\'improvviso, ricorda un nome.']};
if(typeof module!='undefined')module.exports={SCENE};
