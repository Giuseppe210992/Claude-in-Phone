/* La voce tra amici. I telefoni si parlano direttamente; se la rete non li lascia incontrare, la voce passa dalla stanza, un po' in ritardo.
   Un tocco su Voce: si entra con il microfono acceso. Un altro tocco: muto, ma si continua a sentire. Si esce dal menu */
const VOCE=(()=>{let dentro=false,muto=false,nonce=0,flusso=null,traccia=null,suoni=null,cod=null,codT=0,tV=0,invito=0,entra=0,seqP=0,parloIo=0;const G=new Map(),
 ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}],FREQ=16000,
 manda=(u,o)=>{const x=JSON.stringify(o);if(x.length<=4000)RETE.filo(u,x).catch(()=>{})},inVoce=u=>+(INS.V.get(u)||{}).mic||0,nome=u=>(amici.get(u)||{nome:'Un amico'}).nome;
 const ctx=()=>{accendiAudio();return audio.ctx};
 /* ---------- Da dove escono le voci ----------
    Canale della chiamata: quello normale. Canale del gioco: lo stesso di musica ed effetti, per i telefoni (Android 12 e precedenti) che mandano la chiamata nell'auricolare o a volume zero */
 let canale=(()=>{let x=null,v=99;try{x=localStorage.getItem('voragine_uscita')}catch{}if(x)return x;telefono(t=>{v=t.android()});return v<33?'gioco':'chiamata'})();
 const uscita_=si=>telefono(t=>{t.voce(si);si&&t.canale(canale=='gioco')});
 /* l'elemento resta acceso anche quando parla il canale del gioco: senza, il flusso si ferma */
 function suonaG(g){const a=g.el;if(!a||!g.tr)return;const c=canale=='gioco'&&ctx();if(c){if(!g.usc){const s=c.createMediaStreamSource(a.srcObject),v=c.createGain(),l=c.createDynamicsCompressor();v.gain.value=1.8*volume('voci');s.connect(v);v.connect(l);l.connect(c.destination);g.usc=[s,v,l]}a.muted=true}else{staccaG(g);a.muted=false;a.volume=min(1,volume('voci'))}const p=a.paused&&a.play();p&&p.catch(()=>{})}
 const staccaG=g=>{g.usc&&g.usc.forEach(n=>{try{n.disconnect()}catch{}});g.usc=null};
 function cambia(){canale=canale=='gioco'?'chiamata':'gioco';try{localStorage.setItem('voragine_uscita',canale)}catch{}uscita_(true);G.forEach(suonaG);fx.seme();avviso(canale=='gioco'?'Ora le voci escono insieme ai suoni del gioco. Alza il volume multimediale':'Ora le voci escono come in una chiamata. Alza il volume durante la voce',5200)}
 /* ---------- Collegamento diretto ---------- */
 function chiudiG(u,via){const g=G.get(u);if(!g)return;try{g.pc&&g.pc.close()}catch{}g.pc=null;staccaG(g);g.tr=null;if(g.el){g.el.srcObject=null;g.el.remove();g.el=null}clearTimeout(g.timer);if(via){g.stop&&g.stop();try{g.dec&&g.dec.close()}catch{}G.delete(u)}}
 function nuovo(u,s){let g=G.get(u);if(!g){g={n:0,parla:0,ponte:0,coda:[]};G.set(u,g)}chiudiG(u);g.s=s;g.coda=[];g.q=performance.now();const pc=g.pc=new RTCPeerConnection({iceServers:ICE});let L=[],tm=0;
  /* chi ha detto no al microfono ascolta soltanto */const tr=pc.addTransceiver('audio',{direction:'sendrecv'});if(traccia)tr.sender.replaceTrack(traccia).catch(()=>{});try{const o=RTCRtpSender.getCapabilities('audio').codecs.filter(c=>/opus/i.test(c.mimeType));o.length&&tr.setCodecPreferences(o)}catch{}
  pc.onicecandidate=e=>{if(!e.candidate||g.pc!=pc)return;L.push(e.candidate.toJSON());clearTimeout(tm);tm=setTimeout(()=>{while(L.length)manda(u,{s:g.s,c:L.splice(0,6)})},120)};
  pc.ontrack=e=>{if(g.pc!=pc)return;const a=g.el=g.el||document.createElement('audio');a.autoplay=true;staccaG(g);a.srcObject=new MediaStream([e.track]);g.tr=e.track;document.body.append(a);suonaG(g)};
  pc.onconnectionstatechange=()=>{if(g.pc!=pc)return;const s=pc.connectionState;if(s=='connected'){g.n=0;g.su=1;clearTimeout(g.timer);if(g.ponte)fuoriPonte(u)}else if(s=='failed')caduto(u);else if(s=='disconnected'){clearTimeout(g.timer);g.timer=setTimeout(()=>g.pc==pc&&pc.connectionState!='connected'&&caduto(u),6000)}};
  clearTimeout(g.timer);g.timer=setTimeout(()=>g.pc==pc&&pc.connectionState!='connected'&&caduto(u),12000);return g}
 const offro=u=>RETE.uid<u;
 async function chiama_(u){const g=nuovo(u,Math.random().toString(36).slice(2,9)),pc=g.pc;try{const o=await pc.createOffer();await pc.setLocalDescription(o);if(g.pc==pc)manda(u,{s:g.s,d:{type:o.type,sdp:o.sdp}})}catch{g.pc==pc&&caduto(u)}}
 /* due tentativi, poi la voce passa dalla stanza */
 function caduto(u){const g=G.get(u);if(!g||!dentro)return;g.su=0;chiudiG(u);if(!offro(u))return;if(++g.n<2)return void chiama_(u);manda(u,{s:'p',p:1});ponte(u)}
 /* ---------- Il ponte: pacchetti di voce compressa dentro la stanza ---------- */
 const puo=()=>typeof AudioEncoder=='function'&&typeof AudioDecoder=='function';
 function ponte(u){const g=G.get(u);if(!g||g.ponte)return;chiudiG(u);if(!puo()){g.ponte=-1;avviso(`La rete non lascia passare la voce con ${nome(u)}`,3600);return}g.ponte=1;g.ora=0;g.ult=-1;g.stop=RETE.ascoltaPonte(u,x=>arriva(u,x));if(!cod)registra()}
 function fuoriPonte(u){const g=G.get(u);if(!g)return;g.stop&&g.stop();g.stop=null;g.ponte=0;if(![...G.values()].some(g=>g.ponte>0))zittaPonte()}
 function zittaPonte(){if(cod){try{cod.nodo.disconnect();cod.src.disconnect();cod.enc.close()}catch{}cod=null;RETE.ponte(null)}}
 function registra(){const c=ctx();if(!c||!flusso)return;const src=c.createMediaStreamSource(flusso),nodo=c.createScriptProcessor(4096,1,1),pac=[];let resto=[],pos=0,tq=0,voce_=0,zitti=0;
  const enc=new AudioEncoder({error(){},output(k){const b=new Uint8Array(k.byteLength);k.copyTo(b);pac.push(btoa(String.fromCharCode(...b)));if(pac.length>=4)RETE.ponte(`${++seqP}.${pac.splice(0).join('.')}`.slice(0,4000))}});
  enc.configure({codec:'opus',sampleRate:FREQ,numberOfChannels:1,bitrate:16000,opus:{frameDuration:60000}});
  nodo.onaudioprocess=e=>{const i=e.inputBuffer.getChannelData(0);let s=0;for(let k=0;k<i.length;k+=8)s+=i[k]*i[k];const r=Math.sqrt(s/(i.length/8));/* il silenzio non si manda */voce_=!muto&&r>.008?.8:voce_-i.length/c.sampleRate;if(voce_<=0){if(!zitti){zitti=1;resto=[];enc.flush().then(()=>{if(pac.length)RETE.ponte(`${++seqP}.${pac.splice(0).join('.')}`.slice(0,4000))}).catch(()=>{})}return}zitti=0;
   const passo=c.sampleRate/FREQ;for(;pos<i.length;pos+=passo){const k=floor(pos),n=Math.min(i.length,Math.ceil(pos+passo));let m=0;for(let j=k;j<n;j++)m+=i[j];resto.push(m/max(1,n-k))}pos-=i.length;
   while(resto.length>=960){const d=new AudioData({format:'f32-planar',sampleRate:FREQ,numberOfFrames:960,numberOfChannels:1,timestamp:tq,data:new Float32Array(resto.splice(0,960))});tq+=60000;if(enc.state=='configured')enc.encode(d);d.close()}};
  src.connect(nodo);const z=c.createGain();z.gain.value=0;nodo.connect(z);z.connect(c.destination);cod={src,nodo,enc}}
 function arriva(u,x){const g=G.get(u),c=audio.ctx;if(!g||g.ponte<1||!c||!dentro)return;const[q,...P_]=x.split('.');if(g.ult<0){g.ult=+q;if(P_.length)return}if(+q<=g.ult&&+q>g.ult-50)return;g.ult=+q;
  if(!g.dec||g.dec.state!='configured'){g.dec=new AudioDecoder({error(){},output(d){const n=d.numberOfFrames,b=c.createBuffer(1,n,d.sampleRate),a=new Float32Array(n);d.copyTo(a,{planeIndex:0,format:'f32-planar'});d.close();b.copyToChannel(a,0);const s=c.createBufferSource();s.buffer=b;{const v=c.createGain();v.gain.value=volume('voci');s.connect(v);v.connect(c.destination)}const ora=c.currentTime;/* un piccolo anticipo copre i ritardi della rete */if(g.ora<ora||g.ora>ora+2)g.ora=ora+.25;s.start(g.ora);g.ora+=b.duration;g.parla=performance.now()+(g.ora-ora)*1000;g.udito=1;g.sentiti=(g.sentiti||0)+1}});g.dec.configure({codec:'opus',sampleRate:FREQ,numberOfChannels:1});g.tq=0}
  for(const p of P_.slice(0,8)){try{g.dec.decode(new EncodedAudioChunk({type:'key',timestamp:g.tq,data:Uint8Array.from(atob(p),k=>k.charCodeAt(0))}));g.tq+=60000}catch{}}}
 /* ---------- Il microfono ---------- */
 async function accendi(){if(dentro)return gira();if(!online())return avviso('La voce funziona nella stanza degli amici',2600);if(entra)return;entra=1;if(RETE.vecchie){entra=0;return avviso('Prima vanno aggiornate le regole della stanza',3400)}ctx();let no='';
  try{if(!navigator.mediaDevices)throw 0;flusso=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});traccia=flusso.getAudioTracks()[0]}catch{flusso=traccia=null;no='Senza il permesso del microfono puoi solo ascoltare'}
  entra=0;if(!online()){spegniMic();return}dentro=true;muto=!traccia;nonce=1+floor(Math.random()*998);uscita_(true);INS.presenta();vedi_();fx.seme();
  const n=[...amici.keys()].filter(inVoce).length;avviso(no||(n?`Sei in voce con ${n==1?'un amico':n+' amici'}. Tocca ancora per il muto`:'Microfono acceso. Chi tocca Voce ti sente'),3600)}
 const spegniMic=()=>{flusso&&flusso.getTracks().forEach(t=>t.stop());flusso=traccia=null};
 function gira(){if(!traccia)return avviso('Il microfono non ha il permesso: dallo nelle impostazioni del telefono',3400);muto=!muto;vivo_();vedi_();avviso(muto?'Muto: senti gli amici, loro non sentono te':'Microfono acceso',1800)}
 /* a schermo spento o fuori dal gioco nessuno ascolta */const vivo_=()=>{if(traccia)traccia.enabled=!muto&&!document.hidden};document.addEventListener('visibilitychange',()=>{vivo_();if(!document.hidden&&dentro){ctx();G.forEach(suonaG)}});
 function esci(){if(!dentro)return;dentro=false;for(const u of[...G.keys()])chiudiG(u,1);zittaPonte();spegniMic();nonce=0;uscita_(false);if(online())INS.presenta();vedi_()}
 const parlano=()=>[...G].filter(([,g])=>g.parla>performance.now()).map(([u])=>u);
 function vedi_(){const b=$('voceB'),L=parlano(),n=[...G].filter(([u])=>inVoce(u)).length;b.textContent=!dentro?'Voce':muto?'Muto':'In voce';b.setAttribute('aria-pressed',dentro);b.classList.toggle('muto',dentro&&muto);b.classList.toggle('sento',!!parloIo);const m=$('mVoce');if(m)m.lastChild.textContent=!online()?'Serve la stanza degli amici':!dentro?'Parla con gli amici mentre giochi':`${muto?'Muto':'Microfono acceso'}, ${n?n+(n==1?' amico':' amici'):'nessun altro'}`;const x=L.map(nome).join(', '),p=$('parlano');if(p.textContent!=x)p.textContent=x;p.classList.toggle('su',!!x)}
 /* dice se la voce arriva al telefono: se arriva e non si sente, il guasto è nell'uscita */
 const senti_=()=>{const L=[...G].filter(([u])=>inVoce(u));return!L.length?'Nessun amico ha acceso la voce.':L.map(([u,g])=>`${nome(u)}: ${g.udito?'la voce arriva a questo telefono':g.su||g.ponte>0?'collegamento riuscito, ma non si è ancora sentito nulla':'collegamento in corso'}.`).join(' ')};
 function menu_(){if(!dentro)return accendi();scegli('Voce con gli amici',[[muto?'Accendi il microfono':'Metti il muto',muto?'Gli amici tornano a sentirti.':'Tu continui a sentire loro.',gira],['Non senti gli amici?',`${senti_()} Tocca per farle uscire ${canale=='gioco'?'come in una chiamata':'insieme ai suoni del gioco'}.`,cambia],['Esci dalla voce','Il microfono si spegne del tutto.',()=>{esci();avviso('Voce spenta',1600)}],['Indietro','',()=>{}]])}
 const N={acceso:()=>dentro?nonce:0,/* il volume delle voci è cambiato mentre qualcuno parla */volume(){G.forEach(g=>{if(g.usc)g.usc[1].gain.value=1.8*volume('voci');else if(g.el)g.el.volume=min(1,volume('voci'))})},via:u=>chiudiG(u,1),chiudi:esci,accendi,cambia,menu:menu_,parla:()=>parlano().length>0,stato:()=>({dentro,muto,amici:[...G].map(([u,g])=>({u,via:g.su&&g.pc?'diretta':g.ponte>0?'ponte':'-',canale,suona:!!g.el&&!g.el.paused&&(canale=='gioco'?!!g.usc&&g.el.muted&&audio.ctx.state=='running':!g.el.muted),parla:g.parla>performance.now(),sentiti:g.sentiti||0}))}),/* per le prove */rompi:u=>{const g=G.get(u);if(g){g.n=9;caduto(u)}},
  async posta(u,x){if(!dentro)return;let o;try{o=JSON.parse(x)}catch{return}if(!o||typeof o!='object')return;if(o.p){if(!G.has(u))G.set(u,{n:9,parla:0,ponte:0,coda:[]});return ponte(u)}let g=G.get(u);
   try{if(o.d&&o.d.type=='offer'){g=nuovo(u,String(o.s));const pc=g.pc;/* chi risponde usa il canale già proposto */await pc.setRemoteDescription(o.d);const r=pc.getTransceivers().find(t=>t.mid!=null);if(r){r.direction='sendrecv';traccia&&await r.sender.replaceTrack(traccia)}const a=await pc.createAnswer();await pc.setLocalDescription(a);manda(u,{s:g.s,d:{type:a.type,sdp:a.sdp}})}
    else if(!g||!g.pc||String(o.s)!=g.s){return}
    else if(o.d&&o.d.type=='answer')await g.pc.setRemoteDescription(o.d);
    else if(Array.isArray(o.c)){if(!g.pc.remoteDescription)return void g.coda.push(...o.c);for(const c of o.c)await g.pc.addIceCandidate(c).catch(()=>{})}
    if(g&&g.pc&&g.pc.remoteDescription)for(const c of g.coda.splice(0))await g.pc.addIceCandidate(c).catch(()=>{})}catch{}},
  /* cinque volte al secondo: chi è entrato, chi è uscito, chi sta parlando */
  passo(){modo('stanza',online()&&RF.on);if(!online())return;const ora=performance.now();if(!dentro){const u=[...amici.keys()].find(inVoce);if(u&&!invito&&fase=='gioco'){invito=1;avviso(`${nome(u)} ha acceso la voce. Tocca Voce per parlare insieme`,4200)}if(!u)invito=0;return}
   for(const[u]of amici){const m=inVoce(u),g=G.get(u);if(!m){g&&chiudiG(u,1);continue}if(g&&g.m&&g.m!=m){chiudiG(u,1);continue}if(!g){if(offro(u)){chiama_(u);G.get(u).m=m}else{G.set(u,{n:0,parla:0,ponte:0,coda:[],m})}}else if(!g.m)g.m=m}
   for(const u of[...G.keys()])if(!amici.has(u))chiudiG(u,1);
   for(const g of G.values())if(g.pc&&g.su){try{for(const r of g.pc.getReceivers()){const s=r.getSynchronizationSources()[0];if(s&&s.audioLevel>.012){g.parla=ora+450;g.udito=1}}}catch{}/* una telefonata o un avviso possono fermare l'ascolto: si riparte da soli */if(g.el&&!document.hidden&&(g.el.paused||canale=='gioco'&&audio.ctx&&audio.ctx.state!='running')&&ora>(g.rip||0)){g.rip=ora+1000;suonaG(g)}}vedi_()}};
 setInterval(()=>N.passo(),200);vedi_();$('voceB').onclick=accendi;$('mVoce').onclick=()=>{atrio(false);menu_()};return N})();
