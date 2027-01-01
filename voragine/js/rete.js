/* Le stanze con gli amici: Firebase Realtime Database, accesso anonimo. La libreria si carica solo quando serve */
const RETE=(()=>{let F=null,app,auth,db,io_=null,base='',stacchi=[],ultimo='',tM=0,tP=0,rottoT=0;const ALFA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const prova=()=>/^(localhost|127\.)/.test(location.hostname)&&window.RETE_PROVA,dati=()=>prova()?prova().dati:RETE_DATI;
 const errore=x=>Object.assign(new Error(x),{umano:x}),entro=(p,ms,x)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(errore(x)),ms))]);
 const libreria=()=>window.FBSDK?Promise.resolve():new Promise((s,n)=>{const e=document.createElement('script');e.src='js/firebase.min.js';e.onload=s;e.onerror=()=>n(errore('Manca la libreria di rete.'));document.head.append(e)});
 const r=p=>F.ref(db,base+p),scrivi_=(p,v)=>F.set(r(p),v).catch(()=>{if(performance.now()-rottoT>5000){rottoT=performance.now();avviso('La stanza non ha accettato la modifica',2400)}});
 async function collega(){await libreria();F=window.FBSDK;if(!app){app=F.initializeApp(dati());auth=F.initializeAuth(app,{persistence:F.persistenze});if(prova())F.connectAuthEmulator(auth,prova().auth,{disableWarnings:true});F.forceWebSockets();db=F.getDatabase(app);if(prova())F.connectDatabaseEmulator(db,...prova().db)}F.goOnline(db);
  const SENZA='Non riesco a collegarmi. Controlla internet e riprova.';if(!io_)io_=(await entro(F.signInAnonymously(auth),15000,SENZA)).user.uid;
  await entro(new Promise(s=>{const st=F.onValue(F.ref(db,'.info/connected'),x=>{if(x.val()){setTimeout(()=>st());s()}})}),15000,SENZA);const o=await entro(F.get(F.ref(db,'.info/serverTimeOffset')),8000,SENZA).catch(()=>null);N.scarto=o&&+o.val()||0}
 const N={codice:null,scarto:0,viva:false,pronta:()=>!!dati(),get uid(){return io_},
  async apri(codice,nasce){await collega();if(!codice){for(let i=0;i<4;i++){const v=new Uint32Array(6);crypto.getRandomValues(v);const c=[...v].map(n=>ALFA[n%ALFA.length]).join('');try{await entro(F.set(F.ref(db,`stanze/${c}/m`),{t:F.serverTimestamp()}),12000,'La stanza non risponde. Riprova.');codice=c;break}catch(e){if(e.umano||i==3)throw e}}}
   else{const m=await entro(F.get(F.ref(db,`stanze/${codice}/m`)),12000,'La stanza non risponde. Riprova.').catch(e=>{throw e.umano?e:errore('Questo codice non esiste. Ricontrollalo.')});if(!m.exists()){if(!nasce)throw errore('Questo codice non esiste. Ricontrollalo.');/* se due la creano insieme, a uno va male e va bene così */await entro(F.set(F.ref(db,`stanze/${codice}/m`),{t:F.serverTimestamp()}).catch(()=>{}),12000,'La stanza non risponde. Riprova.')}const p=(await F.get(F.ref(db,`stanze/${codice}/p`))).val()||{},ora=Date.now()+N.scarto,n=Object.entries(p).filter(([u,x])=>u!=io_&&ora-(+x.t||0)<90000).length;if(n>=8)throw errore('La stanza è piena: massimo otto persone.')}
   N.codice=codice;base=`stanze/${codice}/`;return codice},
  /* da qui in poi il mondo segue la stanza */
  ascolta(){const nuovo=(p,f,via)=>{const g=x=>f(x.key,x.val()),R1=r(p);stacchi.push(F.onChildAdded(R1,g),F.onChildChanged(R1,g));if(via)stacchi.push(F.onChildRemoved(R1,x=>via(x.key)))},num=k=>/^[0-9a-z]{1,6}$/.test(k)?da36(k):null;
   nuovo('b',(k,v)=>{k=num(k);if(k!=null&&Number.isInteger(v)&&v>0&&v<1024)RF.metti(k,v)},k=>{k=num(k);k!=null&&RF.metti(k,0)});
   nuovo('s',(k,v)=>{k=num(k);k!=null&&testo(k,v)},k=>{k=num(k);k!=null&&testo(k,null)});
   nuovo('c',(k,v)=>{k=num(k);if(k!=null)casse.set(k,MAT.map((_,i)=>+(v&&v[i])||0))},k=>{k=num(k);k!=null&&casse.delete(k)});
   nuovo('n',(k,v)=>{const n=nodi[+k];if(n&&+v+RICRESCE>adesso())abbatti(n,+v+RICRESCE)});
   nuovo('p',(k,v)=>{if(k!=io_&&v)statoAmico(k,v)},k=>k!=io_&&statoAmico(k,null));let c0=null;
   stacchi.push(F.onValue(r('e'),x=>{const v=x.val();if(v&&c0!=null&&v.t!=c0&&v.u!=io_){const k=num(String(v.k));k!=null&&suonaCampana(k)}c0=v?v.t:0}));
   stacchi.push(F.onValue(F.ref(db,'.info/connected'),x=>{const si=!!x.val();if(!si&&N.viva)avviso('Connessione persa: riprovo da solo',3500);N.viva=si;if(si)N.presenza()}));N.chat()},
  /* messaggi: gli ultimi della stanza, e la mia cassetta che si svuota appena letta */
  chat(){CHAT.entra();const muta=()=>{CH.spenta=true},G=F.query(r('g'),F.limitToLast(40)),f=x=>CHAT.gruppo(x.key,x.val()),M=F.ref(db,'posta/'+io_);stacchi.push(F.onChildAdded(G,f,muta),F.onChildChanged(G,f,muta),F.onChildAdded(M,x=>{CHAT.privato(x.val());F.remove(x.ref).catch(()=>{})},muta))},
  aTutti(x){return F.set(F.push(r('g')),{u:io_,n:RS.nome||'Amico',x,t:F.serverTimestamp()})},
  aUno(u,x){return F.set(F.push(F.ref(db,'posta/'+u)),{u:io_,n:RS.nome||'Amico',s:N.codice,x,t:F.serverTimestamp()})},
  presenza(){if(!N.codice)return;const p=r('p/'+io_);F.onDisconnect(p).remove();ultimo=dove();F.set(p,{n:RS.nome||'Amico',a:RS.volto,s:ultimo,t:F.serverTimestamp()}).catch(()=>{})},
  /* posizione cinque volte al secondo, e solo se cambia */
  manda(dt){tM-=dt;tP+=dt;if(tM>0||!N.viva)return;tM=.2;const s=dove();if(s!=ultimo){ultimo=s;F.set(r(`p/${io_}/s`),s).catch(()=>{})}if(tP>20){tP=0;F.set(r(`p/${io_}/t`),F.serverTimestamp()).catch(()=>{});const ora=adesso();amici.forEach((a,k)=>{if(a.visto&&ora-a.visto>75000)statoAmico(k,null)})}},
  saluta(){if(N.codice&&N.viva){ultimo=dove();F.set(r(`p/${io_}/s`),ultimo).catch(()=>{})}},
  blocco(k,v){scrivi_('b/'+k36(k),v||null)},testo(k,x){scrivi_('s/'+k36(k),x)},nodo(i){scrivi_('n/'+i,F.serverTimestamp())},suona(k){scrivi_('e',{k:k36(k),u:io_,t:F.serverTimestamp()})},
  cassa(k,m,q,poi){let d=0;F.runTransaction(r(`c/${k36(k)}/${m}`),n=>{n=n||0;d=q>0?min(q,RS.borsa[m],9999-n):-min(-q,n);return n+d},{applyLocally:false}).then(x=>poi(x.committed?d:0)).catch(()=>{avviso('Il baule non risponde',2000);poi(0)})},
  esci(){if(!N.codice)return;stacchi.forEach(f=>{try{f()}catch{}});stacchi=[];const p=r('p/'+io_);F.onDisconnect(p).cancel().catch(()=>{});F.remove(p).catch(()=>{});N.codice=null;N.viva=false;setTimeout(()=>{if(!N.codice)F.goOffline(db)},1500)}};
 const dove=()=>[P.x*100,P.y*100,P.z*100,atan2(sin(direz),cos(direz))*100,(aTerra?0:1)+(plana?2:0),nColpi%100,fraseN,P.vy*10].map(Math.round).join();
 return N})();
