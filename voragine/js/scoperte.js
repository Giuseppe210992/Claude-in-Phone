/* Cose da scoprire: soffi d'aria che sollevano, isole sospese con uno scrigno, cristalli da rompere */
const RELIQUIE=[
 {n:'Suole di feltro',d:'Corri più veloce.'},{n:'Sesta lanterna',d:'Hai una lanterna di vita in più.'},{n:'Piuma grigia',d:'Puoi saltare una seconda volta in aria.'},
 {n:'Punta d\'argento',d:'Il terzo colpo è molto più forte.'},{n:'Tela doppia',d:'Plani più lontano.'}];
/* per ogni strato: soffio, isola sospesa */
const POSTI=[{s:[4,-7],i:[-4,-3,8]},{s:[14,1],i:[7,3,9]},{s:[-10,3],i:[-16.5,1,7.5]},{s:[10,-14],i:[16,-10.5,8.5]},{s:[-5,2],i:[-11.5,2.5,8]}];
let soffi=[],cristalli=[],fissi=[];const dono=i=>!!(stato.doni&&stato.doni[i]),vmax=()=>dono(1)?6:5;
const liberoVicino=(x,z,m)=>{for(let i=0;i<40;i++){const a=i*2.4,r=i*.16,X=x+cos(a)*r,Z=z+sin(a)*r;if(inTerra(X,Z,1.2)&&libero(X,Z,m))return[X,Z]}return[x,z]};
function creaScoperte(i){soffi=[];cristalli=[];fissi=[];const q=POSTI[i];if(!q)return;const c=MOODS[i].luce>.3?'#8ff5e0':'#fff0c0';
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
 /* cristalli */
 for(let k=0;k<7;k++){let x,z,n=0;do{const a=h2(k+n*7,i+11)*6.3,r=5+h2(k+n*7,i+12)*15;x=cos(a)*r;z=sin(a)*r}while(++n<30&&(!inTerra(x,z,2)||!libero(x,z,.6)||hypot(x-liv.via[0],z-liv.via[1])<3||soffi.some(s=>hypot(x-s.x,z-s.z)<2.4)));if(n>=30)continue;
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
