/* Le sei caratteristiche del personaggio: crescono con quello che si fa, non con i punti da distribuire */
const ABIL=[
 {n:'Forza',c:'#ff8a5c',fa:'Colpisci e sconfiggi i mostri.',e:l=>`colpi più forti del ${Math.round((l-1)*25)}%`},
 {n:'Agilità',c:'#7fe08a',fa:'Corri, plana, salta lontano e schiva.',e:l=>`corsa +${l-1}%, salti più alti`},
 {n:'Resistenza',c:'#ffd36b',fa:'Finisci le prove e rialzati dai colpi.',e:l=>l<4?'a 4 una lanterna di vita in più':l<7?'una lanterna di vita in più':`${floor((l-1)/3)} lanterne di vita in più`},
 {n:'Magia',c:'#b99cff',fa:'Studia i libri di magia e usa il tuo potere.',e:l=>`potere pronto ${(l-1)*5}% prima${l>3?', con scintille':''}`},
 {n:'Costruzione',c:'#e0b070',fa:'Taglia alberi, spacca sassi e costruisci.',e:l=>`argani scontati del ${(l-1)*4}%, più materiale`},
 {n:'Carisma',c:'#ff9ecb',fa:'Parla, ascolta, commercia e doma le bestie.',e:l=>`mercato scontato del ${(l-1)*4}%${l>6?', dall\'anello 10 domi le bestie volanti':''}`}];
/* ogni mestiere parte avanti in due caratteristiche: due livelli nella prima, uno nella seconda */
const DOTI=[[4,0],[3,2],[5,1],[2,3],[2,5],[4,3],[1,0],[1,5]];
if(!Array.isArray(RS.ab)||RS.ab.length!=6)RS.ab=[0,0,0,0,0,0];RS.libri=RS.libri||{};
const LIV_MAX=10,soglia=l=>12*(l-1)**2,livPunti=q=>min(LIV_MAX,1+floor(Math.sqrt(max(0,q)/12)+1e-9)),dote=i=>{const d=DOTI[ruolo()];return d?d[0]==i?2:d[1]==i?1:0:0},
 liv_a=i=>min(LIV_MAX,livPunti(RS.ab[i])+dote(i)),sconto=q=>max(1,Math.ceil(q*(1-.04*piu(5))-1e-9));
piu=i=>MO?liv_a(i)-1:0;
function allenaA(i,q){const a=liv_a(i);RS.ab[i]=min(99999,RS.ab[i]+q);salvaT=max(salvaT,.01);const b=liv_a(i);if(b<=a)return;const A=ABIL[i];tardi(()=>{avviso(`${A.n} sale a ${b}: ${A.e(b)}`,4200);fx.offerta();vibra([20,40,20]);sprizza(P.x,P.y+1.2,P.z,A.c,18,3);vedi()},350)}
/* la strada fatta correndo e planando allena l'agilità, a piccoli passi */
let camminata=0;function allena(dt){if(!RF.on||MO&&(MO.vola||corsaS))return;if(P.v>1)camminata+=P.v*dt*(aTerra?1:2);if(camminata>60){camminata-=60;allenaA(1,1)}}

/* ---------- La scheda ---------- */
function apriScheda(){const r=ruolo(),Z=MESTIERI[r],S_=$('scheda');$('schedaNome').textContent=RS.nome||'Il tuo personaggio';$('schedaRuolo').textContent=Z?`${Z.n}. Potere ${Z.p}: ${Z.pd}`:'Non hai ancora un mestiere: fai il test.';
 $('schedaVoci').innerHTML=ABIL.map((A,i)=>{const l=liv_a(i),g=livPunti(RS.ab[i]),k=l>=LIV_MAX||g>=LIV_MAX?1:(RS.ab[i]-soglia(g))/(soglia(g+1)-soglia(g));return`<li style="--c:${A.c}"><b>${A.n}</b><strong>${l}</strong><i role="progressbar" aria-label="Verso il livello successivo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(k*100)}"><u style="width:${Math.round(k*100)}%"></u></i><span>${A.fa}${l>1?`<br>${A.e(l)[0].toUpperCase()+A.e(l).slice(1)}.`:''}</span></li>`}).join('');
 $('schedaLibri').textContent=`Libri di magia: ${Object.keys(RS.libri).length} su 50. Lume: ${[1,2,3,4,5,6,7,8,9].filter(k=>fattoM(k*5)).length} fiamme su 9. Oggetti trovati: ${Object.keys(RS.abiti).length} su ${CAPI.length}.`;$('schedaTest').textContent=Z?'Rifai il test del mestiere':'Fai il test del mestiere';$('schedaFilm').style.display=Z&&RF.on&&!MO?'':'none';modo('scheda',true);S_.scrollTop=0}
$('mestiere').onclick=apriScheda;$('schedaChiudi').onclick=()=>modo('scheda',false);
$('schedaTest').onclick=()=>{modo('scheda',false);atrio(false);testMestiere(()=>{if(MO){$('potere').textContent=MESTIERI[ruolo()].p;vita=min(vita,vmax());vedi()}})};

$('schedaAspetto').onclick=()=>apriSpecchio();$('schedaFilm').onclick=()=>{modo('scheda',false);atrio(false);MO?avviso('Il tuo filmato si rivede sull\'Orlo',2600):filmMio()};
/* ---------- I libri di magia: uno nascosto in ogni anello ---------- */
const PAGINE=['Accendere è facile. La magia vera è accendere per qualcun altro.','Una scintilla non chiede il permesso al buio.','Chi conosce il nome del vento può prestargli il mantello.','Ogni pietra ricorda il calore di chi l\'ha tenuta in mano.','Prima di lanciare, respira. Dopo aver lanciato, chiedi scusa all\'aria.',
 'L\'acqua obbedisce a chi non ha fretta.','Due maghi deboli che si fidano fanno un mago forte.','Scrivi la parola sulla sabbia. Se il mare la prende, funziona.','Non cercare il potere in alto. Cade sempre, prima o poi.','Il silenzio è la formula più lunga.',
 'Le nuvole sono incantesimi rimasti a metà.','Per fermare un mostro, guardalo come se avesse un nome.','Una bacchetta è solo un ramo che qualcuno ha ascoltato.','Il fuoco teme chi lo ringrazia.','Nessuna formula riporta indietro. Molte aiutano ad andare avanti.',
 'Conta le tue dita prima e dopo ogni incantesimo.','La luna è una porta: bussa piano.','Chi incanta per paura, incanta la paura.','Il ghiaccio è acqua che si è fermata a pensare.','Se l\'incantesimo sbaglia, il mago impara. Se riesce, impara meno.',
 'Le stelle cadute si spengono solo se nessuno le raccoglie.','Una promessa mantenuta pesa più di cento formule.','Il colore viola si ottiene aspettando.','Ogni mago ha un maestro che non sa di esserlo.','L\'ultima pagina è bianca: tocca a te.'];
function libro(){const L=terreF(),t=L[MO.n*3%(L.length-1)+1],[x,z]=angolo(t,t.r*.68,atan2(t.fx,t.fz)+1.9+(MO.n%3)*.7,1.3),g=gruppo(x,suolo(x,z),z),a=atan2(t.x-x,t.z-z);g.rotation.y=a;
 pezzo(tornio([[.34,0],[.2,.16],[.15,.7],[.3,.86],[.001,.88]],14),liv.pietra,0,0,0,g,0);const b=gruppo(0,1,0,g);b.rotation.x=.5;pezzo(new T.BoxGeometry(.74,.05,.5),'#5d3f9a',0,-.03,0,b,.012);for(const s of[-1,1]){const p=pezzo(new T.BoxGeometry(.33,.05,.44),'#fff6de',s*.17,.02,0,b,0);p.rotation.z=s*.12;for(let i=0;i<4;i++)pezzo(new T.BoxGeometry(.22,.006,.02),'#8a7fb0',s*.17,.053+s*0,-.13+i*.08,b,0).rotation.z=s*.12}
 const al=aloneLuce('#b99cff',1.9);al.position.y=1.15;g.add(al);const letto=()=>!!RS.libri[MO.n];animati.push(t=>{if(!MO)return;const l=letto();b.position.y=l?1:1.04+sin(t*1.7)*.05;al.material.opacity=l?.12:.5+.15*sin(t*2)});ostacoli.push([x,z,.42]);MO.libro=[x,z];
 fissi.push({x,z,r:2,get nome(){return letto()?'Rileggi':'Studia'},se:()=>!cs.on&&!bestie.length,fa(){NOMI.Z='Libro di magia';const n=MO.n;parla([dice(PAGINE[n%25],'Z')],()=>{if(!MO||RS.libri[n])return;RS.libri[n]=1;allenaA(3,24);salvaRS();fx.perfetta();sprizza(x,suolo(x,z)+1.3,z,'#b99cff',22,3);avviso(`Hai studiato un libro di magia. ${Object.keys(RS.libri).length} su 50`,2600)})}})}

$('schedaGuarda').onclick=()=>{modo('scheda',false);atrio(false);guardaroba()};
