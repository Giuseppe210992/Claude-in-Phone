/* Le stanze con gli amici: Firebase Realtime Database, accesso anonimo. La libreria si carica solo quando serve */
const RETE=(()=>{let F=null,app,auth,db,io_=null,base='',stacchi=[],ultimo='',tM=0,tP=0,rottoT=0,tutto=[new Map(),new Map(),new Map()];const tagli=new Map(),mB=(k,v)=>RF.metti(k,v||0),mC=(k,v)=>v?casse.set(k,v):casse.delete(k),taglio_=(k,v)=>{const n=nodi[k];if(n&&v+RICRESCE>adesso())abbatti(n,v+RICRESCE)},ALFA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const prova=()=>/^(localhost|127\.)/.test(location.hostname)&&window.RETE_PROVA,dati=()=>prova()?prova().dati:RETE_DATI;
 const errore=x=>Object.assign(new Error(x),{umano:x}),entro=(p,ms,x)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(errore(x)),ms))]);
 const libreria=()=>window.FBSDK?Promise.resolve():new Promise((s,n)=>{const e=document.createElement('script');e.src='js/firebase.min.js';e.onload=s;e.onerror=()=>n(errore('Manca la libreria di rete.'));document.head.append(e)});
 const r=p=>F.ref(db,base+p),scrivi_=(p,v)=>F.set(r(p),v).catch(()=>{if(performance.now()-rottoT>5000){rottoT=performance.now();avviso('La stanza non ha accettato la modifica',2400)}});
 async function collega(){await libreria();F=window.FBSDK;if(!app){app=F.initializeApp(dati());auth=F.initializeAuth(app,{persistence:F.persistenze});if(prova())F.connectAuthEmulator(auth,prova().auth,{disableWarnings:true});F.forceWebSockets();db=F.getDatabase(app);if(prova())F.connectDatabaseEmulator(db,...prova().db)}F.goOnline(db);
  const SENZA='Non riesco a collegarmi. Controlla internet e riprova.';if(!io_)io_=(await entro(F.signInAnonymously(auth),15000,SENZA)).user.uid;
  await entro(new Promise(s=>{const st=F.onValue(F.ref(db,'.info/connected'),x=>{if(x.val()){setTimeout(()=>st());s()}})}),15000,SENZA);const o=await entro(F.get(F.ref(db,'.info/serverTimeOffset')),8000,SENZA).catch(()=>null);N.scarto=o&&+o.val()||0}
 const N={codice:null,scarto:0,viva:false,mondi:new Map(),domate:new Set(),offerte:new Map(),pronta:()=>!!dati(),get uid(){return io_},
  async apri(codice,nasce){await collega();if(!codice){for(let i=0;i<4;i++){const v=new Uint32Array(6);crypto.getRandomValues(v);const c=[...v].map(n=>ALFA[n%ALFA.length]).join('');try{await entro(F.set(F.ref(db,`stanze/${c}/m`),{t:F.serverTimestamp()}),12000,'La stanza non risponde. Riprova.');codice=c;break}catch(e){if(e.umano||i==3)throw e}}}
   else{const m=await entro(F.get(F.ref(db,`stanze/${codice}/m`)),12000,'La stanza non risponde. Riprova.').catch(e=>{throw e.umano?e:errore('Questo codice non esiste. Ricontrollalo.')});if(!m.exists()){if(!nasce)throw errore('Questo codice non esiste. Ricontrollalo.');/* se due la creano insieme, a uno va male e va bene così */await entro(F.set(F.ref(db,`stanze/${codice}/m`),{t:F.serverTimestamp()}).catch(()=>{}),12000,'La stanza non risponde. Riprova.')}const p=(await F.get(F.ref(db,`stanze/${codice}/p`))).val()||{},ora=Date.now()+N.scarto,n=Object.entries(p).filter(([u,x])=>u!=io_&&ora-(+x.t||0)<90000).length;if(n>=8)throw errore('La stanza è piena: massimo otto persone.')}
   N.codice=codice;base=`stanze/${codice}/`;return codice},
  /* da qui in poi il mondo segue la stanza */
  ascolta(){const nuovo=(p,f,via)=>{const g=x=>f(x.key,x.val()),R1=r(p);stacchi.push(F.onChildAdded(R1,g),F.onChildChanged(R1,g));if(via)stacchi.push(F.onChildRemoved(R1,x=>via(x.key)))},num=k=>/^[0-9a-z]{1,6}$/.test(k)?da36(k):null;
   /* le chiavi dei pezzi dicono anche il mondo: qui si tiene tutto, e si monta solo quello in cui ci si trova */
   const pezzo_=(quale,k,v,f)=>{k=num(k);if(k==null)return;const n=floor(k/PASSOM),q=k%PASSOM,m=quale.get(n)||quale.set(n,new Map()).get(n);v==null?m.delete(q):m.set(q,v);if(n==quiM())f(q,v)};tutto=[new Map(),new Map(),new Map()];tagli.clear();N.mondi.clear();N.domate.clear();N.offerte.clear();
   nuovo('b',(k,v)=>{if(Number.isInteger(v)&&v>0&&v<1024)pezzo_(tutto[0],k,v,mB)},k=>pezzo_(tutto[0],k,null,mB));
   nuovo('s',(k,v)=>pezzo_(tutto[1],k,v,testo),k=>pezzo_(tutto[1],k,null,testo));
   nuovo('c',(k,v)=>{const o=MAT.map((_,i)=>+(v&&v[i])||0);if(/^zz/.test(k))return offerta_(k,o);pezzo_(tutto[2],k,o,mC)},k=>{if(/^zz/.test(k))N.offerte.delete(k);else pezzo_(tutto[2],k,null,mC)});
   /* da 901 a 950 i mondi raggiunti, da 801 a 850 le bestie domate, sotto i materiali già raccolti nel rifugio */
   nuovo('n',(k,v)=>{k=+k;if(k>900)return N.mondi.set(k-900,+v);if(k>800)return N.domate.add(k-800);tagli.set(k,+v);if(!MO)taglio_(k,+v)});
   nuovo('p',(k,v)=>{if(k!=io_&&v)statoAmico(k,v)},k=>k!=io_&&statoAmico(k,null));let c0=null;
   stacchi.push(F.onValue(r('e'),x=>{const v=x.val();if(v&&c0!=null&&v.t!=c0&&v.u!=io_){/* _12 = un medico ha curato di 1 nel mondo 2 */const s=String(v.k),h=/^_(\d)(\d+)$/.exec(s),a=amici.get(v.u);if(h){if(MO&&+h[2]==MO.n&&a&&a.x!=null&&hypot(a.x-P.x,a.z-P.z)<12)curato(+h[1])}else{const k=num(s);k!=null&&floor(k/PASSOM)==quiM()&&suonaCampana(k%PASSOM)}}c0=v?v.t:0}));
   stacchi.push(F.onValue(F.ref(db,'.info/connected'),x=>{const si=!!x.val();if(!si&&N.viva)avviso('Connessione persa: riprovo da solo',3500);N.viva=si;if(si)N.presenza()}));N.chat()},
  /* cambio di mondo senza uscire dalla stanza: si rimonta quello che c'è lì, e si rivedono gli amici */
  luogo(n){const g=(m,f)=>{const o=m.get(n);o&&o.forEach((v,k)=>f(k,v))};g(tutto[0],mB);g(tutto[1],testo);g(tutto[2],mC);if(!n)tagli.forEach((v,k)=>taglio_(k,v));[...amici].forEach(([u,a])=>{a.c=[];a.x=null;a.f.g.visible=false;a.ult&&statoAmico(u,a.ult)})},
  /* il primo che arriva in un mondo lo dice a tutti: da quel messaggio parte il filmato */
  arrivo(n){if(N.mondi.has(n))return;N.mondi.set(n,adesso());scrivi_('n/'+(900+n),F.serverTimestamp());N.aTutti(`Anello ${n} raggiunto: ${MONDI[n][0]}`).catch(()=>{})},
  doma(n){N.domate.add(n);scrivi_('n/'+(800+n),F.serverTimestamp())},
  /* banco degli scambi. Una cassa speciale per offerta: 0 cosa si dà, 1 cosa si vuole, 2 quantità data, 3 quantità chiesta, 4 chi la mette, 5 se è già presa */
  offri(o,poi){const v={0:o.dm+1,1:o.am+1,2:o.dq,3:o.aq,4:firma(io_),5:0},L=[...Array(12).keys()].map(i=>'zz'+k36(i)).filter(k=>!N.offerte.has(k));const prova_=()=>{const k=L.shift();if(!k||!N.viva)return poi(false);F.runTransaction(r('c/'+k),x=>x?undefined:v,{applyLocally:false}).then(x=>x.committed?poi(true):prova_()).catch(()=>poi(false))};prova_()},
  compra(k,poi){F.runTransaction(r('c/'+k),x=>x==null?x:+x[5]?undefined:{...x,5:1},{applyLocally:false}).then(x=>poi(x.committed&&x.snapshot.exists())).catch(()=>poi(false))},
  ritira(k,poi){F.runTransaction(r('c/'+k),x=>x==null?x:+x[5]?undefined:null,{applyLocally:false}).then(x=>poi(x.committed)).catch(()=>poi(false))},
  /* messaggi: gli ultimi della stanza, e la mia cassetta che si svuota appena letta */
  chat(){CHAT.entra();const muta=()=>{CH.spenta=true},G=F.query(r('g'),F.limitToLast(40)),f=x=>CHAT.gruppo(x.key,x.val()),M=F.ref(db,'posta/'+io_);stacchi.push(F.onChildAdded(G,f,muta),F.onChildChanged(G,f,muta),F.onChildAdded(M,x=>{CHAT.privato(x.val());F.remove(x.ref).catch(()=>{})},muta))},
  aTutti(x){return F.set(F.push(r('g')),{u:io_,n:RS.nome||'Amico',x,t:F.serverTimestamp()})},
  aUno(u,x){return F.set(F.push(F.ref(db,'posta/'+u)),{u:io_,n:RS.nome||'Amico',s:N.codice,x,t:F.serverTimestamp()})},
  presenza(){if(!N.codice)return;const p=r('p/'+io_);F.onDisconnect(p).remove();ultimo=dove();F.set(p,{n:RS.nome||'Amico',a:RS.volto,s:ultimo,t:F.serverTimestamp()}).catch(()=>{})},
  /* posizione cinque volte al secondo, e solo se cambia */
  manda(dt){tM-=dt;tP+=dt;if(tM>0||!N.viva)return;tM=.2;const s=dove();if(s!=ultimo){ultimo=s;F.set(r(`p/${io_}/s`),s).catch(()=>{})}if(tP>20){tP=0;F.set(r(`p/${io_}/t`),F.serverTimestamp()).catch(()=>{});const ora=adesso();amici.forEach((a,k)=>{if(a.visto&&ora-a.visto>75000)statoAmico(k,null)})}},
  saluta(){if(N.codice&&N.viva){ultimo=dove();F.set(r(`p/${io_}/s`),ultimo).catch(()=>{})}},
  blocco(k,v){scrivi_('b/'+k36(chiaveQ(k)),v||null)},testo(k,x){scrivi_('s/'+k36(chiaveQ(k)),x)},nodo(i){scrivi_('n/'+i,F.serverTimestamp())},cura(q){scrivi_('e',{k:`_${q}${quiM()}`,u:io_,t:F.serverTimestamp()})},suona(k){scrivi_('e',{k:k36(chiaveQ(k)),u:io_,t:F.serverTimestamp()})},
  cassa(k,m,q,poi){let d=0;F.runTransaction(r(`c/${k36(chiaveQ(k))}/${m}`),n=>{n=n||0;d=q>0?min(q,RS.borsa[m],9999-n):-min(-q,n);return n+d},{applyLocally:false}).then(x=>poi(x.committed?d:0)).catch(()=>{avviso('Il baule non risponde',2000);poi(0)})},
  esci(){if(!N.codice)return;stacchi.forEach(f=>{try{f()}catch{}});stacchi=[];const p=r('p/'+io_);F.onDisconnect(p).cancel().catch(()=>{});F.remove(p).catch(()=>{});N.codice=null;N.viva=false;setTimeout(()=>{if(!N.codice)F.goOffline(db)},1500)}};
 const firma=u=>{let h=7;for(const c of String(u))h=(h*31+c.charCodeAt(0))%9973;return h};
 function offerta_(k,v){const[dm,am,dq,aq,u,c]=v;if(!dm||!am)return N.offerte.delete(k);const mia=u==firma(io_),o={dm:min(5,dm-1),am:min(5,am-1),dq,aq,c,u:mia?io_:u,n:([...amici].find(([i])=>firma(i)==u)||[0,{nome:'Un amico'}])[1].nome};/* la mia è stata presa: incasso e tolgo il cartellino */if(c&&mia){if(!N.offerte.has(k)||!N.offerte.get(k).fatta){o.fatta=1;N.offerte.set(k,o);F.runTransaction(r('c/'+k),x=>x==null?x:null,{applyLocally:false}).then(x=>{x.committed&&venduto(o)}).catch(()=>{})}return}N.offerte.set(k,o)}
 const dove=()=>[P.x*100,P.y*100,P.z*100,atan2(sin(direz),cos(direz))*100,(aTerra?0:1)+(plana?2:0),nColpi%100,fraseN,P.vy*10,quiM()].map(Math.round).join();
 return N})();
