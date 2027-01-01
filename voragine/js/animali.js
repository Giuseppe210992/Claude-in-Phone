/* Gli animali: vivono sull'Orlo e in ogni anello, si fanno amicizia con un po' di fibra e poi seguono chi li ha scelti. Gli amici li vedono */
const SPECIE=[
 {n:'Coniglio',c:['#d9c3a8','#8f7a6c','#f2eee8','#4d4650'],p:'#fff6ea',b:[.17,.17,.22],z:.09,t:.15,o:'lunghe',k:'pon',passo:'salti'},
 {n:'Volpe',c:['#e07a35','#b8b4bc','#f1ebe4','#8a4a34'],p:'#fff3e2',b:[.15,.15,.27],z:.17,t:.16,o:'punta',k:'folta',muso:.1,calze:'#43302e'},
 {n:'Gatto',c:['#e6a75a','#6d6f7c','#35313a','#f0e4d2'],p:'#fff6ea',b:[.135,.14,.24],z:.15,t:.16,o:'punta',k:'lunga'},
 {n:'Cagnolino',c:['#c98f52','#f0e2c8','#5a4438','#9aa0a8'],p:'#fff4e4',b:[.16,.16,.25],z:.16,t:.165,o:'basse',k:'dritta',muso:.07},
 {n:'Riccio',c:['#8a6a52','#5f5560','#b59a78','#4f6b6a'],p:'#f2dfc4',b:[.2,.18,.22],z:.06,t:.12,o:'tonde',k:'',muso:.08,spine:1},
 {n:'Cerbiatto',c:['#b9743f','#8f6a4c','#e0c29a','#7c8796'],p:'#fff0da',b:[.15,.16,.27],z:.34,t:.14,o:'foglia',k:'pon',muso:.08,corna:1,macchie:1,collo:.16},
 {n:'Panda rosso',c:['#b8492c','#8a3b34','#d98a4a','#5b5f78'],p:'#fff1dc',b:[.17,.16,.26],z:.13,t:.18,o:'tonde',k:'anelli',calze:'#3c2a2a'},
 {n:'Porcellino',c:['#f0a9a4','#d98f8c','#6a5560','#f2cdb8'],p:'#ffd9d2',b:[.19,.18,.26],z:.11,t:.17,o:'foglia',k:'ricciolo',grugno:1},
 {n:'Tartaruga',c:['#5f9a5a','#3f8a8a','#a08a4a','#8a6aa8'],p:'#d8e0a8',b:[.17,.1,.22],z:.07,t:.11,o:'',k:'punta',guscio:1,lenta:1},
 {n:'Papera',c:['#fff6dc','#f2cf52','#7f9a6a','#8fb4d8'],p:'#ffffff',b:[.16,.17,.23],z:.1,t:.13,o:'',k:'coda',ali:.5,becco:'#f0963a',due:1,collo:.1},
 {n:'Gufetto',c:['#a88a6a','#e8e4ee','#6a5a8a','#c9764a'],p:'#f6e6c8',b:[.19,.22,.17],z:.06,t:.18,o:'ciuffi',k:'coda',ali:.8,becco:'#e0a33a',due:1,vola:1},
 {n:'Draghetto',c:['#5aa87a','#c9563f','#5a7fc8','#b08ad8'],p:'#ffe9b0',b:[.16,.17,.24],z:.13,t:.17,o:'cornini',k:'drago',muso:.08,ali:1,vola:1}];
const SEGUITO=3,CASA_B=20;/* quanti animali insieme, e quanti in tutto */
RS.bestie=(Array.isArray(RS.bestie)?RS.bestie:[]).filter(b=>b&&SPECIE[b.s]&&b.c>=0&&b.c<4).slice(0,CASA_B);

/* ---------- Un corpo per tutte le specie: poche parti, ognuna fusa in una maglia sola ---------- */
function animale(s,c){const E_=SPECIE[s],co=E_.c[c],pa=E_.p,[bx,by,bz]=E_.b,h=E_.z+by*.85,rt=E_.t,scu='#'+new T.Color(co).multiplyScalar(.72).getHexString(),da=DOVE;DOVE=S;const g=gruppo(0,0,0,S);DOVE=da;const cp=gruppo(0,0,0,g),F=.007,nero='#2c2128';
 const corpo=gruppo(0,h,0,cp);rigido(corpo,q=>{q.pz(sfera(1,18,14),co,0,0,0,0,null,[bx,by,bz]);q.pz(sfera(1,14,10),pa,0,0,-by*.24,bz*.14,null,[bx*.84,by*.82,bz*.82]);
  if(E_.collo)q.pz(capsula(.07,.085,E_.collo+.05),co,0,0,by*.6+E_.collo*.4,bz*.72,[.35,0,0]);
  if(E_.macchie)for(let i=0;i<8;i++){const a=(i%2?1:-1)*(.55+h2(i,2)*.5),z=(i/7-.5)*1.3;q.pz(sfera(.018,8,6),pa,0,sin(a)*bx*1.0*Math.sqrt(1-z*z*.8),cos(a)*by*1.0*Math.sqrt(1-z*z*.8),z*bz)}
  if(E_.spine)for(let i=0;i<46;i++){const u=h2(i,5),a=(h2(i,7)-.5)*2.7,z=lerp(-.95,.55,u),r=Math.sqrt(max(.05,1-z*z)),n=V(sin(a)*r,cos(a)*r,z);q.pz(new T.ConeGeometry(.024,.13,5),i%3?scu:'#e9d8b8',0,n.x*bx*1.06,n.y*by*1.06,n.z*bz*1.02,[Math.acos(clamp(n.y,-1,1))*(n.z<0?-1:1)*abs(n.z)*.9-.35,0,-a*.9])}
  if(E_.guscio){q.pz(sfera(1,20,12),scu,0,0,.05,0,null,[bx*1.28,by*1.75,bz*1.2]);q.pz(new T.TorusGeometry(1,.1,8,26).rotateX(PI/2),'#e8d8a0',0,0,.02,0,null,[bx*1.25,.5,bz*1.18]);for(let i=0;i<7;i++){const a=i*1.047,r=i?.55:0;q.pz(sfera(.06,6,5),'#c9d88a',0,sin(a)*bx*r*1.25,.05+by*(i?1.42:1.72),cos(a)*bz*r*1.2,null,[1,.35,1])}}},F);
 const te=gruppo(0,h+(E_.due?by*.9:by*.45)+(E_.collo||0)+rt*.35,E_.due?bz*.25+(E_.collo?.04:0):bz*.95+(E_.collo?.06:0),cp);rigido(te,q=>{q.pz(sfera(1,20,16),co,0,0,0,0,null,[rt*1.05,rt*.94,rt*.95]);
  /* guance e muso chiari */if(E_.becco){q.pz(sfera(1,14,10),pa,0,0,-rt*.1,rt*.3,null,[rt*.86,rt*.7,rt*.74]);q.pz(E_.vola?new T.ConeGeometry(rt*.2,rt*.45,8).rotateX(PI*.72):sfera(1,12,8),E_.becco,0,0,-rt*.14,rt*(E_.vola?1.05:1.18),null,E_.vola?1:[rt*.42,rt*.14,rt*.42])}
  else{const m=E_.muso||.04;q.pz(sfera(1,14,10),pa,0,0,-rt*.3,rt*.55+m*.4,null,[rt*.56,rt*.42,rt*.5+m*.7]);if(E_.grugno){q.pz(new T.CylinderGeometry(rt*.3,rt*.34,rt*.28,14).rotateX(PI/2),'#e88f92',0,0,-rt*.18,rt*1.12);for(const k of[-1,1])q.pz(sfera(rt*.06,6,5),'#8a4a52',0,k*rt*.11,-rt*.16,rt*1.26)}else q.pz(sfera(rt*.13,10,8),nero,0,0,-rt*.12,rt*1.02+m*.95,null,[1.2,.85,.8])}
  for(const k of[-1,1]){q.pz(sfera(rt*.13,8,6),'#f29c98',0,k*rt*.66,-rt*.24,rt*.66,null,[1,.6,.5]);const o=E_.o;
   if(o=='lunghe'){q.pz(capsula(rt*.24,rt*.17,rt*1.5),co,0,k*rt*.42,rt*2.1,-rt*.15,[-.18,0,-k*.16]);q.pz(capsula(rt*.13,rt*.09,rt*1.2),'#f0b0aa',0,k*rt*.43,rt*2.02,-rt*.02,[-.18,0,-k*.16])}
   else if(o=='punta'){q.pz(new T.ConeGeometry(rt*.36,rt*.8,10),co,0,k*rt*.56,rt*1.02,-rt*.05,[-.1,0,-k*.24],[1,1,.55]);q.pz(new T.ConeGeometry(rt*.22,rt*.52,8),pa,0,k*rt*.56,rt*.97,rt*.08,[-.1,0,-k*.24],[1,1,.5])}
   else if(o=='basse')q.pz(sfera(1,12,10),scu,0,k*rt*.98,rt*.08,-rt*.05,[0,0,k*.28],[rt*.24,rt*.62,rt*.38]);
   else if(o=='tonde'){q.pz(sfera(1,12,10),co,0,k*rt*.7,rt*.72,-rt*.05,null,[rt*.32,rt*.32,rt*.16]);q.pz(sfera(1,10,8),pa,0,k*rt*.7,rt*.72,rt*.05,null,[rt*.2,rt*.2,rt*.12])}
   else if(o=='foglia')q.pz(sfera(1,12,10),co,0,k*rt*1.05,rt*.5,-rt*.1,[0,k*.3,k*-1.0],[rt*.22,rt*.55,rt*.16]);
   else if(o=='ciuffi')q.pz(new T.ConeGeometry(rt*.2,rt*.55,8),scu,0,k*rt*.62,rt*.92,0,[0,0,-k*.45]);
   else if(o=='cornini')q.pz(new T.ConeGeometry(rt*.15,rt*.62,8),'#f2e2b8',0,k*rt*.48,rt*1.05,-rt*.2,[-.5,0,-k*.25]);
   if(E_.corna){q.pz(new T.CylinderGeometry(.007,.011,.16,6),'#8a6a4a',0,k*.05,rt*1.35,-.02,[-.2,0,-k*.3]);q.pz(new T.CylinderGeometry(.005,.008,.07,6),'#8a6a4a',0,k*.085,rt*1.55,.0,[.3,0,-k*1])}
   if(E_.becco&&E_.vola)q.pz(sfera(1,16,10),pa,0,k*rt*.42,rt*.16,rt*.72,null,[rt*.44,rt*.44,rt*.26])}},F);
 const occ=[-1,1].map(k=>{const r=rt*(E_.becco&&E_.vola?.24:.185),o=new T.Mesh(sfera(r,12,10),luceM(nero));o.position.set(k*rt*(E_.becco&&E_.vola?.42:.46),rt*.16,rt*(E_.becco&&E_.vola?.9:.8));o.scale.set(.82,1.15,.6);const l=new T.Mesh(sfera(r*.34,8,6),luceM('#ffffff'));l.position.set(r*.25,r*.4,r*.78);o.add(l);te.add(o);return o});
 const zampe=(E_.due?[[-1,0],[1,0]]:[[-1,1],[1,1],[-1,-1],[1,-1]]).map(([k,a])=>{const z=gruppo(k*bx*.58,h-by*.35,a*bz*.62,cp),l=h-by*.35;rigido(z,q=>{const r=E_.due?.018:max(.034,bx*.25);q.pz(capsula(r,r*.85,max(.01,l-r*2)),E_.due?E_.becco||co:co,0,0,-r,0);q.pz(sfera(1,12,8),E_.due?E_.becco||co:E_.calze||co,0,0,-l+r*.75,r*.35,null,[r*1.15,r*.8,r*1.45])},F);return z});
 const cd=gruppo(0,h+by*.25,-bz*.88,cp);if(E_.k)rigido(cd,q=>{const k=E_.k;if(k=='pon')q.pz(sfera(.062,12,10),pa,0,0,.02,-.03);else if(k=='folta'||k=='anelli'){for(let i=0;i<9;i++){const r=.05+.034*sin((i+.6)*.36);q.pz(sfera(1,14,10),k=='folta'?(i>5?pa:co):(floor(i/2)%2?pa:co),0,0,.02+i*.024,-.03-i*.036,[-.55,0,0],[r,r,.062])}}
  else if(k=='lunga')q.corda([[0,0,0],[.02,.02,-.12],[-.02,.14,-.2],[.02,.27,-.17]],.02,co,0,'s',14,7);else if(k=='dritta')q.corda([[0,0,0],[0,.06,-.06],[0,.16,-.07]],.022,co,0,'s',8,7);else if(k=='ricciolo')q.corda([[0,0,0],[.03,.03,-.04],[-.03,.05,-.05],[.01,.08,-.06]],.011,co,0,'s',14,6);else if(k=='punta')q.pz(new T.ConeGeometry(.03,.1,6).rotateX(-PI/2),co,0,0,-.04,-.05);else if(k=='coda')q.pz(sfera(1,10,8),scu,0,0,.03,-.07,[.5,0,0],[.07,.03,.1]);else{q.corda([[0,0,0],[0,-.04,-.12],[.02,0,-.24],[0,.08,-.33]],.03,co,0,'s',14,7);q.pz(new T.ConeGeometry(.045,.1,4),pa,0,0,.12,-.36,[-.7,0,0])}},F);
 const ali=E_.ali?[-1,1].map(k=>{const a=gruppo(k*bx*.9,h+by*.45,0,cp),w=E_.ali;rigido(a,q=>{if(E_.o=='cornini'){const p=new T.BufferGeometry();p.setAttribute('position',new T.Float32BufferAttribute([0,0,.07,k*.16,.13,.03,k*.34,.06,-.05,k*.2,.0,-.12,0,0,-.08],3));p.setIndex(k>0?[0,1,4,1,3,4,1,2,3]:[0,4,1,1,4,3,1,3,2]);p.computeVertexNormals();q.metti(p,pa,0)}else q.pz(sfera(1,12,8),scu,0,k*.05*w,-.02,-.02,[0,0,k*.4],[.045,.15*w+.05,.17*w+.04])},F);return a}):null;
 const t0=rnd()*9;let f=rnd()*6,va=0,sa=0,ar=0,lon=false;const fili=[];g.traverse(o=>{if(o.isMesh&&(o.material.side==T.BackSide||o.parent.isMesh))fili.push(o);if(o.isMesh)o.castShadow=o.castShadow&&o.material.side!=T.BackSide});
 return{g,s,c,/* da lontano niente contorno: la metà dei pezzi da disegnare */lontano(si){if(si!=lon){lon=si;fili.forEach(o=>o.visible=!si)}},alto:h+by+rt*1.6,/* v = velocità; aria = sta volando; giu = accucciato */
  muovi(dt,v,aria=0,giu=0){const L=(a,b,r)=>lerp(a,b,1-Math.exp(-dt*r)),T0=t+t0;va=L(va,v,10);ar=L(ar,aria?1:0,6);f+=dt*(E_.passo?6+va*2.2:5+va*(E_.z>.2?3.4:5.2))*(va>.08?1:0);const an=clamp(va/.9)*(1-ar*.8);sa=max(0,sa-dt*1.6);const salto=E_.passo?abs(sin(f*.9))*.14*clamp(va/.7):abs(sin(f))*.02*an;
   cp.position.y=-giu*max(0,h-by*(E_.due?1:.9))+salto+sin(sa*PI)*.3+ar*(0+sin(T0*2.3)*.06);cp.rotation.x=E_.passo?-cos(f*1.8)*.16*clamp(va/.7)*(1-ar):0;cp.rotation.z=E_.due&&!ar?sin(f)*.1*an:0;cp.scale.y=1+sin(T0*2.1)*.012;
   zampe.forEach((z,i)=>z.rotation.x=giu>.02?lerp(0,i>1||E_.due?1.35:-1.4,giu):E_.passo?sin(f*1.8+(i>1?PI:0))*.7*an:lerp(sin(f+(i==0||i==3?0:PI))*.62*an,i>1?.7:-.5,ar));te.rotation.set(sin(T0*1.3)*.05-an*.05,sin(T0*.55)*.3*(1-an),sin(T0*.8)*.07);cd.rotation.set(0,sin(T0*(E_.k=='dritta'?11:3)+1)*(E_.k=='dritta'?.5:.28),0);
   if(ali)ali.forEach((a,i)=>a.rotation.z=(i?1:-1)*(ar>.1?sin(T0*(E_.ali<1?16:13))*.75*ar+.25:sin(T0*1.5)*.05-.12));const ch=T0%4.1<.13?.1:1;occ.forEach(o=>o.scale.y=1.15*ch)},
  salta(){sa=1},via(){g.parent&&g.parent.remove(g);g.traverse(o=>o.geometry&&o.geometry.dispose())}}}

/* ---------- Chi segue. Una regola sola: nessuno fa quello che non saprebbe fare ----------
   A terra si cammina sul terreno vero: di fianco se c'è posto, altrimenti in fila sui passi di chi guida, ponti compresi.
   In volo vola solo chi ha le ali, dietro come le oche; gli altri salgono in groppa. Chi resta indietro torna di corsa da dove l'obiettivo non guarda */
const POSTI_B=[[-1.15,.1],[1.2,-.1],[-1.9,-.9]],SCIA_B=[[-1.9,-2],[2,-2.2],[-2.9,-3.1]],GROPPA=[[-.52,.13,.72],[.66,.34,.55],[.36,.17,.55]];
const haAli=s=>!!SPECIE[s].ali;
function compagno(s,c){return{s,c,a:animale(s,c),x:null,y:0,z:0,d:0,v:0,vy:0,fer:0,giu:0,perso:0,sede:0,h:0}}
/* un passo è possibile se sotto c'è terreno, non è un gradino da scalare e non c'è un muro */
function passaB(x,z,y){const q=quota(x,z,y+.9);if(q<-90||q-y>1.15||y-q>2.6)return false;if(RF.urta(x,z,q+.25,q+.6,.16))return false;for(const[a,e,r]of ostacoli)if(hypot(x-a,z-e)<r+.1)return false;return true}
function viaB(ax,az,bx,bz,y){const n=Math.ceil(hypot(bx-ax,bz-az)/.5);for(let i=1;i<=n;i++){const u=i/n,x=lerp(ax,bx,u),z=lerp(az,bz,u);if(!passaB(x,z,y))return false;y=quota(x,z,y+.9)}return true}
/* i passi di chi guida, uno ogni mezzo metro. Un salto lungo ricomincia da capo */
function passi_(T_){const o=T_.orme||(T_.orme=[]),u=o[o.length-1];if(!T_.terra)return o;const d=u?hypot(u[0]-T_.x,u[2]-T_.z):9;if(u&&d>3)o.length=0;if(!u||d>.45)o.push([T_.x,T_.y,T_.z]);if(o.length>40)o.shift();return o}
/* un punto sui passi fatti, a una certa distanza da chi guida */
function orma(T_,dist){const o=T_.orme;let x=T_.x,z=T_.z,k=0;for(let i=o.length-1;i>=0;i--){const p=o[i],d=hypot(p[0]-x,p[2]-z);k+=d;x=p[0];z=p[2];if(k>=dist)return p}return o[0]||[T_.x,T_.y,T_.z]}
const inVista=(x,y,z)=>{_a0.set(x,y+.3,z).project(cam);return _a0.z<1&&abs(_a0.x)<1.15&&abs(_a0.y)<1.15};
/* arriva da fuori campo, se si può; se no dal punto più lontano dei passi fatti */
function entra_(b,T_){const o=T_.orme;let p=null;for(let i=o.length-1;i>=0&&!p;i--)if(hypot(o[i][0]-T_.x,o[i][2]-T_.z)>2.2&&!inVista(...o[i]))p=o[i];for(let k=0;k<10&&!p;k++){const a=atan2(cam.position.x-T_.x,cam.position.z-T_.z)+(k%2?1:-1)*floor((k+1)/2)*.35,x=T_.x+sin(a)*6.5,z=T_.z+cos(a)*6.5;if(passaB(x,z,T_.y)&&viaB(x,z,T_.x,T_.z,quota(x,z,T_.y+.9))&&!inVista(x,T_.y,z))p=[x,quota(x,z,T_.y+.9),z]}p=p||orma(T_,1.6);b.x=p[0];b.y=p[1];b.z=p[2];/* non tutti nello stesso punto */for(let k=0;k<6;k++){const a=rnd_()*6.283,x=p[0]+sin(a)*.7,z=p[2]+cos(a)*.7;if(passaB(x,z,p[1])){b.x=x;b.z=z;break}}b.vy=0;b.perso=0;b.d=atan2(T_.x-b.x,T_.z-b.z)}
function mostraB(b,T_){b.a.g.position.set(b.x,b.y,b.z);const lo=hypot(b.x-cam.position.x,b.y+.3-cam.position.y,b.z-cam.position.z);b.a.lontano(lo>15);b.a.g.visible=lo>1.3}
function segui(b,i,T_,dt,L){const ali=haAli(b.s),sd=sin(T_.d),cd=cos(T_.d),g=b.a.g,E_=SPECIE[b.s];
 /* chi guida è per aria ma non in sella: chi non vola resta a terra dov'è, e se deve ancora arrivare aspetta l'atterraggio */
 if(b.x==null){if(!T_.terra&&!T_.vola){g.visible=false;return}if(T_.terra)entra_(b,T_);else{b.x=T_.x-sd*2;b.z=T_.z-cd*2;b.y=T_.y}}
 const posto=L.filter((o,j)=>j<i&&haAli(o.s)==ali).length;
 if(T_.vola&&!ali){/* un salto, e si accuccia in groppa */const[av,su,k]=GROPPA[posto],be=T_.incl||0,y=T_.y+SELLA+su*cos(be)-av*sin(be),x=T_.x+sd*av*cos(be),z=T_.z+cd*av*cos(be);if(hypot(b.x-T_.x,b.z-T_.z)>14&&!b.sede){b.x=x;b.z=z;b.y=y}b.sede=min(1,b.sede+dt*2.4);const u=b.sede,v=u<1?1-Math.exp(-dt*(4+u*18)):1;b.x=lerp(b.x,x,v);b.z=lerp(b.z,z,v);b.y=lerp(b.y,y+sin(u*PI)*.5,v);b.d=gira(b.d,T_.d,1-Math.exp(-dt*12));b.v=b.vy=0;b.fer=0;b.giu=lerp(b.giu,1,1-Math.exp(-dt*6));b.h=lerp(b.h,1,1-Math.exp(-dt*6));g.scale.setScalar(lerp(1,k,b.h));g.rotation.set(be,b.d,0);b.a.muovi(dt,0,0,b.giu);return mostraB(b,T_)}
 if(b.h){b.h=max(0,b.h-dt*3);b.sede=0;g.scale.setScalar(lerp(1,.72,b.h))}
 const dist=hypot(T_.x-b.x,T_.z-b.z);
 if(ali&&(T_.vola||!T_.terra&&T_.y-quota(T_.x,T_.z,T_.y+.3)>1.3)||b.vo&&quota(b.x,b.z,b.y+.3)<-90){/* in formazione, dietro e di lato: fuori dalle ali della bestia */b.vo=1;b.fer=0;const[l,av]=SCIA_B[posto],k=T_.vola?1:.6,tx=T_.x+(cd*l+sd*av)*k,tz=T_.z+(-sd*l+cd*av)*k,dx=tx-b.x,dz=tz-b.z,d=hypot(dx,dz);if(dist>22){b.x=tx;b.z=tz;b.y=T_.y+.3}b.v=lerp(b.v,min(d*2.6+(d>.4?T_.v*.5:0),16),1-Math.exp(-dt*5));if(d>.02){b.x+=dx/d*min(d,b.v*dt);b.z+=dz/d*min(d,b.v*dt)}const q=quota(b.x,b.z,b.y+1),vy=max(T_.y+.35+posto*.3+sin(performance.now()/700+i*2)*.12,q>-90?q+.6:-99)-b.y;b.y+=vy*(1-Math.exp(-dt*3.5));const dd=d>.8?atan2(dx,dz):T_.d,gi=atan2(sin(dd-b.d),cos(dd-b.d));b.d=gira(b.d,dd,1-Math.exp(-dt*5));b.giu=lerp(b.giu,0,1-Math.exp(-dt*6));g.rotation.set(-clamp(vy*.25,-.4,.4),b.d,-clamp(gi,-.45,.45));b.a.muovi(dt,b.v,1,b.giu);if(T_.terra&&!T_.vola&&q>-90)b.vo=0;return mostraB(b,T_)}
 b.vo=0;
 /* a terra */
 const pericolo=T_===IO_T&&bestie.some(e=>hypot(e.x-P.x,e.z-P.z)<7);let tx,tz,fila=true;
 if(T_.terra){if(dist>20){entra_(b,T_)}else{const[l,av0]=POSTI_B[i],av=av0-(pericolo?1.8:0),x=T_.x+cd*l+sd*av,z=T_.z-sd*l+cd*av;/* di fianco solo se c'è terreno tutto intorno e la strada è libera */if(passaB(x,z,T_.y)&&inTerra(x,z,.9)&&viaB(b.x,b.z,x,z,b.y)){tx=x;tz=z;fila=false}}}
 if(tx==null){const p=orma(T_,1.25+i*.95);tx=p[0];tz=p[2];/* lontano dai passi? prima si raggiunge il più vicino che si può raggiungere */if(!viaB(b.x,b.z,tx,tz,b.y))for(let k=T_.orme.length-1;k>=0;k--){const o=T_.orme[k];if(hypot(o[0]-b.x,o[2]-b.z)<5&&viaB(b.x,b.z,o[0],o[2],b.y)){tx=o[0];tz=o[2];break}}}
 let dx=tx-b.x,dz=tz-b.z;const d=hypot(dx,dz),n=hypot(T_.x-b.x,T_.z-b.z),fer=T_.v<.25&&n<(fila?1.5+i:2.9)&&n>.8&&!pericolo||!T_.terra&&n<2.5;
 let vo=fer||d<.14?0:min(.5+d*2.6,T_.terra?8.5:3);if(E_.lenta&&d<3)vo=min(vo,max(T_.v*1.05,1.1));b.v=lerp(b.v,vo,1-Math.exp(-dt*7));
 if(b.v>.03&&d>.02){const p=min(d,b.v*dt),ux=dx/d*p,uz=dz/d*p;let mosso=true;if(passaB(b.x+ux,b.z+uz,b.y)){b.x+=ux;b.z+=uz}else if(abs(ux)>.001&&passaB(b.x+ux*1.3,b.z,b.y))b.x+=ux;else if(abs(uz)>.001&&passaB(b.x,b.z+uz*1.3,b.y))b.z+=uz;else{mosso=false;b.v*=.5}b.perso=mosso?max(0,b.perso-dt*2):b.perso+dt}
 /* fermo davanti a qualcosa che non può superare: fa il giro, e ricompare quando non lo si guarda */if(T_.terra&&d>1.2&&n>3.2&&(b.v<.3||b.perso>.5))b.bloc=(b.bloc||0)+dt;else b.bloc=0;if(b.bloc>(inVista(b.x,b.y,b.z)?4:1.2)){b.bloc=0;entra_(b,T_)}
 /* non uno dentro l'altro, né addosso a chi gioca */for(const o of[T_,...L]){if(o==b||o.x==null)continue;const q=hypot(b.x-o.x,b.z-o.z),m=o==T_?.55:.62;if(q<m&&q>.001){const x=b.x+(b.x-o.x)/q*(m-q)*min(1,dt*10),z=b.z+(b.z-o.z)/q*(m-q)*min(1,dt*10);if(passaB(x,z,b.y)){b.x=x;b.z=z}}}
 const te=quota(b.x,b.z,b.y+.9);if(te<-90){entra_(b,T_)}else{b.vy-=17*dt;b.y+=b.vy*dt;if(b.y<=te){if(te-b.y>.3)b.a.salta();b.y=lerp(b.y,te,1-Math.exp(-dt*16));if(te-b.y<.02)b.y=te;b.vy=0}}
 /* il corpo segue la pendenza */const sx=sin(b.d)*.28,sz=cos(b.d)*.28,q1=quota(b.x+sx,b.z+sz,b.y+.5),q0=quota(b.x-sx,b.z-sz,b.y+.5),pe=q1>-90&&q0>-90?clamp(atan2(q0-q1,.56),-.5,.5):0;b.pe=lerp(b.pe||0,pe,1-Math.exp(-dt*8));
 /* se ci si ferma a lungo, si accuccia */b.fer=b.v<.15&&!pericolo?b.fer+dt:0;b.giu=lerp(b.giu,b.fer>5+i*1.7?1:0,1-Math.exp(-dt*(b.fer?3:9)));
 if(b.v>.3)b.d=gira(b.d,atan2(dx,dz),1-Math.exp(-dt*9));else if(b.fer<5)b.d=gira(b.d,atan2(T_.x-b.x,T_.z-b.z),1-Math.exp(-dt*3));
 g.rotation.set(b.pe,b.d,0);b.a.muovi(dt,b.v,0,b.giu);mostraB(b,T_)}
/* il seguito in un numero solo, che viaggia in rete: 49 possibilità per ognuno dei tre posti */
const codSeguito=()=>RS.bestie.filter(b=>b.q).slice(0,SEGUITO).reduce((n,b,i)=>n+(1+b.s*4+b.c)*49**i,0);
const legSeguito=c=>{c=clamp(floor(+c||0),0,49**SEGUITO-1);const L=[];for(let i=0;i<SEGUITO;i++){const q=c%49;c=floor(c/49);if(q)L.push([floor((q-1)/4),(q-1)%4])}return L};
/* allinea i corpi a quello che dice il codice, senza rifare quelli che restano */
function vestiSeguito(L,cod){const V_=legSeguito(cod);return V_.map(([s,c],i)=>{const k=L.findIndex(b=>b&&b.s==s&&b.c==c);if(k>=0){const b=L[k];L[k]=null;return b}return compagno(s,c)}).concat((L.forEach(b=>b&&b.a.via()),[]))}
let seguito=[],selvatici=[],stormo=[],segCod=-1;

/* ---------- Chi vive qui ---------- */
/* Gli animali del posto sono gli stessi per tutta la stanza: nascono sugli stessi punti e camminano secondo l'ora comune (js/insieme.js) */
function nasce(s,c,x,z,sm,mio=null,di=null){const a=animale(s,c),w={a,s,c,mio,di,x,z,d:0,v:0,ox:0,oz:0,ok:0,giro:giretto(x,z,mio||di!=null?2.6:3.4,sm,SPECIE[s].lenta?.45:.9)};LV.add(a.g);selvatici.push(w);if(di==null)fissi.unshift({get x(){return w.ok?1e6:w.x},get z(){return w.z},r:1.9,get nome(){return w.mio?'Vieni!':'Fai amicizia'},se:()=>!w.ok&&!cs.on&&!bestie.length&&!(MO&&MO.vola)&&abs(quota(w.x,w.z)-P.y)<1.5,fa:()=>amicizia(w)});return w}
function viaSelvatico(w){if(w.ok)return;w.ok=1;w.a.g.visible&&sprizza(w.x,w.a.g.position.y+.6,w.z,'#ff9ecb',8,2);w.a.via()}
let famT=0;const famiglie=new Map();
function spargiAnimali(){selvatici.forEach(w=>w.ok||w.a.via());selvatici=[];stormo=[];famiglie.clear();famT=0;const n=MO?MO.n:0,L=MO?terreF():[{x:0,z:0,r:liv.raggio},...terre],q=MO?6:7;
 terrenoIntatto(()=>{for(let i=0;i<q;i++){seme=33100+n*53+i*977;const t=L[i%L.length],s=floor(h2(n*3+i*7,n+i*13+2)*SPECIE.length),c=floor(h2(i+4,n*5+i)*4);let p=null;for(let j=0;j<40&&!p;j++){const a=rnd()*6.283,d=t.r*tra(.3,.8),x=t.x+cos(a)*d,z=t.z+sin(a)*d;if(inTerra(x,z,1.6)&&libero(x,z,.6)&&selvatici.every(w=>hypot(x-w.x,z-w.z)>2)&&fissi.every(f=>f.x===P.x||hypot(x-f.x,z-f.z)>(f.r||2)+.8))p=[x,z]}if(p)nasce(s,c,p[0],p[1],n*101+i*17).i=i}
  /* bestie volanti libere: un giro sopra gli isolotti, sempre più in alto del terreno */
  for(let i=0;i<(MO?3:2);i++){const cm=MO?MO.cm:[['#8fb4d8','#f2e6c8'],['#d98a6a','#ffe0a8']][i],v=volante(LV,cm);v.f=3.4;v.g.scale.setScalar(.55+.3*h2(n,i));stormo.push({v,ro:rotta(L,n*13+i*41+3)})}});DOVE=S}
/* gli animali lasciati a casa aspettano sull'Orlo: i miei e quelli degli amici che stanno giocando */
function famigliaQui(dt){if((famT-=dt)>0)return;famT=.6;const miei=RS.bestie.filter(b=>!b.q).slice(0,8);if(online())INS.metti('k',miei.map(b=>b.s*4+b.c).join('.'));if(MO)return;const vuole=new Map([['io',miei.map(b=>b.s*4+b.c).join('.')]]);if(online())INS.V.forEach((v,u)=>amici.has(u)&&vuole.set(u,v.k));
 for(const[u,k]of famiglie)if(vuole.get(u)!==k){selvatici=selvatici.filter(w=>{if(u=='io'?!w.mio:w.di!==u)return true;if(!w.ok){w.ok=1;w.a.via()}return false});famiglie.delete(u)}
 vuole.forEach((k,u)=>{if(famiglie.has(u))return;famiglie.set(u,k);if(!k)return;const io=u=='io',f=RETE.firma(io?RETE.uid||'solo':u);terrenoIntatto(()=>k.split('.').map(Number).slice(0,8).forEach((q,i)=>{const s=floor(q/4),c=q%4;if(!SPECIE[s])return;for(let j=0;j<30;j++){const a=h2(f+i*3,j)*6.283,d=liv.raggio*(.2+.35*h2(j,f+i)),x=cos(a)*d,z=sin(a)*d;if(inTerra(x,z,1.6)&&libero(x,z,.6)){nasce(s,c,x,z,f+i*7,io?miei[i]:null,io?null:u);break}}}))})}
function muoviSelvatici(dt){famigliaQui(dt);const T_=INS.T();for(const w of selvatici){if(w.ok)continue;const p=w.giro(T_),am=INS.vicino(w.x,w.z),dp=hypot(P.x-w.x,P.z-w.z);/* curiosi: lasciano un po' il loro giro per andare incontro a chi si avvicina */let tx=0,tz=0;if(am.d<5&&!bestie.length){const k=min(1.7,max(0,hypot(am.x-p.x,am.z-p.z)-1.1))/max(.01,hypot(am.x-p.x,am.z-p.z));tx=(am.x-p.x)*k;tz=(am.z-p.z)*k}const k=1-Math.exp(-dt*1.1),ox=lerp(w.ox,tx,k),oz=lerp(w.oz,tz,k),x=p.x+ox,z=p.z+oz,buono_=(x,z)=>inTerra(x,z,1.1)&&libero(x,z,.15)&&!RF.urta(x,z,suolo(x,z)+.3,suolo(x,z)+.8,.16);
  if(w.qui==null||buono_(x,z)){const vx=x-w.x,vz=z-w.z,v=hypot(vx,vz)/max(dt,.001);if(w.qui==null||v>6){w.v=0;w.d=p.d}else{w.v=lerp(w.v,min(v,2),1-Math.exp(-dt*6));if(v>.15)w.d=gira(w.d,atan2(vx,vz),1-Math.exp(-dt*5));else if(am.d<4)w.d=gira(w.d,atan2(am.x-w.x,am.z-w.z),1-Math.exp(-dt*3))}w.qui=1;w.ox=ox;w.oz=oz;w.x=x;w.z=z}else{/* qualcuno ha costruito sul suo giro: aspetta di poter passare */w.ox*=1-k;w.oz*=1-k;w.v=lerp(w.v,0,1-Math.exp(-dt*6))}
  const vis=dp<(leggera()?26:42);w.a.g.visible=vis;if(vis){w.a.lontano(dp>13);w.a.g.position.set(w.x,quota(w.x,w.z,suolo(w.x,w.z)+1),w.z);w.a.g.rotation.y=w.d;w.a.muovi(dt,w.v)}}
 for(const s of stormo){const q=s.ro(T_),g=s.v.g;g.position.set(q.x,q.y,q.z);g.rotation.set(clamp(-q.sale*.16,-.5,.5),q.d,-clamp(q.gira*1.2,-.5,.5))}}
const rnd_=Math.random;
function amicizia(w){const E_=SPECIE[w.s];if(!w.mio){if(RS.bestie.length>=CASA_B)return avviso(`Hai già ${CASA_B} animali`,2200);const q=ruolo()==2?0:3;if(RS.borsa[2]<q)return avviso(`${E_.n}: ha fame. Portagli 3 fibra, la trovi nei cespugli`,2800);if(q)guadagna(2,-q,1)}
 const pieno=RS.bestie.filter(b=>b.q).length>=SEGUITO;let b=w.mio;if(!b){b={s:w.s,c:w.c,n:E_.n,q:0};RS.bestie.push(b);allenaA(5,8)}if(pieno){/* il più vecchio del gruppo torna sull'Orlo */const v=RS.bestie.find(x=>x.q&&x!=b);v.q=0;avviso(`${b.n} ti segue. ${v.n} ti aspetta sull'Orlo`,3200)}else avviso(`${b.n} ti segue. Nome e compagnia: Menu, Animali`,3200);b.q=1;
 w.ok=1;if(w.i!=null)INS.segna(MO?MO.n:0,{best:1<<w.i});const y=w.a.g.position.y;w.a.via();segCod=-1;salvaRS();vediBorsa();fx.offerta();vibra([15,30,15]);sprizza(w.x,y+.6,w.z,'#ff9ecb',14,2.4);muoviSeguito(.001);const c=seguito.find(c=>c.x==null&&c.s==w.s&&c.c==w.c)||seguito[seguito.length-1];if(c){c.x=w.x;c.z=w.z;c.y=y;c.d=w.d;c.a.salta()}}
/* ---------- Ogni istante ---------- */
const IO_T={};function muoviSeguito(dt){const k=codSeguito();if(k!=segCod){segCod=k;seguito=vestiSeguito(seguito,k)}const T_=Object.assign(IO_T,{x:P.x,y:P.y,z:P.z,d:direz,v:P.v,terra:aTerra&&!corsaS&&!(MO&&MO.vola),vola:!!(MO&&MO.vola),incl:MO&&MO.vola?MO.nido.v.g.rotation.x:0});if(dt>.0011){passi_(T_);seguito.forEach((b,i)=>segui(b,i,T_,dt,seguito))}}
function muoviAnimali(dt){muoviSelvatici(dt);muoviSeguito(dt);for(const a of amici.values()){const c=a.seg||0;if(c!=(a.segv||0)){a.segv=c;a.best=vestiSeguito(a.best||[],c)}if(!a.best)continue;const si=a.x!=null&&a.f.g.visible;if(si){a.terra=!a.su&&!a.vola;passi_(a)}else a.orme=[];a.best.forEach((b,i)=>{if(si)segui(b,i,a,dt,a.best);else{b.a.g.visible=false;b.x=null}});}
 for(const a of amici.values())cavalca(a,dt)}
const viaSeguito=a=>{(a.best||[]).forEach(b=>b.a.via());a.best=null;a.segv=0;if(a.mon){S.remove(a.mon.g);a.mon=null}};
/* un amico in volo si vede in sella alla sua bestia */
function cavalca(a,dt){const si=a.vola&&a.x!=null&&a.f.g.visible;if(si&&(!a.mon||a.monL!=liv)){if(a.mon)S.remove(a.mon.g);a.mon=volante(S,MO?MO.cm:undefined);a.mon.f=6;a.mon.g.scale.setScalar(.8);a.monL=liv}if(a.mon){a.mon.g.visible=!!si;if(si){a.mon.g.position.set(a.x,a.y+SELLA,a.z);a.mon.g.rotation.set(0,a.d,0)}}}
function viaAnimali(){IO_T.orme=[];selvatici.forEach(w=>w.ok||w.a.via());selvatici=[];stormo=[];famiglie.clear();seguito.forEach(b=>b.a.via());seguito=[];segCod=-1}

/* ---------- Il menu ---------- */
function menuAnimali(){const L=RS.bestie,n=L.filter(b=>b.q).length,vo=MO&&!MO.vola&&(domata(MO.n)||RS.fischio)&&!bestie.length;scegli(L.length?`Animali: ${n} su ${SEGUITO} con te`:'Animali',[...(vo?[['Chiama la bestia volante','Arriva da te e si parte subito.',sali]]:[]),...L.map(b=>[b.n,`${b.n!=SPECIE[b.s].n?SPECIE[b.s].n+'. ':''}${b.q?'È con te':'Ti aspetta sull\'Orlo'}.`,()=>menuBestia(b)]),...(L.length?[]:[['Come si fa','Avvicinati a un animale con 3 fibra in tasca e tocca Fai amicizia. Poi ti segue dappertutto.',()=>{}]]),['Chiudi','',()=>{}]])}
function menuBestia(b){const n=RS.bestie.filter(x=>x.q).length,fatto=()=>{segCod=-1;salvaRS();menuAnimali()};scegli(b.n,[b.q?['Aspettami sull\'Orlo','Lo ritrovi lì quando vuoi.',()=>{b.q=0;fatto()}]:['Vieni con me',n>=SEGUITO?`Ne hai già ${SEGUITO} con te: prima lasciane uno.`:'',()=>{b.q=1;/* se era sull'Orlo davanti a te, è lo stesso */fatto()},n>=SEGUITO],['Cambia nome','',()=>chiedi('Come si chiama?',b.n,14,'Fatto',x=>{b.n=x||SPECIE[b.s].n;fatto()},menuAnimali)],['Lascia libero','Torna a vivere per conto suo.',()=>{RS.bestie=RS.bestie.filter(x=>x!=b);fatto()}],['Indietro','',menuAnimali]])}
$('mAnimali').onclick=()=>{atrio(false);menuAnimali()};
