/* Personaggi e creature */
const dolce=p=>new T.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0))).getPoints(28).map(q=>[max(.001,q.x),q.y]);
/* ---------- Mirta ---------- */
const CREMA='#d9cdb4',CUOIO='#5f4438';
const E=gruppo(0,0,0),mir=gruppo(0,0,0,E),uM=umano('mirta',mir),testa=uM.os.testa,busto=uM.os.busto,bacino=uM.os.bacino;
/* 0 = braccio destro (x negativa), 1 = sinistro; stessa cosa per le gambe */
const bra=[uM.os.braccioR,uM.os.braccioL],gam=[uM.os.cosciaR,uM.os.cosciaL];bra[0].piega=uM.os.avambraccioR;bra[1].piega=uM.os.avambraccioL;gam[0].piega=uM.os.stincoR;gam[1].piega=uM.os.stincoL;
const sciarpa=attrezzaMirta(uM).code;
linee=true;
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

