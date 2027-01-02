/* Voci (file), musica ed effetti (sintetizzati) */
/* i personaggi partono muti: chi vuole le voci le accende dal menu e la scelta resta */
const vociScelte=()=>{try{return localStorage.getItem('voragine_voci')=='si'}catch{return false}},giraVoci=()=>{audio.voci=!audio.voci;if(!audio.voci)zitta();try{localStorage.setItem('voragine_voci',audio.voci?'si':'no')}catch{}};
const audio={ctx:null,voci:vociScelte(),musica:true,voce:new Audio(),capo:0};
audio.voce.preload='auto';
/* tre volumi, da 0 a 100, che restano sul telefono: voci (personaggi e amici), musica, suoni di gioco. 70 è il livello di sempre, oltre si alza */
const VOLUMI=[['voci','Voci'],['musica','Musica'],['suoni','Suoni di gioco']];
audio.vol=(()=>{let v={};try{v=JSON.parse(localStorage.getItem('voragine_volumi'))||{}}catch{}const q=k=>isFinite(v[k])&&v[k]!==null?clamp(+v[k],0,100):70;return{voci:q('voci'),musica:q('musica'),suoni:q('suoni')}})();
/* l'orecchio sente a salti: la curva è quadratica */
const volume=k=>Math.pow(audio.vol[k]/70,2);
function usaVolumi(){audio.voce.volume=min(1,volume('voci')*.95);if(audio.fx){audio.fx.gain.value=.5*volume('suoni');audio.amb.gain.value=volume('suoni')}typeof VOCE=='object'&&VOCE.volume()}
function volumi(su){if(!su.children.length)for(const[k,n]of VOLUMI){const l=document.createElement('label'),s=document.createElement('span'),o=document.createElement('output'),i=document.createElement('input');s.textContent=n;i.type='range';i.min=0;i.max=100;i.step=5;i.dataset.k=k;i.setAttribute('aria-label','Volume: '+n);i.oninput=()=>{accendiAudio();audio.vol[k]=+i.value;o.textContent=i.value;try{localStorage.setItem('voragine_volumi',JSON.stringify(audio.vol))}catch{}usaVolumi()};/* si sente subito quanto è forte */i.onchange=()=>{if(k=='suoni')fx.seme();if(k=='voci'){if(audio.voci){urlo.src='voci/gridi_5.mp3';urlo.volume=min(1,.85*volume('voci'));const p=urlo.play();p&&p.catch(()=>{})}else if(!(typeof VOCE=='object'&&VOCE.acceso()))fx.passo()}};l.append(s,o,i);su.append(l)}
 su.querySelectorAll('input').forEach(i=>{i.value=audio.vol[i.dataset.k];i.parentNode.querySelector('output').textContent=i.value})}
function accendiAudio(){if(audio.ctx){audio.ctx.resume&&audio.ctx.resume();return}try{const C=window.AudioContext||window.webkitAudioContext,c=audio.ctx=new C(),l=c.createDynamicsCompressor();l.connect(c.destination);
  audio.fx=c.createGain();audio.fx.gain.value=.5*volume('suoni');audio.fx.connect(l);audio.amb=c.createGain();audio.amb.gain.value=volume('suoni');audio.amb.connect(l);audio.mus=c.createGain();audio.mus.gain.value=audio.musica?.3*volume('musica'):0;audio.mus.connect(l);
  /* eco morbida, da caverna */const d=c.createDelay(1),f=c.createGain();d.delayTime.value=.37;f.gain.value=.38;audio.mus.connect(d);d.connect(f);f.connect(d);f.connect(l);audio.eco=d;
  const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;audio.rum=n;
  audio.vento=c.createBufferSource();audio.vento.buffer=n;audio.vento.loop=true;const q=audio.ventoF=c.createBiquadFilter();q.type='bandpass';q.frequency.value=420;q.Q.value=.7;audio.ventoG=c.createGain();audio.ventoG.gain.value=.012;audio.vento.connect(q);q.connect(audio.ventoG);audio.ventoG.connect(audio.amb);audio.vento.start();
  audio.prossima=c.currentTime+.2;setInterval(suona,120)}catch(e){audio.ctx=null}}
/* una scala, un tempo e un colore per ogni strato */
const TEMI=[{b:220,s:[0,2,4,7,9,12,14],t:.42,o:'triangle'},{b:196,s:[0,3,5,7,10,12,15],t:.5,o:'triangle'},{b:174.6,s:[0,2,3,7,8,12,14],t:.62,o:'sine'},{b:207.7,s:[0,4,5,7,11,12,16],t:.55,o:'triangle'},{b:164.8,s:[0,2,3,7,10,12,15],t:.36,o:'sine'},{b:261.6,s:[0,4,7,9,12,16,19],t:.7,o:'sine'}];
let passoM=0,frase=[0,2,4,3];
function nota(f,q,d,v,o='sine',out=audio.mus){const c=audio.ctx,a=c.createOscillator(),g=c.createGain();a.type=o;a.frequency.value=f;g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(v,q+Math.min(.04,d/4));g.gain.exponentialRampToValueAtTime(.0004,q+d);a.connect(g);g.connect(out);a.start(q);a.stop(q+d+.05)}
function suona(){const c=audio.ctx;if(!c||c.state!='running')return;if(audio.prossima<c.currentTime-1)audio.prossima=c.currentTime+.1;
 /* quando un amico parla la musica si abbassa */audio.mus.gain.setTargetAtTime(volume('musica')*(typeof VOCE=='object'&&VOCE.parla()?.35:1)*(!audio.musica?0:audio.voce.paused?(audio.vista?.5:.3):audio.vista?.24:.13),c.currentTime,.25);
 while(audio.prossima<c.currentTime+.35){const T0=TEMI[audio.capo],q=audio.prossima,st=n=>T0.b*Math.pow(2,n/12),teso=audio.teso;if(passoM%16==0){frase=[0,1,2,3].map(()=>Math.floor(Math.random()*7));const r=T0.s[[0,3,2,4][passoM/16%4]]-12;for(const k of[0,7,12])nota(st(r+k),q,T0.t*17,.1,'sine')}
  /* davanti a una veduta la musica si apre: accordi larghi e una melodia alta */if(audio.vista){if(passoM%8==0)for(const k of[0,2,4])nota(st(T0.s[(passoM/8%4*2+k)%7]+(k==4?12:0)),q,T0.t*11,.11,'triangle');if(passoM%2==0)nota(st(T0.s[[4,2,5,3,6,4,2,1][passoM/2%8]]+12),q,T0.t*5,.1,'sine');audio.ventoG.gain.setTargetAtTime(.045,q,1.2)}else if(audio.vista===0){audio.vista=null;audio.ventoG.gain.setTargetAtTime(.012,q,.8)}
  if(teso){if(passoM%2==0)nota(st(-24),q,.3,.5,'triangle');if(passoM%8==6)nota(st(-22),q,.3,.4,'triangle')}
  if(passoM%4!=3&&(passoM%2==0||Math.random()<.4))nota(st(T0.s[(frase[passoM>>2&3]+passoM%4)%7]+(Math.random()<.2?12:0)),q,T0.t*3.2,.13,T0.o);
  audio.prossima+=T0.t*(teso?.62:1);passoM++}}
const rumoreFx=(d,f,v,tipo='lowpass',f2=f)=>{const c=audio.ctx;if(!c)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),q=c.currentTime;s.buffer=audio.rum;b.type=tipo;b.frequency.setValueAtTime(f,q);b.frequency.exponentialRampToValueAtTime(f2,q+d);g.gain.setValueAtTime(v,q);g.gain.exponentialRampToValueAtTime(.001,q+d);s.connect(b);b.connect(g);g.connect(audio.fx);s.start(q,Math.random());s.stop(q+d)};
const fx={
 seme(){if(audio.ctx)[0,4,7,12].forEach((n,i)=>nota(660*Math.pow(2,n/12),audio.ctx.currentTime+i*.07,.5,.35,'sine',audio.fx))},
 fendente(){rumoreFx(.18,2600,.45,'bandpass',700)},colpo(){rumoreFx(.14,900,1,'lowpass',160);if(audio.ctx)nota(150,audio.ctx.currentTime,.16,.8,'triangle',audio.fx)},
 danno(){if(audio.ctx){nota(210,audio.ctx.currentTime,.22,.5,'sawtooth',audio.fx);nota(140,audio.ctx.currentTime+.08,.3,.5,'sawtooth',audio.fx)}},
 salto(){rumoreFx(.16,500,.3,'bandpass',1300)},schiva(){rumoreFx(.26,800,.45,'bandpass',2600)},passo(){rumoreFx(.06,420,.16,'lowpass',200)},
 campana(f){if(audio.ctx)[[1,.6,3.4],[2.01,.3,2.4],[2.76,.22,1.8],[5.4,.1,.9]].forEach(([k,v,d])=>nota(f*k,audio.ctx.currentTime,d,v,'sine',audio.fx))},
 ruggito(){rumoreFx(1.6,170,1.3,'lowpass',60);if(audio.ctx){nota(58,audio.ctx.currentTime,1.7,.7,'sawtooth',audio.fx);nota(61,audio.ctx.currentTime,1.5,.5,'sawtooth',audio.fx)}},
 cristallo(){if(audio.ctx)[0,5,9,14].forEach((n,i)=>nota(1180*Math.pow(2,n/12),audio.ctx.currentTime+i*.035,.7,.22,'sine',audio.fx));rumoreFx(.12,5200,.3,'highpass',3000)},vela(){rumoreFx(.3,500,.6,'bandpass',1500)},soffio(){rumoreFx(1.1,380,.7,'bandpass',1500)},perfetta(){if(audio.ctx)[0,7,12].forEach((n,i)=>nota(880*Math.pow(2,n/12),audio.ctx.currentTime+i*.05,1.1,.26,'sine',audio.fx))},schianto(){rumoreFx(.4,300,1.4,'lowpass',45);if(audio.ctx)nota(70,audio.ctx.currentTime,.35,.9,'sine',audio.fx)},
 tonfo(){rumoreFx(.35,220,1.2,'lowpass',50)},pietra(){rumoreFx(.45,300,.7,'lowpass',120)},offerta(){if(audio.ctx)[0,7,12,16,19].forEach((n,i)=>nota(330*Math.pow(2,n/12),audio.ctx.currentTime+i*.11,1.2,.3,'sine',audio.fx))}};
function voce(id,poi){const a=audio.voce;a.volume=min(1,volume('voci')*.95);a.pause();a.onended=null;if(!audio.voci)return false;a.src=`voci/${id}.mp3`;a.onended=poi||null;const p=a.play();p&&p.catch(()=>{});return true}
/* gridi brevi: non interrompono mai una battuta */
const urlo=new Audio();let ultimoUrlo=0;function grido(n,ogni=1.2){const q=performance.now()/1000;if(!audio.voci||q-ultimoUrlo<ogni||!audio.voce.paused)return;ultimoUrlo=q;urlo.src=`voci/gridi_${n}.mp3`;urlo.volume=min(1,.85*volume('voci'));const p=urlo.play();p&&p.catch(()=>{})}
const zitta=()=>{audio.voce.pause();audio.voce.onended=null};
document.addEventListener('visibilitychange',()=>{if(!audio.ctx)return;if(document.hidden){audio.ctx.suspend();audio.voce.pause()}else audio.ctx.resume()});
