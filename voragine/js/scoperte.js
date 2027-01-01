/* Cose da scoprire: soffi d'aria che sollevano, isole sospese con uno scrigno, cristalli da rompere */
const RELIQUIE=[
 {n:'Suole di feltro',d:'Corri più veloce.'},{n:'Sesta lanterna',d:'Hai una lanterna di vita in più.'},{n:'Piuma grigia',d:'Puoi saltare una seconda volta in aria.'},
 {n:'Punta d\'argento',d:'Il terzo colpo è molto più forte.'},{n:'Tela doppia',d:'Plani più lontano.'}];
/* per ogni strato: soffio, isola sospesa */
const POSTI=[{s:[4,-7],i:[-4,-3,8]},{s:[14,1],i:[7,3,9]},{s:[-10,3],i:[-16.5,1,7.5]},{s:[10,-14],i:[16,-10.5,8.5]},{s:[-5,2],i:[-11.5,2.5,8]}];
let soffi=[],cristalli=[],fissi=[];const dono=i=>!!(stato.doni&&stato.doni[i]),vmax=()=>MO?vitaMondi():(dono(1)?6:5)+liv_b('lanterna');
const liberoVicino=(x,z,m)=>{for(let i=0;i<40;i++){const a=i*2.4,r=i*.16,X=x+cos(a)*r,Z=z+sin(a)*r;if(inTerra(X,Z,1.2)&&libero(X,Z,m))return[X,Z]}return[x,z]};
function creaScoperte(i){soffi=[];cristalli=[];fissi=[];const q=POSTI[i];if(!q)return;const c=MOODS[i].luce>.3?'#8ff5e0':'#fff0c0';if(!liv.foglio){
 /* soffio: fili di luce che salgono a spirale */
 {const[x,z]=liberoVicino(...q.s,1.3),y=suolo(x,z),h=q.i[2]+3.2,g=gruppo(x,y,z,LV),n=34,m=new T.InstancedMesh(new T.PlaneGeometry(.045,1),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),n);m.frustumCulled=false;g.add(m);
  const an=new T.Mesh(new T.RingGeometry(1.05,1.25,44).rotateX(-PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));an.position.y=.14;g.add(an);
  const s={x,z,y,h,r:1.5};soffi.push(s);animati.push(t=>{for(let k=0;k<n;k++){const u=(t*(.24+.1*h2(k,1))+h2(k,2))%1,a=h2(k,3)*6.3+u*3.4,r=.35+h2(k,4)*.85;D.position.set(cos(a)*r,u*h,sin(a)*r);D.rotation.set(0,a,0);D.scale.set(1,sin(u*PI)*(.7+h2(k,5)*1.1)+.001,1);D.updateMatrix();m.setMatrixAt(k,D.matrix)}m.instanceMatrix.needsUpdate=true;an.scale.setScalar(1+sin(t*3)*.06)})}
 /* isola e scrigno */
 const[ix,iz,iy]=q.i,Y=suolo(ix,iz)+iy;isola(ix,iz,2.3,Y-.12);isole[isole.length-1].y=Y;{const g=new T.CylinderGeometry(2.24,2.32,.2,40),p=g.attributes.position;for(let k=0;k<p.count;k++){const a=atan2(p.getZ(k),p.getX(k)),r=hypot(p.getX(k),p.getZ(k));if(r>1){const w=1+rumore(cos(a)*2.4+i,sin(a)*2.4)*.05;p.setX(k,p.getX(k)*w);p.setZ(k,p.getZ(k)*w)}}pezzo(g,vesti(new T.MeshToonMaterial({color:'#fff',gradientMap:grad}),'','diffuseColor.rgb=mix(uEa,uEb,.45);',{macchie:1}),ix,Y-.1,iz,LV,0)}
 {const g=gruppo(ix,Y,iz,LV),aperto=dono(i);g.rotation.y=atan2(q.s[0]-ix,q.s[1]-iz);const L=stoffa('#7a5236'),F=metallo('#c79a4e');pezzo(new T.BoxGeometry(.78,.36,.5),L,0,.18,0,g,0);for(const k of[-.28,.28])pezzo(new T.BoxGeometry(.07,.38,.53),F,k,.18,0,g,0);
  const co=gruppo(0,.36,-.25,g);pezzo(new T.CylinderGeometry(.25,.25,.78,18,1,false,0,PI).rotateZ(PI/2).rotateY(0),L,0,0,.25,co,0);for(const k of[-.28,.28])pezzo(new T.CylinderGeometry(.262,.262,.07,18,1,false,0,PI).rotateZ(PI/2),F,k,0,.25,co,0);
  const al=aloneLuce('#ffe39a',2.4);al.position.y=.5;g.add(al);const s={x:ix,z:iz,y:Y,r:1.5,nome:'Apri',a:aperto?1:0,se:()=>!s.preso&&abs(P.y-Y)<1.2,preso:aperto,fa(){s.preso=true;fendT=-.2;stato.doni={...stato.doni,[i]:1};salva();if(i==1)vita=vmax();vedi();fx.offerta();sprizza(ix,Y+.7,iz,'#ffe39a',20,3.4);vibra([20,50,40]);cartello(0,'Hai trovato una reliquia',RELIQUIE[i].n);avviso(RELIQUIE[i].d,4600);grido(5,1)}};fissi.push(s);
  animati.push((t,dt)=>{s.a=lerp(s.a,s.preso?1:0,.09);co.rotation.x=-s.a*1.9;al.material.opacity=s.preso?0:.55+.25*sin(t*2.6)});animati.push(()=>0)}
 }
 /* cristalli */
 for(let k=0;k<7;k++){let x,z,n=0;do{const a=h2(k+n*7,i+11+(liv.foglio||0))*6.3,r=5+h2(k+n*7,i+12+(liv.foglio||0))*15;x=cos(a)*r;z=sin(a)*r}while(++n<30&&(!inTerra(x,z,2)||!libero(x,z,.6)||hypot(x-liv.via[0],z-liv.via[1])<3||soffi.some(s=>hypot(x-s.x,z-s.z)<2.4)));if(n>=30)continue;
  const g=gruppo(x,suolo(x,z),z,LV),mat=toon(['#ffd27a','#ff9f6a','#9fe8c4','#f0b0d0','#8fd0ff'][i],{emissive:new T.Color(['#8a5a10','#8a3a10','#207a5a','#7a3060','#2050a0'][i])});for(let j=0;j<4;j++){const a=j*1.9+k,r=j?.17:0,h=j?.34+h2(k,j)*.2:.72,m=pezzo(new T.CylinderGeometry(.001,.085,h*.35,5).translate(0,h*.82,0),mat,cos(a)*r,0,sin(a)*r,g,0);pezzo(new T.CylinderGeometry(.085,.06,h*.65,5).translate(0,h*.325,0),mat,0,0,0,m,0);m.rotation.set(sin(a)*r*2.2,0,-cos(a)*r*2.2)}
  const al=aloneLuce(c,1.1);al.position.y=.35;al.material.opacity=.4;g.add(al);cristalli.push({x,z,g,y:g.position.y})}}
/* il colpo arriva ai cristalli: si rompono e restituiscono calore */
function rompi(c){c.rotto=1;LV.remove(c.g);sprizza(c.x,c.y+.5,c.z,'#fff0b0',12,3.2);fx.cristallo();vibra(18);if(vita<vmax()){vita++;vedi();avviso('Il cristallo riaccende una lanterna',1800)}}
const vibra=p=>{try{!calma&&navigator.vibrate&&navigator.vibrate(p)}catch{}};
/* polvere da terra sotto i passi, nelle scivolate e negli atterraggi */
const sbuffi=Array.from({length:22},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:alone,color:'#e8dcc0',transparent:true,opacity:0,depthWrite:false}));s.visible=false;S.add(s);return{s,k:0,v:V(0,0,0)}});let iSb=0;
function polverone(x,y,z,n=5,f=.6){for(let i=0;i<n;i++){const p=sbuffi[iSb++%22],a=Math.random()*6.3;p.s.position.set(x,y+.08,z);p.v.set(cos(a)*f*Math.random()*1.6,.35+Math.random()*.4,sin(a)*f*Math.random()*1.6);p.k=1;p.g=n>1?.75:.4;p.s.visible=true}}
function muoviSbuffi(dt){for(const p of sbuffi)if(p.k>0){p.k-=dt*2;p.s.position.addScaledVector(p.v,dt);p.s.scale.setScalar(p.g*(1.35-p.k));p.s.material.opacity=max(0,p.k)*.34;if(p.k<=0)p.s.visible=false}}
/* salute delle bestie, visibile solo dopo il primo colpo */
function tacche(e){if(!e.barra){const g=e.barra=gruppo(0,2.15,0,e.g);const f=(c,w,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,.09),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,fog:false}));m.position.z=z;m.renderOrder=5+z*100;g.add(m);return m};f('#1b1420',1.06,0);e.vivo=f('#ff8a4a',1,.01)}const k=max(.001,e.pv/e.max);e.vivo.scale.x=k;e.vivo.position.x=-(1-k)/2;e.barra.rotation.y=atan2(camP.x-e.x,camP.z-e.z)-e.g.rotation.y}

/* ---------- Affacciarsi: l'inquadratura esce dall'orlo, guarda giù, poi si alza sull'orizzonte. Trascinando si guarda dove si vuole ---------- */
let veduta=null;
const versoVuoto=()=>atan2(-P.x,CZ-P.z);
const sulBordo=()=>{if(alt>1||suPonte(P.x,P.z))return false;const a=versoVuoto();return[2.6,3.4,4.6].every(u=>!inTerra(P.x+sin(a)*u,P.z+cos(a)*u,-.2)&&!suPonte(P.x+sin(a)*u,P.z+cos(a)*u))};
function affacciati(id){const a=versoVuoto();let u=0;while(u<9&&inTerra(P.x+sin(a)*u,P.z+cos(a)*u,-1))u+=.4;zittaVolo();
 veduta={k:0,a,u,id,mano:0,y:P.y,nitido:1,prima:[yaw,pit]};yaw=a+PI;pit=.1;direz=a;P.v=0;fermo=0;tl={x:0,y:0};idL=idC=null;freno=vuolePlanare=false;modo('veduta',true);audio.vista=1;fx.soffio();vibra(12);
 /* da fermi si può disegnare alla massima nitidezza dello schermo */nitidezza(max(dpr,min(devicePixelRatio,3,Math.sqrt(4.4e6/(innerWidth*innerHeight)))));
 if(id)alVolo(`w${liv.cap+1}${id}`)}
function fineVeduta(){if(!veduta)return;const v=veduta;veduta=null;modo('veduta',false);audio.vista=0;zittaVolo();nitidezza(dpr);[yaw,pit]=v.prima;taglio=true;
 if(v.id){const k=`w${liv.cap+1}-${v.id}`;if(!stato.semi[k]){stato.semi[k]=1;salva();vedi();fx.seme();sprizza(P.x,P.y+1.2,P.z,'#ffe39a',12,2.4);const g=posti['v'+v.id].g;g.vista=1;avviso('Veduta disegnata. Mirta trova un seme di luce',3600)}}}
function vistaCam(dt){const v=veduta;v.k+=dt;const e=liscio(0,3.2,v.k),su=liscio(5.2,11,v.k);if(!v.mano)pit=lerp(lerp(.1,liv.bianco?.42:1.02,liscio(.7,3.6,v.k)),.1,su);if(!v.mano)yaw=v.a+PI+sin(max(0,v.k-3.2)*.16)*.17*(calma?0:1);
 const d=lerp(-4.2,v.u+1.5,e),x=P.x+sin(v.a)*d,z=P.z+cos(v.a)*d,y=v.y+lerp(2.3,3.1,e)+sin(v.k*.5)*.12;return[x,y,z,x-sin(yaw)*cos(pit)*9,y-sin(pit)*9,z-cos(yaw)*cos(pit)*9]}

/* ---------- Oltre i ponti: semi sparsi, la luce da rincorrere, il nido degli Echi, le vedute ---------- */
let scia=null,nido=null;
function creaLuoghi(i){scia=nido=null;const n=k=>`e${i+1}-${k}`,seme=(k,x,z)=>{if(!stato.semi[n(k)])nuovoSeme(x,suolo(x,z)+.95,z,n(k))};DOVE=LV;
 const s=posti.semi||[];if(s[0])seme(0,...s[0]);if(s[1])seme(1,...s[1]);if(i==0&&s[2])seme(3,...s[2]);
 for(const k of['a','b']){const v=posti['v'+k];if(!v)continue;v.g.vista=!!stato.semi[`w${i+1}-${k}`];fissi.push({x:v.x,z:v.z,r:1.7,nome:'Guarda',se:()=>!bestie.length&&!audio.teso,fa:()=>affacciati(k)})}
 if(i>0&&i<5&&posti.nido)nido={t:posti.nido,id:n(3),c:angolo(posti.nido,posti.nido.r*.3,0,1.4),vivo:0,ko:!!stato.semi[n(3)]};
 if(i<5&&posti.scia){const t=posti.scia,p=ponti[1],giri=[];for(const u of[.3,.68])giri.push([lerp(p.a[0],p.b[0],u),lerp(p.a[1],p.b[1],u)]);const a0=atan2(p.b[0]-t.x,p.b[1]-t.z);for(let k=0;k<6;k++)giri.push(angolo(t,t.r*.6,a0+.5+k*1.02,.9));
  const px=p.a[0]-p.ux*2.6,pz=p.a[1]-p.uz*2.6,g=gruppo(px,suolo(px,pz)+1.2,pz),f=new T.Mesh(sfera(.17,14,10),luceM('#ffb86a'));g.add(f,aloneLuce('#ffb86a',1.8));posti.via=[px,pz];const fatto=()=>!!stato.semi[n(2)];
  animati.push(t=>{g.visible=!scia&&!fatto();g.position.y=suolo(px,pz)+1.2+sin(t*2.2)*.14});
  fissi.push({x:px,z:pz,r:1.7,nome:'Rincorri',se:()=>!scia&&!fatto()&&!bestie.length&&!audio.teso,fa(){DOVE=LV;const l=gruppo(px,P.y+1,pz);l.add(new T.Mesh(sfera(.2,14,10),luceM('#ffcf7a')),aloneLuce('#ffb04a',2.6));DOVE=S;scia={l,giri,k:-1,id:n(2),scopo,meta};fx.vela();prossima()}})}
 fissi.push({get x(){return P.x},get z(){return P.z},r:1,nome:'Affacciati',se:()=>fermo>.3&&!bestie.length&&!audio.teso&&sulBordo(),fa:()=>affacciati()});DOVE=S}
function prossima(){const s=scia;if(++s.k>=s.giri.length){const[x,z]=s.giri[s.k-1];LV.remove(s.l);scia=null;obiettivo(s.scopo);meta=s.meta;fx.offerta();vibra([20,40,20]);nuovoSeme(x,quota(x,z,P.y+1)+1,z,s.id);avviso('L\'hai presa. Era un ricordo che scappava',3200);return}
 const[x,z]=s.giri[s.k];s.tot=s.t=hypot(x-P.x,z-P.z)/2.5*1.3+(s.k?1.6:2.6);s.x=x;s.z=z;s.y=quota(x,z,20)+1;meta=null;obiettivo(`Rincorri la luce: ${s.k+1} su ${s.giri.length}`)}
/* dove Bricco sente ancora qualcosa */
const mancanti=()=>{const c=liv.cap+1,o=semi.filter(s=>!s.preso&&!s.disc&&!stato.semi[s.id]).map(s=>[s.x,s.z]);for(const k of['a','b'])if(posti['v'+k]&&!stato.semi[`w${c}-${k}`])o.push([posti['v'+k].x,posti['v'+k].z]);if(posti.via&&!stato.semi[`e${c}-2`]&&!scia)o.push(posti.via);if(nido&&!nido.ko)o.push(nido.c);return o};
function muoviLuoghi(dt){if(scia&&!scena&&!veduta){const s=scia;s.t-=dt;s.l.position.lerp(D.position.set(s.x,s.y+sin(t*5)*.12,s.z),1-Math.exp(-dt*7));s.l.scale.setScalar(.45+.75*clamp(s.t/s.tot));if(hypot(P.x-s.x,P.z-s.z)<1.25){fx.cristallo();sprizza(s.x,s.y,s.z,'#ffd58a',8,2.4);prossima()}
  else if(s.t<0){LV.remove(s.l);scia=null;obiettivo(s.scopo);meta=s.meta;avviso('La luce si è spenta. Torna al ponte e riprova',3200)}}
 if(nido&&!nido.ko){const q=nido,d=hypot(P.x-q.t.x,P.z-q.t.z);if(!q.vivo&&d<q.t.r*.8&&!bestie.length&&!audio.teso&&!scena&&!veduta&&fase=='gioco'){q.vivo=1;for(let k=0;k<(liv.cap>2?3:2);k++){const[x,z]=angolo(q.t,q.t.r*.55,atan2(q.t.x-P.x,q.t.z-P.z)+(k-.5)*1.1,.9);eco(x,z,3,1)}avviso('Un nido di Echi. Attenta alle gole accese',3000)}
  else if(q.vivo&&!bestie.length){q.ko=1;nuovoSeme(q.c[0],suolo(...q.c)+.95,q.c[1],q.id);avviso('Gli Echi custodivano un ricordo',3000)}else if(q.vivo&&d>q.t.r+7){bestie.forEach(e=>LV.remove(e.g));bestie=[];q.vivo=0}}
 if(!stato.visto2&&fermo>.3&&vicina&&vicina.nome=='Affacciati'){stato.visto2=1;salva();avviso('Sei sull\'orlo. Tocca Affacciati e guarda giù',4200)}}
