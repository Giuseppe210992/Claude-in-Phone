/* Persone: corpi, volti e vestiti da MakeHuman (CC0), preparati con strumenti/crea.py.
   Le ossa a riposo non hanno rotazione: braccia e gambe pendono lungo y, quindi si animano come semplici cerniere. */
const UMANI={},CORPO=new T.Sphere(V(0,.85,0),1.5);
const RESA={pelle:{vero:1,pelle:1,luce:9,forza:.07},occhi:{vero:1,luce:60,forza:.7},capelli:{vero:1,luce:14,forza:.13},scarpe:{vero:1,luce:18,forza:.14},denti:{vero:1},gola:{vero:1,forza:0},sopr:{vero:1,forza:0},ciglia:{vero:1,forza:0}};
async function scaricaUmano(nome){if(UMANI[nome])return;const r=await fetch(`umani/${nome}.bin`);if(!r.ok)throw r.status;const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
 m.pezzi=await Promise.all(m.parti.map(async p=>{const g=new T.BufferGeometry(),v=p.v,q=new Int16Array(b,o+p.p,v*3),pos=new Float32Array(v*3);for(let i=0;i<v*3;i++)pos[i]=q[i]/32767*p.r+p.c[i%3];
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o+p.nn,v*4),4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(b,o+p.uv,v*2),2,true));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o+p.bi,v*4),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o+p.bw,v*4),4,true));g.boundingSphere=CORPO;g.setIndex(new T.BufferAttribute(new Uint16Array(b,o+p.i,p.t),1));
  if(p.mn){const ix=new Uint16Array(b,o+p.mi,p.mn),d=new Int16Array(b,o+p.m,p.mn*3*p.mk.length);g.morphTargetsRelative=true;g.morphAttributes.position=p.mk.map((_,k)=>{const a=new Float32Array(v*3);for(let i=0;i<p.mn;i++)for(let c=0;c<3;c++)a[ix[i]*3+c]=d[(k*p.mn+i)*3+c]/32767*p.mr;return new T.BufferAttribute(a,3)})}
  const im=await createImageBitmap(new Blob([new Uint8Array(b,o+p.img[0],p.img[1])],{type:'image/webp'})),cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;cv.getContext('2d').drawImage(im,0,0);const tx=new T.CanvasTexture(cv);tx.anisotropy=4;
  const fine=p.n=='ciglia'||p.n=='sopr',mat=vesti(new T.MeshToonMaterial({map:tx,gradientMap:grad,skinning:true,morphTargets:!!p.mn,side:/pelle|occhi/.test(p.n)?T.FrontSide:T.DoubleSide,transparent:fine,depthWrite:!fine,alphaTest:fine?.05:p.alfa?.42:0}),'','',RESA[p.n]||{vero:1,luce:8,forza:.05});
  return{g,mat,n:p.n,mk:p.mn?p.mk:null}}));UMANI[nome]=m}
/* padre: gruppo dentro cui sta la persona, con i piedi a zero */
const GER={busto:'bacino',petto:'busto',testa:'petto'};for(const l of'RL')Object.assign(GER,{['braccio'+l]:'petto',['avambraccio'+l]:'braccio'+l,['mano'+l]:'avambraccio'+l,['dita'+l]:'mano'+l,['coscia'+l]:'bacino',['stinco'+l]:'coscia'+l,['piede'+l]:'stinco'+l});
function umano(nome,padre){const m=UMANI[nome],os={},nomi=Object.keys(m.ossa),facce=[];nomi.forEach(k=>{const b=os[k]=new T.Bone(),p=m.ossa[k],q=GER[k]?m.ossa[GER[k]]:[0,0,0];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);(GER[k]?os[GER[k]]:padre).add(b);b.y0=b.position.y});
 const sk=new T.Skeleton(nomi.map(k=>os[k]),nomi.map(k=>new T.Matrix4().makeTranslation(-m.ossa[k][0],-m.ossa[k][1],-m.ossa[k][2])));
 for(const p of m.pezzi){const s=new T.SkinnedMesh(p.g,p.mat);s.bind(sk,new T.Matrix4());s.castShadow=!/occhi|ciglia|sopr|denti|gola/.test(p.n);s.receiveShadow=/veste|scarpe/.test(p.n);s.renderOrder=/sopr|ciglia/.test(p.n)?1:0;s.matrixAutoUpdate=false;padre.add(s);if(p.mk)facce.push([s,p.mk,p.n])}
 /* l'espressione arriva morbida: v = valori voluti, k = quanto in fretta */
 const ora={chiudi:0,apri:0,sorridi:0,triste:0,o:0};
 return{os,m,occhi:m.occhi,viso(v,k=1){for(const e in ora)ora[e]+=((v[e]||0)-ora[e])*(e=='chiudi'?min(1,k*1.8):k);for(const[s,q,n]of facce){if(n=='denti')s.visible=ora.apri+ora.o>.04;for(let i=0;i<q.length;i++)s.morphTargetInfluences[i]=ora[q[i]]}}}}
/* bocca mentre si parla: sillabe irregolari tra aperta, tonda e quasi chiusa */
const sillabe=t=>{const a=max(0,sin(t*17)*.6+sin(t*10.3+1)*.5+.12),b=max(0,sin(t*6.1));return{apri:a*(.62-.3*b),o:a*b*.55}};
const palpebre=t=>{const k=t%4.3;return k<.16||(k>2.6&&k<2.72&&t%3<1)?1:0};
/* Accessori degli altri: a misura del loro scheletro */
function campanella(u){const c=gruppo(-.1,.0,.168,u.os.bacino);pezzo(new T.TorusGeometry(.016,.004,6,16),metallo('#8a6a3c'),0,.032,0,c,0);pezzo(tornio(dolce([[.001,.026],[.013,.024],[.019,.006],[.024,-.014],[.034,-.026],[.03,-.024]]),22),metallo('#d9ad57'),0,0,0,c,0);pezzo(sfera(.008,8,6),metallo('#6e5330'),0,-.026,0,c,0);return c}
/* ---------- Attrezzatura di Mirta, a misura d'uomo ---------- */
const stoffa=(c,o={})=>vesti(new T.MeshToonMaterial({color:c,gradientMap:grad,...o}),'','',{vero:1,p:1,luce:7,forza:.05}),cuoio=c=>vesti(new T.MeshToonMaterial({color:c,gradientMap:grad}),'','',{vero:1,p:1,luce:16,forza:.16}),metallo=c=>vesti(new T.MeshToonMaterial({color:c,gradientMap:grad}),'','',{vero:1,luce:38,forza:.6});
function cappello(t,o,y,r,tesa,col,nastro){/* r = mezza larghezza della testa */const c=gruppo(0,y,o,t);c.rotation.x=-.12;const g=tornio(dolce([[.001,r*1.22],[r*.55,r*1.2],[r*.86,r*1.02],[r*.97,r*.5],[r*1.04,.004],[tesa*.8,-.008],[tesa,.008],[tesa*.985,.013],[tesa*.78,-.001],[r*1.02,.012]]),44);g.scale(1,1,1.17);pezzo(g,stoffa(col,{side:T.DoubleSide}),0,0,0,c,0);
 const n=pezzo(new T.CylinderGeometry(r*1.02,r*1.065,r*.3,40,1,true),cuoio(nastro),0,r*.17,0,c,0);n.scale.z=1.17;return c}
function attrezzaMirta(u){const B=u.os.petto,b0=u.m.ossa.petto,q=(y,z)=>[y-b0[1],z-b0[2]];
 const te=u.m.ossa.testa,ho=u.occhi[1]-te[1],c=cappello(u.os.testa,-.012,ho+.058,.106,.178,'#a98459','#6e3b32');
 pezzo(sfera(.02,16,12),luceM('#fff3bd'),0,.036,.136,c,0);const an=pezzo(new T.TorusGeometry(.023,.005,8,22),metallo('#b98f4e'),0,.036,.137,c,0);an.castShadow=false;
 const pi=pezzo(tornio(dolce([[.001,.17],[.014,.12],[.02,.06],[.008,.01],[.001,0]]),10),stoffa('#8fc4b8'),-.112,.03,-.03,c,0);pi.scale.z=.25;pi.rotation.set(-.5,0,.5);
 const col=te[1]-b0[1]-.055;/* sciarpa avvolta e due code dietro */
 for(const [y,r,s,k] of[[.012,.07,.024,0],[-.012,.081,.028,.1]]){const s1=pezzo(sbozza(new T.TorusGeometry(r,s,12,40).rotateX(PI/2),.006,30),stoffa('#a8483c'),0,col+y,.008,B,0);s1.scale.z=1.08;s1.rotation.x=.14+k}
 const code=[-1,1].map(i=>{const m=pezzo(new T.BoxGeometry(.06,.34,.012,2,8,1).translate(0,-.165,0),stoffa('#a8483c'),i*.03,col-.01,-.075,B,0);m.rotation.x=.4;return m});
 /* zaino di tela con tasca, arrotolato e cinghie */
 const[zy,zz]=q(1.1,-.165),z=gruppo(0,zy,zz,B);const sac=pezzo(sbozza(new T.BoxGeometry(.27,.33,.15,10,12,8),.012,9),stoffa('#7d6446'),0,0,0,z,0);{const p=sac.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/.135,y=p.getY(i)/.165,w=p.getZ(i)/.075,l=Math.pow(Math.pow(abs(x),5)+Math.pow(abs(y),5)+Math.pow(abs(w),4),-.2);p.setXYZ(i,x*l*.135,y*l*.165,w*l*.082)}sac.geometry.computeVertexNormals()}
 const lem=pezzo(new T.SphereGeometry(.15,26,12,0,PI*2,0,PI*.5),cuoio('#5e4230'),0,.05,-.006,z,0);lem.scale.set(.96,.86,.63);const ta=pezzo(sbozza(sfera(.075,16,12),.03,6),stoffa('#8d7350'),0,-.075,-.075,z,0);ta.scale.set(1.2,.85,.5);
 const ro=pezzo(new T.CylinderGeometry(.052,.052,.33,20).rotateZ(PI/2),stoffa('#b8a988'),0,.2,0,z,0);for(const k of[-.1,.1])pezzo(new T.TorusGeometry(.054,.007,6,20).rotateY(PI/2),cuoio('#4c3527'),k,.2,0,z,0);
 for(const s of[-1,1]){const p=new T.CatmullRomCurve3([V(s*.085,.13,.07),V(s*.095,.222,.13),V(s*.096,.2,.235),V(s*.108,.04,.268),V(s*.138,-.1,.2),V(s*.12,-.15,.06)]);const g=new T.TubeGeometry(p,24,.0105,6);pezzo(g,cuoio('#5a3f2e'),0,0,0,z,0);pezzo(new T.BoxGeometry(.03,.022,.012),metallo('#b98f4e'),s*.104,.1,.268,z,0)}
 const man=pezzo(new T.CylinderGeometry(.011,.013,.62,10),cuoio('#a07f58'),.165,.02,-.02,z,0);man.rotation.z=-.16;const pu=pezzo(new T.TorusGeometry(.13,.013,8,20,1.8),metallo('#9fb0b8'),.21,.19,-.02,z,0);pu.rotation.z=.68;u.portato=gruppo(0,0,0,z);u.portato.add(man,pu);z.y0=z.position.y;z.portato=u.portato;u.zaino=z;
 /* lanterna e corda in cintura */
 const lan=gruppo(.165,0,.068,u.os.bacino);lan.position.y=.86-u.m.ossa.bacino[1];pezzo(new T.CylinderGeometry(.03,.034,.07,12),luceM('#ffd98a'),0,0,0,lan,0);for(const y of[-.04,.04])pezzo(new T.CylinderGeometry(.038,.04,.014,14),metallo('#8a6a3c'),0,y,0,lan,0);pezzo(new T.TorusGeometry(.024,.004,6,16),metallo('#8a6a3c'),0,.066,0,lan,0);
 const co=gruppo(-.17,.88-u.m.ossa.bacino[1],0,u.os.bacino);for(let i=0;i<3;i++){const g=pezzo(new T.TorusGeometry(.055+i*.004,.009,8,26),stoffa('#b9a67c'),-.008+i*.008,0,0,co,0);g.rotation.y=PI/2+.1*i}
 u.lan=lan;return{code}}
/* ---------- Gli altri: figura(nome, vestizione) ---------- */
function figura(nome,o={}){const g=gruppo(0,0,0),u=umano(nome,g),os=u.os,t0=rnd()*9;o.veste&&o.veste(u);
 let v=0,at=0;misuraPiedi(u);const po=nuovaPosa(),pq=nuovaPosa(),n0=floor(rnd()*3)+1,ritmo=tra(.85,1);
 return{g,u,alt:u.occhi[1],yaw:0,metti(x,z,r){g.position.set(x,quota(x,z),z);g.rotation.y=r;this.x=x;this.z=z;this.yaw=r;ostacoli.push([x,z,.35]);return this},
  tick(t,parla){t+=t0;v=lerp(v,parla?1:0,.08);const tt=t*ritmo;leggiPosa(n0%2?'attesa':'attesa2',tt*11.1,po);if(v>.01)mescolaPose(po,leggiPosa('parla'+(1+(n0+floor(tt/9))%3),tt*16.7,pq),v*(1-.9*max(0,1-min(tt%9,9-tt%9)/.6)));vestiPosa(os,po,1);gambe(os,null,null,po,1);const qa=os.petto.quaternion;
   /* segue con gli occhi chi arriva */const a=atan2(sin(atan2(P.x-this.x,P.z-this.z)-this.yaw),cos(atan2(P.x-this.x,P.z-this.z)-this.yaw)),vede=!(o.serena&&!this.sveglia)&&hypot(P.x-this.x,P.z-this.z)<7&&abs(a)<1.6;at=lerp(at,vede?clamp(a,-.95,.95):0,.05);qa.multiply(_q1.setFromEuler(_eu.set(0,at*.25,0)));
   os.testa.quaternion.multiply(_q1.setFromEuler(_eu.set(v*sin(t*3.1)*.03,at*.65,v*sin(t*1.3)*.03)));for(const k of'RL')pugno(os,k,.3);
   const dorme=o.serena&&!this.sveglia;u.viso({...(parla?sillabe(t):{}),chiudi:dorme?1:palpebre(t),sorridi:o.sorriso??.22,triste:o.triste??.25},.35)}}}
