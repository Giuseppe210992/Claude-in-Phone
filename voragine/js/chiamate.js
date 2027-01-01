/* Chiama un amico: un messaggio della stanza scritto sempre allo stesso modo. Chi sta giocando vede un avviso grande.
   Con l'app Android la notifica arriva anche a gioco chiuso: l'app resta in ascolto della stanza (android/src/.../Ascolto.java) */
RS.noti=RS.noti&&typeof RS.noti=='object'?RS.noti:{};
const CHIAMA=/^📞 Chiamo (.{1,14}): (?:vieni|venite) /u,ATTESA=30000;let chiamatoT=-ATTESA,chiestoT=0;
const TEL=window.Telefono||null,telefono=f=>{try{return f(TEL)}catch{return null}};
const stessoNome=(a,b)=>String(a).trim().toLowerCase()==String(b).trim().toLowerCase();
/* chi è passato da questa stanza, anche se adesso non c'è */
function ricorda(nome){const c=RETE.codice;nome=String(nome||'').trim().slice(0,14);if(!c||!nome||nome=='Amico')return;const L=(RS.noti[c]||[]).filter(n=>!stessoNome(n,nome));const nuovo=L.length==(RS.noti[c]||[]).length;L.unshift(nome);RS.noti[c]=L.slice(0,16);if(nuovo)salvaT=max(salvaT,.01)}
function menuChiama(){if(!online())return avviso('Per chiamare gli amici entra nella loro stanza',2800);const qui=new Map([...amici.values()].map(a=>[a.nome.toLowerCase(),a])),L=(RS.noti[RETE.codice]||[]).filter(n=>!stessoNome(n,RS.nome||''));
 scegli('Chi vuoi chiamare?',[['Tutti','Arriva a tutti gli amici della stanza.',()=>chiama(null)],...L.slice(0,8).map(n=>[n,qui.has(n.toLowerCase())?'Sta già giocando: vedrà un avviso.':'Non è nel gioco: riceve una notifica sul telefono.',()=>chiama(n)]),['Annulla','',()=>{}]])}
async function chiama(n){const r=ATTESA-(performance.now()-chiamatoT);if(r>0)return avviso(`Hai appena chiamato. Riprova tra ${Math.ceil(r/1000)} secondi`,2600);if(!RETE.viva)return avviso('Senza rete: la chiamata non è partita',2600);chiamatoT=performance.now();
 try{await RETE.aTutti(`📞 Chiamo ${n||'tutti'}: ${n?'vieni':'venite'} a giocare!`);avviso(n?`Stai chiamando ${n}…`:'Stai chiamando tutti gli amici…',3600);fx.offerta()}catch{chiamatoT=-ATTESA;avviso('La stanza non ha accettato la chiamata. Riprova',3000)}}
/* arriva una chiamata mentre si gioca. Vero se era per me */
function squilla(q){const m=CHIAMA.exec(q.x);if(!m||!(m[1]=='tutti'||stessoNome(m[1],RS.nome||'')))return false;const b=$('squillo');b.querySelector('b').textContent=`${q.n} ti sta chiamando nel gioco`;b.classList.remove('su');void b.offsetWidth;b.classList.add('su');clearTimeout(squilla.t);squilla.t=setTimeout(()=>b.classList.remove('su'),9000);vibra([180,90,180,90,260]);for(let i=0;i<3;i++)setTimeout(()=>fx.campana([659,784,988][i]),i*420);return true}
$('squillo').onclick=()=>$('squillo').classList.remove('su');
/* ---------- L'app Android: consenso, e dati della stanza da ascoltare ---------- */
function vediChiamate(){const b=$('rchiama');b.style.display=TEL?'':'none';b.textContent='Chiamate a gioco chiuso: '+(RS.chiamate==1?'sì':'no');$('mChiama').lastChild.textContent=online()?'Notifica sul telefono':'Serve la stanza degli amici'}
function sveglia(){chiestoT=performance.now();if(TEL&&RS.chiamate==1&&online())telefono(t=>{const g=RETE.gettone();if(g)t.ascolta(JSON.stringify({...g,stanza:RETE.codice,nome:RS.nome||''}))})}
function consenti(si){RS.chiamate=si?1:2;salvaRS();if(si){telefono(t=>t.permessi());sveglia();avviso('Fatto: se un amico ti chiama ricevi una notifica',3200)}else telefono(t=>t.spegni());vediChiamate()}
/* si chiede una volta sola, a partita avviata e senza interrompere niente */
function chiediChiamate(){if(!TEL||RS.chiamate||!online()||performance.now()-chiestoT<25000||fase!='gioco'||pausa||/dialogo|filma|veduta|chatta|atrio|specchia|chiede|costr/.test(body.className)||bestie.length||MO&&MO.vola)return;RS.chiamate=2;scegli('Se un amico ti chiama, vuoi una notifica anche a gioco chiuso?',[['Sì, avvisami','L\'app resta in ascolto della stanza. Puoi spegnerlo nelle Opzioni.',()=>consenti(true)],['No','Le chiamate si vedono solo mentre giochi.',()=>consenti(false)]])}
$('mChiama').onclick=()=>{atrio(false);menuChiama()};$('rchiama').onclick=()=>consenti(RS.chiamate!=1);$('chatChiama').onclick=()=>{apriChat(false);menuChiama()};
