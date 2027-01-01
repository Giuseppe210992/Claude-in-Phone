/* Anno zero: il filmato di chi eri prima, l'isola deserta da cui si ricomincia, i finali di ognuno */
const VITA=[
 ['Di giorno tiri su muri che finirà qualcun altro, tra cent\'anni. Ti va bene così.','Hai le mani piene di calce e una pietra portafortuna in tasca.'],
 ['Ad Aster ripari incantesimi rotti: lampade che russano, scope che hanno paura del buio.','Il tuo maestro dice che hai talento. Poi guarda il soffitto bruciato e sospira.'],
 ['Il pubblico crede che i leoni ti obbediscano. È il contrario, ma non lo dici a nessuno.','Ogni sera dividi la cena in due: metà tua, metà del leone più vecchio.'],
 ['La città è chiusa da mesi. Tu sei l\'unica persona che bussa ancora alle porte.','Porti la maschera col becco. I bambini ormai la salutano.'],
 ['Il turno è finito da tre ore. Sei ancora qui, perché il letto sette ha paura.','Nella tasca del camice c\'è un disegno: sei tu, con il mantello.'],
 ['La stazione perde un bullone ogni due giorni. A ritrovarli sei sempre tu.','Dall\'oblò la Terra passa sedici volte al giorno. Saluti ogni volta.'],
 ['In piazza ridono quando cadi. Non sanno che cadere è la parte più difficile da imparare.','Il cappello si riempie di monete. La metà finisce sempre nel cappello di qualcun altro.'],
 ['La nave non ha più una rotta. Tu disegni lo stesso, un\'isola che forse non c\'è.','Su ogni tua mappa, nell\'angolo, c\'è una casa piccolissima. È la tua.']];
/* una frase per ogni risposta del test: domanda 1, 4, 6 e 7 */
const TRATTI={0:['Le mani cercano subito un appiglio.','Respiri piano, come con una bestia spaventata.','Fai una capriola, e quasi ti diverti.','Conti i piani che passano.'],3:['Se qualcuno sta male, tu resti.','Se qualcuno sta male, tu sai che cosa serve.','Se qualcuno sta male, tu lo fai ridere.','Se qualcuno sta male, ti basta stargli vicino.'],5:['Anni fa riempivi la casa di capanne.','Anni fa smontavi tutti i giochi.','Anni fa parlavi con ogni cane della strada.','Anni fa badavi a chi era più piccolo di te.'],6:['Ma tu sai già che cosa fare.','Ma tu vuoi capire da dove viene.','Ma tu ti fermi e guardi bene.','Ma tu pensi a chi ha più paura di te.']};
/* la sera prima: ognuno lo racconta a modo suo. Confrontando i filmati, chi gioca può capire */
const SERA_=['Prima di dormire appendi la lanterna in cima all\'impalcatura. Il capomastro borbotta che è olio sprecato.','Prima di dormire accendi una fiammella che non si spegne e la posi sul davanzale. È vietato, ma nessuno fa la spia.','Prima di dormire lasci il lume sul gradino del carrozzone. Il leone ci si mette accanto, come sempre.','Prima di dormire metti una candela alla finestra che dà sulla strada vuota.','Prima di andare hai chiamato casa: la luce dell\'ingresso, per favore, lasciatela così.','Prima di dormire controlli la spia verde del portello numero tre. Non serve a niente. La riaccendi ogni sera.','Prima di dormire lasci un lampioncino in mezzo alla piazza, accanto alla corda.','Prima di dormire appendi il fanale a poppa, dalla parte da cui siete venuti.'];
/* chi torna, alla fine */
const FINALI_M=[
 ['Ti svegli sull\'impalcatura. Qualcuno sale la scala, piano: è tuo fratello, partito col primo carro di pietre.','Dice che da lontano si vedeva solo la tua lanterna. Vi sedete a guardare il muro. Domani lo finite insieme.'],
 ['Ti svegli sul libro. Davanti al davanzale c\'è il tuo maestro, sparito dentro uno specchio tre inverni fa.','Ha seguito la fiammella. Guarda il soffitto, ancora bruciato, e questa volta ride.'],
 ['Ti svegli nel carrozzone. Il leone è in piedi e guarda la porta: sul gradino c\'è chi ti ha insegnato a non avere paura.','Ha fatto molta strada, con una valigia sola. Il lume è ancora acceso. Il leone si alza e cede il posto.'],
 ['Ti svegli sulla sedia. Il malato ha mangiato tutta la zuppa. Poi bussano, e questa volta è qualcuno che bussa a te.','È tornata la tua sorella piccola. Ha camminato di notte, da una candela all\'altra. L\'ultima era la tua.'],
 ['Ti svegli davanti al distributore. Il caffè è freddo, il letto sette dorme. Sul telefono c\'è un messaggio da casa.','«Sono io, sono tornato. Ho visto la luce dell\'ingresso.» Esci di corsa, con il camice ancora addosso.'],
 ['Ti svegli a mezz\'aria. La spia verde del portello tre, per la prima volta, lampeggia da sola.','Dall\'altra parte c\'è una navetta data per persa da undici anni. Qualcuno, dall\'oblò, ti saluta.'],
 ['Ti svegli sulla corda, e non cadi. In piazza, accanto al lampioncino, c\'è una persona sola che applaude.','È chi ti teneva la corda, all\'inizio. «Scendi», dice. «Questa volta la reggo io.»'],
 ['Ti svegli sulla carta. Da poppa gridano: una barca ha seguito il vostro fanale per tutta la notte.','A bordo c\'è chi credevi rimasto laggiù. Nell\'angolo della mappa, vicino alla casa, disegni una seconda persona.']];

/* il filmato di chi entra per la prima volta: cambia con il nome, l'aspetto, il mestiere e le risposte del test */
function filmMio(poi){const r=max(0,ruolo()),Z=MESTIERI[r],q=(RS.risposte||[]).length>=DOMANDE.length?RS.risposte:null,n=RS.nome||'Tu',tr=i=>q?' '+TRATTI[i][q[i]]:'',c=x=>aCasa(r,x);
 film([[c('largo'),`${n}. ${Z.da}.`],[c('medio'),VITA[r][0]],[c('viso'),VITA[r][1]+tr(5)],[c('luce'),SERA_[r]],[c('sonno'),'Poi chiudi gli occhi.'+tr(3)],[c('crollo'),'E il pavimento non c\'è più.'],[cadi(),`Cadi.${tr(0)} Da sotto sale un urlo lunghissimo.`],[cadi({giu:1}),`Non è un animale. È il buco, che urla. Lo chiamano la Voragine.${tr(6)}`],[risveglio(),'Ti svegli sull\'Orlo, il prato che gira intorno alla voragine. Le tasche sono vuote.'],[inPiedi(),'È l\'anno zero. Qui non c\'è niente, finché non lo costruisci.']],poi)}
function carteFinali(){const r=max(0,ruolo());return[[aCasa(r,'ritorno'),FINALI_M[r][0]],[aCasa(r,'insieme'),FINALI_M[r][1]]]}

/* ---------- L'isola ---------- */
const ARG_ISOLA=[[0,12],[1,8],[2,6]];let isolaA=null,isolaT=0,isolaS='';
const passoIsola=()=>diario().z||0,isolaPronta=()=>passoIsola()>=4;
/* la 2.0 riparte da capo: tasche vuote. Quello che c'era prima resta da parte, non si cancella */
function daCapo(){if(RS.epoca==2)return;RS.prima={borsa:[...RS.borsa],letti:RS.letti,messi:RS.messi};RS.borsa=[0,0,0,0,0,0];RS.letti={};RS.messi=0;RS.epoca=2;salvaRS()}
function preparaIsola(){let z=-8;while(inTerra(5,z-.2,3.2))z-=.2;isolaA={x:5,z}}
function apriIsola(){const A=isolaA;DOVE=LV;const da=LV.children.length;argano(A.x,A.z);A.g=LV.children[da];const g=A.c=gruppo(A.x,suolo(A.x,A.z),A.z);for(const k of[-1,1])pezzo(new T.CylinderGeometry(.06,.07,1.5,8),'#8a6245',k*1.1,.7,0,g,0);pezzo(new T.BoxGeometry(2.3,.07,.07),'#d8bf92',0,1,0,g,0);
 /* la tavola delle squadre */const t=gruppo(-4.2,suolo(-4.2,5),5);t.rotation.y=.6;for(const k of[-.7,.7])pezzo(new T.CylinderGeometry(.06,.07,1.7,8),'#8a6245',k,.85,0,t,0);pezzo(new T.BoxGeometry(1.7,.95,.08),'#b9824e',0,1.25,0,t,.01);TINTE_SQ.forEach((c,i)=>pezzo(new T.PlaneGeometry(.34,.5),c,-.5+i*.5,1.25,.05,t,0));ostacoli.push([-4.2,5,.7]);DOVE=S;
 fissi.unshift({x:-4.2,z:5,r:2.2,nome:'Squadre',se:()=>!cs.on,fa:tavolaSquadre},{x:A.x,z:A.z,r:2.6,get nome(){return isolaPronta()?'Scendi':'Costruisci'},se:()=>!cs.on&&passoIsola()>=3,fa(){if(isolaPronta())return apriViaggio();const s=ARG_ISOLA.filter(([m,q])=>RS.borsa[m]<q);if(s.length)return avviso(`${altroArgano()}Ancora ${s.map(([m,q])=>`${q-RS.borsa[m]} ${MAT[m].n.toLowerCase()}`).join(', ')}`,2600);for(const[m,q]of ARG_ISOLA)RS.borsa[m]-=q;vediBorsa();diario().z=4;{const q=online()&&miaSq();if(q){RETE.sqScrivi('zys'+q.s,3,1);RETE.aTutti(`L'argano di ${q.nome} è pronto`.slice(0,120)).catch(()=>{})}}allenaA(4,10);salvaRS();fx.schianto();polverone(A.x,suolo(A.x,A.z),A.z,14,2);cartello(0,'L\'argano è pronto','La discesa è aperta')}});
 isolaS='';sqVista='';campi=[];A.g.visible=false;/* chi entra per la prima volta: test, filmato, poi l'isola */
 const f=()=>filmMio(()=>{RS.filmato=1;salvaRS();cartello(0,'Anno zero','L\'Orlo della voragine')}),inizio=()=>testMestiere(()=>RS.mio?f():scegli('Che aspetto hai?',[['Lo disegno io','Capelli, occhi, viso e vestiti.',()=>apriSpecchio(f)],[`Va bene ${ESPLORATORI[RS.volto][0]}`,'Lo puoi cambiare quando vuoi dalla scheda.',f]]));
 if(ruolo()<0)tardi(inizio,700);else if(!RS.filmato)tardi(f,700);else if(RS.testV!=2)tardi(()=>libera()&&scegli('Il test del mestiere è nuovo',[['Lo rifaccio','Dieci domande su di te, e alla fine puoi scegliere tu.',inizio],[`Resto ${MESTIERI[ruolo()].n}`,'',()=>{RS.testV=2;salvaRS()}]]),1500)}
/* l'argano serve solo alla squadra che l'ha costruito */
const altroArgano=()=>{if(!online())return'';const q=miaSq(),a=[0,1,2].map(leggiSq).find(x=>x&&x.argano&&(!q||x.s!=q.s));return a?`L'argano di ${a.nome} è solo loro. Per il ${q?'vostro':'tuo'}: `:''};
/* l'oggetto che serve adesso: aprendo Costruisci è già scelto */
const guidaPezzo=()=>!MO&&RF.on&&RS.filmato?(z=>z==2?34:z<2&&!cantieri().length&&!SCAFFALI[0][1].some(haPezzo)?38:0)(passoIsola()):0,haPezzo=t=>{for(const v of RF.b.values())if((v&63)==t&&!(v&CANT))return true;return false};
const guidaTesto=(i,x)=>cs.on?`${x}: tocca Metti`:posso(i)?`${x}: tocca Costruisci`:`${x}. Ti servono ${PEZZI[i].c.map(([m,q])=>`${q} ${MAT[m].n.toLowerCase()} (ne hai ${RS.borsa[m]})`).join(' e ')}`;
function muoviIsola(dt){const A=isolaA;if(!A||!A.g||MO)return;if((isolaT-=dt)>0)return;isolaT=.4;const z=passoIsola(),D0=diario(),pronta=z>=4;A.g.visible=pronta;A.c.visible=!pronta;if(!RS.filmato||!libera()&&!cs.on)return;let x='';const ha=haPezzo,C=cantieri()[0],vaiCant=()=>{const a=RF.grandi.get(C);return[(a[0]+a[3])/2,(a[2]+a[5])/2]},avanti__=s=>{D0.z=z+1;salvaRS();allenaA(2,4);fx.offerta();cartello(0,`Anno zero, ${z+1} di 4`,s)};
 /* prima di tutto un riparo per la notte: uno sceglie quale e dove, il materiale lo portano tutti */
 if(z<2){if(SCAFFALI[0][1].some(ha)){D0.z=1;return avanti__('Un riparo per la notte')}if(C==null)x=cs.on?'Scegli un riparo e tocca Metti':'Serve un riparo per la notte: tocca Costruisci e scegli dove metterlo';else{const v=RF.b.get(C);x=`${PEZZI[v&63].n}: ancora ${paroleResta(C,v)||'un attimo'}. Porta il materiale al cantiere`;if(z==0)D0.z=1}}
 else if(z==2){if(ha(34))return avanti__('Il fuoco è acceso');x=guidaTesto(34,'Accendi un fuoco')}
 else if(z==3)x=`${online()&&miaSq()?'Costruite insieme':'Costruisci'} l'argano sull'orlo: ${ARG_ISOLA.map(([m,q])=>`${min(q,RS.borsa[m])} su ${q} ${MAT[m].n.toLowerCase()}`).join(', ')}`;
 else{const q=online()&&miaSq();x=q&&!q.fatta?`Campo base di ${q.nome}: porta il materiale alla tavola`:D0.v[1]?'':'Scendi con l\'argano. Oppure fai una squadra alla tavola'}
 if(x!=isolaS){isolaS=x;obiettivo(x)}$('costruisci').classList.toggle('guida',!!guidaPezzo()&&posso(guidaPezzo()));z==3||z==4&&!D0.v[1]?vai(A.x,A.z):z<2&&C!=null&&resta(C,RF.b.get(C)).some(([m,n])=>n&&RS.borsa[m])?vai(...vaiCant()):vai()}
/* il tasto per saltare la scena sta sempre sopra il riquadro, anche se il testo è lungo */
new ResizeObserver(()=>{const r=$('dia').getBoundingClientRect();if(r.height)$('oltre').style.bottom=innerHeight-r.top+8+'px'}).observe($('dia'));
