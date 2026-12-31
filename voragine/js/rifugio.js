/* Il rifugio: una terrazza libera dove si raccoglie, si costruisce e ci si trova con gli amici. Funziona anche da soli, senza rete */
const RS=(()=>{const b={nome:'',volto:0,borsa:[24,12,12,4,0,2],stanze:[],solo:{b:{},c:{},s:{},ora:0},letti:{},visto:0,messi:0};try{const s=JSON.parse(localStorage.getItem('voragine_rifugio'));return s&&s.borsa?{...b,...s,solo:{...b.solo,...s.solo}}:b}catch{return b}})();
const salvaRS=()=>{try{localStorage.setItem('voragine_rifugio',JSON.stringify(RS));return true}catch{return false}};
const k36=k=>k.toString(36),da36=s=>parseInt(s,36);
const cs={on:false,tipo:1,togli:false,gira:0,scaf:0,mira:null,q:0};/* stato di chi costruisce */
let nodi=[],nodoT=0,salvaT=0,io=null,amici=new Map(),nColpi=0,fraseN=0,prima=false,usoQ=0,uso=null,testi=new Map(),casse=new Map(),cieloT=0,prec_=0,ultimoColpo=-1,oraSolo=0;
const online=()=>RETE.codice!=null,adesso=()=>Date.now()+(online()?RETE.scarto:0);

/* ---------- Il luogo: tutto piano, quattro terre con materiali diversi ---------- */
const TERRE_R=[{n:'Bosco',r:15,a:.55,y:2,da:null},{n:'Cava',r:15,a:-.55,y:-2,da:null},{n:'Pozze d\'argilla',r:14,a:1.05,y:-1,da:0},{n:'Giardino di cristallo',r:14,a:-1.05,y:4,da:1}];
const datiRifugio=()=>({n:0,q:0,k:0,seme:7171,mer:0,terre:TERRE_R.map(o=>[o.a,o.r,o.y,o.da]),liv:{...LIVELLI[0],rif:1,piatto:1,sentiero:0,onde:0,raggio:31,bordo:2.2,seme:12,via:[0,9],piazza:0,erba:30000,fiori:300,felci:0,semi:[],uscita:null,colosso:null,campane:null,quadranti:null,dolfo:null,nives:null,tullio:null,altri:null,ersilia:null,smarrito:null,riprova:null,fendente:null,arreda(){},arredaT(){}}});
/* ---------- Cose da raccogliere: alberi, sassi, cespugli, argilla, rame, cristalli ---------- */
const TIPIN=[{m:0,h:4,n:'legno'},{m:1,h:4},{m:2,h:2},{m:3,h:3},{m:4,h:4},{m:5,h:3}],RICRESCE=120000;
function creaNodi(){nodi=[];seme=90210;const L=[{x:0,z:0,r:31},...terre],metti=(tipo,t,n,a0,b0,s0,s1)=>{for(let i=0;i<n;i++){let x,z,s=tra(s0,s1),ok=0;for(let j=0;j<40&&!ok;j++){const a=rnd()*6.283,d=t.r*lerp(a0,b0,rnd());x=t.x+cos(a)*d;z=t.z+sin(a)*d;ok=inTerra(x,z,2.2)&&nodi.every(q=>hypot(q.x-x,q.z-z)>(tipo?1.9:2.9)+(q.tipo?0:.9))&&ponti.every(p=>hypot(x-p.a[0],z-p.a[1])>3.2&&hypot(x-p.b[0],z-p.b[1])>3.2)&&(posti.va?hypot(x-posti.va.x,z-posti.va.z)>3:true)}if(ok)nodo(tipo,x,z,s)}};
 metti(0,L[0],11,.72,.94,.9,1.3);metti(1,L[0],6,.6,.95,.8,1.05);metti(2,L[0],10,.55,.95,.8,1.1);
 metti(0,L[1],13,.2,.9,.95,1.45);metti(2,L[1],9,.15,.9,.9,1.3);
 metti(1,L[2],13,.15,.9,.9,1.5);metti(4,L[2],5,.2,.85,.9,1.2);
 metti(3,L[3],13,.15,.88,.9,1.4);metti(2,L[3],5,.3,.9,.8,1.1);metti(4,L[3],3,.3,.85,.8,1);
 metti(5,L[4],11,.15,.88,.8,1.35);metti(4,L[4],4,.3,.88,.9,1.1)}
function nodo(tipo,x,z,s){DOVE=LV;const y=suolo(x,z),i=nodi.length;let g;const da=LV.children.length;
 if(!tipo){albero(x,z,s);g=LV.children[da]}else{g=gruppo(x,y,z);const p=(geo,c,a,b,d,k)=>{const m=pezzo(geo,c,a,b,d,g,0);Array.isArray(k)?m.scale.set(...k):m.scale.setScalar(k);return m};
  if(tipo==2){p(cespo,'#6fa650',0,.38*s,0,.8*s);p(cespo,'#8dbb58',.35*s,.3*s,.2*s,.55*s)}
  else if(tipo==3){p(sasso,'#c4785a',0,.18*s,0,[.8*s,.5*s,.8*s]);p(sasso,'#d99070',.4*s,.12*s,.3*s,[.45*s,.36*s,.45*s]);p(sasso,'#b0664a',-.42*s,.1*s,.2*s,[.4*s,.3*s,.4*s])}
  else if(tipo==5){const c=toon('#7fe0d8',{rim:1,p:0});for(let k=0;k<6;k++){const a=k*1.05,h=(k?.55+h2(i,k)*.6:1.5)*s,m=p(new T.CylinderGeometry(.02,.17,1,6),c,k?cos(a)*.32*s:0,h*.42,k?sin(a)*.32*s:0,[s,h,s]);if(k)m.rotation.set(sin(a)*.4,0,-cos(a)*.4)}const al=aloneLuce('#8ff5e0',2.2*s);al.position.y=.6*s;al.material.opacity=.4;g.add(al)}
  else{p(sasso,tipo==4?'#8f7a6c':'#a3adb0',0,.42*s,0,[.8*s,.72*s,.8*s]);p(sasso,tipo==4?'#7f6c60':'#8f9a9c',.6*s,.2*s,.3*s,[.42*s,.4*s,.42*s]);if(tipo==4)for(let k=0;k<7;k++){const a=k*.9+h2(i,k),b=.2+h2(k,i)*.9;p(sfera(.13,7,5),toon('#e08a48',{lucido:1,rim:1,p:0}),cos(a)*cos(b)*.74*s,(.42+sin(b)*.62)*s,sin(a)*cos(b)*.74*s,[s,.8*s,s])}}
  ostacoli.push([x,z,[0,.75,.45,.65,.75,.5][tipo]*s])}
 DOVE=S;nodi.push({i,tipo,x,z,y,s,g,o:ostacoli[ostacoli.length-1],r0:ostacoli[ostacoli.length-1][2],col:0,fino:0,sc:0,ry:g.rotation.y})}
const vivo=n=>!n.fino;
function abbatti(n,fino){if(n.fino==fino)return;const era=!n.fino;n.fino=fino;n.o[2]=-9;if(era){n.giu=1;const c=[['#6fa650','#8a6250'],['#a3adb0'],['#8dbb58'],['#d99070'],['#e08a48'],['#8ff5e0']][n.tipo];sprizza(n.x,n.y+.8*n.s,n.z,c[0],16,3.4);polverone(n.x,n.y,n.z,7,1.3)}}
/* il piccone arriva su un albero o un sasso: solo il più vicino */
function raccogli(davanti,forte){let b=null,m=9;for(const n of nodi){if(!vivo(n)||abs(n.y-P.y)>1.7||!davanti(n.x,n.z,1.5+n.r0,1.3))continue;const d=hypot(n.x-P.x,n.z-P.z)-n.r0;if(d<m){m=d;b=n}}if(!b)return 0;const T0=TIPIN[b.tipo];b.sc=1;b.col+=forte?2:1;let q=forte?2:1;[fx.colpo,fx.pietra,fx.passo,fx.passo,fx.pietra,fx.cristallo][b.tipo]();
 if(b.col>=T0.h){q+=4;b.col=0;abbatti(b,adesso()+RICRESCE);fx.schianto();online()&&RETE.nodo(b.i)}guadagna(T0.m,q);sprizza(b.x+(P.x-b.x)*.35,P.y+.9,b.z+(P.z-b.z)*.35,MAT[T0.m].c,6,2.4);return 1}
function guadagna(m,q,zitto){RS.borsa[m]=min(9999,RS.borsa[m]+q);vediBorsa(q>0?m:-1);salvaT=max(salvaT,.01);if(q>0&&!zitto){const e=$('piu');e.textContent=`+${q} ${MAT[m].n}`;e.classList.remove('su');void e.offsetWidth;e.classList.add('su')}}
const costa=c=>c.every(([m,q])=>RS.borsa[m]>=q),paroleCosto=c=>c.map(([m,q])=>`${q} ${MAT[m].n.toLowerCase()}`).join(', ');
function vediBorsa(sal=-1){const B=$('borsa');if(!B.children.length)B.innerHTML=MAT.map(m=>`<span><i style="background:${m.c}"></i><em>${m.n}</em><b></b></span>`).join('');MAT.forEach((m,i)=>{const e=B.children[i];e.lastChild.textContent=RS.borsa[i];if(i==sal){e.classList.remove('salto');void e.offsetWidth;e.classList.add('salto')}});if(cs.on)for(const e of $('pezzi').children)e.classList.toggle('manca',!costa(PEZZI[e.dataset.i].c))}

/* ---------- Costruire ---------- */
const haBanco=()=>[...RF.b.values()].some(v=>(v&63)==27);
const appoggio=(x,y,z)=>inTerra(x+.5,z+.5,-.2)&&y==floor(suolo(x+.5,z+.5)+.6)||[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([a,b,c])=>RF.oc.has(chiave(x+a,y+b,z+c)));
const corpi=()=>[P,...[...amici.values()].filter(a=>a.x!=null)];
/* perché qui non si può (stringa) oppure null */
function vieta(c,tipo,r){const[x,y,z]=c,p=PEZZI[tipo];if(y<-20||y>40)return'Troppo in alto';if(hypot(x+.5,z+.5-CZ)>RG-7||abs(x)>180)return'Qui c\'è la parete: costruisci più in là';if(hypot(x+.5-P.x,y+.5-P.y-.7,z+.5-P.z)>8)return'Troppo lontano';if(RF.b.size>=MAXB)return`Il rifugio è pieno: massimo ${MAXB} pezzi`;const v=tipo|r<<6;for(const q of cellePezzo(chiave(x,y,z),v)){const[a,b,d]=daChiave(q);if(RF.oc.has(q))return'Qui c\'è già qualcosa';if(inTerra(a+.5,d+.5,-.2)&&b<floor(suolo(a+.5,d+.5)+.6))return'Qui c\'è il terreno';if(nodi.some(n=>vivo(n)&&hypot(n.x-a-.5,n.z-d-.5)<n.r0+.6&&abs(b-n.y)<4))return'C\'è qualcosa da raccogliere: toglilo prima'}
 for(const u of urtiDi(v))for(const q of corpi())if(q.x+.22>x+u[0]&&q.x-.22<x+u[3]&&q.z+.22>z+u[2]&&q.z-.22<z+u[5]&&q.y+1.25>y+u[1]&&q.y+.05<y+u[4])return q==P?'Ci sei sopra: spostati':'C\'è un amico proprio lì';
 if(p.b&&!haBanco())return'Prima costruisci un banco da lavoro';if(!costa(p.c))return`Servono ${paroleCosto(p.c)}`;return null}
const versoPezzo=()=>(Math.round(yaw/(PI/2))+cs.gira&3);
function piazza(c){const r=versoPezzo(),no=vieta(c,cs.tipo,r);if(no)return avviso(no,1800),false;const k=chiave(...c),v=cs.tipo|r<<6;for(const[m,q]of PEZZI[cs.tipo].c)RS.borsa[m]-=q;RF.metti(k,v);segna(k,v);vediBorsa();RS.messi++;rumoreFx(.09,cs.tipo==3||cs.tipo==4?900:420,.8,'lowpass',160);vibra(10);sprizza(c[0]+.5,c[1]+.3,c[2]+.5,'#fff0d0',4,1.4);if(cs.tipo==27)avviso('Banco pronto: ora puoi fare rame, cristallo e campane',3400);if(cs.tipo==32)scriviCartello(k);return true}
function leva(k){const v=RF.b.get(k);if(!v)return;const p=PEZZI[v&63],[x,y,z]=daChiave(k);if(hypot(x+.5-P.x,y+.5-P.y-.7,z+.5-P.z)>8.5)return avviso('Troppo lontano',1500);if((v&63)==26&&(casse.get(k)||[]).some(n=>n))return avviso('Prima svuota il baule',2200);RF.metti(k,0);segna(k,0);if(testi.has(k)){testo(k,null);segnaTesto(k,null)}for(const[m,q]of p.c)guadagna(m,q,1);fx.passo();vibra(10);sprizza(x+.5,y+.5,z+.5,'#e8dcc4',7,2)}
/* ogni modifica va nella stanza, o nel salvataggio se si gioca da soli */
function segna(k,v){if(online())RETE.blocco(k,v);else{v?RS.solo.b[k36(k)]=v:delete RS.solo.b[k36(k)];salvaT=max(salvaT,.01)}}
function segnaTesto(k,x){if(online())RETE.testo(k,x);else{x?RS.solo.s[k36(k)]=x:delete RS.solo.s[k36(k)];salvaT=max(salvaT,.01)}}
/* dove si mira: raggio dallo schermo, oppure la cella davanti ai piedi */
const _rg=new T.Raycaster(),_nd=new T.Vector2();
function miraDa(sx,sy){_nd.set(sx/innerWidth*2-1,1-sy/innerHeight*2);_rg.setFromCamera(_nd,cam);const o=_rg.ray.origin,d=_rg.ray.direction;return RF.raggio(o.x,o.y,o.z,d.x,d.y,d.z,cs.on&&!prima?17:10)}
const vicinoAMe=c=>c&&hypot(c[0]+.5-P.x,c[1]+.5-P.y-.7,c[2]+.5-P.z)<=7.6;
/* con la barra aperta il centro libero dello schermo è più in alto */const altoMira=()=>innerWidth<innerHeight?.42:.32;
function mirino(){const m=miraDa(innerWidth/2,innerHeight*altoMira());if(cs.togli){if(m&&m.k!=null&&vicinoAMe(daChiave(m.k)))return m;const d=RF.raggio(P.x,P.y+.7,P.z,-sin(yaw),0,-cos(yaw),3)||RF.raggio(P.x,P.y+.3,P.z,-sin(yaw)*.8,-.6,-cos(yaw)*.8,3);return d&&d.k!=null?d:null}
 if(m&&vicinoAMe(m.da)&&hypot(m.da[0]+.5-P.x,m.da[2]+.5-P.z)>.75)return m;const x=floor(P.x-sin(yaw)*1.7),z=floor(P.z-cos(yaw)*1.7),y0=floor(P.y+.6);for(let y=y0-1;y<y0+4;y++)if(!RF.oc.has(chiave(x,y,z))&&appoggio(x,y,z)&&!(inTerra(x+.5,z+.5,-.2)&&y<floor(suolo(x+.5,z+.5)+.6)))return{k:null,da:[x,y,z]};return null}
function fai(){const m=cs.mira;if(!m)return avviso(cs.togli?'Avvicinati a un pezzo':'Guarda dove vuoi metterlo',1500);cs.togli?leva(m.k):piazza(m.da)}
function tocca(x,y){const m=miraDa(x,y);if(!m)return;if(cs.togli)m.k!=null&&leva(m.k);else m.da&&piazza(m.da)}
/* sagoma del pezzo che si sta per mettere */
const sagoma=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.55,depthWrite:false})),cornice=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.03,1.03,1.03)),new T.LineBasicMaterial({color:'#ffffff'}));sagoma.visible=cornice.visible=false;S.add(sagoma,cornice);
function vediSagoma(){const m=cs.on&&libera()?cs.mira:null;sagoma.visible=cornice.visible=!!m;if(!m)return;const c=cs.togli?daChiave(m.k):m.da,no=!cs.togli&&vieta(c,cs.tipo,versoPezzo());cornice.position.set(c[0]+.5,c[1]+.5,c[2]+.5);cornice.material.color.set(cs.togli||no?'#ff5a4a':'#ffffff');if(cs.togli){sagoma.visible=false;return}
 const id=cs.tipo+'|'+versoPezzo();if(sagoma.id_!=id){sagoma.id_=id;const M_=muratore();M_.r=versoPezzo();PEZZI[cs.tipo].f(M_,0);sagoma.geometry.dispose();const g=sagoma.geometry=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(M_.p,3));g.setAttribute('color',new T.Float32BufferAttribute(M_.c,3))}sagoma.position.set(...c);sagoma.material.color.set(no?'#ff8a7a':'#ffffff')}
function apriBarra(si){cs.on=si;cs.togli=false;cs.mira=null;modo('costr',si);$('togli').setAttribute('aria-pressed',false);if(si){scaffale(cs.scaf);if(!prima)pit=max(pit,.42);if(!RS.visto){RS.visto=1;salvaRS();avviso('Scegli un pezzo, poi tocca dove vuoi metterlo',4200)}}}
function scaffale(n){cs.scaf=n;const N=$('scaffali'),B=$('pezzi');N.innerHTML='';SCAFFALI.forEach(([nome],i)=>{const b=document.createElement('button');b.textContent=nome;b.setAttribute('aria-pressed',i==n);b.onclick=()=>scaffale(i);N.append(b)});const x=document.createElement('button');x.textContent='Chiudi';x.className='chiudi';x.onclick=()=>apriBarra(false);N.append(x);
 B.innerHTML='';SCAFFALI[n][1].forEach(i=>{const p=PEZZI[i],b=document.createElement('button'),im=new Image(),a=document.createElement('b'),c=document.createElement('span');im.src=figurina(i);im.alt='';a.textContent=p.n;c.innerHTML=p.c.map(([m,q])=>`<i style="background:${MAT[m].c}"></i>${q}`).join(' ');b.dataset.i=i;b.setAttribute('aria-label',`${p.n}, costa ${paroleCosto(p.c)}`);b.append(im,a,c);b.setAttribute('aria-pressed',i==cs.tipo);b.onclick=()=>{cs.tipo=i;cs.togli=false;$('togli').setAttribute('aria-pressed',false);for(const e of B.children)e.setAttribute('aria-pressed',e==b);if(!costa(p.c))avviso(`${p.n}: servono ${paroleCosto(p.c)}`,2000)};B.append(b)});B.scrollLeft=0;vediBorsa()}

/* ---------- Oggetti che si usano ---------- */
const NOMI_USO={porta:v=>v>>8?'Chiudi':'Apri',letto:()=>'Riposa',baule:()=>'Apri',cartello:()=>'Scrivi',campana:()=>'Suona',banco:()=>'Lavora'};
function usa(k){const v=RF.b.get(k);if(!v)return;const u=PEZZI[v&63].u,[x,y,z]=daChiave(k);
 if(u=='porta'){const w=v^256;RF.metti(k,w);segna(k,w);rumoreFx(.16,w>>8?500:260,.6,'lowpass',140)}
 else if(u=='campana'){suonaCampana(k);online()&&RETE.suona(k)}
 else if(u=='banco'){cs.scaf=0;apriBarra(true)}
 else if(u=='cartello')scriviCartello(k);
 else if(u=='baule')apriBaule(k);
 else if(u=='letto'){RS.letti[RETE.codice||'solo']=[P.x,P.y,P.z];salvaRS();const notte=nottePiena()>.3;if(notte&&!online())velo(()=>{RS.solo.ora=0;oraSolo=0;cieloT=0;avviso('Buongiorno. Ripartirai da questo letto',3200)});else avviso('Da ora riparti da questo letto',2600)}}
function suonaCampana(k){const[x,y,z]=daChiave(k);fx.campana(294);sprizza(x+.5,y+.8,z+.5,'#ffe39a',9,2.4)}
function scriviCartello(k){chiedi('Cosa scrivi sul cartello?',testi.get(k)&&testi.get(k).x||'',24,'Scrivi',x=>{testo(k,x||null);segnaTesto(k,x||null)})}
function testo(k,x){const o=testi.get(k);if(o)viaScritta(o.s);if(!x)return testi.delete(k);const s=scritta(String(x).slice(0,24),{fondo:'#efe3c6',c:'#4a3326',alto:.34}),[a,b,c]=daChiave(k);s.position.set(a+.5,b+1.25,c+.5);RF.g.add(s);testi.set(k,{x:String(x).slice(0,24),s})}
function apriBaule(k){const c=()=>casse.get(k)||[0,0,0,0,0,0],muovi=(m,q)=>{/* q > 0 mette, q < 0 prende */if(online())return RETE.cassa(k,m,q,fatto=>{fatto&&guadagna(m,-fatto,1);setTimeout(()=>RF.on&&!scena&&apriBaule(k),60)});const n=[...c()],d=q>0?min(q,RS.borsa[m]):-min(-q,n[m]);n[m]+=d;casse.set(k,n);RS.solo.c[k36(k)]=n;guadagna(m,-d,1);apriBaule(k)};
 const n=c();scegli('Baule',[...MAT.flatMap((M_,m)=>[...(n[m]?[[`Prendi ${min(20,n[m])} ${M_.n.toLowerCase()}`,`Nel baule: ${n[m]}`,()=>muovi(m,-min(20,n[m]))]]:[])]),...MAT.flatMap((M_,m)=>RS.borsa[m]?[[`Metti ${min(20,RS.borsa[m])} ${M_.n.toLowerCase()}`,`Ne hai ${RS.borsa[m]}`,()=>muovi(m,min(20,RS.borsa[m]))]]:[]),['Chiudi','',()=>{}]])}
function cercaUso(){let b=null,m=1.9;for(let a=floor(P.x)-2;a<=floor(P.x)+2;a++)for(let c=floor(P.z)-2;c<=floor(P.z)+2;c++){const l=RF.col.get((a+256)*512+c+256);if(l)for(const k of l){const p=PEZZI[RF.b.get(k)&63];if(!p.u)continue;const[x,y,z]=daChiave(k);if(abs(y-P.y)>1.3)continue;const dx=x+.5-P.x,dz=z+.5-P.z,d=hypot(dx,dz),av=d>.3?(dx*sin(direz)+dz*cos(direz))/d:1,q=d-av*.35;if(d<1.9&&q<m){m=q;b=k}}}return b}

/* ---------- Giorno e notte: un giro ogni quindici minuti, uguale per tutti nella stanza ---------- */
const GIRO=900,NOTTE={alto:'#0d1a4a',oriz:'#3f6590',fondo:'#1c2c5c',sole:'#9fc0ff',neb:.0075,luce:.92,erbaA:'#1d4a55',erbaB:'#4c8a86',lum:'#93abdc',omb:'#36477f'},SERA={alto:'#7f6f9c',oriz:'#f4b486',fondo:'#6f5570',sole:'#ffb070',erbaA:'#5c6a38',erbaB:'#b8a854',lum:'#ffd8a8',omb:'#6a5784'};
const oraDi=()=>(online()?adesso()/1000%GIRO:RS.solo.ora%GIRO)/GIRO,nottePiena=(h=oraDi())=>liscio(.6,.7,h)*(1-liscio(.9,.99,h));
function cielo_(){const h=oraDi(),n=nottePiena(h),s=max(liscio(.54,.62,h)*(1-liscio(.64,.7,h)),liscio(.9,.94,h)*(1-liscio(.96,1,h)))*.85,m=MOODS[0];for(const k of['alto','oriz','fondo','sole','lum','omb'])U[k].value.set(m[k]).lerp(col2.set(NOTTE[k]),n).lerp(col2.set(SERA[k]),s);U.ea.value.set(m.erbaA).lerp(col2.set(NOTTE.erbaA),n).lerp(col2.set(SERA.erbaA),s);U.eb.value.set(m.erbaB).lerp(col2.set(NOTTE.erbaB),n).lerp(col2.set(SERA.erbaB),s);U.neb.value=lerp(m.neb,NOTTE.neb,n)*.8;U.luce.value=n*NOTTE.luce;punto.intensity=.25+n*1.3;raggi.forEach(r=>{r.material.color.copy(U.sole.value);r.material.opacity=lerp(.2,.05,n)});brume.forEach((b,k)=>b.material.color.copy(U.fondo.value).lerp(U.oriz.value,.5-k*.04))}
/* chiarore delle lanterne sul terreno */
const chiarori=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:alone,color:'#ffb060',transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1}),48);chiarori.frustumCulled=false;chiarori.count=0;chiarori.renderOrder=1;S.add(chiarori);let luciN='';
function vediChiarori(){let i=0;for(const[k,f]of RF.luci){if(i>=48)break;const[x,y,z]=daChiave(k),h=quota(x+.5,z+.5,y);if(h<-90||y-h>3)continue;D.position.set(x+.5,h+.06,z+.5);D.rotation.set(0,0,0);D.scale.set(f*1.5,1,f*1.5);D.updateMatrix();chiarori.setMatrixAt(i++,D.matrix)}chiarori.count=i;chiarori.instanceMatrix.needsUpdate=true}

/* ---------- Entrare e uscire ---------- */
function apriRifugio(){const F=datiRifugio();pulisci();giraLibero=false;audio.capo=0;costruisci(0,F);soffi=[];cristalli=[];fissi=[];applica(0);RF.svuota();testi.forEach(o=>viaScritta(o.s));testi.clear();casse.clear();RF.on=true;creaNodi();modo('casa',true);prima=false;apriBarra(false);oraSolo=0;cieloT=0;luciN='';
 posti.va&&fissi.push({x:posti.va.x,z:posti.va.z,r:1.7,nome:'Guarda',se:()=>!cs.on,fa:()=>affacciati()});fissi.push({get x(){return P.x},get z(){return P.z},r:1,nome:'Usa',se:()=>uso!=null&&!cs.on,fa(){usa(uso)}});
 parti2(F.liv.via,'Il rifugio',online()?`Stanza ${RETE.codice}`:'La terrazza libera');BR.visible=false;fumo.forEach(f=>f.visible=false);vestiIo();vediBorsa();yaw=.35;
 if(!online()){for(const k in RS.solo.b)RF.metti(da36(k),RS.solo.b[k]);for(const k in RS.solo.s)testo(da36(k),RS.solo.s[k]);for(const k in RS.solo.c)casse.set(da36(k),RS.solo.c[k])}riparti();
 tardi(()=>obiettivo(RS.messi?'':'Batti col piccone su alberi e sassi per raccogliere materiale'),2600);$('frasi').style.display=online()?'':'none'}
/* si riparte dal letto, se c'è ancora posto */
function riparti(){const l=RS.letti[RETE.codice||'solo'];if(l&&!RF.urta(l[0],l[2],l[1]+.56,l[1]+1.3,.24)&&quota(l[0],l[2],l[1]+.5)>-90){P.x=l[0];P.z=l[2];P.y=quota(l[0],l[2],l[1]+.5)}else{let y=quota(P.x,P.z,0);for(let i=0;i<30&&RF.urta(P.x,P.z,y+.56,y+1.3,.24);i++)y=quota(P.x,P.z,y+1);P.y=y}P.vy=0;taglio=true;sicuro={x:P.x,z:P.z}}
function vestiIo(){if(io){io.via();io=null}mir.visible=!RS.volto;if(RS.volto){io=esploratore(RS.volto);io.k=ultimoColpo}}
function lasciaRifugio(){if(!RF.on)return;salvaRS();RF.on=false;cs.on=false;modo('casa',false);modo('costr',false);modo('atrio',false);if(io){io.via();io=null}mir.visible=E.visible=true;BR.visible=true;fumo.forEach(f=>f.visible=true);amici.forEach(a=>a.f.via());amici.clear();RF.svuota();testi.forEach(o=>viaScritta(o.s));testi.clear();sagoma.visible=cornice.visible=false;chiarori.count=0;nodi=[];prima=false;$('piu').classList.remove('su');vedi();RETE.esci()}

/* ---------- Ogni istante ---------- */
function muoviRifugio(dt){if(!RF.on)return;RS.solo.ora+=online()?0:dt;if((cieloT-=dt)<0){cieloT=.2;cielo_();const s=[...RF.luci.keys()].join();if(s!=luciN){luciN=s;vediChiarori()}chiarori.material.opacity=.1+.75*U.luce.value;chiarori.visible=chiarori.count>0;
  if(uso==null||!RF.b.has(uso)||1){uso=cs.on?null:cercaUso();const f=fissi[fissi.length-1];if(uso!=null&&f)f.nome=NOMI_USO[PEZZI[RF.b.get(uso)&63].u](RF.b.get(uso))}
  const n=1+amici.size;$('prof').textContent=online()?(RETE.viva?`${n} in gioco`:'Senza rete'):'Da soli'}
 /* poche zone alla volta: niente scatti quando si carica una stanza grande */
 if(RF.sporchi.size){let q=RF.sporchi.size>8?5:3;const o=[...RF.sporchi].sort((a,b)=>dz_(a)-dz_(b));for(const id of o){if(q--<=0)break;RF.sporchi.delete(id);RF.zona(id)}}
 const T0=adesso();for(const n of nodi){if(n.sc>0){n.sc=max(0,n.sc-dt*3.2);const a=sin(n.sc*18)*n.sc*.07;n.g.rotation.set(a,n.ry,a*.7)}if(n.fino){if(n.giu>0){n.giu-=dt*2.6;n.g.scale.setScalar(n.tipo?max(.01,n.giu):max(.01,n.giu)*n.s);if(n.giu<=0)n.g.visible=false}else if(T0>n.fino&&hypot(P.x-n.x,P.z-n.z)>n.r0+.5&&!RF.urta(n.x,n.z,n.y,n.y+2,.4)){n.fino=0;n.col=0;n.su=.01;n.g.visible=true;n.o[2]=n.r0}}else if(n.su){n.su=min(1,n.su+dt*1.6);n.g.scale.setScalar(liscio(0,1,n.su)*(n.tipo?1:n.s)+.001);if(n.su>=1)n.su=0}}
 if((cs.q-=dt)<0){cs.q=.08;cs.mira=cs.on?mirino():null;vediSagoma()}
 if(fendT>0&&!muoviRifugio.att){nColpi++;io&&io.colpisci()}muoviRifugio.att=fendT>0;
 if(io)io.muovi(dt,{x:P.x,y:P.y,z:P.z,d:direz,v:P.v,aria:!aTerra,vy:P.vy,plana,su:0});
 for(const a of amici.values())muoviAmico(a,dt);if(online())RETE.manda(dt);
 if(salvaT>0&&(salvaT+=dt)>2){salvaT=0;if(!salvaRS())avviso('Memoria del telefono piena: il rifugio non si salva',4000)}}
const dz_=id=>{const a=Math.round(id/1000);return hypot(a*PZ+6-P.x,(id-a*1000)*PZ+6-P.z)};
/* l'amico si muove un quarto di secondo indietro, tra due posizioni ricevute: niente scatti */
function statoAmico(id,o){let a=amici.get(id);if(!o){if(a){a.f.via();amici.delete(id);RF.on&&avviso(`${a.nome} ha lasciato il rifugio`,2200)}return}
 const nome=String(o.n||'Amico').slice(0,14),volto=clamp(floor(+o.a||0),0,7);if(a&&(a.nome!=nome||a.volto!=volto)){a.f.via();a.f=esploratore(volto,nome);a.nome=nome;a.volto=volto}
 if(!a){a={nome,volto,f:esploratore(volto,nome),c:[],v:0,x:null,d:0,visto:0};amici.set(id,a);a.f.g.visible=false;avviso(`${nome} è nel rifugio`,2200);fx.seme()}
 a.visto=+o.t||0;const s=String(o.s||'').split(',').map(Number);if(s.length>=8&&s.every(isFinite)){const c={q:performance.now(),x:s[0]/100,y:s[1]/100,z:s[2]/100,d:s[3]/100,f:s[4],n:s[5],fr:s[6],vy:s[7]/10};if(a.n!=null&&a.n!=c.n)a.f.colpisci();a.n=c.n;if(a.fr!=null&&a.fr!=c.fr&&c.fr>0)a.f.dice(FRASI[c.fr%10]||'...');a.fr=c.fr;const u=a.c[a.c.length-1];if(u&&hypot(u.x-c.x,u.z-c.z)>9)a.c=[];else if(u&&c.q-u.q>600)a.c=[{...u,q:c.q-220}];a.c.push(c);if(a.c.length>8)a.c.shift()}}
function muoviAmico(a,dt){if(!a.c.length)return;const q=performance.now()-260,c=a.c;while(c.length>2&&c[1].q<=q)c.shift();const A=c[0],B=c[1]||A,k=B==A?0:clamp((q-A.q)/max(1,B.q-A.q)),x=lerp(A.x,B.x,k),y=lerp(A.y,B.y,k),z=lerp(A.z,B.z,k),d=A.d+atan2(sin(B.d-A.d),cos(B.d-A.d))*k,w=B!=A&&k<1?hypot(B.x-A.x,B.z-A.z)/max(.05,(B.q-A.q)/1000):0;if(a.x==null){a.d=d}a.x=x;a.y=y;a.z=z;a.v=lerp(a.v,min(w,7),1-Math.exp(-dt*9));a.d=gira(a.d,d,1-Math.exp(-dt*14));a.f.g.visible=true;const lo=hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z);if(lo>10.5)a.f.lontano(true);else if(lo<9.5)a.f.lontano(false);const u=k>.5?B:A;a.f.muovi(dt,{x,y,z,d:a.d,v:a.v,aria:u.f&1,plana:u.f&2,vy:u.vy})}
/* obiettivo in terza persona che non entra nei muri, o vista dagli occhi */
function cameraRifugio(cx,cy,cz,gx,gy,gz){if(prima){const h=RS.volto==1?1:1.22,X=P.x,Y=P.y+h,Z=P.z;return[X,Y,Z,X-sin(yaw)*cos(pit),Y-sin(pit),Z-cos(yaw)*cos(pit),1]}
 if(cs.on)gy+=altoMira()<.4?-.8:.25;let dx=cx-gx,dy=cy-gy,dz=cz-gz;const L=hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;/* il punto guardato deve stare fuori dai muri */if(RF.oc.size){if(RF.oc.has(chiave(floor(gx),floor(gy),floor(gz)))){gx=P.x;gz=P.z;if(RF.oc.has(chiave(floor(gx),floor(gy),floor(gz))))gy=P.y+.9;dx=cx-gx;dy=cy-gy;dz=cz-gz;const l=hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l}let m=L;for(let s=.2;s<L+.3;s+=.12){const k=RF.oc.get(chiave(floor(gx+dx*s),floor(gy+dy*s),floor(gz+dz*s)));if(k!=null){const p=PEZZI[RF.b.get(k)&63];if(p.cubo||p.due!='dietro'&&p.urti.length&&p.urti[0][4]>.7){m=max(.25,s-.35);break}}}cs.d=m<(cs.d??L)?m:lerp(cs.d??L,m,.12);const l=min(m,cs.d);cx=gx+dx*l;cy=gy+dy*l;cz=gz+dz*l;return[cx,cy,cz,gx,gy,gz,l<1.05?2:0]}return[cx,cy,cz,gx,gy,gz,0]}

/* ---------- Schermate ---------- */
function chiedi(titolo,valore,lung,ok,poi,annulla){const C=$('chiedi'),i=$('risposta');$('domanda').textContent=titolo;i.value=valore;i.maxLength=lung;$('chiediOk').textContent=ok;modo('chiede',true);tl={x:0,y:0};const fine=x=>{modo('chiede',false);i.blur();$('chiediOk').onclick=$('chiediNo').onclick=C.onsubmit=null;x==null?annulla&&annulla():poi(x)};C.onsubmit=e=>{e.preventDefault();fine(i.value.trim())};$('chiediNo').onclick=()=>fine(null);setTimeout(()=>i.focus(),50)}
function atrio(si){if(si&&RF.on&&online())RETE.saluta();pausa=si&&RF.on;modo('atrio',si);if(si){vediAtrio();$('atrio').scrollTop=0}else salvaRS()}
const voltiScelta=()=>{const V=$('voltiScelta');V.innerHTML='';ESPLORATORI.forEach(([n],i)=>{const b=document.createElement('button'),im=new Image(),s=document.createElement('span');im.src=`volti/${i}.webp`;im.alt='';s.textContent=n;b.append(im,s);b.setAttribute('aria-pressed',i==RS.volto);b.onclick=()=>{RS.volto=i;salvaRS();voltiScelta();if(RF.on){vestiIo();online()&&RETE.presenza()}};V.append(b)})};
function vediAtrio(msg=''){const dentro=RF.on,R_=online();$('atrioTesto').textContent=dentro?(R_?'Dai questo codice agli amici: possono entrare in otto.':'Stai giocando da solo. Il rifugio resta su questo telefono.'):'Raccogli legno e pietra, costruisci case, trova gli amici con un codice.';$('codice').textContent=dentro&&R_?RETE.codice:'';$('codice').style.display=dentro&&R_?'':'none';
 $('chiSiete').textContent=dentro&&R_?`Nel rifugio: ${[RS.nome||'Tu',...[...amici.values()].map(a=>a.nome)].join(', ')}.`:'';$('nome').value=RS.nome;voltiScelta();$('atrioMsg').textContent=msg;
 $('fuori').style.display=dentro?'none':'';$('dentro').style.display=dentro?'':'none';const ok=RETE.pronta();$('crea').disabled=$('entra').disabled=!ok;if(!ok&&!dentro&&!msg)$('atrioMsg').textContent='Le stanze con gli amici non sono ancora collegate in questa versione. Da solo puoi già costruire.';
 $('solo').firstChild.textContent=RS.messi?'Continua da solo':'Gioca da solo';const S_=$('stanze');S_.innerHTML='';if(!dentro&&ok)RS.stanze.forEach(c=>{const b=document.createElement('button');b.textContent=`Torna nella stanza ${c}`;b.onclick=()=>vaiStanza(c);S_.append(b)});$('rmusica').textContent='Musica: '+(audio.musica?'sì':'no');$('rvoci').textContent='Voci: '+(audio.voci?'sì':'no')}
const prendiNome=()=>{RS.nome=$('nome').value.trim().slice(0,14);salvaRS();return RS.nome};
$('nome').onchange=()=>{prendiNome();RF.on&&online()&&RETE.presenza()};
async function vaiStanza(codice){if(!prendiNome()){$('nome').focus();return vediAtrio('Prima scrivi il tuo nome.')}if(vaiStanza.va)return;vaiStanza.va=1;accendiAudio();$('atrioMsg').textContent=codice?'Entro nella stanza...':'Creo la stanza...';for(const b of['crea','entra','solo'])$(b).disabled=true;
 try{const c=await RETE.apri(codice);RS.stanze=[c,...RS.stanze.filter(x=>x!=c)].slice(0,4);salvaRS();velo(()=>{modo('titolo',false);modo('atrio',false);pausa=false;apriRifugio();RETE.ascolta();if(!codice)tardi(()=>avviso(`Il codice della stanza è ${c}. Lo ritrovi nel menu`,6000),3200)})}catch(e){RETE.esci();vediAtrio(e.umano||'Non riesco a collegarmi. Controlla internet e riprova.')}finally{vaiStanza.va=0;$('solo').disabled=false;const ok=RETE.pronta();$('crea').disabled=$('entra').disabled=!ok}}
$('amici').onclick=()=>{accendiAudio();atrio(true)};$('dalPannello').onclick=()=>{menu(false);atrio(true)};
$('crea').onclick=()=>vaiStanza(null);$('entra').onclick=()=>{if(!prendiNome()){$('nome').focus();return vediAtrio('Prima scrivi il tuo nome.')}chiedi('Codice della stanza','',6,'Entra',x=>{x=x.toUpperCase().replace(/[^A-Z0-9]/g,'');if(x.length!=6)return vediAtrio('Il codice ha sei lettere o numeri.');vaiStanza(x)})};
$('solo').onclick=()=>{prendiNome();accendiAudio();velo(()=>{RETE.esci();modo('titolo',false);modo('atrio',false);pausa=false;apriRifugio()})};
$('atrioIndietro').onclick=()=>atrio(false);$('riprendiR').onclick=()=>atrio(false);
$('lascia').onclick=()=>{velo(()=>{lasciaRifugio();pausa=false;if(stato.foglio&&stato.foglio.qui)apriFoglio(stato.foglio.n,stato.foglio.k);else tornaStoria()})};
$('rmusica').onclick=()=>{audio.musica=!audio.musica;vediAtrio()};$('rvoci').onclick=()=>{audio.voci=!audio.voci;if(!audio.voci)zitta();vediAtrio()};
$('vista').onclick=()=>{prima=!prima;$('vista').textContent=prima?'Da dietro':'Dagli occhi';if(!prima)pit=clamp(pit,.1,.6);else pit=clamp(pit-.1,-.3,.5);taglio=true};
$('frasi').onclick=()=>scegli('Di\' agli amici',[...FRASI.map((f,i)=>[f,'',()=>{fraseN=(floor(fraseN/10)%90+1)*10+i;io&&io.dice(f);RETE.saluta();avviso(`Hai detto: ${f}`,1600)}]),['Chiudi','',()=>{}]]);
for(const[id,f]of[['costruisci',()=>libera()&&apriBarra(true)],['gira',()=>{cs.gira=cs.gira+1&3;cs.q=0}],['togli',()=>{cs.togli=!cs.togli;$('togli').setAttribute('aria-pressed',cs.togli);cs.q=0}]]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();f()});$(id).addEventListener('click',e=>{if(e.detail===0)f()})}
/* un tocco breve sulla scena mette o toglie il pezzo proprio lì */
{const C=$('c'),giu={};C.addEventListener('pointerdown',e=>{giu[e.pointerId]={x:e.clientX,y:e.clientY,q:performance.now()}});C.addEventListener('pointerup',e=>{const g=giu[e.pointerId];delete giu[e.pointerId];if(g&&RF.on&&cs.on&&libera()&&performance.now()-g.q<280&&hypot(e.clientX-g.x,e.clientY-g.y)<12)tocca(e.clientX,e.clientY)});C.addEventListener('pointercancel',e=>delete giu[e.pointerId])}
