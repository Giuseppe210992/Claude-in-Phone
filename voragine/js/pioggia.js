/* La pioggia: in ogni giorno di quindici minuti cade una volta sola, da due minuti e mezzo a poco più di quattro e mezzo: sempre meno di un terzo del tempo.
   Il momento esce dall'ora dell'anello, quindi piove insieme per tutti. Negli anelli secchi dura un minuto o due. */
const PIO=(()=>{let m=null,forza=0,pv=0,sT=0,son=null,g_=null,viste=new Map(),vT=0,detto=0;
 const n_=()=>MO?MO.n:77,/* nel regno del ghiaccio nevica */neve=()=>!!MO&&MO.i==5;
 /* quando comincia e quanto dura, nel giorno g */
 const finestra=(g,n=n_())=>{const k=g%9973,d=MO&&MO.r.secco?70+h2(k+.3,n*3+1)*60:150+h2(k+.3,n*3+1)*130;return[g*GIRO+h2(k+.7,n*7+2)*(GIRO-d),d]};
 const P_={
  ora(T_=NT.T()){const[a,d]=finestra(floor(T_/GIRO)),x=T_-a;return clamp(min(x/10,(d-x)/12))},
  /* secondi di pioggia caduti tra due momenti */
  caduta(a,b){let s=0;for(let g=floor(a/GIRO);g<=floor(b/GIRO);g++){const[i,d]=finestra(g);s+=max(0,min(b,i+d)-max(a,i))}return s},
  tra(){const T_=NT.T(),g=floor(T_/GIRO);for(let k=g;k<g+3;k++){const[i,d]=finestra(k);if(T_<i+d)return max(0,i-T_)}return 0},
  forza:()=>forza,
  /* il cielo si fa grigio: si chiama dopo aver messo i colori dell'ora */
  cielo(){if(forza<.01)return;const k=forza*.5,n=nottePiena(),G=col3_.set('#7f929c').lerp(col2.set('#1c2a3a'),n);for(const u of['alto','oriz','fondo'])U[u].value.lerp(G,k);U.sole.value.lerp(G,k*.7);U.lum.value.lerp(col2.set('#a8bcc4').lerp(G,n),k*.5);U.neb.value*=1+forza*.35},
  /* ---------- La raccolta: un barile sotto una falda di tegole ---------- */
  livello(k){const c=casse.get(k);if(!c||!c[0])return 0;const T_=NT.T(),e=min(60,(NT.minuto()-c[1]+10000)%10000);return min(PIENA,(c[2]||0)+floor(P_.caduta(min(T_,floor(T_/60)*60-e*60+(c[3]||0)),T_)/18))},
  nuova(k,q=0){const v=[1,NT.minuto(),q,floor(NT.T()%60),0,0];casse.set(k,v);online()?RETE.seminaOrto(k,v):(RS.solo.c[k36(chiaveQ(k))]=v,salvaRS())},
  bevi(k){const l=P_.livello(k);if(!l){const s=P_.tra();if(!casse.get(k))P_.nuova(k);return avviso(forza>.3?'Piove: il barile comincia a riempirsi. Aspetta un po\'':`Il barile è vuoto. Si riempie da solo quando piove: tra ${s<75?'un minuto':Math.round(s/60)+' minuti'}`,3600)}
   if(online()&&!RETE.viva)return avviso('Senza rete: riprova tra poco',2200);const sete=RS.sete<92?1:0,q=min(l-min(l,sete),VIVERI[2].m-RS.viv[2]);if(!sete&&!q)return avviso('Hai già bevuto, e la borraccia è piena',2400);gesto(sete?2:6);if(sete)RS.sete=100;if(q)NT.prendi(2,q);P_.nuova(k,l-sete-q);vT=0;fx.vela();salvaRS();allenaA(4,1);avviso(`Acqua piovana, buona da bere.${q?` Borraccia: ${nV(2,RS.viv[2])}`:''}`,2800)},
  /* l'acqua dentro il barile si vede salire */
  vedi(){const ci=new Set();for(const[k,v]of RF.b){if((v&63)!=49||v&CANT)continue;ci.add(k);const l=P_.livello(k),o=viste.get(k);if(o&&o.l==l&&o.m.parent)continue;if(o)RF.g.remove(o.m);const[X,Y,Z]=daChiave(k),w=new T.Mesh(g_=g_||new T.CircleGeometry(.37,18).rotateX(-PI/2),acquaM_());w.position.set(X+.5,Y+.1+l/PIENA*.68,Z+.5);w.visible=l>0;RF.g.add(w);viste.set(k,{l,m:w})}for(const[k,o]of viste)if(!ci.has(k)){RF.g.remove(o.m);viste.delete(k)}},
  /* ---------- Le gocce: strisce sottili intorno allo sguardo ---------- */
  crea(){const N=760,p=[],l=[],id=[];for(let i=0;i<N;i++){const x=Math.random()*18,y=Math.random()*13,z=Math.random()*18;for(const a of[-1,1])for(const b of[0,1]){p.push(x,y,z);l.push(a,b)}const e=i*4;id.push(e,e+1,e+2,e+2,e+1,e+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('lato',new T.Float32BufferAttribute(l,2));g.setIndex(id);
   m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uT:{value:0},c:{value:V(0,0,0)},f:{value:0},neve:{value:0},d:{value:V(1,0,0)},tetto:{value:new T.Vector4(0,0,0,0)},col:{value:new T.Color('#dff0fa')}},
    vertexShader:'attribute vec2 lato;uniform float uT,f,neve;uniform vec3 c,d;uniform vec4 tetto;varying float a;void main(){vec3 B=vec3(18.,13.,18.),q=position;q.y-=uT*mix(13.,1.5,neve);q.x+=uT*mix(1.1,.5,neve)+neve*sin(uT*1.3+position.z*2.)*.3;q=mod(q-c+B*.5,B)+c-B*.5;a=step(fract(position.x*7.31+position.z*3.7),f);if(q.x>tetto.x&&q.x<tetto.z&&q.z>tetto.y&&q.z<tetto.w)a=0.;q+=d*lato.x*mix(.012,.026,neve);q.y+=lato.y*mix(.46,.052,neve);q.x-=lato.y*.04*(1.-neve);vec4 w=viewMatrix*vec4(q,1.);a*=smoothstep(.9,2.2,-w.z)*(1.-.75*lato.y*(1.-neve));gl_Position=projectionMatrix*w;}',
    fragmentShader:'uniform vec3 col;varying float a;void main(){if(a<.02)discard;gl_FragColor=vec4(col,a*.68);}'}));m.frustumCulled=false;m.renderOrder=4;m.visible=false;S.add(m)},
  suono(v){const c=audio.ctx;if(!c)return;if(!son){if(v<.01)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),h=c.createBiquadFilter(),g=c.createGain();s.buffer=audio.rum;s.loop=true;b.type='lowpass';b.frequency.value=3800;h.type='highpass';h.frequency.value=700;g.gain.value=0;s.connect(h);h.connect(b);b.connect(g);g.connect(audio.fx);s.start();son={g,b}}son.g.gain.setTargetAtTime(v*.16,c.currentTime,.5)},
  muovi(dt){forza=P_.ora();const r=NT.riparo();if((vT-=dt)<0){vT=1;P_.vedi();P_.suono(neve()?0:forza*(r?.45:1))}
   if(forza>0&&!m)P_.crea();if(m){m.visible=forza>.01;if(m.visible){const u=m.material.uniforms;u.uT.value=t%1e3;u.f.value=forza;u.neve.value=neve()?1:0;u.c.value.copy(cam.position);u.d.value.set(cos(yaw),0,-sin(yaw));let a=r&&r.a;if(!a){let b=14;for(const[k,q]of RF.grandi){if(RF.b.get(k)&CANT)continue;const d=hypot((q[0]+q[3])/2-P.x,(q[2]+q[5])/2-P.z);if(d<b){b=d;a=q}}}a?u.tetto.value.set(a[0]-.2,a[2]-.2,a[3]+.2,a[5]+.2):u.tetto.value.set(0,0,0,0);
     /* schizzi a terra */if((sT-=dt)<0){sT=.16;const x=P.x+tra(-3,3),z=P.z+tra(-3,3),dentro=a&&x>a[0]&&x<a[3]&&z>a[2]&&z<a[5];if(!neve()&&!dentro&&inTerra(x,z,.3))sprizza(x,suolo(x,z)+.06,z,'#cfe6f4',1,.7)}}}
   /* si dice quando comincia, ma non sopra il nome del posto */if(forza>0&&!pv&&+$('carta').style.opacity<.1&&fase=='gioco'&&!scena&&!occupato()){pv=1;if([...RF.b.values()].some(v=>(v&63)==49))avviso(neve()?'Nevica: nel barile la neve si scioglie':'Piove: il barile si riempie',3000);else if(++detto<3)avviso(neve()?'Nevica. Un barile la raccoglierebbe':'Piove. Un barile la raccoglierebbe: è acqua pulita',4200)}if(!forza)pv=0},
  via(){forza=0;pv=0;if(m)m.visible=false;P_.suono(0);viste.clear()}};
 let am_=null;const acquaM_=()=>am_=am_||new T.MeshBasicMaterial({color:'#5fb4d8'}),PIENA=10,col3_=new T.Color();
 return P_})();

/* chi gioca pensa ad alta voce, con il suo nome e il suo viso */
function pensa(...L){const n=NOMI.M;NOMI.M=RS.nome||ESPLORATORI[RS.volto][0];parla(L.map(x=>dice(x,'M')),()=>NOMI.M=n)}
/* ---------- Acqua di fiume: si raccoglie, ma non si beve così ---------- */
const FIU={m:8,
 riempi(){const q=FIU.m-RS.sporca;if(q<1)return avviso('Hai già tutta l\'acqua di fiume che puoi portare',2200);gesto(6);RS.sporca=FIU.m;fx.vela();salvaRS();if(!RS.sap){RS.sap=1;salvaRS();return tardi(()=>pensa('Quest\'acqua è torbida. Chissà quanti germi ci sono dentro.','Prima di berla va bollita sul fuoco. Oppure serve un filtro.'),300)}avviso(`Acqua di fiume: ${RS.sporca}. Prima di berla, bollila o filtrala`,3000)},
 /* berla così fa male, sempre */
 bevi(daZaino){gesto(2);if(daZaino)RS.sporca--;RS.sete=min(100,RS.sete+40);const prima=!RS.tox;RS.tox=ruolo()==3||ruolo()==4?70:150;if(prima&&vita>1)vita--;vedi();vibra([50,40,50]);salvaRS();const gia=RS.malata;RS.malata=1;tardi(()=>gia?avviso('Di nuovo il mal di pancia: l\'acqua di fiume è piena di germi e batteri',3800):pensa('Ahi, la pancia. L\'acqua del fiume non è potabile, è piena di germi e batteri.','Mi sa che si deve costruire un sistema per purificarla, con dei filtri. A meno di cuocerla.'),500)},
 filtra(){if(!RS.sporca)return avviso('Ghiaia, sabbia e carbone. Porta qui l\'acqua di fiume e la rende buona da bere',3600);const q=min(RS.sporca,VIVERI[2].m-RS.viv[2]);if(!q)return avviso('La borraccia dell\'acqua buona è già piena',2400);gesto(6,1.5,1);RS.sporca-=q;NT.prendi(2,q);fx.vela();allenaA(4,1);salvaRS();avviso(`Filtrata: ora hai ${nV(2,RS.viv[2])} da bere`,2800)},
 bolli(){const q=min(RS.sporca,VIVERI[2].m-RS.viv[2]);gesto(8,2);RS.sporca-=q;NT.prendi(2,q);fx.offerta();salvaRS()},
 guarisci(x){if(!RS.tox)return;RS.tox=0;document.body.classList.remove('tox');x&&avviso(x,2600)},
 t:0,muovi(dt){const s=RS.tox>0;document.body.classList.toggle('tox',s);if(!s||fase!='gioco'||scena||pausa)return;RS.tox-=dt;RS.sete=max(0,RS.sete-dt*.12);if(RS.tox<=0){FIU.guarisci('La pancia va meglio');salvaRS()}else if((FIU.t-=dt)<0){FIU.t=32;if(RS.tox<140)avviso('Mal di pancia: non riesci a correre. Aiutano un piatto caldo, il riposo o un Medico',3800)}}};
Object.assign(NOMI_USO,{pioggia:()=>'Bevi',filtro:()=>'Filtra'});
Object.assign(PEZZI,{
 49:{n:'Raccolta pioggia',u:'pioggia',c:[[0,5],[3,2]],due:'su',f:m=>{m.cono(.5,.5,0,.4,.36,.43,L2,12,1);m.cono(.5,.5,.4,.84,.43,.39,L1,12,1);m.cono(.5,.5,.14,.2,.41,.42,'#8f9a9c',12);m.cono(.5,.5,.64,.7,.43,.42,'#8f9a9c',12);for(const x of[.0,.92])m.box(x,0,.0,x+.08,1.9,.08,L2);for(const x of[.0,.92])m.box(x,0,.9,x+.08,1.42,.98,L2);falda(m,[[-.15,1.36,1.1],[1.15,1.36,1.1],[1.15,1.98,-.1],[-.15,1.98,-.1]],'#c95f48',8);m.box(-.2,1.26,1.06,1.2,1.36,1.18,'#8f9a9c');m.box(.44,.86,1.06,.56,1.28,1.16,'#8f9a9c');m.box(.44,.84,.72,.56,.94,1.16,'#8f9a9c')},urti:[[.05,0,.05,.95,.85,.95]]},
 50:{n:'Filtro acqua',u:'filtro',c:[[0,3],[1,6],[3,3]],due:'su',f:m=>{/* tre vasi uno sull'altro: ghiaia, sabbia, carbone; sotto la brocca */for(const[x,z]of[[.02,.02],[.9,.02],[.02,.9],[.9,.9]])m.box(x,0,z,x+.08,1.62,z+.08,L2);for(const y of[.5,.98,1.46])m.box(.0,y,.0,1,y+.05,1,L1);[['#c97a5a','#aab3b4'],['#c97a5a','#e6c98a'],['#c97a5a','#3a3a40']].reverse().forEach(([a,b],i)=>{const y=.55+i*.48;m.cono(.5,.5,y,y+.3,.2,.33,a,10);m.cono(.5,.5,y+.3,y+.33,.35,.35,a,10);m.cono(.5,.5,y+.33,y+.35,.3,.28,b,10)});m.cono(.5,.5,.04,.3,.15,.2,'#7fb6cf',10);m.cono(.5,.5,.3,.34,.2,.16,'#bfe6f4',10,0,1.1)},urti:[[.02,0,.02,.98,1.6,.98]]}});
SCAFFALI.push(['Acqua',[49,50,43]]);SCAFFALI[3][1]=SCAFFALI[3][1].filter(i=>i!=43);
