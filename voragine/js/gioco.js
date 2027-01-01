/* Regole del gioco: comandi, dialoghi, capitoli, discese, finali */
const body=document.body,sogliaSemi=30;
/* semi di ogni strato: sulla terrazza, nella caduta, oltre i ponti, nelle vedute */
const semiDi=i=>[...Array.from({length:[6,3,3,3,0,0][i]},(_,k)=>`c${i+1}-${k}`),...(i?[0,1,2,3,4].map(k=>`d${i}-${k}`):[]),...(i<5?[0,1,2,3]:[0,1]).map(k=>`e${i+1}-${k}`),...(i<5?['a','b']:['a']).map(k=>`w${i+1}-${k}`)],presi=i=>semiDi(i).filter(k=>stato.semi[k]).length;
/* ---------- Salvataggio (resta solo su questo dispositivo) ---------- */
const nuovoStato=()=>({cap:0,max:0,semi:{},spesi:0,voce:true,finali:{},doni:{},incontro:0,fogli:{},ink:{},inch:0,banco:{},foglio:null,quad:0,uscita:-1,ore:0});
let stato=nuovoStato(),salvata=false;try{const s=JSON.parse(localStorage.getItem('voragine'));if(s&&s.semi){stato={...nuovoStato(),...s};salvata=true}}catch{}
const salva=()=>{try{localStorage.setItem('voragine',JSON.stringify(stato))}catch{}};
const mieiSemi=()=>Object.keys(stato.semi).length-stato.spesi;

/* ---------- Particelle ---------- */
const NP=420,pp=new Float32Array(NP*3),ps=new Float32Array(NP);for(let i=0;i<NP;i++){const f=i<170;pp[i*3]=f?tra(-24,24):tra(-95,95);pp[i*3+1]=f?tra(.3,7):tra(-85,5);pp[i*3+2]=f?tra(-25,18):CZ+tra(-85,60);ps[i]=f?tra(.05,.12):tra(.5,1.3)}
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('s',new T.BufferAttribute(ps,1));
const polvere=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.t,l:U.luce,h:{value:800},m:{value:alone}},
 vertexShader:'attribute float s;uniform float t,h;varying float k;void main(){vec3 p=position;p.x+=sin(t*.4+p.y*3.)*1.2;p.y+=sin(t*.5+p.x)*.7;vec4 q=modelViewMatrix*vec4(p,1.);k=.5+.5*sin(t*1.6+p.x*7.);gl_PointSize=min(60.,s*h*2.4/-q.z);gl_Position=projectionMatrix*q;}',
 fragmentShader:'uniform sampler2D m;uniform float l;varying float k;void main(){vec4 c=texture2D(m,gl_PointCoord);gl_FragColor=vec4(mix(vec3(1.,.95,.7),vec3(.5,1.,.95),l),c.a*k*(.35+l*.65));}'}));polvere.frustumCulled=false;S.add(polvere);
const scintille=Array.from({length:36},()=>{const s=aloneLuce('#fff',.4);s.visible=false;S.add(s);return{s,v:V(0,0,0),k:0}});let iSc=0;
const sprizza=(x,y,z,c,n=8,f=3)=>{for(let i=0;i<n;i++){const p=scintille[iSc++%36];p.s.position.set(x,y,z);p.s.material.color.set(c);p.v.set((Math.random()-.5)*f*2,Math.random()*f+1,(Math.random()-.5)*f*2);p.k=1;p.s.visible=true}};
/* colonna di luce che indica dove andare */
const faro=new T.Mesh(new T.PlaneGeometry(1.5,16),new T.MeshBasicMaterial({map:fascio,color:'#ffe08a',transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.5,side:T.DoubleSide}));faro.visible=false;S.add(faro);
let meta=null;const vai=(x,z)=>{meta=x==null?null:{x,z}};

/* ---------- Interfaccia ---------- */
let volti=false,ferita=0,vita=5,msgT=0,scopo='',fase='titolo',pausa=false,scossa=0,invuln=0;
const vedi=()=>{$('vita').innerHTML=Array.from({length:vmax()},(_,i)=>{const p=i<vita;return`<svg viewBox="0 0 21 27" fill="none" stroke="#fff" stroke-width="1.8"><path d="M7 5a3.5 3.5 0 0 1 7 0"/><path d="M4 8h13l1.5 14h-16z" fill="${p?'#ff7a4d':'#10294c80'}"/><path d="M3 24.5h15"/>${p?'<path d="M10.5 11c3 4 3 7 0 8-3-1-3-4 0-8z" fill="#ffe08a" stroke="none"/>':''}</svg>`}).join('');$('vita').setAttribute('aria-label',`Vita: ${vita} lanterne su ${vmax()}`);$('semi').textContent=MO?`Tesori ${RS.tesori}`:FO?`Inchiostro ${stato.inch}`:`Semi di luce ${mieiSemi()}`};
const scrivi=x=>{$('msg').textContent=x;$('msg').style.opacity=x?1:0};
const obiettivo=x=>{scopo=x;clearTimeout(msgT);scrivi(x)},avviso=(x,ms=3200)=>{clearTimeout(msgT);scrivi(x);msgT=setTimeout(()=>scrivi(scopo),ms)};
const modo=(n,si)=>body.classList.toggle(n,si);
const velo=(f,poi)=>{$('velo').style.opacity=1;setTimeout(()=>{f();setTimeout(()=>{$('velo').style.opacity=0;poi&&poi()},60)},calma?30:520)};
function applica(i){const m=MOODS[i];for(const k of['alto','oriz','fondo','sole','lum','omb'])U[k].value.set(m[k]);U.neb.value=m.neb;U.luce.value=m.luce;U.strato.value=i;U.ea.value.set(m.erbaA);U.eb.value.set(m.erbaB);
 punto.intensity=.35+m.luce*1.5;raggi.forEach(r=>{r.material.color.set(m.sole);r.material.opacity=m.luce==1?.08:.2});brume.forEach((b,k)=>b.material.color.set(m.fondo).lerp(col2.set(m.oriz),.5-k*.04))}
function cartello(i,sopra,sotto){$('carta').innerHTML='';const a=document.createElement('p'),b=document.createElement('h2');a.textContent=sopra;b.textContent=sotto;$('carta').append(a,b);$('carta').style.opacity=1;setTimeout(()=>$('carta').style.opacity=0,2600)}

/* ---------- Dialoghi con voce e labiale ---------- */
let scena=null,riga=0,lett=0,dopo=null,taglio=false,attesa=0;
const righeDi=(id,salto=[])=>SCENE[id].map(([c,x],i)=>({c,x,id:`${id}_${i}`,sc:id})).filter((_,i)=>!salto.includes(i));
function parla(id,f){zittaVolo();scena=typeof id=='string'?righeDi(id):id;riga=-1;dopo=f;modo('dialogo',true);tl={x:0,y:0};idL=null;P.v=0;
 const v=volto_a();if(v)direz=atan2(v.x-P.x,v.z-P.z);Q.x=P.x+sin(direz+1.05)*1.35;Q.z=P.z+cos(direz+1.05)*1.35;if(!inTerra(Q.x,Q.z,.3)){Q.x=P.x+sin(direz-1.05-PI*.5)*1.2;Q.z=P.z+cos(direz-1.05-PI*.5)*1.2}bv=0;avanti()}
function avanti(){if(!scena)return;if(riga>=0&&lett<scena[riga].x.length){lett=999;return}if(++riga>=scena.length)return chiudi();const r=scena[riga];lett=0;attesa=0;taglio=true;
 const ignota=r.c=='E'&&!stato.voce;$('dia').children[0].textContent=ignota?'Una vecchia signora':NOMI[r.c];$('dia').children[1].textContent='';
 if(ignota||r.sc=='mondo')zitta();else voce(r.id)}
function chiudi(){if(!scena)return;scena=null;zitta();modo('dialogo',false);taglio=true;yaw=yawDopo??yaw;yawDopo=null;const f=dopo;dopo=null;f&&f()}
let yawDopo=null;
$('dia').onclick=avanti;$('oltre').onclick=()=>chiudi();
/* battute al volo, senza fermare il gioco */
let voloT=[];function alVolo(id){zittaVolo();const rr=righeDi(id);const di=i=>{if(i>=rr.length){$('volo').style.opacity=0;return}const r=rr[i];$('volo').textContent=`${NOMI[r.c]}: ${r.x}`;$('volo').style.opacity=1;let fatto=0;const poi=()=>{if(fatto++)return;voloT.push(setTimeout(()=>di(i+1),320))};/* si aspetta la fine della voce; senza voce, il tempo di leggere */voloT.push(setTimeout(poi,voce(r.id,poi)?2500+r.x.length*170:900+r.x.length*78))};voloT.push(setTimeout(()=>di(0),700))}
const chiacchiera={cap:-1,k:0};const zittaVolo=()=>{voloT.forEach(clearTimeout);voloT=[];$('volo').style.opacity=0;zitta()};
const parlando=c=>scena&&riga>=0&&scena[riga].c==c&&(audio.voci&&!(c=='E'&&!stato.voce)?!audio.voce.paused&&audio.voce.currentTime>.04:lett<scena[riga].x.length);
function scegli(titolo,voci){modo('dialogo',true);$('scelte').style.display='flex';$('dia').style.visibility=$('oltre').style.visibility='hidden';$('scelte').innerHTML='';const h=document.createElement('h2');h.textContent=titolo;$('scelte').append(h);
 voci.forEach(([a,b,f,no])=>{const k=document.createElement('button'),n=document.createElement('b'),d=document.createElement('span');n.textContent=a;d.textContent=b;k.append(n,d);k.disabled=!!no;k.onclick=()=>{$('scelte').style.display='none';$('dia').style.visibility=$('oltre').style.visibility='';modo('dialogo',false);f()};$('scelte').append(k)})}

/* ---------- Comandi ---------- */
const P={x:.2,z:-18.2,y:0,vy:0,v:0},Q={x:1.7,z:-17.9};let direz=PI,yaw=0,pit=.13,dist=4.9,tl={x:0,y:0},idL=null,idC=null,o0={},c0={};const tasti={};
/* palco: il mondo è nascosto e si vede solo una scena. ripresa: il gioco va avanti e un'altra mano tiene la camera */let palco=null,ripresa=null;const cv=$('c');const SCATTO=.6;let aTerra=true,plana=false,vuolePlanare=false,doppio=false,ariaT=0,coyote=0,tempo=1,tempoT=0,campo=0,qy=0,ultimaPerf=-9,sicuro={x:0,z:0},scattoT=0,scattoD=0,fendT=0,fendFatto=true,cadutaY=0;
const occupato=()=>['dialogo','chiede','filma'].some(c=>body.classList.contains(c))||!!(MO&&MO.cala),libera=()=>fase=='gioco'&&!volti&&!scena&&!pausa&&!veduta&&!occupato();
const salta=()=>{if(!libera()||scattoT>.12)return;if(aTerra||coyote>0){P.vy=6.6+.07*piu(1);aTerra=false;coyote=0;ariaT=0;M.lead*=-1;M.vy+=.6;fx.salto();polverone(P.x,P.y,P.z,3);if(Math.random()<.25)grido(3,6);return}
 if(MO&&MO.vola)return;vuolePlanare=true;/* ogni salto in più: la piuma grigia, oppure il mestiere dell'acrobata */if(doppio<(dono(2)?1:0)+(MO&&ruolo()==6?1:0)&&!plana){doppio++;P.vy=6;M.lead*=-1;fx.salto();sprizza(P.x,P.y+.1,P.z,'#dfe8ff',7,2)}};
const rallenta=(k,s)=>{tempo=k;tempoT=s};
const schiva=()=>{if(!libera()||scattoT>-.16||!aTerra&&scattoT>-1||fendT>COLPI[colpo.n].d*.62)return;fendT=min(fendT,-.13);scattoT=SCATTO;invuln=max(invuln,.42+.05*liv_b('passo'));scattoD=direz=dirLeva()??direz;bestie.length&&allenaA(1,1);fx.schiva();polverone(P.x,P.y,P.z,5,1);
 /* schivata all'ultimo istante: il tempo rallenta e il colpo seguente vale doppio */
 const e=bestie.find(e=>e.pv>0&&(e.st=='balzo'||e.st=='carica'&&e.q<.16)&&hypot(e.x-P.x,e.z-P.z)<3.6);if(e&&t-ultimaPerf>.8){ultimaPerf=t;rallenta(.3,.75);invuln=.9;fx.perfetta();vibra(35);avviso('Schivata perfetta: colpisci ora',1500)}};
let interazioni=[],vicina=null;
const azione=()=>{if(veduta)return fineVeduta();if(fase=='discesa')return;if(scena)return avanti();if(!libera())return;if(RF.on&&cs.on)return fai();if(vicina)return vicina.fa();if(scattoT>.1||plana)return;if(fendT>0){if(1-fendT/COLPI[colpo.n].d>.3)colpo.coda=true;return}attacca()};
/* combo di tre colpi: destro, rovescio, martellata */
function attacca(){colpo.n=t-colpo.fine<.5?(colpo.n+1)%3:0;if(!aTerra)colpo.n=2;colpo.k=0;colpo.p0=[...colpo.ora];colpo.coda=false;fendT=COLPI[colpo.n].d;fendFatto=false;colpo.va=1.5;
 const d=dirLeva();if(d!=null)direz=d;let b=null,m=3.6;for(const e of[...bestie.filter(e=>e.pv>0),...cristalli.filter(c=>!c.rotto),...(RF.on?nodi.filter(n=>vivo(n)&&abs(n.y-P.y)<1.7):[])]){const q=hypot(e.x-P.x,e.z-P.z)-max(0,(e.r0||0)-.3),a=abs(atan2(sin(atan2(e.x-P.x,e.z-P.z)-direz),cos(atan2(e.x-P.x,e.z-P.z)-direz)));if(q<m&&(a<1.25||q<1.3)){m=q;b=e}}
 if(b){direz=atan2(b.x-P.x,b.z-P.z);colpo.va=clamp((m-1.05)/.2,0,8)}fx.fendente();if(Math.random()<(colpo.n==2?.9:.3))grido([0,1,7][floor(Math.random()*3)],1.1);liv.fendente&&liv.fendente()}
const dirLeva=()=>{let x=tl.x+(tasti.KeyD||tasti.ArrowRight?1:0)-(tasti.KeyA||tasti.ArrowLeft?1:0),y=tl.y+(tasti.KeyS||tasti.ArrowDown?1:0)-(tasti.KeyW||tasti.ArrowUp?1:0);return hypot(x,y)>.15?atan2(x*cos(yaw)+y*sin(yaw),-x*sin(yaw)+y*cos(yaw)):null};
const preme=(id,f)=>{$(id).addEventListener('pointerdown',e=>{e.preventDefault();f()});$(id).addEventListener('click',e=>{if(e.detail===0)f()})};
let freno=false;preme('salta',salta);preme('schiva',schiva);preme('azione',azione);
let ditoSalta=null;$('salta').addEventListener('pointerdown',e=>{freno=true;ditoSalta=e.pointerId});const molla=()=>{freno=vuolePlanare=false};for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===ditoSalta){ditoSalta=null;molla()}});
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}if(e.pointerType!='mouse'&&e.clientX<innerWidth*.5&&(e.clientY>innerHeight*.35||fase=='discesa')&&idL===null&&!volti&&!veduta){idL=e.pointerId;o0={x:e.clientX,y:e.clientY};$('leva').style.cssText=`left:${e.clientX-56}px;top:${e.clientY-56}px;bottom:auto`}else if(idC===null){idC=e.pointerId;c0={x:e.clientX,y:e.clientY}}});
cv.addEventListener('pointermove',e=>{if(e.pointerId===idL){let x=(e.clientX-o0.x)/48,y=(e.clientY-o0.y)/48,l=max(1,hypot(x,y));tl={x:x/l,y:y/l};$('leva').firstChild.style.transform=`translate(${tl.x*40}px,${tl.y*40}px)`}
 else if(e.pointerId===idC){yaw-=(e.clientX-c0.x)*.006;pit=veduta?clamp(pit-(e.clientY-c0.y)*.004,-.55,1.3):clamp(pit+(e.clientY-c0.y)*.004,RF.on?(prima?-1.25:-.5):-.12,RF.on?1.3:1);if(veduta)veduta.mano=1;c0={x:e.clientX,y:e.clientY}}});
const via=e=>{if(e.pointerId===idL){idL=null;tl={x:0,y:0};$('leva').style.cssText='';$('leva').firstChild.style.transform=''}if(e.pointerId===idC)idC=null};cv.addEventListener('pointerup',via);cv.addEventListener('pointercancel',via);
cv.addEventListener('wheel',e=>{e.preventDefault();dist=clamp(dist+e.deltaY*.006,3.2,13)},{passive:false});
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;if(e.target.tagName=='BUTTON'&&(e.code=='Space'||e.code=='Enter'))return;if(!e.repeat){if(e.code=='Space'){scena?avanti():salta();freno=true}if(e.code=='KeyE'||e.code=='KeyJ'||e.code=='Enter')azione();if(/Shift|KeyK/.test(e.code))schiva();if(e.code=='Escape'&&veduta)return fineVeduta();if(e.code=='Escape'&&fase=='gioco'&&!scena)menu(!pausa)}tasti[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{tasti[e.code]=0;if(e.code=='Space')molla()});addEventListener('blur',()=>{for(const k in tasti)tasti[k]=0});

/* ---------- Menu e mappa ---------- */
function menu(si){if(RF.on)return atrio(si);pausa=si;modo('pausa',si);if(si){foglio();quaderni()}else salva()}
function foglio(){const L=$('strati');L.innerHTML='';CAPITOLI.forEach((c,i)=>{const k=document.createElement('button'),ok=i<=stato.max;k.disabled=!ok;k.style.setProperty('--c',MOODS[i].oriz);const n=presi(i),tot=semiDi(i).length;
  const a=document.createElement('b'),b=document.createElement('span');a.textContent=ok?c.nome:'Non ancora disegnato';b.textContent=ok?`${c.m.toLocaleString('it-IT')} m, semi ${n} su ${tot}`:'';k.append(a,b);if(i==stato.cap&&!FO)k.setAttribute('aria-current','true');k.onclick=()=>{menu(false);if(i<stato.max||stato.incontro)scegli(c.nome,[[i==5?'Vai da Ersilia':'Esplora liberamente',i==5?'Il foglio aspetta sempre.':((q,d)=>q?`Bricco ti guida verso i ricordi che mancano: ${q}.`:d?'Qui hai trovato tutto. Gli altri semi sono nella caduta.':'Hai trovato tutto. Goditi il panorama.')(...['d',0].map(f=>semiDi(i).filter(k=>!stato.semi[k]&&(f?k[0]!='d':1)).length)),()=>velo(()=>capitolo(i,i<5))],['Rivivi il capitolo','La storia riparte da questo strato.',()=>{if(i==5)stato.incontro=0;velo(()=>capitolo(i))}],['Resta dove sei','',()=>{}]]);else velo(()=>capitolo(i))};L.append(k)});
 $('ricordi').textContent=stato.voce?'Ricordi: la voce della nonna, il suo cappello, la strada di casa.':'Ricordi: il suo cappello, la strada di casa. C\'è una riga cancellata.';
 {const k=RELIQUIE.filter((_,i)=>dono(i)).map(r=>r.n);$('reliquie').textContent=`Reliquie: ${k.length} su 5. ${k.length?k.join(', ')+'.':'Cerca i soffi d\'aria e sali sulle isole sospese.'} Vedute: ${Object.keys(stato.semi).filter(k=>k[0]=='w').length} su 11.`}
 $('traccia').style.display=liv&&liv.cap==3?'block':'none';$('tvoci').setAttribute('aria-pressed',audio.voci);$('tvoci').textContent=audio.voci?'Voci: sì':'Voci: no';$('tmusica').setAttribute('aria-pressed',audio.musica)}
$('menu').onclick=()=>menu(true);$('riprendi').onclick=()=>menu(false);
$('tvoci').onclick=()=>{giraVoci();foglio()};$('tmusica').onclick=()=>{audio.musica=!audio.musica;foglio()};
const mostraVolti=si=>{volti=si;modo('volti',si);if(si){direz=yaw;Q.x=P.x+cos(yaw)*.82;Q.z=P.z-sin(yaw)*.82;bdir=yaw-.2;bv=0}};$('volti').onclick=()=>{menu(false);mostraVolti(true)};$('indietro').onclick=()=>veduta?fineVeduta():mostraVolti(false);
let sicuroReset=0;$('azzera').onclick=()=>{if(!sicuroReset){sicuroReset=1;$('azzera').textContent='Tocca ancora per cancellare tutto';setTimeout(()=>{sicuroReset=0;$('azzera').textContent='Ricomincia da capo'},3000);return}stato=nuovoStato();salva();menu(false);velo(()=>capitolo(0))};
$('inizia').onclick=()=>{accendiAudio();if(salvata&&stato.foglio&&stato.foglio.qui)velo(()=>{modo('titolo',false);apriFoglio(stato.foglio.n,stato.foglio.k)});else parti(salvata?stato.cap:0)};$('nuova').onclick=()=>{accendiAudio();stato=nuovoStato();parti(0)};
$('nuova').style.display=salvata&&stato.max>0?'':'none';$('inizia').textContent=salvata&&stato.max>0?`Continua: ${stato.foglio&&stato.foglio.qui?QUADERNI[floor(stato.foglio.n/8)].f[stato.foglio.n%8]:CAPITOLI[stato.cap].nome}`:'Inizia la discesa';
const parti=i=>{velo(()=>{modo('titolo',false);capitolo(i)})};

/* ---------- Danni ---------- */
function danno(dx=0,dz=0){if(RF.on&&!MO||scattoT>.05||invuln>0||scena||fase=='finale')return false;vita--;MO&&allenaA(2,3);invuln=ferita=1.3;scossa=.35;M.vy-=1.5;plana=false;rallenta(.06,.07);vibra(60);fx.danno();urlo.pause();ultimoUrlo=0;grido(2,.2);vedi();$('botta').style.opacity=.55;setTimeout(()=>$('botta').style.opacity=0,130);if(fase=='gioco'&&hypot(dx,dz)>0)sposta(P,dx,dz);if(vita<=0)sconfitta();return true}
function sconfitta(){const f=fase;fase='attesa';velo(()=>{if(MO&&MO.vola)smonta(1);vita=vmax();vedi();if(f=='discesa')discesa(disc.n);else{fase='gioco';[P.x,P.z]=FO?[sicuro.x,sicuro.z]:liv.via;P.y=quota(P.x,P.z);P.vy=0;Q.x=P.x+1;Q.z=P.z;taglio=true;invuln=2.5;liv.riprova&&liv.riprova()}avviso(MO?'Ti rialzi vicino all\'ultimo posto sicuro. Riprova':'Bricco ti ha riscaldata. Riprova')})}

/* ---------- Eco: la bestia che imita le voci ---------- */
let bestie=[];
function eco(x,z,pv,s,tipo=null){if(MO&&!MO.vero)return mostro(x,z,pv,s,tipo);linee=true;DOVE=LV;const g=gruppo(x,quota(x,z),z),c=gruppo(0,0,0,g);g.scale.setScalar(s);const[F,F2]=tipo=='sputo'?['#3f6fa3','#8fc4e0']:tipo=='rapido'?['#a33f5a','#f0a0a0']:['#a35f35','#d99a45'];const co=pezzo(sbozza(sfera(.42,22,16),.14,3),'#5f4152',0,.85,-.1,c,.014);co.scale.set(.85,.8,1.35);
 for(let i=0;i<26;i++){const a=i/26*PI*2,q=i%2,m=pezzo(sfera(1,8,6),q?F:F2,cos(a)*(.34+q*.08),.92+sin(a)*(.32+q*.08),.32-q*.16,c,0);m.scale.set(.07,.24,.03);m.rotation.set(-.5,0,a-PI/2)}
 for(let i=0;i<9;i++){const m=pezzo(sfera(1,8,6),i%2?F:F2,(h2(i,1)-.5)*.5,1.1-abs(h2(i,1)-.5)*.3,-.15-i*.07,c,0);m.scale.set(.09,.03,.2);m.rotation.x=.5}
 const collo=gruppo(0,.98,.3,c),t=gruppo(0,.42,.22,collo);const k=pezzo(capsula(.1,.14,.42),'#5f4152',0,.4,.2,collo,.012);k.rotation.x=.45;
 pezzo(tornio(dolce([[.06,-.1],[.1,.1],[.16,.3],[.33,.48],[.46,.5],[.3,.4],[.12,.24],[.001,.12]]),24).rotateX(PI/2),toon('#c9574a',{side:T.DoubleSide}),0,0,0,t,.012);for(let i=0;i<10;i++){const a=i/10*PI*2,d=pezzo(new T.ConeGeometry(.028,.13,6),'#fff2d6',cos(a)*.31,sin(a)*.31,.45,t,0);d.rotation.z=a+PI/2}
 const occhi=[-1,1].map(q=>{const o=new T.Mesh(sfera(.05,10,8),luceM('#ffe27a'));o.position.set(q*.13,.16,.12);t.add(o);return o});const gola=aloneLuce('#ffb04a',.9);gola.position.z=.3;t.add(gola);gola.material.opacity=0;
 const z4=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([a,b])=>{const l=gruppo(a*.26,.72,b*.34-.1,c);pezzo(capsula(.07,.045,.32),'#5f4152',0,0,0,l,.01).rotation.z=a*.22;const p=pezzo(capsula(.045,.03,.34),'#3f2c3a',a*.075,-.32,0,l,.009);p.rotation.z=-a*.1;return l});linee=false;DOVE=S;
 const e={tipo,vel:tipo=='rapido'?1.35:1,g,c,collo,t,gola,z4,x,z,pv,max:pv,s,st:'gira',q:tra(.6,1.6),d:0,y:direz,lampo:0,colpita:0};bestie.push(e);return e}
function muoviBestie(dt){for(const e of bestie){const dx=P.x-e.x,dz=P.z-e.z,d=hypot(dx,dz)||1,vs=atan2(dx,dz);e.q-=dt;e.lampo=max(0,e.lampo-dt*4);let v=0;
  if(e.pv<=0){e.g.scale.multiplyScalar(1-dt*5);e.g.rotation.z+=dt*4;if(e.g.scale.x<.08){LV.remove(e.g);e.via=1}continue}
  if(scena){}else if(e.st=='gira'){e.y=gira(e.y,vs+(d<3.2?1.25*(e.s>1.2?.5:1):.25*sin(t+e.max)),dt*4);v=(e.tipo=='sputo'&&d<5?1:d>2.6?2.5:1.5)*e.vel;if(e.q<0&&d<(e.tipo=='sputo'?9:4.6)){e.st='carica';e.q=.62;grido(4,5)}else if(e.q<-3)e.q=.4}
  else if(e.st=='carica'){e.y=gira(e.y,vs,dt*9);if(e.q<0){if(e.tipo=='sputo'&&d>2.4){e.st='riposo';e.q=1;sputa(e,vs)}else{e.st='balzo';e.q=.36;e.d=e.y;fx.schiva()}}}
  else if(e.st=='balzo'){v=9.2*e.vel;e.y=e.d;if(d<.75+.35*e.s&&P.y<e.g.position.y+1&&danno(sin(e.d)*.9,cos(e.d)*.9)){e.st='riposo';e.q=1}if(e.q<0){e.st='riposo';e.q=.95}}
  else if(e.q<0){e.st='gira';e.q=tra(.4,1.3);if(Math.random()<.35)grido(6,5)}
  if(v)sposta(e,sin(e.y)*v*dt,cos(e.y)*v*dt);const f=t*(v>5?22:9)*(v?1:0);e.g.position.set(e.x,quota(e.x,e.z)+(e.st=='balzo'?sin(clamp(e.q/.36)*PI)*.5:0),e.z);e.g.rotation.y=e.y;
  e.z4.forEach((l,i)=>l.rotation.x=sin(f+(i%3?PI:0))*.55*(v?1:0));e.collo.rotation.x=e.st=='carica'?-.7:e.st=='balzo'?.5:e.st=='riposo'?.55:sin(t*2+e.x)*.08;e.c.position.y=e.st=='carica'?-.12:sin(t*3)*.02;e.gola.material.opacity=e.st=='carica'?.95:e.lampo;const st=e.st=='balzo'?.16:e.st=='carica'?-.13*clamp(1-e.q*1.4):0;e.c.scale.set(1+e.lampo*.16-st*.5,1-e.lampo*.12-st*.5,1+e.lampo*.1+st);e.c.rotation.x=e.st=='carica'?.12:e.st=='balzo'?-.22:0;if(e.pv<e.max)tacche(e)}
 if(bestie.some(e=>e.via)){bestie=bestie.filter(e=>!e.via)}}
/* gocce d'inchiostro lanciate dagli Echi azzurri: si schivano o si respingono col piccone */
let colpi=[];const svuotaColpi=()=>{colpi.forEach(c=>S.remove(c.g));colpi=[]};
function sputa(e,a){DOVE=S;for(const k of e.s>2?[-.3,0,.3]:[0]){const g=gruppo(e.x,e.g.position.y+1*min(1.5,e.s),e.z);g.add(new T.Mesh(sfera(.17,12,10),luceM('#bfe6ff')),aloneLuce('#5f9cff',1.7));colpi.push({g,vx:sin(a+k)*6.6,vz:cos(a+k)*6.6,k:2.4})}fx.vela()}
function muoviColpi(dt){for(const c of colpi){c.k-=dt;const p=c.g.position;p.x+=c.vx*dt;p.z+=c.vz*dt;p.y=lerp(p.y,P.y+.8,dt*1.5);const d=hypot(p.x-P.x,p.z-P.z);if(!c.mio&&d<.55&&abs(p.y-P.y-.7)<.9&&scattoT<=.05){if(danno())c.k=0}else if(!c.mio&&d<1.7&&fendT>0&&!c.via){c.mio=1;c.vx*=-1.4;c.vz*=-1.4;c.k=1.6;fx.perfetta()}
  if(c.mio)for(const e of bestie)if(e.pv>0&&hypot(p.x-e.x,p.z-e.z)<.8*e.s){e.pv-=2;e.lampo=1;e.st='riposo';e.q=.8;c.k=0;sprizza(p.x,p.y,p.z,'#8fc4e0',12,3);fx.colpo();break}if(c.k<=0)S.remove(c.g)}colpi=colpi.filter(c=>c.k>0)}
function colpisci(){fendFatto=true;const forte=colpo.n==2,doppia=t-ultimaPerf<1.6?2:1,F=((forte?(dono(3)?4:2):1)+(MO&&ruolo()==1?1:0))*(1+.25*piu(0))*doppia*(1+.2*liv_b('piccone'));let preso=0;const davanti=(x,z,r,am)=>{const dx=x-P.x,dz=z-P.z,d=hypot(dx,dz),a=abs(atan2(sin(atan2(dx,dz)-direz),cos(atan2(dx,dz)-direz)));return d<r&&(a<am||d<.9||forte&&d<r*.85)};
 for(const e of bestie){if(e.pv<=0||!davanti(e.x,e.z,1.75+.5*e.s,1.25))continue;const dx=e.x-P.x,dz=e.z-P.z,d=hypot(dx,dz)||1;e.pv-=F;MO&&allenaA(0,e.pv<=0?3:1);e.lampo=1;if(e.st!='balzo'||e.pv<=0){e.st='riposo';e.q=e.s>1.2&&!forte?.25:.6}const sp=(forte?1.2:.55)/e.s;sposta(e,dx/d*sp,dz/d*sp);preso=1;sprizza(e.x,e.g.position.y+.9*e.s,e.z,'#ffc86a',forte?16:9,forte?4.5:3);if(e.pv<=0){sprizza(e.x,e.g.position.y+1,e.z,'#ffe9a0',18,4);fx.offerta()}}
 for(const c of cristalli)if(!c.rotto&&davanti(c.x,c.z,1.8,1.3)){rompi(c);preso=1}
 if(RF.on)preso=raccogli(davanti,forte);
 if(preso){fx.colpo();rallenta(.05,forte?.11:.06);scossa=forte?.24:.12;vibra(forte?40:15)}if(forte){const x=P.x+sin(direz)*1.05,z=P.z+cos(direz)*1.05;fx.schianto();polverone(x,quota(x,z,P.y+.5),z,9,1.7);onda.position.set(x,quota(x,z,P.y+.5)+.1,z);onda.k=1;scossa=max(scossa,.16)}}
const onda=new T.Mesh(new T.RingGeometry(.86,1,44).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffe7b0',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));onda.k=0;S.add(onda);

/* ---------- Capitoli ---------- */
const uscita=()=>{stato.uscita=liv.cap;stato.quad=max(stato.quad,liv.cap+1);salva();const [x,z]=liv.uscita;vai(x,z);obiettivo('Raggiungi l\'argano e scendi. Oltre i ponti ci sono altri ricordi');interazioni.push({x,z,r:2.3,nome:'Scendi',fa(){const giu=()=>{interazioni=[];velo(()=>discesa(liv.cap+1))},n=prossimoFoglio();if(n<0)return giu();scegli('Da che parte?',[['Continua la storia',CAPITOLI[liv.cap+1].nome,giu],['Cerca i fogli perduti',`${QUADERNI[floor(n/8)].f[n%8]}. La storia ti aspetta.`,()=>velo(()=>apriFoglio(n))],['Resta qui','',()=>{}]])}})};
let quadro=0;/* cambia a ogni capitolo: annulla i timer rimasti indietro */
const tardi=(f,ms)=>{const q=quadro;setTimeout(()=>{if(q==quadro)f()},ms)};
function volto_a(){if(!liv)return null;if(MO)return scena&&scena[0].c=='A'?MO.amico:{x:P.x+sin(direz),z:P.z+cos(direz)};if(liv.foglio)return liv.smarrito&&scena&&/^z/.test((scena[0]||{}).sc)?liv.smarrito:{x:P.x+sin(direz),z:P.z+cos(direz)};return[null,bestie[0],liv.dolfo,liv.nives,{x:0,z:-60},liv.ersilia][liv.cap]||{x:P.x,z:P.z-5}}
/* girare liberamente in uno strato già vissuto: niente storia, solo ricordi e panorami */
let giraLibero=false;
function esplora(){const arg=liv.uscita||[0,-18];interazioni.push({x:arg[0],z:arg[1],r:2.6,nome:'Argano',fa:()=>scegli('Dove andiamo?',[...(stato.max==5?[['Torna da Ersilia',mieiSemi()>=sogliaSemi?'Hai abbastanza ricordi per finire il foglio.':`Per finire il foglio mancano ${sogliaSemi-mieiSemi()} semi.`,()=>velo(()=>capitolo(5))]]:[]),['Un altro strato','Apri la mappa e scegli.',()=>menu(true)],['Resta qui','Continua a esplorare.',()=>{}]])});
 let q=0,bastano=mieiSemi()>=sogliaSemi;const guida=()=>{const v=mancanti().sort((a,b)=>hypot(a[0]-P.x,a[1]-P.z)-hypot(b[0]-P.x,b[1]-P.z))[0],n=semiDi(liv.cap).filter(k=>!stato.semi[k]&&k[0]!='d').length;if(v){vai(v[0],v[1]);if(!scia)obiettivo(n==1?'Bricco sente ancora un ricordo':`Bricco sente ancora ${n} ricordi`)}else{vai(...arg);if(!scia)obiettivo('Qui hai trovato tutto. Torna all\'argano')}
  if(!bastano&&mieiSemi()>=sogliaSemi){bastano=true;fx.offerta();cartello(0,'Trenta ricordi','Ora puoi finire il foglio')}};
 return dt=>{if((q-=dt)<0&&!scena){q=.6;guida()}}}
/* da Ersilia: se i semi non bastano non finisce niente, si va a cercarli o si offre altro */
function sceltaFinale(){const s=mieiSemi(),r=RELIQUIE.filter((_,i)=>dono(i)).length,manca=sogliaSemi-s;scegli('Come finisce il disegno?',[['Prendi la matita','Mirta resta a disegnare, con Bricco. Ersilia torna a casa.',()=>finale('a')],['Risalite insieme','Stavolta il conto lo paga Bricco: dimenticherà tutto.',()=>finale('b')],['Finisci il foglio',s>=sogliaSemi?'Hai abbastanza ricordi per restituirli a tutti.':`Servono ${sogliaSemi} semi di luce: ne hai ${s}.`,()=>finale('c'),s<sogliaSemi],
 ...(manca>0&&r*3>=manca?[['Offri le reliquie',`Ognuna vale tre semi: ne lasci ${Math.ceil(manca/3)} su ${r}.`,()=>{let n=Math.ceil(manca/3);for(let i=4;i>=0&&n;i--)if(dono(i)){delete stato.doni[i];n--}salva();vita=min(vita,vmax());vedi();parla('c6_dono',()=>finale('c'))}]]:[]),
 ['Cerca altri ricordi',manca>0?`Ne mancano ${manca}. Ersilia ti aspetta, senza fretta.`:'Il viaggio continua. Ersilia ti aspetta.',()=>parla('c6_manca',doveCercare)]])}
function doveCercare(){scegli('Dove cerchiamo?',[...[0,1,2,3,4].filter(i=>semiDi(i).some(k=>k[0]!='d'&&!stato.semi[k])).map(i=>[CAPITOLI[i].nome,`Ricordi da trovare: ${semiDi(i).filter(k=>k[0]!='d'&&!stato.semi[k]).length}`,()=>velo(()=>capitolo(i,true))]),['Resta qui','Guarda il mare disegnato.',()=>{TRAMA[5].tick=null;vai();obiettivo('');interazioni.push({x:0,z:-9,r:2.6,nome:'Parla',fa(){sceltaFinale()}})}]])}
const TRAMA=[
 {inizio(){let n=0;parla('c1_inizio',()=>obiettivo('Raccogli i sei semi di luce sulla terrazza'));this.seme=()=>{n++;if(n<6)obiettivo(`Semi sulla terrazza: ${n} su 6`);else{obiettivo('');punto.distance=11;tardi(()=>parla('c1_fine',uscita),900)}}}},
 {inizio(){this.onda=0;parla('c2_inizio',()=>{obiettivo('Attraversa la radura');vai(0,-4)});
   const crea=n=>{bestie.forEach(e=>LV.remove(e.g));bestie=[];audio.teso=true;if(n==1)eco(0,-7,3,1);if(n==2){eco(-6,-6,3,1);eco(6,-4,3,1)}if(n==3)eco(0,-9,9,1.55);obiettivo(['','Tocca Colpisci tre volte di fila. Schiva quando la gola si accende','Sono in due','Questa è la più vecchia. Schiva all\'ultimo istante e il tempo rallenta'][n])};
   liv.riprova=()=>{if(this.onda)crea(this.onda)};this.tick=()=>{if(scena)return;if(!this.onda&&hypot(P.x,P.z+4)<6.5){this.onda=.5;vai();eco(0,-9,3,1);parla('c2_eco',()=>{this.onda=1;crea(1)})}
    else if(this.onda>=1&&!bestie.length&&!this.pausa){this.pausa=1;tardi(()=>{this.pausa=0;if(this.onda<3){this.onda++;crea(this.onda)}else{this.tick=null;audio.teso=false;liv.riprova=null;vita=vmax();vedi();parla('c2_fine',uscita)}},900)}};this.pausa=0}},
 {inizio(){const giusta=[0,2,3,1],F=[196,293.7,247,392];let fatte=0,sbagli=0,ascolta=false,ok=false;
   const batti=i=>{const c=liv.campane[i];fx.campana(F[i]);c.colpo=1;sprizza(c.position.x,c.position.y+1.6,c.position.z,'#ffe39a',7,2)};animati.push((t,dt)=>liv.campane.forEach(c=>{c.colpo=max(0,(c.colpo||0)-dt*.45);c.batte.rotation.x=sin(t*7)*.35*c.colpo;c.alone.material.opacity=c.colpo*.9}));
   const suonaTutte=()=>{ascolta=true;obiettivo('Ascolta e guarda quali campane si accendono');fatte=0;giusta.forEach((i,k)=>tardi(()=>batti(i),900+k*1150));tardi(()=>{ascolta=false;obiettivo('Suona le campane nello stesso ordine. Due sono oltre l\'orlo: salta')},900+4*1150)};
   const D0=liv.dolfo;vai(D0.x,D0.z);obiettivo('Parla con l\'uomo delle campane');
   interazioni.push({x:D0.x,z:D0.z,r:2.6,nome:'Parla',fa:()=>{if(ok)return;if(!this.visto){this.visto=1;vai();parla('c3_inizio',suonaTutte)}else if(!ascolta)suonaTutte()}});
   liv.campane.forEach((c,i)=>interazioni.push({x:c.position.x,z:c.position.z,r:2.1,nome:'Suona',se:()=>this.visto&&!ascolta&&!ok,fa:()=>{batti(i);if(giusta[fatte]==i){fatte++;obiettivo(`Campane giuste: ${fatte} su 4`);if(sbagli)punta();if(fatte==4){ok=true;vai();interazioni=[];tardi(()=>{velo(()=>{P.x=.4;P.z=-9.4;P.y=quota(P.x,P.z);P.vy=0;Q.x=1;Q.z=-8;taglio=true},()=>parla('c3_giusto',bivio))},1500)}}else{sbagli++;fatte=0;scossa=.15;avviso('Non è l\'ordine giusto. Si ricomincia dalla prima');punta()}}}));
   const punta=()=>{const c=liv.campane[giusta[fatte]];c&&vai(c.position.x,c.position.z)};
   const bivio=()=>{const s=Object.keys(stato.semi).length;scegli('La fiamma di Bricco si spegne',[['Risali nel bosco','Bricco si salva. Mirta perde la voce della nonna, per sempre.',()=>velo(()=>{stato.voce=false;stato.spesi=0;salva();cartello(0,'Hai risalito uno strato','La voragine si tiene un ricordo')},()=>tardi(()=>parla('c3_risali',uscita),2200))],['Dagli i semi di luce',s>=5?`Bricco si salva. Ti costa 5 semi su ${s}.`:`Servono 5 semi: ne hai ${s}.`,()=>{stato.spesi=5;stato.voce=true;salva();vedi();fx.offerta();sprizza(Q.x,quota(Q.x,Q.z)+.6,Q.z,'#8ff5e0',20,3);parla('c3_resta',uscita)},s<5]])}}},
 {inizio(){const giusti=[0,1,3,2],ora=[2,3,0,1];let fatto=false;liv.quadranti.forEach((q,i)=>{q.disco.rotation.y=-ora[i]*PI/2;q.gira=ora[i]});animati.push((t,dt)=>liv.quadranti.forEach((q,i)=>{q.disco.rotation.y=gira(q.disco.rotation.y,-q.gira*PI/2,1-Math.exp(-dt*9));q.freccia.material.color.set(this.visto&&q.gira==giusti[i]?'#8ff5c0':'#ff9a5a')}));
   vai(0,6);obiettivo('Parla con la gente attorno al fuoco');interazioni.push({x:liv.nives.x,z:liv.nives.z,r:3,nome:'Parla',se:()=>!this.visto,fa:()=>{this.visto=1;parla('c4_inizio',()=>{vai(-6,-3);obiettivo('Apri la mappa dal menu e gira le quattro pietre come nel disegno')})}});
   liv.quadranti.forEach((q,i)=>interazioni.push({x:q.position.x,z:q.position.z,r:2,nome:'Gira',se:()=>this.visto&&!fatto,fa:()=>{q.gira=(q.gira+1)%4;fx.pietra();vai();const n=liv.quadranti.filter((q,i)=>q.gira==giusti[i]).length;obiettivo(`Pietre orientate: ${n} su 4. Il disegno è nella mappa`);if(n==4){fatto=true;fx.offerta();[liv.nives,liv.tullio].forEach(p=>{sprizza(p.x,quota(p.x,p.z)+1.4,p.z,'#ffe39a',12,2)});tardi(()=>velo(()=>{P.x=0;P.z=6.9;P.y=quota(0,6.9);Q.x=1;Q.z=7.4;taglio=true;[liv.nives,liv.tullio,...liv.altri].forEach(p=>p.sveglia=1)},()=>parla('c4_fine',uscita)),1300)}}}))}},
 {inizio(){let dati=0,colpito=false,porto=null,capito=false;audio.teso=true;const A={x:0,z:-18};
   const posti=[[-13,-3],[12,-2],[-7,8],[8,7]],doni=posti.map(([x,z])=>{const g=gruppo(x,quota(x,z)+1,z,LV);g.add(aloneLuce('#ffe39a',2.6));const m=new T.Mesh(sfera(.22,16,12),luceM('#fff6d0'));g.add(m);return{g,x,z,st:0}});
   const vicino=()=>{const d=doni.filter(d=>!d.st).sort((a,b)=>hypot(a.x-P.x,a.z-P.z)-hypot(b.x-P.x,b.z-P.z))[0];d&&vai(d.x,d.z)};
   parla('c5_inizio',()=>{obiettivo('Trova i ricordi sparsi tra le luci');vicino()});
   liv.fendente=()=>{if(!colpito){colpito=true;tardi(()=>libera()&&!capito&&parla('c5_colpo',()=>avviso('Il piccone qui non serve. Porta i ricordi al Guardiano',4500)),500)}};
   const segni=[];const cerchio=(x,z,r,c)=>{const m=new T.Mesh(new T.RingGeometry(r*.86,r,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide}));m.position.set(x,quota(x,z)+.12,z);LV.add(m);return m};
   linee=true;const penna=new T.SphereGeometry(1,12,8);penna.scale(.34,1.7,.1);linee=false;let q=2.5,giroA=0;
   const lancia=()=>{giroA++;if(giroA%3==0){fx.ruggito();scossa=.3;const m=cerchio(0,-18,1,'#ffd0c0');segni.push({t:'onda',m,r:1})}else for(let i=0;i<3+min(2,dati);i++){const a=Math.random()*6.3,l=i?2+Math.random()*4.5:0,x=P.x+sin(direz)*P.v*.5*(i?1:1)+cos(a)*l,z=P.z+cos(direz)*P.v*.5+sin(a)*l;if(!inTerra(x,z,.5))continue;const m=cerchio(x,z,1.35,'#ffb0a0'),p=new T.Mesh(penna,toon('#cfd8dc'));p.position.set(x,30,z);p.rotation.x=PI;LV.add(p);segni.push({t:'penna',m,p,x,z,k:1.25+i*.12})}};
   liv.riprova=()=>{segni.forEach(s=>{LV.remove(s.m);s.p&&LV.remove(s.p)});segni.length=0;if(porto){porto.st=0;porto=null;vicino();obiettivo('Trova i ricordi sparsi tra le luci')}q=2.5};
   interazioni.push({...A,r:2.6,nome:'Offri',se:()=>porto,fa:()=>{porto.st=2;LV.remove(porto.g);porto=null;dati++;fx.offerta();sprizza(0,1.8,-18,'#ffe39a',22,4);vita=min(vmax(),vita+1);vedi();liv.riprova();q=3;
     if(dati==4){this.tick=null;audio.teso=false;interazioni=[];vai();obiettivo('');tardi(()=>parla('c5_fine',()=>{vai(0,-18);obiettivo('Il Guardiano ti lascia passare');interazioni.push({...A,r:2.8,nome:'Scendi',fa(){interazioni=[];velo(()=>discesa(5))}})}),1000)}else{const s=()=>{obiettivo(`Ricordi restituiti: ${dati} su 4`);vicino()};if(!capito){capito=true;parla('c5_meta',s)}else s()}}});
   this.tick=dt=>{doni.forEach((d,i)=>{if(d.st==0){d.g.position.set(d.x,quota(d.x,d.z)+1+sin(t*2+i)*.12,d.z);if(!porto&&!scena&&hypot(P.x-d.x,P.z-d.z)<1.15){d.st=1;porto=d;fx.seme();vai(A.x,A.z);obiettivo('Porta il ricordo all\'altare, davanti al Guardiano')}}else if(d.st==1)d.g.position.set(P.x,P.y+2.15+sin(t*3)*.06,P.z)});if(scena)return;
     if((q-=dt)<0){q=3.1-dati*.25;lancia()}
     for(const s of segni){if(s.t=='onda'){s.r+=dt*8.5;s.m.scale.setScalar(s.r);s.m.position.y=.1;s.m.material.opacity=clamp(1.3-s.r/30);const d=hypot(P.x,P.z+18);if(abs(d-s.r)<.55&&P.y-quota(P.x,P.z)<.35)danno();if(s.r>32)s.fine=1}
       else{s.k-=dt;s.p.position.y=quota(s.x,s.z)+max(1.1,s.k*24);s.m.material.opacity=.5+.4*sin(t*18);if(s.k<0&&!s.giu){s.giu=1;s.k=.45;fx.tonfo();sprizza(s.x,quota(s.x,s.z)+.3,s.z,'#cfe8f0',5,3);if(hypot(P.x-s.x,P.z-s.z)<1.35&&P.y-quota(P.x,P.z)<1.4)danno()}else if(s.giu&&s.k<0)s.fine=1}
       if(s.fine){LV.remove(s.m);s.p&&LV.remove(s.p)}}
     for(let i=segni.length;i--;)if(segni[i].fine)segni.splice(i,1)}}},
 {inizio(){const scelta=()=>{stato.incontro=1;salva();sceltaFinale()};vai(0,-8.6);obiettivo(stato.incontro?'Torna da Ersilia':'C\'è qualcuno che disegna');this.tick=()=>{if(hypot(P.x,P.z+9)<3.4&&!scena){this.tick=null;vai();obiettivo('');if(stato.incontro)return parla('c6_torna',scelta);const r=righeDi('c6_inizio'),poi=()=>parla('c6_verita',scelta);/* chi ha perso la voce della nonna la ritrova: l'aveva tenuta Bricco */stato.voce?parla(r,poi):parla([r[0],...righeDi('c6_senza'),...righeDi('c6_canto')],()=>{stato.voce=true;salva();parla(r.slice(1),poi)})}};}}
];
function finale(k){stato.finali[k]=1;salva();if(k=='c'){MOODS[6]={...MOODS[0],alto:'#4f9fdc',oriz:'#ffe9c4',luce:0,neb:.004};U.alto.value.set('#4f9fdc');U.oriz.value.set('#ffe3b8');U.ea.value.set('#4f9a4c');U.eb.value.set('#a8d068');U.omb.value.set('#8799c4');fx.offerta()}
 parla('fine_'+k,()=>{fase='finale';modo('fine',true);const [a,b]=FINALI[k];$('ftitolo').textContent=a;$('ftesto').textContent=b;const n=Object.keys(stato.finali).length;$('fnota').textContent=n<3?`Finali trovati: ${n} su 3. Dalla mappa puoi tornare in ogni strato.`:'Hai trovato tutti e tre i finali.'})}
$('altro').onclick=()=>velo(()=>{modo('fine',false);capitolo(5)});$('daccapo').onclick=()=>{modo('fine',false);fase='gioco';menu(true)};
function pulisci(){lasciaRifugio();quadro++;FO=null;svuotaColpi();if(veduta)fineVeduta();scia=null;chiacchiera.k=0;chiacchiera.cap=-1;zittaVolo();svuotaDiscesa();scena=null;dopo=null;modo('dialogo',false);modo('discesa',false);modo('fine',false);$('scelte').style.display='none';$('dia').style.visibility=$('oltre').style.visibility='';bestie=[];interazioni=[];audio.teso=false;U.prof.value=1;LV.visible=true;punto.distance=7}
/* arrivo in un luogo: Mirta, Bricco, cartello */
function parti2(via,nome,sopra){plana=vuolePlanare=false;fendT=scattoT=-1;fase='gioco';vita=vmax();invuln=0;vedi();vai();obiettivo('');
 P.x=via[0];P.z=via[1];P.y=quota(P.x,P.z);P.vy=P.v=0;Q.x=P.x+1.4;Q.z=P.z+.3;yaw=0;direz=PI;pit=.13;taglio=true;$('luogo').textContent=nome;cartello(0,sopra,nome)}
function capitolo(i,libero=false){pulisci();if(stato.foglio)stato.foglio.qui=0;giraLibero=libero;audio.capo=i;
 LIVELLI.forEach(l=>{l.riprova=l.fendente=null});costruisci(i);creaScoperte(i);creaLuoghi(i);if(libero)semi=semi.filter(s=>!stato.semi[s.id]||(LV.remove(s.g),false));applica(i);stato.cap=i;stato.max=max(stato.max,i);salva();parti2(liv.via,CAPITOLI[i].nome,libero?'Esplorazione libera':`Capitolo ${i+1}`);
 const s=TRAMA[i];s.tick=null;s.visto=0;s.seme=null;tardi(()=>{if(libero)s.tick=esplora();else s.inizio()},calma?100:2300)}

/* ---------- Discese: caduta libera nella voragine ---------- */
const disc={n:0,g:new T.Group(),cose:[],x:0,z:0,cx:16,cz:-76};S.add(disc.g);disc.g.visible=false;
const righello=(()=>{const g=new T.BoxGeometry(.035,1.6,.035),m=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35,depthWrite:false}),60);m.frustumCulled=false;disc.g.add(m);m.p=Array.from({length:60},()=>[(Math.random()-.5)*26,Math.random()*36-28,(Math.random()-.5)*26]);return m})();
function svuotaDiscesa(){disc.cose.forEach(c=>disc.g.remove(c.g));disc.cose=[];disc.g.visible=false;semi=semi.filter(s=>!s.disc)}
function discesa(n){quadro++;FO=null;if(stato.foglio)stato.foglio.qui=0;svuotaColpi();zittaVolo();svuotaDiscesa();scena=null;interazioni=[];bestie=[];vai();fase='discesa';disc.n=n;disc.x=disc.z=0;disc.vx=disc.vz=P.vy=0;semi=[];animati=[];LV.visible=false;disc.g.visible=true;perno.visible=true;raggi.forEach(r=>r.visible=true);brume.forEach(r=>r.visible=true);colosso.visible=false;mante.forEach(m=>m.g.visible=true);
 applica(n-1);U.prof.value=.1;U.neb.value*=.7;perno.rotation.y=0;yaw=[0,.9,2.4,-1.3,3.6][n-1];audio.capo=n-1;seme=500+n*31;vita=max(vita,3);vedi();invuln=1;disc.y=92;disc.ritardo=0;modo('discesa',true);DOVE=disc.g;
 const col1=[['#8f9a98','#7f8b92'],['#9a705a','#6d4638'],['#6f8480','#5d7270'],['#a08a90','#8b7784'],['#5f7f96','#8f86c0']][n-1];let ang=rnd()*6;
 for(let y=66;y>-84;y-=9.5-n*.55){ang+=tra(1.2,2.6);const q=tra(1.2,5.6),x=cos(ang)*q,z=sin(ang)*q,tipo=rnd();let g,r;
  if(tipo<.6){r=tra(1.15,1.95);g=pezzo(sasso,col1[0],disc.cx+x,y,disc.cz+z,disc.g);g.scale.set(r,r*.8,r);r*=.95}
  else if(tipo<.82){r=1.7;g=gruppo(disc.cx+x,y,disc.cz+z,disc.g);pezzo(cespo,['#3f7354','#b5762f','#3f7a62','#8a8a5c','#4f8fa0'][n-1],0,0,0,g).scale.setScalar(1.5);pezzo(new T.CylinderGeometry(.16,.3,7,8).rotateZ(1.5),'#6d4638',-3,0,0,g)}
  else{r=1.4;g=gruppo(disc.cx+x,y,disc.cz+z,disc.g);const l=toon(['#ff9f9f','#ffc27a','#a8e0c0','#e0a8d8','#8fb0ff'][n-1],{side:T.DoubleSide});pezzo(sfera(.5,14,10),'#f4f0ff',0,0,0,g).scale.set(.8,.5,1.9);for(const s of[-1,1]){const a=pezzo(new T.ConeGeometry(.7,2.2,4),l,s*1.3,0,0,g);a.rotation.z=-s*PI/2;a.scale.z=.15}}
  disc.cose.push({g,x,y,z,r,v:tipo>=.82?tra(.5,.9)*(rnd()<.5?-1:1):0,a:ang,q,giro:tra(-.5,.5)})}
 for(let i=0;i<5;i++){const a=rnd()*6.3,q=tra(1.5,5);const s=nuovoSeme(disc.cx+cos(a)*q,58-i*29-tra(0,6),disc.cz+sin(a)*q,`d${n}-${i}`,disc.g);s.disc=1;disc.cose.push({g:s.g,seme:s,x:cos(a)*q,z:sin(a)*q,y:s.y})}
 DOVE=S;taglio=true;obiettivo('');$('luogo').textContent='Caduta libera';avviso('Muoviti per schivare. Tieni premuto Frena per planare',4200);alVolo('d'+n)}
function muoviDiscesa(ix,iy,dt){const f=freno||tasti.Space;disc.k=lerp(disc.k||0,f?1:0,1-Math.exp(-dt*6));const v=lerp(8.4,4.2,disc.k);disc.y-=v*dt;const wx=ix*cos(yaw)+iy*sin(yaw),wz=-ix*sin(yaw)+iy*cos(yaw);disc.vx=lerp(disc.vx,wx*7.5,1-Math.exp(-dt*6));disc.vz=lerp(disc.vz,wz*7.5,1-Math.exp(-dt*6));disc.x+=disc.vx*dt;disc.z+=disc.vz*dt;const l=hypot(disc.x,disc.z);if(l>6.8){disc.x*=6.8/l;disc.z*=6.8/l}
 P.x=disc.cx+disc.x;P.z=disc.cz+disc.z;P.y=disc.y;if(audio.ctx)audio.ventoG.gain.value=lerp(.11,.05,disc.k);
 for(const c of disc.cose){if(c.v){c.a+=c.v*dt;c.x=cos(c.a)*c.q;c.z=sin(c.a)*c.q;c.g.position.x=disc.cx+c.x;c.g.position.z=disc.cz+c.z;c.g.rotation.y=atan2(-sin(c.a)*c.v,cos(c.a)*c.v)}else if(c.giro){c.g.rotation.y+=c.giro*dt}
  const dy=c.y-disc.y-.4,d=hypot(c.x-disc.x,dy,c.z-disc.z);if(c.seme){if(!c.seme.preso&&d<1.7)prendi(c.seme)}else if(d<c.r+.42&&fase=='discesa'&&danno()){disc.vx=(disc.x-c.x)*4;disc.vz=(disc.z-c.z)*4}}
 righello.p.forEach((q,i)=>{q[1]+=v*1.5*dt;if(q[1]>8)q[1]-=36;D.rotation.set(0,0,0);D.scale.set(1,1-disc.k*.6,1);D.position.set(P.x+q[0],P.y+q[1],P.z+q[2]);D.updateMatrix();righello.setMatrixAt(i,D.matrix)});righello.instanceMatrix.needsUpdate=true;
 const a=CAPITOLI[disc.n-1].m,b=CAPITOLI[disc.n].m;$('prof').textContent=Math.round(lerp(a,b,clamp((92-disc.y)/188))).toLocaleString('it-IT')+' m';
 if(disc.y<-96&&fase=='discesa'){fase='attesa';if(audio.ctx)audio.ventoG.gain.value=.012;velo(()=>capitolo(disc.n))}}
function prendi(s){s.preso=.01;const nuovo=!stato.semi[s.id];stato.semi[s.id]=1;salva();vedi();fx.seme();sprizza(s.g.position.x,s.g.position.y,s.g.position.z,'#8ff5e0',8,2);if(nuovo&&fase=='discesa')grido(5,5);const f=fase=='gioco'&&!giraLibero&&s.id[0]=='c'&&TRAMA[liv.cap].seme;if(f)f();else avviso(nuovo?'Un seme di luce: il ricordo di qualcuno':'Questo ricordo lo hai già',1800)}

/* ---------- Ciclo ---------- */
function misura(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=(w<h?60:46)+campo;cam.updateProjectionMatrix();polvere.material.uniforms.h.value=h*dpr*.5}
addEventListener('resize',misura);
const camP=V(0,0,0),guarda=V(0,0,0);let t=0,prec=0,passo=0,bPasso=0,bv=0,lenti=0,fermo=0,bdir=PI*.95;
const gira=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;
function sposta(o,dx,dz){let x=o.x+dx,z=o.z+dz;if(o!==P||alt<7)for(const [a,b,r] of ostacoli){const d=hypot(x-a,z-b),q=r+.3;if(d<q&&d>0){x=a+(x-a)/d*q;z=b+(z-b)/d*q;/* preso in pieno: si scivola di lato invece di restare fermi */const m=hypot(dx,dz);if(hypot(x-o.x,z-o.z)<m*.35){const s=(x-a)*dz-(z-b)*dx>0?1:-1;const nx=(x-a)/q,nz=(z-b)/q;x-=nz*s*m*.6;z+=nx*s*m*.6}}}
 const pari=RF.on&&!RF.urta(o.x,o.z,P.y+.57,P.y+1.3,.24),cade=liv.cade&&o===P,va=(x,z)=>pari&&RF.urta(x,z,P.y+.57,P.y+1.3,.24)?false:inTerra(x,z)||(cade?hypot(x,z-CZ)<RG-6:o===P?quota(x,z,P.y)>-99:o===Q&&quota(x,z,max(qy,-6)+.6)>-99);/* contro la ringhiera si scorre lungo il ponte */const pt=o===P&&!va(x,z)&&ponti.find(p=>pontePunto(p,o.x,o.z)!=null);if(pt){const l=(x-o.x)*pt.ux+(z-o.z)*pt.uz,c=((o.x-pt.a[0])*pt.uz-(o.z-pt.a[1])*pt.ux)*.12;x=o.x+pt.ux*l-pt.uz*c;z=o.z+pt.uz*l+pt.ux*c}
 if(va(x,z)){o.x=x;o.z=z}else if(va(x,o.z))o.x=x;else if(va(o.x,z))o.z=z}
/* inquadratura di chi parla, come negli stacchi degli anime */
function primoPiano(c){const st=innerWidth<innerHeight;if(c=='G'||c=='Z')return null;let x=P.x,z=P.z,y=P.y,r=direz,h=uM.occhi[1],d=st?1.8:1.5,l=.42;
 if(c=='B'){x=Q.x;z=Q.z;y=quota(Q.x,Q.z);r=bdir;h=uB.occhi[1];d=st?1.7:1.45;l=-.42}else if(c=='X'){const e=bestie[0];if(!e)return null;x=e.x;z=e.z;y=e.g.position.y;r=e.y;h=1.3;d=(st?4.4:3.5)*e.s;l=-.45}
 else if(c!='M'){const p={A:MO&&MO.amico,D:liv.dolfo,O:liv.dolfo,E:liv.ersilia,N:liv.nives,V:liv.nives,T:liv.tullio,Y:liv.smarrito,W:liv.smarrito}[c];if(!p)return null;x=p.x;z=p.z;y=p.g.position.y;r=p.yaw;h=p.alt;l=.35;d=st?1.7:1.45}
 /* mai con la testa di un altro davanti o addosso all'obiettivo */const altri=[P,Q,liv.smarrito,liv.dolfo,liv.nives,liv.tullio,liv.ersilia].filter(p=>p&&hypot(p.x-x,p.z-z)>.25),libero=a=>min(9,...altri.map(p=>{const k=clamp(((p.x-x)*sin(a)+(p.z-z)*cos(a))/d,0,1)*d;return hypot(p.x-x-sin(a)*k,p.z-z-cos(a)*k)}));
 if(c!='X'){let m=-1;for(const q of[l,-l,l*2,-l*2,l*3,-l*3,l*4,-l*4]){const v=libero(r+q);if(v>.62){l=q;m=9;break}if(v>m){m=v;l=q}}}
 const cx=x+sin(r+l)*d,cz=z+cos(r+l)*d;return{c:[cx,max(y+h+.05,quota(cx,cz)+.5),cz],g:[x,y+h-(d<2?(st?.24:.13):(st?.38:.2)),z]}}
function giro(ms){requestAnimationFrame(giro);const reale=(ms-prec)/1000;prec=ms;let dt=min(.05,max(.001,reale));/* filmati e specchio hanno un palco tutto loro */if(palco){t+=dt;U.t.value=calma?0:t;palco(dt);R.render(S,cam);return}if(pausa){R.render(S,cam);return}if(tempoT>0){tempoT-=dt;dt*=tempo}t+=dt;U.t.value=calma?0:t;
 /* se il telefono fatica si toglie prima il dettaglio delle ombre, poi un po' di nitidezza, mai sotto una soglia */
 if(t>2&&reale<.5){lenti=lenti*.97+reale*.03;const minimo=min(devicePixelRatio,lenti>.05?1:1.5);if(veduta){if(lenti>.07&&veduta.nitido){veduta.nitido=0;nitidezza(dpr);lenti=.016}}else if(lenti>.034){if(sole.shadow.mapSize.x>1024){sole.shadow.mapSize.set(1024,1024);if(sole.shadow.map){sole.shadow.map.dispose();sole.shadow.map=null}lenti=.016}else if(dpr>minimo){dpr=max(minimo,dpr-.25);nitidezza(dpr);lenti=.016}}}
 let ix=tl.x+(tasti.KeyD||tasti.ArrowRight?1:0)-(tasti.KeyA||tasti.ArrowLeft?1:0),iy=tl.y+(tasti.KeyS||tasti.ArrowDown?1:0)-(tasti.KeyW||tasti.ArrowUp?1:0);const l=hypot(ix,iy);if(l>1){ix/=l;iy/=l}
 if(scena&&riga>=0){const r=scena[riga];lett+=calma?999:dt*30;const d=r.x.slice(0,floor(lett)),e=$('dia').children[1];if(e.textContent!=d)e.textContent=d;/* finita la voce, si va avanti da soli */if(audio.voci&&r.sc!='mondo'&&lett>=r.x.length&&(audio.voce.ended||(r.c=='E'&&!stato.voce))){attesa+=dt;if(attesa>(r.c=='E'&&!stato.voce?1.8:.55))avanti()}}
 invuln=max(0,invuln-dt);scossa=max(0,scossa-dt);scattoT-=dt;fendT-=dt;const giù=disc.g.visible,attivo=fase=='gioco'&&!volti&&!scena&&!veduta&&!occupato();
 if(giù){muoviDiscesa(ix,iy,dt)}else{if(!attivo)ix=iy=0;
  const forza=attivo?min(1,l):0;const corsa=MO&&MO.vola?8.5:(dono(0)?2.95:2.5)*(1+.01*piu(1))+(aTerra?0:1.3),vm=forza*(plana?6.6:corsa)*(fendT>0?.12:1);P.v=lerp(P.v,vm,1-Math.exp(-dt*(plana?2.5:aTerra?(vm>P.v?6:7.5):4)));
  if(forza>.08){const wx=ix*cos(yaw)+iy*sin(yaw),wz=-ix*sin(yaw)+iy*cos(yaw);if(scattoT<=0&&fendT<=0)direz=gira(direz,atan2(wx,wz),1-Math.exp(-dt*(plana?3.5:aTerra?8:5)));/* l'inquadratura segue le curve da sola */if(idC===null&&attivo&&!bestie.length)yaw-=ix*abs(ix)*dt*.38;fermo=0}else fermo+=dt;if(attivo&&!FO&&!bestie.length&&!RF.on&&SCENE['v'+(liv.cap+1)]&&chiacchiera.cap!=liv.cap&&(chiacchiera.k+=dt)>16){chiacchiera.cap=liv.cap;alVolo('v'+(liv.cap+1))}
  if(scattoT>0){const k=1-scattoT/SCATTO,q=lerp(6,2.9,k);sposta(P,sin(scattoD)*q*dt,cos(scattoD)*q*dt);P.v=max(P.v,2.4)}else{if(P.v>.05)sposta(P,sin(direz)*P.v*dt,cos(direz)*P.v*dt);if(fendT>COLPI[colpo.n].d*.5)sposta(P,sin(direz)*colpo.va*dt,cos(direz)*colpo.va*dt)}
  /* aria: soffi che sollevano, vela che frena la caduta */
  if(MO&&MO.vola){const su=attivo&&(freno||tasti.Space);P.vy=lerp(P.vy,su?(P.y<26?5:0):P.y<-5?3:-.9,1-Math.exp(-dt*4));if(su&&aTerra){aTerra=false;P.y+=.25}}else{const so=attivo&&soffi.find(s=>hypot(P.x-s.x,P.z-s.z)<s.r&&P.y<s.y+s.h);if(so&&(!aTerra||freno)){if(!so.dentro){so.dentro=1;fx.soffio()}if(aTerra){aTerra=false;P.y+=.13}P.vy=lerp(P.vy,8.2,1-Math.exp(-dt*7));if(P.vy>3)doppio=false}else{for(const s of soffi)s.dentro=0;P.vy-=(P.vy>0&&!plana?17:19)*dt}}
  if(attivo&&!stato.visti){const s=soffi.find(s=>hypot(P.x-s.x,P.z-s.z)<4.5);if(s){stato.visti=1;salva();avviso('Salta nel cerchio di vento. In aria tieni premuto Plana',5200)}}
  const pl=attivo&&!aTerra&&!(MO&&MO.vola)&&vuolePlanare&&P.vy<1.5&&P.y-quota(P.x,P.z,P.y)>.5;if(pl&&!plana){fx.vela();vibra(12)}plana=pl;if(MO&&MO.arriva){if(aTerra)MO.arriva=0;else{plana=true;P.vy=max(P.vy,-5.2)}}else if(plana)P.vy=max(P.vy,lerp(P.vy,(dono(4)?-.95:-1.5)*(1-.08*liv_b('vela')),1-Math.exp(-dt*9)));
  P.y+=P.vy*dt;if(MO&&MO.cala)muoviCalata(dt);else{if(RF.on&&P.vy>0&&RF.urta(P.x,P.z,P.y+.9,P.y+1.38,.2)){P.y-=P.vy*dt;P.vy=0}alt=inTerra(P.x,P.z,-.1)?P.y-suolo(P.x,P.z):suPonte(P.x,P.z)?0:P.y;const g0=quota(P.x,P.z,P.y);if(P.y<=g0||(P.vy<=0&&aTerra&&P.y<g0+.22)){if(!aTerra){if(P.vy<-3){fx.passo();polverone(P.x,g0,P.z,P.vy<-8?9:4,.9);M.vy-=min(3.4,-P.vy*.3);if(P.vy<-9)scossa=.14}doppio=false;ariaT=0;vuolePlanare=false}P.y=g0;P.vy=0;aTerra=true;coyote=.1;if(inTerra(P.x,P.z,1.4)&&alt<1)sicuro={x:P.x,z:P.z}}else{aTerra=false;coyote-=dt;ariaT+=dt}}
  if(fendT<=0&&colpo.k<1){colpo.k=1;colpo.fine=t;if(colpo.coda&&attivo)attacca()}if(fendT>0&&!fendFatto&&1-fendT/COLPI[colpo.n].d>COLPI[colpo.n].q)colpisci();
  if(P.y<-13&&fase=='gioco'&&!(MO&&MO.cala)){P.x=sicuro.x;P.z=sicuro.z;P.y=quota(P.x,P.z)+.1;P.vy=0;taglio=true;invuln=0;scattoT=-1;danno()}}
 E.position.set(P.x,P.y,P.z);E.rotation.y=giù?yaw+PI:direz;ferita=max(0,ferita-dt);E.visible=!(ferita>0&&floor(t*14)%2&&vita>0)||!!scena;U.eroe.value.copy(E.position);
 muoviMirta(dt,{giu:giù,posa:volti,ix});muoviSbuffi(dt);if(onda.k>0){onda.k-=dt*3.2;onda.scale.setScalar(.5+(1-onda.k)*2.1);onda.material.opacity=max(0,onda.k)*.7}
 {const n=giù||volti?'Salta':!aTerra&&attivo&&(ariaT>.12||plana)?'Plana':'Salta',e=$('salta').firstChild;if(e.textContent!=n){e.textContent=n;$('salta').classList.toggle('viva',n=='Plana')}}
 const triste=scena&&/risali|senza|eco|c5_in|c5_colpo|c6_ver|fine_b/.test(scena[max(0,riga)].sc),dorme=triste&&/risali/.test(scena[max(0,riga)].sc);uM.viso({...(parlando('M')?sillabe(t):{}),chiudi:dorme?1:palpebre(t),sorridi:triste||giù?(giù&&disc.k>.5?.5:0):volti||plana?.75:.22,triste:triste?1:giù?.6*(1-disc.k):fendT>0?.3:.12,...((giù||fendT>0)&&!parlando('M')?{apri:giù?.18:.25}:{})},.35);
 /* Bricco */
 if(giù){Q.x=P.x+cos(yaw)*1.7+sin(t*1.3)*.3;Q.z=P.z-sin(yaw)*1.7;qy=P.y+.35+sin(t*1.9)*.35;BR.position.set(Q.x,qy,Q.z);bdir=yaw+PI+.5+sin(t)*.5;BR.rotation.y=bdir;br.rotation.set(.75+sin(t*1.7)*.2,0,sin(t*2.2)*.3);muoviBricco(dt,{v:0,vy:-8,giu:1,sq:0,parla:parlando('B'),su:.5})}
 else if(RF.on){Q.x=P.x;Q.z=P.z;qy=P.y;bdir=direz;BR.position.set(P.x,P.y,P.z)}
 else{let bx,bz;if(volti){bx=P.x+cos(direz)*.82;bz=P.z-sin(direz)*.82}else{/* sta di fianco e un passo avanti, mai tra l'obiettivo e i pulsanti */const sx=-1.25,av=P.v>1?.9:.35;bx=P.x+sin(direz)*av+cos(direz)*sx;bz=P.z+cos(direz)*av-sin(direz)*sx;if(hypot(bx-camP.x,bz-camP.z)<hypot(P.x-camP.x,P.z-camP.z)-.25){bx=P.x+sin(direz)*av-cos(direz)*sx;bz=P.z+cos(direz)*av+sin(direz)*sx}}
  if(scena){bx=Q.x;bz=Q.z}const dx=bx-Q.x,dz=bz-Q.z,dd=hypot(dx,dz),vuole=(fermo>.4&&!volti&&hypot(Q.x-P.x,Q.z-P.z)<2.4)?0:clamp((dd-.12)*3.6,0,8);bv=lerp(bv,vuole,1-Math.exp(-dt*8));
  if(bv>.06&&dd>.01){sposta(Q,dx/dd*min(dd,bv*dt),dz/dd*min(dd,bv*dt));if(dd>.25)bdir=gira(bdir,atan2(dx,dz),.15)}if(volti&&dd<.35)bdir=gira(bdir,direz-.18,.1);if(scena){const v=volto_a(),lui=v&&scena[riga]&&!/[MB]/.test(scena[riga].c);bdir=gira(bdir,lui?atan2(v.x-Q.x,v.z-Q.z):atan2(P.x-Q.x,P.z-Q.z)+.35,.12)}
  /* mai addosso a Mirta né davanti a lei nell'inquadratura */if(!scena&&!volti){const ux=P.x-camP.x,uz=P.z-camP.z,ul=hypot(ux,uz)||1,qx=Q.x-camP.x,qz=Q.z-camP.z,av=(qx*ux+qz*uz)/ul,la=(qx*uz-qz*ux)/ul,m=.95-abs(la);if(m>0&&av<ul+1.1&&av>.3){const k=(la<0?-1:1)*min(m,dt*3.4);sposta(Q,uz/ul*k,-ux/ul*k)}}
  const lon=hypot(P.x-Q.x,P.z-Q.z);if(aTerra&&(lon>9||P.y-qy>2.2)&&quota(P.x,P.z,P.y)>-99){Q.x=P.x-sin(direz)*.9;Q.z=P.z-cos(direz)*.9;if(quota(Q.x,Q.z,P.y)<P.y-1){Q.x=P.x;Q.z=P.z}qy=P.y;polverone(Q.x,qy,Q.z,7,1)}{const g=max(quota(Q.x,Q.z,max(qy,-3)+.5),-50);Q.vy=(Q.vy||0)-20*dt;qy+=Q.vy*dt;if(qy<=g||taglio){if(Q.vy<-3)Q.sq=.3;qy=g;Q.vy=0;if(M.aria>.5&&P.vy>3&&fermo<.3&&!scena)Q.vy=5}}Q.sq=(Q.sq||0)*Math.exp(-dt*9);BR.position.set(Q.x,qy,Q.z);BR.rotation.y=bdir;const vb=hypot(Q.x-(Q.ox??Q.x),Q.z-(Q.oz??Q.z))/max(dt,.004);Q.ox=Q.x;Q.oz=Q.z;Q.vm=lerp(Q.vm||0,min(vb,7),1-Math.exp(-dt*10));br.rotation.set(Q.vm*.012,0,0);const ga=qy-quota(Q.x,Q.z,qy+.5)>.12,mi=atan2(sin(atan2(P.x-Q.x,P.z-Q.z)-bdir),cos(atan2(P.x-Q.x,P.z-Q.z)-bdir));muoviBricco(dt,{v:Q.vm,vy:Q.vy||0,aria:ga,sq:Q.sq,parla:parlando('B'),triste,testa:scena||fermo>1?clamp(mi,-.9,.9)*.8:0,su:scena?.14:0})}
 punto.position.set(Q.x+sin(bdir)*.8,BR.position.y+.75,Q.z+cos(bdir)*.6);
 if(!RF.on)uB.comignolo.getWorldPosition(_ag),fumo.forEach((f,i)=>{const k=(t*.35+i/3)%1;f.position.set(_ag.x+sin(t+i*2)*.05*k-sin(bdir)*k*.12*(Q.vm||0),_ag.y+k*(giù?2.4:.5),_ag.z-cos(bdir)*k*.12*(Q.vm||0));f.scale.setScalar(sin(k*PI)*(.25+k*.75)+.001)});
 mante.forEach((m,i)=>{const a=m.a+t*m.v*(calma?0:1),x=cos(a)*m.r,z=-72+sin(a)*m.r*.75;m.g.position.set(x,m.y+sin(t*.5+i)*2+(giù?disc.y*.8:0),z);m.g.rotation.set(0,atan2(-sin(a),cos(a)*.75),-.2);m.ali[0].rotation.z=-sin(t*1.8+i)*.3;m.ali[1].rotation.z=sin(t*1.8+i)*.3});
 if(colosso.visible&&liv.colosso){const [a,b,c]=liv.colosso,u=U.t.value,g=parlando('G')?sin(t*8)*.35:0;colosso.position.set(liv.cap==0&&innerWidth<innerHeight?-7:a,b+sin(u*.5)*1.3+g,c);colosso.rotation.set(.2+sin(u*.37)*.04+g*.08,liv.cap==0?.16+sin(u*.23)*.1:clamp(P.x*.02,-.3,.3),sin(u*.31)*.05);colosso.ali.forEach((a,i)=>a.rotation.z=(i?1:-1)*(sin(u*1.1)*.2+.08))}
 brume.forEach((b,i)=>b.rotation.z=t*.01*(i%2?1:-1));animati.forEach(f=>f(U.t.value,dt));moti.forEach(f=>f(U.t.value));
 for(const p of[liv.smarrito,liv.dolfo,liv.ersilia,liv.nives,liv.tullio,...(liv.altri||[])])if(p){const c=scena&&riga>=0?scena[riga].c:'';p.tick(t+(p.x||0),(p==liv.dolfo&&/[DO]/.test(c)||p==liv.nives&&/[NV]/.test(c)||p==liv.ersilia&&c=='E'||p==liv.tullio&&c=='T'||p==liv.smarrito&&/[YW]/.test(c))&&parlando(c));}
 semi.forEach((s,i)=>{if(s.preso){s.preso+=dt;s.g.position.y+=dt*2.4;s.g.scale.setScalar(max(.001,1-s.preso*1.4));if(s.preso>.8)s.g.visible=false;return}s.g.children[0].rotation.y=t*1.4+i;s.g.position.y=s.y+sin(t*2+i)*.1;if(!giù&&attivo&&hypot(P.x-s.x,P.z-s.z)<.95&&abs(P.y+.9-s.g.position.y)<1.4)prendi(s)});
 scintille.forEach(p=>{if(p.k<=0)return;p.k-=dt*1.7;p.v.y-=dt*6;p.s.position.addScaledVector(p.v,dt);p.s.material.opacity=max(0,p.k);if(p.k<=0)p.s.visible=false});
 /* il fondo più lontano si disegna solo dove lo si può vedere */{const giuF=!!veduta||!!ripresa||fase!='gioco'||!!scena||alt>1||!inTerra(P.x,P.z,8);mari[1].visible=mari[2].visible=giuF}
 for(const z of zolle){const v=ripresa||hypot(P.x-z.x,P.z-z.z)<z.r+(leggera()?24:36);for(const m of z.m)m.visible=v}
 if(fase=='gioco'){stato.ore+=min(.5,reale);muoviBestie(dt);muoviColpi(dt);muoviLuoghi(dt);muoviFoglio(dt);muoviRifugio(dt);const tk=!FO&&!RF.on&&!liv.foglio&&TRAMA[liv.cap].tick;tk&&tk.call(TRAMA[liv.cap],dt);if(!RF.on)$('prof').textContent=((liv.foglio?liv.m+(liv.foglio-1)%8*130+90:CAPITOLI[liv.cap].m)+max(0,Math.round(-P.z+(-P.y)*4-9))).toLocaleString('it-IT')+' m'}
 vicina=attivo&&aTerra&&!(MO&&MO.vola)?[...interazioni,...fissi].find(i=>hypot(P.x-i.x,P.z-i.z)<i.r&&(!i.se||i.se()))||null:null;const co=RF.on&&cs.on,nome=co?(cs.togli?'Togli':'Metti'):vicina?vicina.nome:'Colpisci';if($('azione').textContent!=nome){$('azione').textContent=nome;$('azione').classList.toggle('viva',co||!!vicina)}
 faro.visible=!!meta&&!scena&&!giù;if(meta){faro.position.set(meta.x,max(-3,quota(meta.x,meta.z))+7,meta.z);faro.rotation.y=atan2(camP.x-meta.x,camP.z-meta.z);faro.material.opacity=(.38+.14*sin(t*3))*clamp(hypot(P.x-meta.x,P.z-meta.z)/4)}
 /* ---- camera ---- */
 const stretto=innerWidth<innerHeight;let cx,cy,cz,gx,gy,gz,k=1-Math.exp(-dt*(volti?5:11));const pp=scena&&riga>=0?primoPiano(scena[riga].c):null;
 if(veduta){[cx,cy,cz,gx,gy,gz]=vistaCam(dt);k=veduta.k<.05?.2:1-Math.exp(-dt*5)}
 else if(giù){const d=stretto?7.2:6;cx=P.x+sin(yaw)*d*.62;cz=P.z+cos(yaw)*d*.62;cy=P.y+d*.95;gx=P.x-sin(yaw)*.6;gz=P.z-cos(yaw)*.6;gy=P.y-1.2;k=1}
 else if(fase=='titolo'){const a=sin(t*.09)*.35;cx=P.x+sin(a)*6.4+.6;cz=P.z+cos(a)*6.4;cy=P.y+1.9;gx=P.x+(stretto?.2:1.3);gz=P.z;gy=P.y+(stretto?2.1:1.7);k=1}
 else if(pp){[cx,cy,cz]=pp.c;[gx,gy,gz]=pp.g;const u=clamp(attesaCam+=dt*.05,0,.3);cx=lerp(cx,gx,u*.35);cz=lerp(cz,gz,u*.35)}
 else if(volti){const dv=stretto?3.9:2.75,a=yaw,mx=P.x+cos(direz)*.4,mz=P.z-sin(direz)*.4;cx=mx+sin(a)*dv;cz=mz+cos(a)*dv;cy=P.y+.62+pit*1.2;gx=mx;gz=mz;gy=P.y+(stretto?.72:.84)}
 else{camD=lerp(camD,(bestie.length?1.18:1)*(plana?1.35:1)*(alt>6?1.1:1),1-Math.exp(-dt*3));const d0=dist*(stretto?1.12:1)*camD,g=scena&&scena[riga]&&scena[riga].c=='G',y=g?0:yaw,vb=visuale(y,cos(pit)*d0);camV=lerp(camV,vb[0],1-Math.exp(-dt*(vb[0]<camV?9:2.5)));camS=lerp(camS,vb[1],1-Math.exp(-dt*(vb[1]>camS?7:2.5)));const d=d0*camV;cx=P.x+sin(y)*cos(pit)*d+cos(y)*.35;cz=P.z+cos(y)*cos(pit)*d-sin(y)*.35;cy=P.y+1.15+camS+sin(pit)*d+(liv.cap==4||liv.cade?.35:0);gx=P.x+cos(y)*.35;gz=P.z-sin(y)*.35;gy=P.y+(stretto?1.55:1.25)+(g?1.6:0)-(plana?.7:0)}
 let dentro=0;if(RF.on&&fase=='gioco'&&!volti&&!pp&&!veduta){[cx,cy,cz,gx,gy,gz,dentro]=cameraRifugio(cx,cy,cz,gx,gy,gz);if(dentro==1)k=1}if(RF.on)E.visible=!dentro,io&&(io.g.visible=E.visible);
 if(!giù){cy=max(cy,inTerra(cx,cz,-1)?suolo(cx,cz)+.45:-99);const r=hypot(cx,cz-CZ);if(r>RG-9){const k=(RG-9)/r;cx*=k;cz=CZ+(cz-CZ)*k}}
 /* nei primi piani le piante davanti all'obiettivo non si disegnano */U.vic.value=volti?(stretto?3.2:2.1):pp?.95:-999;
{const v=veduta?(stretto?14:12):calma?0:giù?(1-disc.k)*7:scattoT>0?7:plana?6:clamp((P.v-2.4)/1.4)*2.5,c0=campo;campo=lerp(campo,v,1-Math.exp(-dt*5));if(abs(campo-c0)>.01){cam.fov=(stretto?60:46)+campo;cam.updateProjectionMatrix()}}
 if(ripresa){[cx,cy,cz,gx,gy,gz]=ripresa(dt);k=1;U.vic.value=3.4;if(ripresa.solo){E.visible=false;if(io)io.g.visible=false}}
 if(taglio){k=1;taglio=false;attesaCam=0}camP.lerp(D.position.set(cx,cy,cz),k);guarda.lerp(D.position.set(gx,gy,gz),k);cam.position.copy(camP);if(scossa>0&&!calma){cam.position.x+=(Math.random()-.5)*scossa*.4;cam.position.y+=(Math.random()-.5)*scossa*.4}cam.lookAt(guarda);cielo.position.copy(camP);
 sole.target.position.set(P.x,P.y,P.z-3);sole.position.set(P.x-24,P.y+44,P.z+21);R.render(S,cam)}
let alt=0;const leggera=()=>sole.shadow.mapSize.x<2048,nitidezza=v=>{R.setPixelRatio(v);misura()};
let attesaCam=0,camD=1,camV=1,camS=0;
/* rocce e colonne tra l'obiettivo e Mirta: ci si avvicina passando davanti, oppure, se sono a ridosso di lei, si guarda da sopra */
function visuale(y,d){let k=1,su=0;if(alt>4)return[1,0];const sx=sin(y),sz=cos(y),ox=P.x+cos(y)*.2,oz=P.z-sin(y)*.2;for(const[a,b,r]of ostacoli){if(r<.4)continue;const u=(a-ox)*sx+(b-oz)*sz;if(u<.2||u>d+r+.3)continue;const l=abs((a-ox)*sz-(b-oz)*sx);if(l>r+.8)continue;const q=u-r-.35;if(q>3.7)k=min(k,lerp(1,min(1,q/d),clamp((r+.8-l)/.5)));else su=max(su,1.6*clamp((r+.8-l)/.6))}return[k,su]}
/* per le prove */
window.gioco={P,Q,M,colpo,stato:()=>stato,capitolo,discesa,get fase(){return fase},get scena(){return scena&&scena[max(0,riga)].id},get bestie(){return bestie},get semi(){return semi},get vicina(){return vicina&&vicina.nome},get liv(){return liv},get vita(){return vita},get scopo(){return scopo},disc,set yaw(v){yaw=v},chiudi,azione};
costruisci(0);applica(0);vedi();misura();creaLuoghi(0);P.y=quota(P.x,P.z);taglio=true;$('velo').style.opacity=0;requestAnimationFrame(giro);
