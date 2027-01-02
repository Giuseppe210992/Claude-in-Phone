/* Un mondo solo per tutta la stanza: prove, argani, tesori, mostri e animali sono gli stessi per chi gioca insieme.
   Due strade. Quello che si muove da solo (animali del posto, stormi, abitanti) segue l'orologio della stanza: ogni telefono fa lo stesso conto, senza mandare niente.
   Quello che si combatte lo guida chi è lì da più tempo; gli altri lo vedono e gli mandano i propri colpi. Se chi guida esce, continua il secondo */
const INS=(()=>{const V=new Map(),mie={},VER=3,TIPO_E=[null,'sputo','rapido'],STATI=['gira','carica','balzo','riposo'];let chiaveI='',natoI=0,tM=0,tH=0,colpi_=[],seq=floor(Date.now()/100),nid=0,lettoM='',morti=new Map(),visti=new Map(),tC=0,caricato=0,tVuoto=0;
 const io_=()=>RETE.uid||'',fir=u=>RETE.firma(u),orario=()=>adesso()/1000%86400,bello=(x,k=100)=>Math.round(x*k);
 const attivo=()=>!document.hidden&&!pausa&&fase=='gioco'&&RF.on;
 const N={V,br:null,
  /* l'ora che muove il mondo: uguale per tutti nella stanza, da soli quella del telefono */
  T:()=>online()?orario():t,
  metti(k,x){if(!online()||mie[k]===x)return;mie[k]=x;RETE.vivo(k,x)},tutteMie:()=>mie,
  ricevi(u,o){if(!o){V.delete(u);VOCE.via(u);return}const i=String(o.i||'').split('.');if(+i[0]!=VER)return;const v=V.get(u)||{};Object.assign(v,{n:+i[1],passo:+i[2],att:i[3]=='1',mic:+i[4]||0,nato:+i[5]||0,m:o.m||'',h:o.h||'',p:o.p||'',k:o.k||'',r:o.r||'',z:o.z||'',y:o.y||'',t:o.t||'',u:o.u||'',ru:i[6]==null?null:+i[6],dor:i[7]=='1'});V.set(u,v)},
  esci(){V.clear();for(const k in mie)delete mie[k];chiaveI='';lettoM='';morti.clear();visti.clear();caricato=0},
  /* dove sono, a che prova, se sto guardando lo schermo. Si riscrive solo se cambia */
  presenta(){if(!online())return;const k=[VER,quiM(),MO&&FO&&FO.tick?FO.i:-1,attivo()?1:0].join('.')+'.'+ruolo()+'.'+(NT.dorme()?1:0);{const q=k.split('.').slice(0,4).join('.');if(q!=chiaveI){chiaveI=q;natoI=Math.round(adesso()/100)}}N.metti('i',`${k.split('.').slice(0,4).join('.')}.${VOCE.acceso()}.${natoI}.${k.split('.').slice(4).join('.')}`)},
  /* chi è nello stesso posto */qui(){if(!online()||!RF.on)return[];const L=[];V.forEach((v,u)=>{const a=amici.get(u);if(a&&a.x!=null&&v.att&&v.n==quiM())L.push({u,v,a})});return L},
  /* chi sta facendo la stessa prova */soci(){return MO&&FO&&FO.tick?N.qui().filter(s=>s.v.passo==FO.i):[]},
  capo(L=N.soci()){let b=null,bn=natoI;for(const s of L)if(s.v.nato<bn||s.v.nato==bn&&s.u<(b?b.u:io_())){b=s;bn=s.v.nato}return b},
  ospite:()=>!!N.capo(),
  vicino(x,z){let b=P,m=hypot(P.x-x,P.z-z);for(const{a}of N.qui()){const d=hypot(a.x-x,a.z-z);if(d<m){m=d;b=a}}return{x:b.x,z:b.z,d:m}},
  /* qualcuno di noi è arrivato lì? */arrivato(x,z,r){if(hypot(P.x-x,P.z-z)<r&&aTerra)return P;const s=N.soci().find(s=>hypot(s.a.x-x,s.a.z-z)<r&&!s.a.su);return s?s.a:null},

  /* ---------- Mostri ---------- */
  preda(e){const L=N.soci();if(!L.length)return P;const c=N.capo(L);if(!c){let b=null,m=1e9;for(const s of[{u:io_(),a:P},...L]){const f=fir(s.u),d=hypot(s.a.x-e.x,s.a.z-e.z)*(f==e.ber?.75:1);if(d<m){m=d;b=s;e.ber=f}}if(b)return b.a}
   if(e.ber==fir(io_()))return P;const s=L.find(s=>fir(s.u)==e.ber);return s?s.a:P},
  /* un mio colpo: chi guida toglie la vita anche dalla sua parte. q = secondi di riposo */
  colpito(e,F,sx=0,sz=0,q=.3){if(e.nt)return NT.colpito(e,F,sx,sz,q);if(!e.id||!N.ospite())return;colpi_.push([++seq,e.id,bello(F),bello(sx),bello(sz),bello(q,10)]);if(colpi_.length>14)colpi_.shift();N.metti('h',`${MO.n}.${FO.i}|${colpi_.map(c=>c.join()).join(';')}`);e.tr=performance.now();if(e.pv<=0)morti.set(e.id,performance.now())},
  /* prima di muoverli: chi guida ascolta i colpi degli altri, chi è ospite si allinea */
  prima(dt){if(!MO||!online())return;const L=N.soci();if(!L.length)return;const c=N.capo(L),ora=performance.now();
   if(!c){for(const s of L){const[w,x]=s.v.h.split('|');if(!x||w!=`${MO.n}.${FO.i}`)continue;let u=visti.get(s.u)||0;for(const r of x.split(';')){const[q,id,F,sx,sz,ri]=r.split(',').map(Number);if(!(q>u))continue;u=q;const e=bestie.find(e=>e.id==id);if(!e||e.pv<=0)continue;e.pv-=clamp(F/100,0,60);e.lampo=1;if(e.st!='balzo'||e.pv<=0||ri>=10){e.st='riposo';e.q=clamp(ri/10,.1,8)}sposta(e,clamp(sx/100,-2,2),clamp(sz/100,-2,2));if(e.pv<=0)sprizza(e.x,e.g.position.y+1,e.z,'#ffe9a0',18,4)}visti.set(s.u,u)}return}
   const m=c.v.m,ch=c.u+m;if(ch==lettoM)return;const[te,...R_]=m.split('|'),[n,i,k,de,cm,vi]=te.split('.');if(+n!=MO.n||+i!=FO.i||!N.br)return;lettoM=ch;N.br.k=+k;N.br.dentro=de=='1';N.br.chiama=+cm;const mioF=fir(io_()),fatti=+((vi||'').split('_').map(x=>x.split(':')).find(x=>+x[0]==mioF)||[0,0])[1],ci=new Set();
   for(const r of R_){const[id,ti,s,mx,pv,x,z,y,st,q,ber]=r.split(',').map(Number);if(![id,s,mx,pv,x,z,y,st,q].every(isFinite))continue;ci.add(id);let e=bestie.find(e=>e.id==id);const attesa_=colpi_.filter(c=>c[1]==id&&c[0]>fatti).reduce((a,c)=>a+c[2]/100,0),vera=pv/100-attesa_;
    if(!e){if(morti.has(id)&&ora-morti.get(id)<1800||pv<=0)continue;eco(x/100,z/100,mx/100,s/100,TIPO_E[ti]||null);e=bestie[bestie.length-1];Object.assign(e,{id,ber,pv:vera,st:STATI[st]||'gira',q:q/100,y:y/100,cx:0,cz:0});continue}
    if(e.pv<=0)continue;e.ber=ber;if(vera<e.pv-.01)e.lampo=1;e.pv=vera;const dx=x/100-e.x,dz=z/100-e.z;if(hypot(dx,dz)>4){e.x+=dx;e.z+=dz;e.cx=e.cz=0}else{e.cx=dx;e.cz=dz}if(STATI[st]!=e.st&&ora-(e.tr||0)>350){e.st=STATI[st]||'gira';e.q=q/100;if(e.st=='balzo')e.d=y/100}}
   /* quelli di prima, fatti da me quando ero da solo, lasciano il posto a quelli di chi guida */bestie=bestie.filter(e=>{if(e.nt||e.id&&ci.has(e.id))return true;if(!e.id||floor(e.id/1000)==mioF&&e.pv>0){LV.remove(e.g);return false}if(e.pv>0)e.pv=0;return true});audio.teso=N.br.dentro},
  /* dopo: l'ospite scivola verso la posizione giusta, chi guida la racconta cinque volte al secondo */
  dopo(dt){if(!MO||!online()||!amici.size)return;const osp=N.ospite();if(osp){const k=min(1,dt*7);for(const e of bestie)if(!e.nt&&(e.cx||e.cz)){const x=e.cx*k,z=e.cz*k;e.x+=x;e.z+=z;e.cx-=x;e.cz-=z}return}
   for(const e of bestie)if(!e.id)e.id=fir(io_())*1000+(++nid%1000);if((tM-=dt)>0||!N.br||!FO||!FO.tick)return;tM=.2;N.metti('m',[[MO.n,FO.i,N.br.k,N.br.dentro?1:0,N.br.chiama,[...visti].map(([u,q])=>fir(u)+':'+q).join('_')].join('.'),...bestie.filter(e=>e.pv>0&&!e.nt).slice(0,16).map(e=>[e.id,max(0,TIPO_E.indexOf(e.tipo)),bello(e.s),bello(e.max),bello(e.pv),bello(e.x),bello(e.z),bello(atan2(sin(e.y),cos(e.y))),STATI.indexOf(e.st),bello(e.q),e.ber||0].join())].join('|'))},
  /* tutti lontani da un pezzo: i mostri smettono, e la prova si riprende da lì */
  abbandonati(x,z,r,dt){tVuoto=N.arrivato(x,z,r+16)||hypot(P.x-x,P.z-z)<r+16?0:tVuoto+dt;if(tVuoto<12)return false;tVuoto=0;return true},

  /* ---------- Quello che resta: in c/zx.. [prove fatte, tesori presi, chi l'ha fatto, animali già amici, giorno] ---------- */
  segna(n,{p=0,tes=0,best=0}){if(!online())return;const c=RETE.comune.get(n)||[0,0,0,0,0];if(p<=c[0]&&(c[1]|tes)==c[1]&&!best)return;RETE.segnaComune(n,o=>{o[0]=max(o[0],min(99,p));o[1]|=tes;o[2]=fir(io_())+1;const g=giornoOra();if(o[4]!=g){o[4]=g;o[3]=0}o[3]|=best;return o})},
  tesoriPresi:n=>online()?(RETE.comune.get(n)||[0,0])[1]:RS.tes[n]||0,
  bestiePrese(n){const c=online()&&RETE.comune.get(n);return c&&c[4]==giornoOra()?c[3]:0},
  chi(n){const f=(RETE.comune.get(n)||[])[2]-1,a=[...amici].find(([u])=>fir(u)==f);return f==fir(io_())?'':a?a[1].nome:'Un amico'},
  /* ogni mezzo secondo: quello che ha fatto uno vale per tutti */
  adotta(dt){if((tC-=dt)>0||!online())return;tC=.4;const D0=diario();let nuovo=0;
   /* appena entrati si aspetta di aver letto la stanza, poi ci si mette quello che manca */if(!caricato)caricato=performance.now();else if(caricato>0&&performance.now()-caricato>3500&&RETE.viva){caricato=-1;for(const n in D0.p)if(D0.p[n]>0)N.segna(+n,{p:D0.p[n]});if(D0.z)N.segna(0,{p:min(4,D0.z)})}
   RETE.comune.forEach((c,n)=>{if(!n){if(c[0]>(D0.z||0)){const era=D0.z||0;D0.z=min(4,c[0]);nuovo=1;if(era<4&&D0.z==4&&!MO){const a=N.chi(0);avviso(`${a||'La stanza'} ha costruito l'argano: vale per tutti, potete scendere`,4200);fx.offerta()}}return}
    if(MO&&MO.n==n)return;if(c[0]>(D0.p[n]||0)){D0.p[n]=c[0];D0.max=max(D0.max,n);nuovo=1}});if(nuovo)salvaRS();const n=quiM(),c=RETE.comune.get(n);if(!c)return;const pr=N.bestiePrese(n);if(pr)selvatici.forEach(w=>{if(w.i!=null&&!w.ok&&pr>>w.i&1)viaSelvatico(w)});if(!MO)return;
   for(const s of MO.tesori)if(!s.ok&&s.j>=0&&c[1]>>s.j&1){s.ok=1;LV.remove(s.g);RS.tesori+=2;salvaT=max(salvaT,.01);vedi();sprizza(s.x,s.y+.4,s.z,'#ffd36b',12,2.6);fx.cristallo();avviso(`${N.chi(n)||'Un amico'} ha trovato delle monete antiche: 2 anche a te`,2600)}
   if(c[0]>(D0.p[n]||0))adottaPasso(c[0],N.chi(n))},
  /* le prove a pezzi: ognuno dice che cosa ha fatto lui, e si somma quello di tutti */
  dai(x){if(online()&&FO)N.metti('p',`${MO.n}.${FO.i}.${x}`)},
  altri(){if(!online()||!MO||!FO)return[];const k=`${MO.n}.${FO.i}.`,L=[];V.forEach((v,u)=>{if(v.p.startsWith(k))L.push([u,v.p.slice(k.length)])});return L},
  maschera:()=>N.altri().reduce((a,[,x])=>a|(parseInt(x,36)||0),0)};
 setInterval(()=>N.presenta(),250);document.addEventListener('visibilitychange',()=>N.presenta());
 return N})();

/* una prova finita da un altro: si chiude anche qui, con lo stesso premio. Se siamo rimasti più indietro si salta avanti */
function adottaPasso(p,chi=''){const D0=diario(),n=MO.n;if(!FO||!FO.passi||scena||filmFine)return;const i=min(p,FO.passi.length);if(i<=FO.i){D0.p[n]=max(D0.p[n]||0,p);return}const o=FO,c=o.prova;
 if(i==o.i+1&&o.tick&&c&&!c.finita){if(!prove_().length)c.chiudi&&c.chiudi();else viaProve();avviso(`${chi||'Un amico'} ha finito la prova: vale per tutti`,3200);MO.boss50=0;c.fine();return}
 if(c&&c.finita&&i==o.i+1&&!o.tick)return;/* sta già per partire la prossima */
 o.tick=null;if(c){c.finita=1;c.chiudi&&c.chiudi()}viaProve();MO.boss50=0;audio.teso=false;liv.riprova=null;interazioni=[];vai();o.i=i;D0.p[n]=p;salvaRS();if(!D0.v[n]||body.classList.contains('filma'))return;avviso(`${chi||'Un amico'} è più avanti: le prove fatte valgono per tutti`,3200);fx.offerta();tardi(()=>FO==o&&missione(),1500)}

/* le prove si preparano sempre sullo stesso terreno: come se nessuno avesse ancora tagliato alberi o lasciato torri. Così i posti sono uguali per tutti */
function terrenoIntatto(f){const O_=ostacoli.slice(),I_=isole.slice(),b=MO&&MO.ost0||O_.length,bi=MO&&MO.iso0!=null?MO.iso0:I_.length;ostacoli.length=min(ostacoli.length,b);isole.length=min(isole.length,bi);for(const n of nodi)n.o[2]=n.r0;const a=ostacoli.length,k=isole.length;try{return f()}finally{const nuovi=ostacoli.slice(a),in_=isole.slice(k);ostacoli.length=0;ostacoli.push(...O_,...nuovi);isole.length=0;isole.push(...I_,...in_);for(const n of nodi)if(n.fino)n.o[2]=-9}}

/* una passeggiata che dipende solo dall'ora: qualche posto intorno a casa, tutti raggiungibili in linea retta, e una sosta a ognuno */
function giretto(cx,cz,r,sm,vel){const ok=(x,z)=>inTerra(x,z,1.5)&&libero(x,z,.35),via_=(a,b)=>{const n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.35);for(let i=0;i<=n;i++){const u=i/max(1,n);if(!ok(lerp(a[0],b[0],u),lerp(a[1],b[1],u)))return false}return true},L=[[cx,cz]];for(let i=0;i<40&&L.length<6;i++){const a=h2(sm+i,i*3+1)*6.283,d=r*(.35+.65*h2(i+5,sm)),q=[cx+cos(a)*d,cz+sin(a)*d];if(L.every(o=>via_(o,q)))L.push(q)}
 const giro_=2*r/vel+4+h2(sm,2)*3,fa=h2(sm,9)*giro_,posto=k=>L[floor(h2(k%5003+.5,sm%997)*L.length)];
 return T_=>{const q=(T_+fa)/giro_,k=floor(q),a=posto(k-1),b=posto(k),d=hypot(b[0]-a[0],b[1]-a[1]),s=min(d,(q-k)*giro_*vel),u=d?s/d:1;return{x:lerp(a[0],b[0],u),z:lerp(a[1],b[1],u),d:atan2(b[0]-a[0],b[1]-a[1]),v:s<d?vel:0}}}
/* il volo degli stormi: un anello chiuso sopra gli isolotti, sempre più alto del terreno */
function rotta(L,sm){const n=max(4,min(7,L.length+1)),p=Array.from({length:n},(_,i)=>{const t_=L[(i+floor(h2(sm,3)*9))%L.length],a=h2(i,sm)*6.283;return V(t_.x+cos(a)*t_.r*.5,0,t_.z+sin(a)*t_.r*.5)}),c=new T.CatmullRomCurve3(p,true,'centripetal'),K=160,P_=c.getSpacedPoints(K),lun=c.getLength(),era_=RF.on,q=(RF.on=false,P_.map(a=>max(quota(a.x,a.z,80),-6)+5.5+h2(sm,7)*2));RF.on=era_;const W=9,al=q.map((_,i)=>{let m=-99;for(let j=-W;j<=W;j++)m=max(m,q[((i+j)%K+K)%K]);return m}),y=al.map((_,i)=>{let s=0;for(let j=-W;j<=W;j++)s+=al[((i+j)%K+K)%K];return s/(2*W+1)});
 return(T_,ve=5)=>{const u=((T_*ve/lun+h2(sm,5))%1+1)%1*K,i=floor(u)%K,k=u-floor(u),a=P_[i],b=P_[(i+1)%K],b2=P_[(i+4)%K],b3=P_[(i+5)%K],d=atan2(b.x-a.x,b.z-a.z),e=atan2(b3.x-b2.x,b3.z-b2.z);return{x:lerp(a.x,b.x,k),y:lerp(y[i],y[(i+1)%K],k),z:lerp(a.z,b.z,k),d,sale:(y[(i+1)%K]-y[i])/max(.01,hypot(b.x-a.x,b.z-a.z))*ve,gira:atan2(sin(e-d),cos(e-d))}}}
