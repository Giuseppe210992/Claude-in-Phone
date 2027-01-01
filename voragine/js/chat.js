/* Messaggi nel rifugio: a tutta la stanza oppure a una persona sola. Quelli privati passano da una cassetta che può aprire solo chi li riceve */
RS.posta=RS.posta||[];RS.letto=RS.letto||{};
const CH={aperta:false,a:null,gruppo:new Map(),nuovi:new Map(),da:0,ultimo:0,spenta:false};
const oraMsg=q=>new Date(q).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}),corto=(x,n)=>x.length>n?x.slice(0,n-1)+'…':x;
/* con chi si può parlare: chi è qui adesso, più chi mi ha scritto in questa stanza */
function contatti(){const m=new Map();for(const q of RS.posta)if(q.s==RETE.codice)m.set(q.u,{nome:q.n,qui:false});amici.forEach((a,u)=>m.set(u,{nome:a.nome,qui:true}));return m}
function segnaNuovi(){let n=0;CH.nuovi.forEach(v=>n+=v);const b=$('chat');b.textContent=n?`Chat ${n}`:'Chat';b.classList.toggle('nuovi',n>0)}
function messaggiDi(u){return u==null?[...CH.gruppo.values()].map(q=>({...q,mio:q.u==RETE.uid})).sort((a,b)=>a.t-b.t):RS.posta.filter(q=>q.s==RETE.codice&&q.u==u)}
function vediChat(){if(!CH.aperta)return;const P_=contatti(),L=$('chatLista');if(CH.a!=null&&!P_.has(CH.a))CH.a=null;CH.nuovi.delete(CH.a);if(CH.a==null){const u=messaggiDi(null).pop();if(u&&RETE.codice)RS.letto[RETE.codice]=max(RS.letto[RETE.codice]||0,u.t)}segnaNuovi();
 const N=$('chatChi');N.innerHTML='';for(const[u,c]of[[null,{nome:'Tutti',qui:true}],...P_]){const b=document.createElement('button'),n=CH.nuovi.get(u);b.textContent=c.nome+(n?` ${n}`:'');b.setAttribute('aria-pressed',u===CH.a);b.classList.toggle('nuovi',!!n);b.classList.toggle('via',!c.qui);b.onclick=()=>{CH.a=u;vediChat()};N.append(b)}
 const c=CH.a==null?null:P_.get(CH.a);L.innerHTML='';const M_=messaggiDi(CH.a);if(!M_.length){const e=document.createElement('p');e.className='vuota';e.textContent=c?`Qui scrivi solo a ${c.nome}. Gli altri non lo vedono.`:'Ancora nessun messaggio. Scrivi a tutta la stanza.';L.append(e)}
 for(const q of M_){const d=document.createElement('p'),n=document.createElement('b'),x=document.createElement('span'),o=document.createElement('small');d.className=q.mio?'mio':'';n.textContent=q.mio?'Tu':q.n;x.textContent=q.x;o.textContent=oraMsg(q.t);d.append(n,x,o);L.append(d)}L.scrollTop=1e6;
 const fuori=c&&!c.qui;$('chatTesto').placeholder=fuori?`${c.nome} non è nella stanza`:c?`Solo a ${c.nome}`:'Scrivi a tutti';$('chatTesto').disabled=$('chatManda').disabled=$('chatAltro').disabled=!!fuori;if(fuori)modo('frasi',false)}
function apriChat(si){if(si&&(!RF.on||!online()))return;CH.aperta=si;modo('chatta',si);modo('frasi',false);if(si)vediChat();else{$('chatTesto').blur();salvaRS()}}
/* il fumetto sopra la testa mostra solo i messaggi per tutti, e solo a chat chiusa */
function arrivato(u,q,privato){const a=amici.get(u),k=privato?u:null;if(!privato&&a&&a.f&&!CH.aperta)a.f.dice(corto(q.x,46));if(CH.aperta&&CH.a===k)return vediChat();CH.nuovi.set(k,(CH.nuovi.get(k)||0)+1);segnaNuovi();if(CH.aperta)vediChat();else avviso(`${q.n}${privato?' (solo a te)':''}: ${corto(q.x,70)}`,4200);fx.seme()}
const buono=q=>q&&typeof q.x=='string'&&typeof q.n=='string'&&typeof q.u=='string'&&isFinite(q.t);
const CHAT={
 entra(){CH.gruppo.clear();CH.nuovi.clear();CH.a=null;CH.da=adesso();CH.spenta=false;segnaNuovi();apriChat(false);sveglia()},
 gruppo(k,q){if(!q){if(CH.gruppo.delete(k))vediChat();return}if(!buono(q))return;if(q.u!=RETE.uid)ricorda(q.n);const c=CH.gruppo.has(k);CH.gruppo.set(k,{u:q.u,n:q.n.slice(0,14),x:q.x.slice(0,120),t:q.t});if(c||q.u==RETE.uid)return vediChat();if(q.t>=CH.da){const m=/^Anello (\d+) raggiunto: /.exec(q.x);if(m&&MONDI[+m[1]])arrivoMondo(+m[1],q)}if(q.t>=CH.da){squilla(q);arrivato(q.u,q,false)}else if(q.t>(RS.letto[RETE.codice]||0)){CH.nuovi.set(null,(CH.nuovi.get(null)||0)+1);segnaNuovi()}},
 privato(q){if(!buono(q))return;q={u:q.u,n:q.n.slice(0,14),x:q.x.slice(0,120),t:q.t,s:String(q.s||'')};RS.posta=[...RS.posta,q].slice(-120);salvaRS();if(q.s==RETE.codice)arrivato(q.u,q,true)}};
async function scriviChat(x){x=x.replace(/\s+/g,' ').trim().slice(0,120);if(!x||!online())return false;if(!RETE.viva){avviso('Senza rete: il messaggio non è partito',2600);return false}if(performance.now()-CH.ultimo<300)return false;CH.ultimo=performance.now();const a=CH.a,s=RETE.codice,c=a==null?null:contatti().get(a);
 try{if(a==null){await RETE.aTutti(x);io&&io.dice(corto(x,46))}else{await RETE.aUno(a,x);RS.posta=[...RS.posta,{u:a,n:c.nome,x,t:adesso(),s,mio:1}].slice(-120);salvaRS()}vediChat();return true}catch{avviso(a==null||amici.has(a)?'Messaggio non accettato dalla stanza':'Non è più nella stanza',3200);return false}}
$('chat').onclick=()=>apriChat(true);$('chatChiudi').onclick=()=>apriChat(false);
$('chatForma').onsubmit=async e=>{e.preventDefault();const i=$('chatTesto'),x=i.value;if(!x.trim())return;i.value='';if(!await scriviChat(x)&&!i.value)i.value=x};
/* il riquadro sta in alto, sopra la tastiera, e il gioco sotto continua: appena si tocca fuori la tastiera si chiude */
$('chatTesto').onfocus=()=>{modo('frasi',false);$('chatLista').scrollTop=1e6};addEventListener('pointerdown',e=>{if(CH.aperta&&!$('messaggi').contains(e.target))$('chatTesto').blur()},true);
$('chatAltro').onclick=()=>{$('chatTesto').blur();modo('frasi',!body.classList.contains('frasi'))};
/* toccare Invia non chiude la tastiera: si possono mandare più messaggi di fila */
$('chatManda').addEventListener('mousedown',e=>e.preventDefault());
FRASI.forEach(f=>{const b=document.createElement('button');b.type='button';b.textContent=f;b.onclick=()=>{modo('frasi',false);scriviChat(f)};$('chatFrasi').append(b)});
