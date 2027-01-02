/* Le cose dell'anello rispondono: si bussa alle case del villaggio, si chiamano a terra le bestie che volano, dalla torre si guarda lontano, e toccando le lanterne si capisce la vita */

/* ---------- La vita, spiegata ---------- */
const CURA_OGNI=45;let curaT=0;
function spiegaVita(){const m=vmax();scegli(`Vita: ${vita} ${vita==1?'lanterna':'lanterne'} su ${m}`,[
 ['Si può morire?','Mai per sempre, e non c\'è un numero massimo di volte. Se si spengono tutte ti rialzi con la vita piena, vicino all\'ultimo posto sicuro, o al riparo se è notte. Perdi solo un po\' di sazietà.',spiegaVita],
 ['Come si guarisce?',`Sempre. Una lanterna ogni ${CURA_OGNI} secondi se cibo e acqua sono sopra la metà e non ci sono mostri. Tutte, dormendo al riparo. Una, con un piatto caldo o finendo una prova.`,spiegaVita],
 ['Che cosa toglie vita?','I colpi dei mostri, cadere nel vuoto, e restare senza cibo o senza acqua.',spiegaVita],
 ['Come averne di più?','Con la Resistenza, che cresce giocando, e al mercato, dall\'anello 10 in giù.',spiegaVita],
 ['Chiudi','',()=>{}]])}
$('vita').addEventListener('click',()=>{if(MO&&libera()&&!cs.on)spiegaVita()});
/* chi ha mangiato e bevuto guarisce da solo, piano */
function guariscePiano(dt){if(!MO||vita>=vmax()||RS.fame<50||RS.sete<50||RS.tox>0||bestie.length){curaT=0;return}if((curaT+=dt)<CURA_OGNI)return;curaT=0;vita++;vedi();fx.seme();sprizza(P.x,P.y+1,P.z,'#ffe08a',8,2)}

/* ---------- Bussare alle case ---------- */
const CHI_APRE=['La vecchina di casa','Il cuoco','Il più piccolo di casa','Il falegname','La sarta','Il pescatore in pensione','La maestra','Qualcuno con la tosse'],
 APRE=[['Chi è? Ah, uno di lassù. Pulisciti i piedi, che qui la polvere la contiamo.','Tieni. Da noi chi bussa non va via a mani vuote.'],
  ['Hai bussato piano. Chi vuole farci del male non bussa.','Prendi questo. Me lo ridai quando torni su.'],
  ['Sei il primo che bussa da tre inverni. Gli altri passano e guardano.','Aspetta. Ecco, è poco, ma è fatto oggi.'],
  ['Shh. Di là dormono. Hai la faccia di chi non mangia da ieri.','Portalo via, che se no lo mangio io.'],
  ['Avevo messo un piatto in più. Mia madre diceva che prima o poi serve.','Serve adesso.']],
 RITORNO=['Ancora tu! Va bene, bussa pure. Fa compagnia.','Tutto a posto, qui. E voi, avete un tetto per stanotte?','Oggi non ho niente da darti. Però la porta la apro lo stesso.','Se sali sulla torre, guarda da questa parte: lascio la luce accesa.','Lo senti il vento? Quando gira così, domani piove.'],
 DI_NOTTE=['Chi bussa a quest\'ora? Ah. Fuori ci sono le ombre: torna subito al riparo.','Parla piano. Di notte, qui, ascoltano anche le pietre.','Non posso aprire di più. Corri, e non guardare indietro.'];
function bussa(c){if(c.su)return;const n=MO.n,k=n+'-'+c.i,notte=NT.buio(),mo=MO;RS.bussate=RS.bussate||{};c.su=1;direz=atan2(c.x-P.x,c.z-P.z);gesto(9,.9);for(const q of[0,230,460])tardi(()=>{if(MO==mo){fx.pietra();c.trema=1}},q);
 tardi(()=>{if(MO!=mo)return;if(c.i==4&&n%3==0&&!notte){c.su=0;return avviso('Nessuna risposta. Dentro la pentola bolle: torneranno presto',3200)}
  if(!c.chi){const da=DOVE;DOVE=LV;c.chi=bestiola(n,c.sx,c.sz,c.a,20+c.i);DOVE=da}c.chi.g.visible=true;c.apre=1;fx.vela();NOMI.A=CHI_APRE[(n*3+c.i)%CHI_APRE.length];const am=MO.amico;MO.amico=c.chi;c.chi.parla=1;const gia=RS.bussate[k],r=notte?[DI_NOTTE[(n+c.i)%DI_NOTTE.length]]:gia?[RITORNO[(n+c.i+gia)%RITORNO.length]]:APRE[(n+c.i)%APRE.length];
  parla(r.map(x=>dice(x)),()=>{if(MO!=mo)return;c.chi.parla=0;MO.amico=am;c.apre=0;tardi(()=>{if(MO==mo&&!c.apre)c.chi.g.visible=false;c.su=0},700);if(notte)return;RS.bussate[k]=(gia||0)+1;if(!gia){const g=[()=>NT.prendi(3,1),()=>NT.prendi(0,4),()=>NT.prendi(2,2),()=>{RS.tesori+=3;avviso('Tre monete antiche, calde di tasca',3200)},()=>NT.prendi(1,3)][(c.i+n)%5];g();fx.seme();allenaA(5,4);vedi()}salvaRS()})},900)}
function portaCasa(g,x,z,a,i){const p=gruppo(-.31,0,1.37,g);pezzo(new T.BoxGeometry(.62,1,.1),'#7a5236',.31,.5,0,p,0);pezzo(sfera(.045,10,8),'#e0b255',.52,.5,.07,p,0);pezzo(new T.BoxGeometry(.56,.94,.04),'#2a1d18',0,.49,1.31,g,0);
 const c={i,x,z,a,sx:x+sin(a)*1.85,sz:z+cos(a)*1.85,apre:0,trema:0,su:0};let u=0;animati.push((t,dt)=>{u=lerp(u,c.apre,1-Math.exp(-dt*6));c.trema=max(0,c.trema-dt*6);p.rotation.y=-u*1.9+sin(t*70)*.03*c.trema});
 fissi.push({x:x+sin(a)*2.6,z:z+cos(a)*2.6,r:1.5,nome:'Bussa',se:()=>!cs.on&&!bestie.length&&!c.su,fa:()=>bussa(c)});return c}

/* ---------- Chiamare a terra le bestie che volano ----------
   Il fischio viaggia come gli altri gesti (numero 9): ognuno, sul suo telefono, fa scendere la stessa bestia nello stesso punto */
const SCENDE_=2.6,RESTA_=25;
function dovePosa(x,z){for(let j=0;j<24;j++){const a=j*2.4,d=2.3+j*.08,X=x+cos(a)*d,Z=z+sin(a)*d;if(inTerra(X,Z,1.4)&&libero(X,Z,.9)&&!RF.dentro(X,Z)&&!RF.urta(X,Z,suolo(X,Z)+.2,suolo(X,Z)+1.4,.8))return[X,Z]}return null}
const volaVicino=(x,z,m=17)=>{let b=null;for(const s of stormo){if(s.giu||s.via||!s.q)continue;const d=hypot(s.q.x-x,s.q.z-z);if(d<m){m=d;b=s}}return b};
function richiama(x,z){const s=volaVicino(x,z,20),p=s&&dovePosa(x,z);if(!p)return null;s.giu={x:p[0],z:p[1],t:0,d:atan2(x-p[0],z-p[1]),da:s.v.g.position.clone(),d0:s.v.g.rotation.y};return s}
function fischia(){gesto(9,1.6);fx.offerta();const s=richiama(P.x,P.z);if(!s)return avviso('Ti ha sentito, ma qui non c\'è posto per atterrare',2600);avviso('Ti ha sentito. Arriva',2200)}
/* vero = questa bestia non sta seguendo la sua rotta */
function posaBestia(s,q,dt){s.q=q;const g=s.v.g;if(s.via){g.visible=!!0;if(!(MO&&MO.vola)&&(s.via-=dt)<0){s.via=0;g.visible=true}return true}const o=s.giu;if(!o)return false;o.t+=dt;const y=quota(o.x,o.z,suolo(o.x,o.z)+1)+.42*g.scale.x/.55;
 if(o.t<SCENDE_){const u=liscio(0,1,o.t/SCENDE_);g.position.set(lerp(o.da.x,o.x,u),lerp(o.da.y,y,u),lerp(o.da.z,o.z,u));g.rotation.set(.25*sin(u*PI),gira(o.d0,o.d,u),.2*sin(u*PI));s.v.f=7}
 else if(o.t<SCENDE_+RESTA_){g.position.set(o.x,y+.03*sin(t*2),o.z);const v=INS.vicino(o.x,o.z);if(v.d<6)o.d=gira(o.d,atan2(v.x-o.x,v.z-o.z),1-Math.exp(-dt*2));g.rotation.set(0,o.d,0);s.v.f=1.1}
 else{const u=liscio(0,1,(o.t-SCENDE_-RESTA_)/SCENDE_);g.position.set(lerp(o.x,q.x,u),lerp(y,q.y,u),lerp(o.z,q.z,u));g.rotation.set(-.3*sin(u*PI),gira(o.d,q.d,u),0);s.v.f=7;if(u>=1){s.giu=null;s.v.f=3.4}}return true}
const aTerra_=()=>stormo.find(s=>s.giu&&s.giu.t>SCENDE_&&s.giu.t<SCENDE_+RESTA_-.5&&hypot(s.giu.x-P.x,s.giu.z-P.z)<2.9);
function conBestia(s){if(!s)return;const o=s.giu,via=()=>{o.t=max(o.t,SCENDE_+RESTA_)},amica=miaVolante(),L=[['Accarezzala','Chiude gli occhi e si abbassa.',()=>{fx.seme();gesto(9,1.2);sprizza(o.x,P.y+1.1,o.z,'#ff9ecb',14,2.4);o.t=min(o.t,SCENDE_+6);if(s.coccole!=MO){s.coccole=MO;allenaA(5,3)}avviso('Fa un verso basso, come le fusa',2400)}]];
 if(MO&&!volanoQui())L.push(['Salire in groppa',`Qui non si fida di nessuno. Dall'anello ${VOLO_DA} in giù sì.`,()=>{},true]);else if(MO)L.push(amica?['Sali in groppa','Vola dove vuoi, anche sopra il vuoto.',()=>saliSu(s)]:['Dalle 5 fibra e sali',`Poi si fida, di te e degli altri. Ne hai ${RS.borsa[2]}.`,()=>{RS.borsa[2]-=5;vediBorsa();fidata();saliSu(s)},RS.borsa[2]<5]);
 L.push(['Lasciala volare','Torna al suo giro.',via],['Chiudi','',()=>{}]);scegli('Una bestia del cielo',L)}
function saliSu(s){if(!MO||MO.vola||MO.viene)return;const g=MO.nido.v.g;s.giu=null;s.via=1;s.v.f=3.4;S.add(g);g.position.copy(s.v.g.position);s.v.g.visible=false;monta()}
let fischiati=new Map();
function sentiFischi(){for(const{u,a}of INS.qui()){const f=a.ge==9&&a.v<.3,p=fischiati.get(u);if(f&&!p)a.fis=t;if(f&&a.fis!=null&&t-a.fis>1.1){a.fis=null;richiama(a.x,a.z)}fischiati.set(u,f)}}
function incontriInCielo(){fischiati=new Map();fissi.push({get x(){const s=aTerra_();return s?s.giu.x:1e6},get z(){const s=aTerra_();return s?s.giu.z:1e6},r:2.9,nome:'Avvicinati',se:()=>!cs.on&&!bestie.length,fa:()=>conBestia(aTerra_())},
  {get x(){return P.x},get z(){return P.z},r:1,nome:'Fischia',/* solo da fermi e con le mani libere: così non copre Colpisci mentre si lavora */se:()=>!cs.on&&!bestie.length&&RF.on&&fermo>1.2&&!(MO&&(MO.vola||MO.viene))&&suTorre<0&&inTerra(P.x,P.z,1)&&!NT.riparo()&&!nodi.some(n=>vivo(n)&&hypot(n.x-P.x,n.z-P.z)<n.r0+2)&&!!volaVicino(P.x,P.z),fa:fischia})}

/* ---------- Dalla cima della torre ---------- */
let segnale=null;function indica(x,z,nome){if(segnale)segnale.fine=0;const m=new T.Mesh(faro.geometry,faro.material.clone());m.material.color.set('#8ff5e0');m.scale.set(1.5,2.2,1);LV.add(m);const o=segnale={fine:150},f=(q,dt)=>{o.fine-=dt;const d=hypot(P.x-x,P.z-z);if(o.fine<=0||d<3.5){LV.remove(m);m.material.dispose();if(segnale==o)segnale=null;const i=animati.indexOf(f);i>=0&&tardi(()=>{const j=animati.indexOf(f);j>=0&&animati.splice(j,1)},0);o.fine=-1e9;return}m.position.set(x,suolo(x,z)+14,z);m.rotation.y=atan2(cam.position.x-x,cam.position.z-z);m.material.opacity=.45+.15*sin(q*3)};animati.push(f);yaw=atan2(P.x-x,P.z-z);avviso(`${nome}: segui la luce verde`,3600)}
function guardaLontano(){const n=MO.n,L=[],z=MO.zaino||MO.resti&&[MO.resti.position.x,MO.resti.position.z];if(z&&!RS.trovati[n])L.push([MO.zaino?'Uno zaino abbandonato':'I resti di qualcuno',z]);for(const[k]of RF.grandi)if(NT.rovina(RF.b.get(k)))L.push(['La vecchia casa',NT.centro(k)]);for(const[x,w,q]of MO.segni)if(q!='Torre')L.push([q,[x,w]]);if(MO.borgo)L.push(['Il villaggio',[terre[0].x,terre[0].z]]);L.push(['Il nido della bestia',[MO.nido.x,MO.nido.z]],['L\'argano',MO.uscita]);
 scegli('Da quassù si vede tutto l\'anello',[...L.slice(0,7).map(([q,[x,w]])=>[q,`A ${Math.round(hypot(x-P.x,w-P.z))} passi da qui.`,()=>indica(x,w,q)]),['Chiudi','',()=>{}]])}
const vedettaTorre=q=>fissi.push({x:q.x,z:q.z,r:2.3,nome:'Guarda',se:()=>!cs.on&&!bestie.length&&abs(P.y-q.top)<.4,fa:guardaLontano});
