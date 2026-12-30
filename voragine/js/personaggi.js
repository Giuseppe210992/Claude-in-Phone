/* Personaggi e creature */
/* ---------- Mirta ---------- */
linee=true;
const dolce=p=>new T.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0))).getPoints(28).map(q=>[max(.001,q.x),q.y]);
const PELLE='#ffe0cb',CAPELLI='#3f7580',CAP2='#86bdb8',TUNICA='#4d5878',MANT='#c4924a',CREMA='#d9cdb4',CUOIO='#5f4438',RT=.31,TY=1.345;
/* testa da cartone: cranio tondo, guance basse, mento piccolo */
const viso=(k,...a)=>{const g=new T.SphereGeometry(RT*k,...a),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const h=y/RT;if(h<0){const q=1-.62*Math.pow(-h,2.1);x*=q*(1+.075*Math.exp(-(((h+.42)/.26)**2)));z*=q;y*=1.06}x*=1.05;if(z>0)z*=.94;p.setXYZ(i,x,y,z)}g.computeVertexNormals();return g};
/* bocca: 0 chiusa, 1 sorriso aperto, 2 mentre parla, 3 preoccupata */
function volto(o={}){const {chiuso=0,bocca=1,iride=['#5b2f2c','#b4622f','#efab4c','#ffdf8c'],sopr='#3f6f78',rughe=0,vecchio=0,q=1.5}=o;return tela(683*q,512*q,x=>{x.scale(q,q);x.lineCap='round';x.lineJoin='round';const L='#4b2f38';
 /* ombra della frangia */
 const om=x.createLinearGradient(0,90,0,205);om.addColorStop(0,'#d98f8a90');om.addColorStop(1,'#d98f8a00');x.fillStyle=om;x.fillRect(0,0,683,205);
 for(const s of[-1,1]){const cx=341.5+s*134,cy=284;x.save();x.translate(cx,cy);x.scale(1.2,1.2);x.translate(-cx,-cy);
  const b=x.createRadialGradient(cx+s*18,cy+82,0,cx+s*18,cy+82,62);b.addColorStop(0,'#ff8d8088');b.addColorStop(1,'#ff8d8000');x.fillStyle=b;x.fillRect(cx-90,cy+20,190,130);
  x.strokeStyle='#e8776e';x.lineWidth=3;for(const q of[-14,0,14]){x.beginPath();x.moveTo(cx+s*18+q+4,cy+74);x.lineTo(cx+s*18+q-4,cy+88);x.stroke()}
  if(chiuso){x.strokeStyle=L;x.lineWidth=8;x.beginPath();x.moveTo(cx-56,cy+14);x.quadraticCurveTo(cx,cy+46,cx+56,cy+14);x.stroke()}
  else{const forma=()=>{x.beginPath();x.moveTo(cx-s*54,cy+4);x.bezierCurveTo(cx-s*50,cy-62,cx+s*36,cy-80,cx+s*60,cy-14);x.bezierCurveTo(cx+s*60,cy+38,cx+s*36,cy+66,cx+s*4,cy+66);x.bezierCurveTo(cx-s*34,cy+66,cx-s*52,cy+40,cx-s*54,cy+4)};
   x.save();forma();x.fillStyle='#fffdf8';x.fill();x.clip();
   const ix=cx-s*1,iy=cy+4,g=x.createLinearGradient(0,iy-62,0,iy+62);iride.forEach((c,i)=>g.addColorStop([0,.42,.8,1][i],c));
   x.fillStyle=g;x.beginPath();x.ellipse(ix,iy,38,52,0,0,7);x.fill();x.strokeStyle='#5b2f2c';x.lineWidth=4;x.stroke();
   x.fillStyle='#3a1c22';x.beginPath();x.ellipse(ix,iy-4,18,27,0,0,7);x.fill();
   x.strokeStyle='#ffe9a880';x.lineWidth=5;x.beginPath();x.ellipse(ix,iy,32,46,0,.35,PI-.35);x.stroke();
   x.fillStyle='#4b2f3860';x.fillRect(cx-80,cy-84,160,38);
   x.fillStyle='#fff';x.beginPath();x.ellipse(ix-17,iy-25,13,17,.2,0,7);x.fill();x.beginPath();x.ellipse(ix+19,iy+26,7,9,0,0,7);x.fill();x.beginPath();x.arc(ix+20,iy-8,4,0,7);x.fill();x.restore();
   /* ciglia: linea che si allarga verso l'esterno */
   x.fillStyle=L;x.beginPath();x.moveTo(cx-s*57,cy+2);x.bezierCurveTo(cx-s*50,cy-68,cx+s*38,cy-88,cx+s*64,cy-14);x.lineTo(cx+s*76,cy-22);x.lineTo(cx+s*65,cy+6);x.bezierCurveTo(cx+s*46,cy-62,cx-s*34,cy-60,cx-s*57,cy+2);x.fill();
   x.beginPath();x.moveTo(cx+s*50,cy-50);x.lineTo(cx+s*73,cy-51);x.lineTo(cx+s*59,cy-32);x.fill();
   x.strokeStyle='#a0655f';x.lineWidth=3.5;x.beginPath();x.moveTo(cx-s*20,cy+66);x.quadraticCurveTo(cx+s*12,cy+72,cx+s*38,cy+56);x.stroke();
   x.strokeStyle='#c98a7a';x.lineWidth=3;x.beginPath();x.moveTo(cx-s*30,cy-72);x.quadraticCurveTo(cx+s*6,cy-90,cx+s*42,cy-73);x.stroke()}
  x.strokeStyle=sopr;x.lineWidth=vecchio?13:6;x.beginPath();x.moveTo(cx-s*30,cy-100);x.quadraticCurveTo(cx+s*6,cy-116,cx+s*44,cy-98);x.stroke();x.restore()}
 x.fillStyle='#e79a86';x.beginPath();x.ellipse(341,350,5,3.5,0,0,7);x.fill();
 if(rughe){x.strokeStyle='#b97a6a';x.lineWidth=3;for(const s of[-1,1]){x.beginPath();x.moveTo(341+s*52,352);x.quadraticCurveTo(341+s*74,376,341+s*66,404);x.stroke();for(const k of[0,14]){x.beginPath();x.moveTo(341+s*(212),282+k);x.lineTo(341+s*(236),276+k*1.7);x.stroke()}}x.beginPath();x.moveTo(290,128);x.quadraticCurveTo(341,118,392,128);x.stroke()}
 x.fillStyle='#b4505a';x.strokeStyle='#7a3a40';x.lineWidth=4;x.beginPath();
 if(bocca==0){x.moveTo(310,386);x.quadraticCurveTo(341,404,372,386);x.stroke()}
 else if(bocca==3){x.moveTo(318,398);x.quadraticCurveTo(341,384,364,398);x.stroke()}
 else if(bocca==2){x.ellipse(341,396,19,15,0,0,7);x.fill();x.stroke();x.fillStyle='#f29a94';x.beginPath();x.ellipse(341,404,11,5,0,0,7);x.fill()}
 else{x.moveTo(300,376);x.quadraticCurveTo(341,386,382,376);x.quadraticCurveTo(376,424,341,424);x.quadraticCurveTo(306,424,300,376);x.fill();x.stroke();x.fillStyle='#f29a94';x.beginPath();x.ellipse(341,412,20,8,0,0,7);x.fill()}})}
const VOLTI={riposo:volto({bocca:0}),sorriso:volto(),parla:volto({bocca:2}),chiusi:volto({chiuso:1,bocca:0}),ansia:volto({bocca:3})},vAp=VOLTI.sorriso,E=gruppo(0,0,0),mir=gruppo(0,0,0,E),testa=gruppo(0,TY,0,mir),busto=gruppo(0,.62,0,mir);
/* una ciocca: nastro a goccia che segue il cranio. a = angolo (0 davanti), da/fino = quanto scende */
const CI={t:testa,a:CAPELLI,b:CAP2}; /* su quale testa e con quali colori crescono le ciocche */
const pelo=vesti(new T.MeshToonMaterial({vertexColors:true,gradientMap:grad}),'','',{rim:1});
function ciocca(a,da,fino,w,gonfio=1.12,punta=.1,torce=0){const N=14,M=8,pos=[],cc=[],idx=[],c1=new T.Color(CI.a),c2=new T.Color(CI.b),pt=k=>{const th=lerp(da,fino,k),aa=a+torce*k*k,rr=RT*(gonfio+punta*k*k*k),giu=th>PI/2?(th-PI/2)*RT*.95:0,q=th>PI/2?1:sin(th);return V(sin(aa)*rr*q,(th>PI/2?0:cos(th)*rr)-giu,cos(aa)*rr*q*.98)};
 for(let i=0;i<=N;i++){const k=i/N,p=pt(k),T1=pt(min(1,k+.03)).sub(pt(max(0,k-.03))).normalize(),n=V(p.x,p.y*.25,p.z).normalize(),B=V(0,0,0).crossVectors(n,T1).normalize();n.crossVectors(T1,B).normalize();const ww=w*(k<.45?lerp(.6,1,k/.45):Math.pow(max(0,1-(k-.45)/.55),.72))+.001;
  for(let j=0;j<=M;j++){const u=j/M*PI*2,v=p.clone().addScaledVector(B,cos(u)*ww).addScaledVector(n,sin(u)*ww*.36);pos.push(v.x,v.y,v.z);col.copy(c1).lerp(c2,clamp(1-abs(k-.44-.05*cos(u*3))*11)*.75+k*k*.16);cc.push(col.r,col.g,col.b);if(i<N&&j<M){const q=i*(M+1)+j;idx.push(q,q+M+1,q+1,q+1,q+M+1,q+M+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(idx);g.computeVertexNormals();
 /* se i triangoli guardano dentro, si girano */
 const P0=V(pos[27*3+6],pos[27*3+7],pos[27*3+8]),nn=g.attributes.normal,out=P0.clone().sub(pt(3/N));if(out.x*nn.getX(29)+out.y*nn.getY(29)+out.z*nn.getZ(29)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
 return pezzo(g,pelo,0,0,0,CI.t,.013)}
{const t=pezzo(viso(1,36,28),toon(PELLE,{piatto:1}),0,0,0,testa,.012);t.receiveShadow=false;
 const f=new T.Mesh(viso(1.008,36,26,PI/2-1,2,.85,1.5),vesti(new T.MeshToonMaterial({map:vAp,transparent:true,gradientMap:grad}),'','',{piatto:1}));testa.add(f);testa.volto=f;
 for(const s of[-1,1]){const o=pezzo(sfera(.055,12,10),toon(PELLE,{piatto:1}),s*RT*.99,-.05,-.01,testa,.01);o.scale.set(.5,1.1,.8)}
 const nu=pezzo(new T.SphereGeometry(RT*1.07,30,20,PI*.98,PI*1.04,0,PI*.66),toon(CAPELLI,{side:T.DoubleSide}),0,.0,-.012,testa,0);nu.castShadow=false;
 pezzo(new T.SphereGeometry(RT*1.09,30,12,0,PI*2,0,PI*.3),CAPELLI,0,0,0,testa,0);
 /* frangia */
 [[-.86,1.5,.085],[-.6,1.36,.09],[-.34,1.45,.085],[-.1,1.3,.08],[.13,1.42,.082],[.38,1.32,.09],[.64,1.44,.088],[.88,1.52,.08]].forEach(([a,f,w],i)=>ciocca(a,.35,f,w,1.1,.07,(i%2?-.12:.14)));
 /* ciocche ai lati del viso e caschetto dietro, con le punte in fuori */
 for(const s of[-1,1]){ciocca(s*1.1,.4,2.62,.085,1.09,.02,-s*.16);ciocca(s*1.36,.4,2.35,.1,1.12,.12,s*.05);ciocca(s*1.7,.4,2.5,.12,1.12,.2,s*.1)}
 for(let i=0;i<8;i++)ciocca(PI*.66+i/7*PI*.68,.4,2.42+(i%2)*.22,.125,1.12,.2+(i%3)*.07,(i-3.5)*.03);
 /* cappello da esploratrice, tesa morbida */
 const c=gruppo(0,.19,-.05,testa);c.rotation.x=-.27;pezzo(tornio(dolce([[.001,.265],[.12,.255],[.22,.2],[.275,.1],[.3,.02],[.36,-.012],[.45,-.045],[.505,-.035],[.5,-.015],[.44,-.02],[.33,.03]]),40),toon('#c99562',{side:T.DoubleSide}),0,0,0,c,.014);
 pezzo(new T.TorusGeometry(.291,.026,8,36).rotateX(PI/2),'#8a4a44',0,.055,0,c,.008);
 const p=pezzo(tornio(dolce([[.001,.36],[.035,.26],[.05,.14],[.02,.02],[.001,0]]),10),'#a8ddd0',-.27,.06,-.04,c,.01);p.scale.z=.3;p.rotation.set(-.6,0,.45);
 pezzo(sfera(.045,14,12),luceM('#fff3bd'),0,.1,.292,c,.01);pezzo(new T.TorusGeometry(.05,.013,8,20),'#c79a55',0,.1,.295,c,.006);
 for(const s of[-1,1]){const l=pezzo(new T.CylinderGeometry(.008,.008,.34,6),CUOIO,s*.27,-.12,.02,c,0);l.rotation.z=s*-.1}}
pezzo(new T.CylinderGeometry(.06,.07,.14,14),toon(PELLE),0,.43,0,busto,.008);
/* veste, bordo ricamato, tasche */
pezzo(tornio(dolce([[.001,.4],[.08,.4],[.135,.34],[.145,.2],[.14,.08],[.175,-.02],[.215,-.1],[.205,-.115],[.001,-.09]]),34),TUNICA,0,0,0,busto,.012);
pezzo(new T.TorusGeometry(.211,.013,6,36).rotateX(PI/2),CREMA,0,-.1,0,busto,.004);pezzo(new T.TorusGeometry(.196,.006,6,36).rotateX(PI/2),MANT,0,-.062,0,busto,0);
pezzo(new T.TorusGeometry(.15,.026,8,30).rotateX(PI/2),CUOIO,0,.085,0,busto,.007);pezzo(new T.TorusGeometry(.03,.009,6,16),'#e6c06c',0,.085,.176,busto,.005);
for(const s of[-1,1]){const k=pezzo(new T.BoxGeometry(.09,.1,.05),'#a87a58',s*.145,.02,.105,busto,.008);k.rotation.y=s*.75;const q=pezzo(new T.BoxGeometry(.094,.04,.056),CUOIO,s*.146,.055,.106,busto,.006);q.rotation.y=s*.75}
/* mantellina con bordo, sciarpa, bussola */
pezzo(tornio(dolce([[.075,.45],[.13,.425],[.2,.33],[.25,.2],[.262,.155],[.25,.152],[.17,.33],[.08,.41]]),34),toon(MANT,{side:T.DoubleSide}),0,0,0,busto,.012);
pezzo(new T.TorusGeometry(.258,.011,6,36).rotateX(PI/2),CREMA,0,.163,0,busto,.004);
{const a=pezzo(new T.TorusGeometry(.105,.045,12,28).rotateX(PI/2),'#cf6552',0,.435,.008,busto,.01);a.scale.y=1.15;pezzo(new T.CylinderGeometry(.036,.036,.018,18).rotateX(PI/2),'#fff0bd',0,.3,.23,busto,.007).rotation.x=-.45}
const sciarpa=[0,1].map(i=>{const m=pezzo(new T.BoxGeometry(.075,.4,.018,1,4,1).translate(0,-.19,0),'#cf6552',-.08+i*.08,.44,-.1,busto,.009);m.rotation.x=.5;return m});
{/* zaino */const z=gruppo(0,.2,-.235,busto);const q=pezzo(sfera(.19,24,18),'#a17354',0,.0,0,z,.012);q.scale.set(1,1.18,.72);const f=pezzo(new T.SphereGeometry(.2,24,12,0,PI*2,0,PI*.44),'#b98a64',0,.025,0,z,.011);f.scale.set(1,1.14,.76);
 const ro=pezzo(new T.CylinderGeometry(.075,.075,.44,18).rotateZ(PI/2),CREMA,0,.265,0,z,.011);for(const k of[-.13,.13])pezzo(new T.TorusGeometry(.078,.012,6,18).rotateY(PI/2),CUOIO,k,.265,0,z,.003);
 for(const k of[-1,1]){const t=pezzo(sfera(.075,14,12),CUOIO,k*.18,-.08,.01,z,.009);t.scale.set(.8,1.1,1)}pezzo(new T.TorusGeometry(.075,.02,8,20),'#d8bf92',.0,-.05,-.15,z,.007);
 const a=pezzo(new T.CylinderGeometry(.018,.02,.72,10),'#c9a273',.22,.1,-.05,z,.008);a.rotation.z=-.25;const pi=pezzo(new T.TorusGeometry(.15,.02,6,18,1.9),'#a9b8c0',.285,.31,-.05,z,.007);pi.rotation.z=.4;
 const ma=pezzo(new T.CylinderGeometry(.034,.034,.3,12),'#fbf1da',-.2,.17,-.03,z,.008);ma.rotation.z=.28}
/* gomiti e ginocchia: la corsa ha peso */
const arto=(x,y,su,r1,r2,l,c)=>{const g=gruppo(x,y,0,su);pezzo(capsula(r1,r2,l),c,0,0,0,g,.01);return g};
const bra=[-1,1].map(s=>{const g=arto(s*.135,.345,busto,.055,.05,.14,'#6d5a4c'),f=g.piega=arto(0,-.15,g,.05,.05,.09,'#6d5a4c');g.rotation.z=s*.2;
 pezzo(tornio(dolce([[.001,-.17],[.062,-.165],[.075,-.12],[.066,-.04],[.055,-.035]]),18),CUOIO,0,0,0,f,.009);pezzo(new T.TorusGeometry(.07,.012,8,20).rotateX(PI/2),'#a9524a',0,-.075,0,f,.005);
 const ma=pezzo(sfera(.068,16,14),CUOIO,0,-.205,.006,f,.01);ma.scale.set(.88,1,1.05);for(const k of[-1,0,1]){const d=pezzo(sfera(.026,10,8),CUOIO,k*.033,-.25,.028,f,.006);d.scale.set(.9,1.5,1.1)}const po=pezzo(sfera(.026,10,8),CUOIO,-s*.06,-.205,.035,f,.006);po.scale.y=1.4;return g});
const gam=[-1,1].map(s=>{const g=gruppo(s*.088,.55,0,mir),PA='#83745f';pezzo(tornio(dolce([[.001,.04],[.075,.03],[.108,-.08],[.112,-.17],[.075,-.235],[.001,-.24]].reverse()),22),PA,0,0,0,g,.011);pezzo(new T.TorusGeometry(.076,.018,8,22).rotateX(PI/2),CUOIO,0,-.225,0,g,.007);
 const t=pezzo(new T.BoxGeometry(.075,.08,.02),'#5d6b63',s*.03,-.1,.104,g,.006);t.rotation.z=s*.15;
 const f=g.piega=gruppo(0,-.24,0,g);pezzo(capsula(.05,.045,.1),'#a9a08e',0,0,0,f,.008);
 pezzo(tornio(dolce([[.001,-.25],[.085,-.25],[.088,-.18],[.082,-.1],[.1,-.055],[.092,-.045],[.001,-.06]]),24),'#4c3a36',0,0,0,f,.011);pezzo(new T.TorusGeometry(.094,.021,8,24).rotateX(PI/2),CREMA,0,-.055,0,f,.007);
 const b=pezzo(sfera(.1,20,14),'#4c3a36',0,-.235,.05,f,.012);b.scale.set(.95,.72,1.45);const su=pezzo(sfera(.102,20,10),'#2f2829',0,-.283,.05,f,.009);su.scale.set(1,.3,1.5);
 for(const [y,z] of[[-.13,0],[-.195,.03]]){const c=pezzo(new T.TorusGeometry(.089,.014,8,24).rotateX(PI/2),y<-.15?'#a9524a':'#8d7358',0,y,z*.5,f,.006);c.rotation.x=z*6}pezzo(new T.BoxGeometry(.04,.032,.02),'#c9b98a',0,-.13,.09,f,.006);return g});
/* borracce, corda e cinghie: attrezzatura vissuta */
{const co=pezzo(new T.TorusGeometry(.062,.02,8,22),'#b3a27c',.195,-.03,.03,busto,.006);co.rotation.y=PI/2-.3;const bo=pezzo(sfera(.06,16,12),'#66785f',-.2,-.035,.01,busto,.009);bo.scale.set(.6,1.15,1);pezzo(new T.CylinderGeometry(.018,.018,.04,10),'#c9b98a',-.2,.045,.01,busto,.006);
 for(const s of[-1,1]){const c=pezzo(new T.TorusGeometry(.17,.016,6,20,2.1),CUOIO,s*.12,.3,.02,busto,.006);c.rotation.set(0,PI/2,0);c.rotation.z=-.4}}

/* ---------- Bricco ---------- */
const BR=gruppo(0,0,0), br=gruppo(0,0,0,BR);BR.scale.setScalar(.74);
{const C=toon('#a35c3e',{lucido:1}),O=toon('#b99a5a',{lucido:1}),PT=toon('#4f8078',{lucido:1});for(let i=0;i<10;i++){const a=(i+.5)/10*PI*2;if(abs(sin(a/2))>.35)pezzo(sfera(.02,8,6),O,sin(a)*.375,.66,cos(a)*.375*.93,br,.005)}
 pezzo(new T.TorusGeometry(.362,.022,8,40).rotateX(PI/2),PT,0,.38,0,br,.007);
 {const p=[],id=[];for(let i=0;i<=18;i++)for(let j=0;j<=5;j++){const a=PI*.5+i/18*PI,v=j/5,q=lerp(.24,.5,v),y=lerp(.8,.2,v)-(j==5?(i%2)*.07+h2(i,2)*.05:0);p.push(sin(a)*q,y,cos(a)*q-.02)}for(let i=0;i<18;i++)for(let j=0;j<5;j++){const k=i*6+j;id.push(k,k+1,k+6,k+6,k+1,k+7)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);g.computeVertexNormals();pezzo(g,toon('#2f5560',{side:T.DoubleSide}),0,0,0,br,0)}
 pezzo(tornio(dolce([[.001,0],[.2,.01],[.32,.12],[.37,.3],[.33,.48],[.2,.6],[.001,.62]]),36),C,0,.2,0,br,.013);
 pezzo(new T.TorusGeometry(.215,.03,8,24).rotateX(PI/2),O,0,.79,0,br,.008);const co=pezzo(tornio([[.001,.16],[.1,.14],[.21,.03],[.21,0],[.001,0]],22),C,0,.8,0,br,.012);
 pezzo(muschio,'#7cb05e',-.05,.94,0,br,.012).scale.set(.15,.07,.13);pezzo(new T.CylinderGeometry(.012,.016,.16,6),'#5fa650',-.04,1.05,0,br,.007);for(const s of[-1,1]){const f=pezzo(sfera(.07,10,8),'#a5e06a',-.04+s*.075,1.14,0,br,.009);f.scale.set(1.1,.35,.6);f.rotation.z=s*.5}
 pezzo(new T.TorusGeometry(.215,.035,10,28),O,0,.52,.355,br,.009).rotation.x=-.05;
 const ve=new T.Mesh(new T.CircleGeometry(.21,28),luceM('#5a2436'));ve.position.set(0,.52,.378);br.add(ve);
 const oc=new T.Mesh(new T.PlaneGeometry(.42,.42),new T.MeshBasicMaterial({transparent:true,map:tela(256,256,x=>{const g=x.createRadialGradient(128,190,8,128,150,125);g.addColorStop(0,'#ffb03a');g.addColorStop(.6,'#e8542f90');g.addColorStop(1,'#e8542f00');x.fillStyle=g;x.beginPath();x.arc(128,128,122,0,7);x.fill();x.fillStyle='#fff6cf';for(const s of[-1,1]){x.beginPath();x.ellipse(128+s*42,116,17,27,0,0,7);x.fill()}x.strokeStyle='#fff6cf';x.lineWidth=9;x.lineCap='round';x.beginPath();x.arc(128,146,20,.4,PI-.4);x.stroke()})}));oc.position.set(0,.52,.388);br.add(oc);br.occhi=oc;
 const be=pezzo(capsula(.05,.075,.17),O,-.4,.63,0,br,.009);be.rotation.z=PI*.78;
 const ma=pezzo(new T.TorusGeometry(.14,.028,8,18,PI),O,.36,.5,0,br,.009);ma.rotation.z=-PI/2}
const bg=[-1,1].map(s=>{const g=gruppo(s*.15,.24,0,br);pezzo(new T.CylinderGeometry(.045,.045,.16,8).translate(0,-.08,0),'#5a4038',0,0,0,g,.008);const p=pezzo(sfera(.09,12,8),'#5a4038',0,-.18,.03,g,.01);p.scale.set(1,.6,1.4);return g});
const fumo=[0,1,2].map(()=>{const m=pezzo(sfera(.07,10,8),luceM('#ffffff',{transparent:true,opacity:.45,depthWrite:false}),0,0,0,S,0);m.castShadow=false;return m});
const punto=new T.PointLight('#ffb45c',.5,7,1.6);S.add(punto);

/* ---------- Creature in volo ---------- */
const mante=[];for(let i=0;i<5;i++){const g=gruppo();const c=i%2?'#f4f0ff':'#ffd9c9';const co=pezzo(sfera(1,16,10),c,0,0,0,g,.05);co.scale.set(.75,.4,1.9);
 const ali=[-1,1].map(s=>{const sh=new T.BufferGeometry();const p=[],id=[];for(let a=0;a<=8;a++)for(let b=0;b<=5;b++){const u=a/8,v=b/5;p.push(s*u*4.6,.25*sin(u*PI)*sin(v*PI),lerp(1.5,-1.4,v)*(1-u*.82)-u*u*2.1)}for(let a=0;a<8;a++)for(let b=0;b<5;b++){const k=a*6+b;s>0?id.push(k,k+1,k+6,k+6,k+1,k+7):id.push(k,k+6,k+1,k+1,k+6,k+7)}sh.setAttribute('position',new T.Float32BufferAttribute(p,3));sh.setIndex(id);sh.computeVertexNormals();return pezzo(sh,toon(i%2?'#9fb6ff':'#ff9f9f',{side:T.DoubleSide}),0,0,0,g,0)});
 const cd=pezzo(new T.ConeGeometry(.16,4.5,8).rotateX(-PI/2),c,0,0,-3.6,g,0);g.traverse(o=>{o.castShadow=false});g.scale.setScalar(i?tra(.8,1.5):1.7);mante.push({g,ali,a:i*1.3,r:tra(26,60),y:i?tra(-14,14):3,v:tra(.06,.1)})}

/* il Guardiano: bestia enorme sospesa sul vuoto, gola aperta e collare di piume */
const colosso=gruppo(-15,15,-70);
{const pel=toon('#8d8f9c',{p:2}),pan=toon('#c98f9a',{p:2}),pi=toon('#d5d6cf',{p:1}),G=colosso;
 const corpo=sbozza(tornio(dolce([[.001,-22],[2,-18],[5,-10],[8,-2],[9,4],[7.6,8.5],[5.4,11]]),44),.09,.3);corpo.rotateX(PI/2);
 const n=corpo.attributes.position,cc=[];for(let i=0;i<n.count;i++){const v=clamp(.5-(n.getY(i)+2.2)/5+rumore(n.getX(i)*.5,n.getZ(i)*.5)*.25);col.set('#6f7f92').lerp(col2.set('#d59aa2'),v);if(v>.6&&abs(floor(n.getZ(i)*.9))%2)col.multiplyScalar(.9);cc.push(col.r,col.g,col.b)}
 corpo.setAttribute('color',new T.Float32BufferAttribute(cc,3));const M=vesti(new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide}),'','',{p:1});G.add(new T.Mesh(corpo,M));
 const bocca=new T.Mesh(new T.SphereGeometry(5.1,30,16,0,PI*2,0,PI/2).rotateX(-PI/2),toon('#a63f4c',{side:T.DoubleSide,p:1}));bocca.position.z=10.6;bocca.scale.set(1,.86,1.2);G.add(bocca);
 const lab=new T.Mesh(new T.TorusGeometry(5.2,.75,12,44),pan);lab.position.z=10.9;lab.scale.y=.9;G.add(lab);
 const li=new T.Mesh(sfera(2.1,20,14),toon('#dd7f88',{p:1}));li.position.set(0,-2.9,9.4);li.scale.set(1,.42,1.7);li.rotation.x=.25;G.add(li);
 const dg=new T.ConeGeometry(.3,1.5,8);for(let i=0;i<30;i++){const a=i/30*PI*2,d=new T.Mesh(dg,pi);d.position.set(cos(a)*4.7,sin(a)*4.2,11.1);d.rotation.set(0,0,a+PI/2);d.scale.setScalar(.75+(i%3)*.22);G.add(d)}
 /* piume del collare: due giri */
 const pg0=new T.SphereGeometry(1,10,7);pg0.scale(.42,1.7,.12);pg0.translate(0,1.5,0);
 const pm=new T.InstancedMesh(pg0,toon('#ffffff',{p:1}),150);for(let i=0;i<150;i++){const gi=i%3,a=(floor(i/3)+gi*.33)/50*PI*2;D.position.set(cos(a)*(6.1+gi*1.3),sin(a)*(5.6+gi*1.25),10.6-gi*1.7);D.rotation.set(0,0,a-PI/2+tra(-.16,.16));D.rotateX(-.42-gi*.1);D.scale.setScalar(tra(1.1,1.6));D.updateMatrix();pm.setMatrixAt(i,D.matrix);pm.setColorAt(i,col.set(['#dfe2dc','#b9c6cc','#e6c4c4'][gi]))}G.add(pm);
 for(const s of[-1,1])for(const [x,y,z,q] of[[4.3,5.4,11.3,.95],[5.9,3.2,11,.6]]){const o=new T.Mesh(sfera(q,16,12),luceM('#ffd977'));o.position.set(s*x,y,z);G.add(o);const u=new T.Mesh(sfera(q*.55,12,10),luceM('#2b1f33'));u.position.set(s*(x+.15),y,z+q*.68);G.add(u)}
 G.ali=[-1,1].map(s=>{const sh=new T.BufferGeometry(),p=[],id=[];for(let a=0;a<=16;a++)for(let b=0;b<=6;b++){const u=a/16,v=b/6,fr=b==6?(a%2)*2.4:0;p.push(s*u*26,3.5*sin(u*PI)+u*4,lerp(4,-9,v)*(1-u*.6)-u*u*9-fr)}for(let a=0;a<16;a++)for(let b=0;b<6;b++){const k=a*7+b;id.push(k,k+1,k+7,k+7,k+1,k+8)}sh.setAttribute('position',new T.Float32BufferAttribute(p,3));sh.setIndex(id);sh.computeVertexNormals();const m=new T.Mesh(sh,toon('#8796a8',{side:T.DoubleSide,p:1}));m.position.set(s*6.5,3,0);G.add(m);return m})}

