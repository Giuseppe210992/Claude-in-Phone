/* I sei strati: terreno, vegetazione, rovine e abitanti */
const LV=new T.Group();S.add(LV);
let liv,ostacoli=[],isole=[],semi=[],animati=[],ombrelli=[];
const sentiero=(x,z)=>abs(x-(sin(z*.16)*3.2-1))+rumore(x*.8,z*.8)*.5;
const orlo=a=>{const z=sin(a);return liv.raggio+rumore(cos(a)*2.2+liv.seme,z*2.2)*liv.bordo+(z>0?z*13:0)};
const suolo=(x,z)=>{const d=hypot(x,z);return (rumore(x*.09+liv.seme-5,z*.09)*.9+rumore(x*.25+8,z*.25)*.18+liscio(8,24,z)*2.2+liscio(9,20,x)*1.6*liscio(-22,-6,z)-liscio(6,24,-z)*1.7)*liv.onde-(d>orlo(atan2(z,x))-1.5?.5:0)};
const inTerra=(x,z,m=1.6)=>hypot(x,z)<orlo(atan2(z,x))-m&&hypot(x,z-CZ)<RG-6;
const libero=(x,z,m=0)=>ostacoli.every(o=>hypot(x-o[0],z-o[1])>o[2]+m);
/* altezza su cui si poggia: terreno oppure lastre sospese (contano solo se le si raggiunge da sopra) */
const quota=(x,z,y=99)=>{let q=inTerra(x,z,-.1)?suolo(x,z):-999;for(const i of isole)if(hypot(x-i.x,z-i.z)<i.r&&y>i.y-.55&&i.y>q)q=i.y;return q};
const sasso=sbozza(new T.SphereGeometry(1,18,12),.55,1.7);

/* ---------- Terreno e piante ---------- */
function terreno(){
{const A=110,B=34,pos=[],cc=[],idx=[];
 for(let j=0;j<=B+9;j++)for(let i=0;i<=A;i++){const a=i/A*PI*2,o=orlo(i==A?0:a);let r,y;
  if(j<=B){r=j/B*o;y=suolo(cos(a)*r,sin(a)*r)}else{const k=(j-B)/9;r=o*(1-k*.6)+rumore(cos(a)*4+k*5,sin(a)*4+k*3)*2.2*min(1,k*4)+.5;y=-k*34+rumore(a*5,k*4)*1.4*k}
  const x=cos(a)*r,z=sin(a)*r;pos.push(x,y,z);
  if(j<=B){const s=sentiero(x,z);col.set('#79b84f').lerp(col2.set('#9fd05e'),clamp(rumore(x*.2,z*.2)+.4));if(liv.sentiero!==0&&s<1.5)col.lerp(col2.set(liv.strada),liscio(1.6,.9,s))}
  else col.set(liv.roccia[(j-B)%3]);
  cc.push(col.r,col.g,col.b)}
 for(let j=0;j<B+9;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,vesti(new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide}),'','float vd=smoothstep(1.,1.2,diffuseColor.g/max(.01,diffuseColor.r));if(vN.y>-3.)diffuseColor.rgb=mix(diffuseColor.rgb,mix(uEa,uEb,.55),vd);',{p:1,macchie:1}));m.receiveShadow=true;LV.add(m)}
}
function prato(){
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.035,0,0,.035,0,0,-.024,.24,.03,.024,.24,.03,0,.5,.12,.1,0,.1,.165,0,.08,.13,.2,.09,.175,.2,.08,.2,.4,.02],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:30},(_,i)=>i%3==1?1:0),3));g.setIndex([0,1,2,2,1,3,2,3,4,5,6,7,7,6,8,7,8,9]);
 const v=`vH=transformed.y*2.;vec3 b0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float w0=sin(uT*1.7+b0.x*.35+b0.z*.28)+.5*sin(uT*3.1+b0.x*.9);
 vec2 dd=b0.xz-uEroe.xz;float vic=smoothstep(1.1,.1,length(dd));transformed.y*=1.-vic*.55;transformed.z+=vH*vH*.09*w0;`;
 const m=vesti(new T.MeshLambertMaterial({color:'#fff',side:T.DoubleSide}),v,'diffuseColor.rgb=mix(uEa,uEb,.3+.85*vH)*(1.+uLuce*.25*vH);',{macchie:1});
 const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);s.vertexShader='varying float vH;\n'+s.vertexShader;s.fragmentShader='varying float vH;\n'+s.fragmentShader.toString()};
 const e=molti(g,m,liv.erba,(i,o)=>{const a=rnd()*PI*2,r=Math.sqrt(rnd())*36,x=cos(a)*r,z=sin(a)*r;if(!inTerra(x,z,.5)||(liv.sentiero!==0&&sentiero(x,z)<1.35)||rumore(x*.35+3,z*.35)<-.5)return false;o.position.set(x,suolo(x,z)-.02,z);o.rotation.y=tra(-1.2,1.2);const s=tra(.5,1.05);o.scale.set(s*1.1,s*tra(.6,1.05),s)});e.receiveShadow=true}
{const pet=new T.SphereGeometry(.04,7,5);pet.scale(1,.45,1);pet.translate(0,.4,0);const p2=[];const g=new T.BufferGeometry();const base=pet.toNonIndexed(),bp=base.attributes.position,bn=base.attributes.normal,pp=[],nn=[];
 for(let k=0;k<5;k++){const a=k/5*PI*2;for(let i=0;i<bp.count;i++){pp.push(bp.getX(i)+cos(a)*.052,bp.getY(i),bp.getZ(i)+sin(a)*.052);nn.push(bn.getX(i),bn.getY(i),bn.getZ(i))}}
 g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));
 const pos=[];for(let i=0;i<liv.fiori;i++){const c=floor(i/15),x=(h2(c,1)-.5)*42+tra(-1.2,1.2),z=(h2(c,2)-.5)*42+tra(-1.5,1.5);if(inTerra(x,z,1)&&sentiero(x,z)>1.3)pos.push([x,suolo(x,z),z,tra(.8,1.35),c%3])}
 molti(g,vesti(new T.MeshToonMaterial({color:'#fff',gradientMap:grad}),'','diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,1.,.95),uLuce*.6)*(1.+uLuce*.9);'),pos.length,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1],p[2]);o.scale.setScalar(p[3]);o.rotation.set(tra(-.2,.2),rnd()*6,tra(-.2,.2));return['#ffffff','#ffb7c9','#ffe27a'][p[4]]});
 const cuore=new T.SphereGeometry(.03,6,5);cuore.translate(0,.415,0);molti(cuore,luceM('#ffb84a'),pos.length,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1],p[2]);o.scale.setScalar(p[3])})}
{const pos=[],nor=[],idx=[];for(let k=0;k<9;k++){const a=k/9*PI*2+h2(k,1)*.5,L=.5+h2(k,2)*.35,o=pos.length/3;for(let i=0;i<=6;i++){const u=i/6,q=u*L,y=sin(u*2.1)*L*.75,w=.085*sin(PI*min(1,u*.93+.07))+.004;for(const e of[-1,1]){pos.push(cos(a)*q-sin(a)*w*e,y,sin(a)*q+cos(a)*w*e);nor.push(0,1,0)}if(i<6){const b=o+i*2;idx.push(b,b+1,b+2,b+2,b+1,b+3)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);
 const m=vesti(new T.MeshLambertMaterial({color:'#fff',side:T.DoubleSide}),'transformed.y+=sin(uT*1.4+position.x*5.)*.02;','diffuseColor.rgb=mix(uEa*.62,uEa*1.1,smoothstep(0.,.5,vN.y-floor(vN.y)));'.replace('smoothstep(0.,.5,vN.y-floor(vN.y))','diffuseColor.r'),{macchie:1});
 molti(g,m,liv.felci,(i,o)=>{const a=rnd()*6.3,q=tra(6,30),x=cos(a)*q,z=sin(a)*q;if(!inTerra(x,z,.3)||sentiero(x,z)<2.3||rumore(x*.22,z*.22)<-.05||!libero(x,z,.1)||hypot(x-liv.via[0],z-liv.via[1])<3)return false;o.position.set(x,suolo(x,z)-.03,z);o.rotation.y=rnd()*6;const s=tra(.7,1.5);o.scale.set(s,s,s);return['#ffffff','#777777','#bbbbbb'][i%3]},true)}
}
function massi(n){for(let i=0;i<n;i++){const x=tra(-24,24),z=tra(-23,18),s=i<8?tra(.7,1.5):tra(.2,.45);if(!inTerra(x,z,2)||sentiero(x,z)<2||!libero(x,z,1)||hypot(x-liv.via[0],z-liv.via[1])<4||hypot(x,z+5)<(liv.piazza||0))continue;const m=pezzo(sasso,liv.massi[i%3],x,suolo(x,z)+s*.2,z);m.scale.set(s,s*.75,s);m.rotation.y=rnd()*6;if(s>.6)ostacoli.push([x,z,s*.95])}}
function albero(x,z,s,c=['#2f6f48','#478a4c','#6fa650']){const g=gruppo(x,suolo(x,z)-.1,z);g.scale.setScalar(s);const curva=new T.CatmullRomCurve3([V(0,0,0),V(.25,1.2,.1),V(-.15,2.4,0),V(.2,3.7,.1)]);
 const tg=new T.TubeGeometry(curva,12,.3,9),p=tg.attributes.position;for(let i=0;i<p.count;i++){const k=lerp(1.45,.65,clamp(p.getY(i)/3.5)),q=curva.getPoint(clamp(p.getY(i)/3.7));p.setX(i,q.x+(p.getX(i)-q.x)*k);p.setZ(i,q.z+(p.getZ(i)-q.z)*k)}tg.computeVertexNormals();pezzo(tg,'#8a6250',0,0,0,g,.03);
 [[0,4.3,0,1.7,1],[1.4,3.7,.3,1.15,0],[-1.4,3.8,.2,1.25,0],[.2,3.7,1.2,1.1,1],[-.2,3.8,-1.2,1.2,0],[.4,5.3,.1,1.15,2],[-.8,4.9,.4,.95,2]].forEach(([a,b,d,r,k])=>{const m=pezzo(chioma,c[k],a,b,d,g,.03);m.scale.setScalar(r)});ostacoli.push([x,z,.7*s])}
/* radici in alto, chioma in basso, appeso a un masso che galleggia */
function alberoInverso(x,z,s){const g=gruppo(x,suolo(x,z),z);g.scale.setScalar(s);const c=['#a8662c','#d08f38','#e6b456'];const m=pezzo(sasso,'#8d7468',0,8.4,0,g);m.scale.set(2.3,.95,2);
 pezzo(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,8,0),V(.25,6.8,.1),V(-.2,5.6,0),V(.1,4.4,.1)]),12,.3,9),'#6d4638',0,0,0,g);
 for(let i=0;i<7;i++){const a=i/7*6.28;pezzo(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,6.9,0),V(cos(a)*.7,7.5,sin(a)*.7),V(cos(a)*1.7,7.9,sin(a)*1.5),V(cos(a)*2.1,8.8,sin(a)*1.9)]),8,.11,6),'#6d4638',0,0,0,g)}
 [[0,3.9,0,1.55,1],[1.3,4.4,.3,1.05,0],[-1.3,4.3,.2,1.15,0],[.2,4.4,1.2,1,1],[-.2,4.4,-1.2,1.1,0],[.3,3.2,.1,1,2]].forEach(([a,b,d,r,k])=>pezzo(chioma,c[k],a,b,d,g).scale.setScalar(r));
 for(let i=0;i<6;i++){const a=rnd()*6.3,l=tra(.3,1),q=tra(.4,1.5);const f=new T.Mesh(sfera(.1,10,8),luceM('#ffc04a'));f.position.set(cos(a)*q,2.7-l*.6,sin(a)*q);f.scale.y=1.5;g.add(f)}
 const t0=rnd()*6;animati.push(t=>{g.position.y=suolo(x,z)+sin(t*.5+t0)*.16;g.rotation.z=sin(t*.4+t0)*.02})}
function arco(x,z,r,rot,luci='#8ff5e0'){const g=arcoPietra(x,suolo(x,z)-.4,z,r,.41*r,LV,liv.pietra,.022);g.rotation.y=rot;const c=cos(rot)*r*.92,s=sin(rot)*r*.92;ostacoli.push([x-c,z+s,.4*r],[x+c,z-s,.4*r]);
 for(let i=0;i<5;i++){const a=(.18+i*.16)*PI,m=new T.Mesh(new T.OctahedronGeometry(.13),luceM(luci));m.position.set(cos(a)*r,sin(a)*r+r*1.1,.27*r);g.add(m)}return g}
function colonna(x,z,h){pezzo(tornio([[.001,0],[.62,0],[.62,.3],[.42,.42],[.38,h],[.55,h+.12],[.55,h+.4],[.001,h+.36]],16),liv.pietra,x,suolo(x,z)-.15,z,LV,.02).rotation.z=tra(-.07,.07);ostacoli.push([x,z,.65])}
function ombrello(x,z,h,c='#dc8a94'){const g=gruppo(x,suolo(x,z)-.05,z);pezzo(new T.CylinderGeometry(.05,.1,h,8).translate(0,h/2,0),'#a9d6b0',0,0,0,g,.016);
 const k=pezzo(tornio([[.001,.5],[.35,.44],[.75,.2],[1,-.12],[.93,-.1],[.6,.08],[.001,.2]],18),c,0,h,0,g,.02);k.scale.setScalar(h*.42);
 for(let i=0;i<9;i++){const a=i/9*PI*2,m=new T.Mesh(sfera(.055,8,6),luceM('#ffe7a0'));m.position.set(cos(a)*.9*h*.42,h-.16*h*.42-.12-(i%3)*.09,sin(a)*.9*h*.42);g.add(m)}ombrelli.push(g)}
function isola(x,z,r,y){isole.push({x,z,r,y});const m=pezzo(sbozza(tornio(dolce([[.001,-2.6],[.35,-2],[.8,-.8],[1,-.15],[.97,0],[.001,0]].map(([a,b])=>[a*r,b*min(1,r*.6)])),26),.07,1.1),liv.roccia[1],x,y,z,LV,.02);
 pezzo(tornio([[.001,.05],[r*.93,.05],[r*.99,-.04],[r*.9,-.14]].reverse(),26),liv.erbaIsola||'#5f9a58',x,y,z,LV,.012);return m}
/* argano di legno con la corda: è l'uscita di ogni strato */
function argano(x,z){const g=gruppo(x,suolo(x,z),z);g.rotation.y=atan2(-x,-z)+PI;const L='#8a6245';for(const s of[-1,1]){const a=pezzo(new T.CylinderGeometry(.09,.11,2.7,10),L,s*.55,1.3,0,g,.014);a.rotation.z=s*.12}
 pezzo(new T.CylinderGeometry(.2,.2,1,16).rotateZ(PI/2),'#b9925f',0,1.15,0,g,.014);for(let i=0;i<5;i++)pezzo(new T.TorusGeometry(.215,.03,6,18).rotateY(PI/2),'#d8bf92',-.3+i*.15,1.15,0,g,.004);
 const b=pezzo(new T.CylinderGeometry(.08,.09,3,10).rotateX(PI/2),L,0,2.6,1,g,.014);b.rotation.x=-.18;pezzo(new T.CylinderGeometry(.022,.022,7,6),'#d8bf92',0,-.6,2.4,g,.004);
 const l=pezzo(sfera(.13,14,12),luceM('#ffd36b'),.55,2.5,0,g,.012);ostacoli.push([x,z,.6]);return g}
function campana(x,z,y,s,c){const g=gruppo(x,y,z);g.scale.setScalar(s);for(const k of[-1,1]){pezzo(new T.BoxGeometry(.3,3,.36),liv.pietra,k*1.05,1.4,0,g,.018);ostacoli.push([x+k*1.05*s,z,.2*s])}pezzo(new T.BoxGeometry(2.8,.34,.5),liv.pietra,0,3,0,g,.018);
 const b=g.batte=gruppo(0,2.75,0,g);linee=true;pezzo(tornio(dolce([[.001,-1.32],[.6,-1.38],[.66,-1.28],[.5,-.95],[.4,-.5],[.34,-.18],[.2,-.04],[.001,0]]),30),toon(c,{lucido:1,side:T.DoubleSide}),0,0,0,b,.014);pezzo(new T.TorusGeometry(.45,.03,8,30).rotateX(PI/2),toon('#efd9a0',{lucido:1}),0,-.85,0,b,.006);pezzo(sfera(.12,12,10),'#5a4038',0,-1.42,0,b,.01);linee=false;
 g.alone=aloneLuce('#ffe39a',3);g.alone.position.y=1.9;g.add(g.alone);g.alone.material.opacity=0;return g}
const aloneLuce=(c,s)=>{const q=new T.Sprite(new T.SpriteMaterial({map:alone,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));q.scale.setScalar(s);return q};
/* quadrante di pietra con la freccia da orientare */
function quadrante(x,z){const g=gruppo(x,suolo(x,z)-.1,z);pezzo(new T.CylinderGeometry(.95,1.08,.75,30),liv.pietra,0,.37,0,g,.02);const d=g.disco=gruppo(0,.76,0,g);pezzo(new T.CylinderGeometry(.82,.82,.1,30),'#cfc4b4',0,.03,0,d,.014);
 const sh=new T.Shape();[[0,.66],[.36,.14],[.14,.14],[.14,-.58],[-.14,-.58],[-.14,.14],[-.36,.14]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));const f=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}).rotateX(-PI/2),luceM('#ff9a5a'));f.position.y=.09;d.add(f);g.freccia=f;ostacoli.push([x,z,.8]);return g}
function scala(x,z,n,rot){for(let i=0;i<n;i++){const px=x+sin(rot)*i*.72,pz=z+cos(rot)*i*.72,y=suolo(x,z)+.32*(i+1),b=pezzo(new T.BoxGeometry(2.1,.34,.8),liv.pietra,px,y-.17,pz,LV,.016);b.rotation.y=rot;isole.push({x:px,z:pz,r:.95,y});if(i%4==3){const c=pezzo(new T.BoxGeometry(1.5,y+1.4,.6),liv.pietra,px,(y-.3)/2-.5,pz,LV,.016);c.rotation.y=rot}}
 return{x:x+sin(rot)*(n-1)*.72,z:z+cos(rot)*(n-1)*.72,y:suolo(x,z)+.32*n}}

/* ---------- Abitanti: stessa mano di Mirta, corpo semplice ---------- */
function figura(o){linee=true;const g=gruppo(0,0,0),h=gruppo(0,1.345,0,g),b=gruppo(0,.62,0,g),q={...o.volto,q:1};const F={riposo:volto({...q,bocca:0}),parla:volto({...q,bocca:2}),chiusi:volto({...q,chiuso:1,bocca:0})};
 pezzo(viso(1,36,28),toon(o.pelle||PELLE,{piatto:1}),0,0,0,h,.012);const f=new T.Mesh(viso(1.008,36,26,PI/2-1,2,.85,1.5),vesti(new T.MeshToonMaterial({map:F.riposo,transparent:true,gradientMap:grad}),'','',{piatto:1}));h.add(f);
 CI.t=h;CI.a=o.capelli[0];CI.b=o.capelli[1];
 if(!o.calvo){pezzo(new T.SphereGeometry(RT*1.09,30,14,0,PI*2,0,PI*.34),o.capelli[0],0,0,0,h,0);pezzo(new T.SphereGeometry(RT*1.07,30,20,PI*.98,PI*1.04,0,PI*.6),toon(o.capelli[0],{side:T.DoubleSide}),0,0,-.012,h,0);
  [[-.8,1.3,.1],[-.45,1.12,.11],[-.1,1.02,.1],[.3,1.1,.11],[.7,1.28,.1]].forEach(([a,q,w])=>ciocca(a,.15,q,w,1.1,.03,o.riga||.3));for(let i=0;i<9;i++)ciocca(PI*.42+i/8*PI*1.16,.2,o.lunghi||2,.125,1.1,.08,0)}
 if(o.crocchia){pezzo(sbozza(sfera(.17,18,14),.12,8),o.capelli[0],0,.3,-.16,h,.012);const s=pezzo(new T.CylinderGeometry(.012,.012,.5,6),'#d9a441',.02,.32,-.16,h,.006);s.rotation.z=1}
 if(o.barba){for(let i=0;i<9;i++)ciocca(-1.2+i*.3,1.98+(4-abs(i-4))*.075,2.75+(i%2)*.2-abs(i-4)*.05,.115,1.03,.2,0);for(const s of[-1,1]){const m=pezzo(tornio([[.001,-.13],[.035,-.05],[.04,.03],[.001,.09]],10),o.capelli[0],s*.075,-.15,.295,h,.008);m.rotation.z=s*1.25;m.scale.z=.6}}
 if(o.cappello){pezzo(tornio(dolce([[.001,.3],[.16,.27],[.26,.16],[.3,.02],[.36,-.02],[.3,-.03]]),30),toon(o.cappello,{side:T.DoubleSide}),0,.16,-.03,h,.013)}
 CI.t=testa;CI.a=CAPELLI;CI.b=CAP2;
 pezzo(tornio(dolce([[.001,.4],[.08,.4],[.15,.34],[.16,.15],[.18,-.1],[.25,-.4],[.29,-.55],[.27,-.57],[.001,-.5]]),30),o.veste,0,0,0,b,.012);pezzo(new T.TorusGeometry(.285,.014,6,36).rotateX(PI/2),CREMA,0,-.53,0,b,.004);
 pezzo(tornio(dolce([[.07,.46],[.14,.42],[.22,.3],[.27,.12],[.255,.11],[.17,.31],[.08,.41]]),30),toon(o.mantello,{side:T.DoubleSide}),0,0,0,b,.012);pezzo(new T.TorusGeometry(.16,.022,8,28).rotateX(PI/2),CUOIO,0,.02,0,b,.006);
 for(const s of[-1,1]){const p=pezzo(sfera(.09,14,10),CUOIO,s*.1,.04,.06,g,.01);p.scale.set(.9,.6,1.4)}
 const br=[-1,1].map(s=>{const a=gruppo(s*.15,.33,0,b);pezzo(capsula(.055,.05,.16),o.mantello,0,0,0,a,.01);const f=a.piega=gruppo(0,-.17,0,a);pezzo(capsula(.05,.045,.11),o.veste,0,0,0,f,.009);pezzo(sfera(.055,14,10),toon(o.pelle||PELLE),0,-.17,0,f,.008);a.rotation.z=s*.22;f.rotation.x=-.5;return a});
 linee=false;g.scale.setScalar(o.scala||1);const t0=rnd()*9;
 return{g,h,f,F,br,alt:1.345*(o.scala||1),yaw:0,metti(x,z,r){g.position.set(x,quota(x,z),z);g.rotation.y=r;this.x=x;this.z=z;this.yaw=r;ostacoli.push([x,z,.35]);return this},
  tick(t,parla){b.scale.y=1+sin(t*1.8+t0)*.012;h.rotation.z=sin(t*.6+t0)*.04;h.rotation.x=parla?sin(t*7)*.03:0;br[1].piega.rotation.x=parla?-1.3+sin(t*3)*.3:-.5;f.material.map=parla&&sin(t*21)+sin(t*13)>-.2?F.parla:(o.serena||(t+t0)%4<.13)?F.chiusi:F.riposo}}}
const GENTE={
 dolfo:()=>{const p=figura({pelle:'#f0c9a8',capelli:['#c9c4bb','#f1ede4'],calvo:1,barba:1,veste:'#5a5f58',mantello:'#7a5a40',cappello:'#8b6f3c',scala:1.1,volto:{iride:['#33454a','#5a7f86','#8fb9b8','#c9e6df'],sopr:'#aaa59c',vecchio:1,rughe:1}});linee=true;pezzo(tornio(dolce([[.001,-.4],[.24,-.42],[.26,-.38],[.18,-.2],[.12,-.03],[.001,0]]),22),toon('#c39a4e',{lucido:1}),0,1,-.3,p.g,.012);linee=false;return p},
 ersilia:()=>figura({pelle:'#f7d6bf',capelli:['#b9b6c2','#eceaf2'],crocchia:1,lunghi:2.15,riga:.5,veste:'#4a5c78',mantello:'#b56a52',scala:.98,volto:{iride:['#5b2f2c','#b4622f','#efab4c','#ffdf8c'],sopr:'#a5a2ae',vecchio:0,rughe:1}}),
 nives:()=>figura({capelli:['#a5543f','#e0966f'],lunghi:2.5,veste:'#7f6d9a',mantello:'#d9c08a',serena:1,volto:{iride:['#2f4a35','#4f8a55','#9ccf74','#e0f0a8'],sopr:'#7a3f30'}}),
 tullio:()=>figura({pelle:'#dcae88',capelli:['#3a3238','#6f6168'],veste:'#556b63',mantello:'#a87a58',scala:1.12,serena:1,volto:{iride:['#33262a','#6b4a3a','#a87a58','#d9b08a'],sopr:'#3a3238',vecchio:1}})};

/* ---------- I sei strati ---------- */
const FREDDA=['#8f9a98','#7f8b92','#a3a89c'];
const LIVELLI=[
{raggio:25,bordo:3.4,seme:5,onde:1,via:[.2,-18.2],guarda:0,erba:42000,fiori:330,felci:420,strada:'#b7a67c',roccia:['#b7987f','#a08478','#c7aa8b'],pietra:'#a9b0a4',massi:FREDDA,uscita:[11,-17.5],colosso:[-15,15,-70],
 semi:[[2.6,-21.3],[-6.2,-20.6],[11.5,-9.5],[-13,2],[2,6],[17,-1]],
 arreda(){albero(9.5,-13,1.25);albero(-15,-3,1.5);albero(14,6,1.3);albero(-9,11,1.1);albero(3,17,1.4);albero(-19,8,1.2);arco(-6.2,-20.6,2.3,.42);colonna(-12,-10,2.6);colonna(-10.5,-6.5,1.3);colonna(6.2,-20.5,1.1);colonna(12.5,-6,1.9);
  [[7.6,-16.4,1.6],[-13.5,-12.5,3],[-11,-18.5,1.5],[15.5,-10.5,3.4],[-17,3,2.2],[11,1,1.8]].forEach(a=>ombrello(...a))}},
{raggio:25,bordo:3,seme:11,onde:.7,piazza:9,via:[0,11],guarda:0,erba:34000,fiori:120,felci:260,strada:'#a9824f',roccia:['#9a705a','#85604f','#ad8465'],pietra:'#b39a7c',massi:['#a08a7a','#8d7468','#b39a84'],uscita:[3,-21],
 semi:[[-15,-6],[15,-8],[-9,9]],
 arreda(){[[-11,-14,1.15],[11.5,-15,1],[-17,-4,1.3],[17,-3,1.2],[-12,7,1],[11,8,1.1],[-4,18,1.2],[-3.5,-22,.9]].forEach(a=>alberoInverso(...a));arco(-7.5,-17,2.1,.5,'#ffc04a');colonna(13,-9,2);colonna(-14,1,1.4);ombrello(9,-18,2,'#c9803a');ombrello(-16,-10,2.6,'#c9803a')}},
{raggio:23.5,bordo:.8,seme:23,onde:.35,cade:1,piazza:8,via:[0,11],guarda:0,erba:26000,fiori:140,felci:240,strada:'#8f9a84',roccia:['#6f8480','#5d7270','#83958c'],pietra:'#9aa89c',massi:['#7d8f8a','#6b7f80','#93a094'],erbaIsola:'#5f8f72',uscita:[0,-21],
 semi:[[-16,-3],[-12,-38.2],[12,-38.2]],
 arreda(){for(const s of[-1,1]){isola(s*5.5,-26.6,1.9,-1);isola(s*8.4,-31,1.8,-.6);isola(s*12,-36,3.4,-.2)}
  this.campane=[campana(-8,-8,suolo(-8,-8),1,'#b98a45'),campana(8,-8,suolo(8,-8),.8,'#8fa36a'),campana(-12,-36.6,-.2,.9,'#7f98a8'),campana(12,-36.6,-.2,.65,'#c28a70')];
  arco(0,15.5,2.6,0,'#a8e0c0');albero(-15,-11,1.1,['#2f5f50','#3f7a62','#6a9a78']);albero(16,-5,1.3,['#2f5f50','#3f7a62','#6a9a78']);albero(-13,8,1.2,['#2f5f50','#3f7a62','#6a9a78']);colonna(-4.5,4,2.4);colonna(4.5,4,2.4);colonna(-4.5,-3,1.2);colonna(5,-2,3);this.dolfo=GENTE.dolfo().metti(1.6,-12,.05)}},
{raggio:25,bordo:2.4,seme:31,onde:.45,piazza:11,via:[0,12],guarda:0,erba:26000,fiori:420,felci:140,strada:'#c2a98c',roccia:['#a08a90','#8b7784','#b39c98'],pietra:'#c2b0a6',massi:['#a5959a','#93848f','#b8a8a4'],uscita:[4,-21],
 semi:[],
 arreda(){const a=scala(-13,-3,11,2.6),b=scala(14,2,13,3.5),c=scala(9,13,8,1.2);this.semi=[a,b,c].map(p=>[p.x,p.z]);scala(-9,-18,5,3.6);arco(-15,8,2.2,1);arco(-4,-21,1.9,.2,'#ffc6a0');
  this.quadranti=[quadrante(-6,-3),quadrante(6,-3),quadrante(-6,-11),quadrante(6,-11)];
  const fuoco=gruppo(0,suolo(0,4),4);for(let i=0;i<5;i++){const l=pezzo(new T.CylinderGeometry(.07,.08,.9,8).rotateZ(1.3),'#6d4a38',0,.12,0,fuoco,.012);l.rotation.y=i*1.26}const f=new T.Mesh(tornio(dolce([[.001,0],[.2,.12],[.16,.4],[.001,.85]]),12),luceM('#ffb04a'));fuoco.add(f);const al=aloneLuce('#ff9a4a',2.6);al.position.y=.5;fuoco.add(al);animati.push(t=>{f.scale.set(1+sin(t*9)*.1,1+sin(t*7)*.16,1+cos(t*8)*.1)});ostacoli.push([0,4,.6]);
  this.nives=GENTE.nives().metti(-1.5,5,.5);this.tullio=GENTE.tullio().metti(1.6,5,-.4);this.altri=[GENTE.nives().metti(-2.2,3,1.4),GENTE.tullio().metti(2.4,3,-1.4)]}},
{raggio:23,bordo:1.4,seme:47,onde:.22,piazza:14,via:[0,10],guarda:0,erba:30000,fiori:700,felci:200,strada:'#5f8f98',roccia:['#4f6f86','#425f78','#5f8094'],pietra:'#6f93a6',massi:['#5a7a8c','#4c6a80','#6b8c98'],uscita:[0,-19.4],colosso:[0,9.5,-47],
 semi:[],
 arreda(){[[-15,-9,3.2],[15,-10,3],[-17,2,2.4],[16,4,3.4],[-9,13,2],[10,13,2.6],[-13,-14,1.7],[12.5,-15,1.8]].forEach(a=>ombrello(...a,'#7fb8e8'));colonna(-9,-17,1.6);colonna(9,-17,1.6);
  const a=this.altare=gruppo(0,suolo(0,-18),-18);pezzo(new T.CylinderGeometry(1.5,1.7,.3,30),liv.pietra,0,.1,0,a);pezzo(tornio(dolce([[.001,0],[.3,.05],[.2,.3],[.22,.6],[.55,.85],[.6,.95],[.5,.9],[.001,.7]]),26),liv.pietra,0,.2,0,a);this.fiamma=aloneLuce('#8ff5e0',2);this.fiamma.position.y=1.4;a.add(this.fiamma)}},
{raggio:21,bordo:2,seme:3,onde:.12,via:[0,9],guarda:0,erba:9000,fiori:90,felci:40,sentiero:0,strada:'#eee7d8',roccia:['#e4ddcf','#d6cfc3','#efe9dc'],pietra:'#f6f1e6',massi:['#f1ece0','#e6e0d4','#f8f4ea'],bianco:1,uscita:null,colosso:[0,12,-58],
 semi:[],
 arreda(){linee=true;const c=['#efeae0','#f6f2e8','#fffdf6'];const lastra=(x,z,w,h,r)=>{const m=pezzo(new T.BoxGeometry(w,h,.12),'#fbf8f0',x,suolo(x,z)+h/2-.1,z,LV,.03);m.rotation.y=r};
  for(const [x,z,s] of[[-11,-6,1.2],[12,-9,1.4],[-14,5,1.1],[10,7,1]]){const g=gruppo(x,suolo(x,z),z);g.scale.setScalar(s);pezzo(new T.CylinderGeometry(.14,.24,3.2,10),'#fbf8f0',0,1.6,0,g,.03);for(const [a,b,d,r] of[[0,3.9,0,1.3],[.9,3.3,.2,.8],[-.9,3.4,0,.85],[0,4.9,.1,.75]])pezzo(sbozza(sfera(1,16,12),.2,2.4),c[1],a,b,d,g,.035).scale.setScalar(r);ostacoli.push([x,z,.4*s])}
  arco(-6,-17,2.1,.3,'#d9b45a');colonna(7,-16,2);colonna(9,-13,1.1);lastra(-8,-12,2.6,1.8,.7);lastra(6,-3,1.6,2.4,-.5);
  const d=gruppo(0,suolo(0,-10),-10);pezzo(new T.BoxGeometry(2.5,.1,1.1),'#c99a6a',0,.82,0,d,.018);for(const x of[-1.1,1.1])for(const z of[-.4,.4])pezzo(new T.CylinderGeometry(.05,.05,.8,8),'#a87a58',x,.4,z,d,.012);
  const f=pezzo(new T.PlaneGeometry(1.7,.85,8,4).rotateX(-PI/2),toon('#fffdf4',{side:T.DoubleSide}),0,.89,0,d,0);const ink=new T.Mesh(new T.PlaneGeometry(1.6,.78).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,map:tela(512,256,x=>{x.strokeStyle='#3a4a68';x.lineWidth=3;for(let i=0;i<9;i++){x.beginPath();for(let a=0;a<=6.3;a+=.2){const r=20+i*13+rumore(a*2,i)*7;x.lineTo(256+cos(a)*r*1.5,128+sin(a)*r*.8)}x.globalAlpha=1-i*.08;x.stroke()}})}));ink.position.set(0,.9,0);d.add(ink);
  for(let i=0;i<4;i++){const m=pezzo(new T.CylinderGeometry(.02,.02,.4,6),['#d06a50','#4d78a0','#d9b45a','#5f9a70'][i],.95+i*.05,1.02,-.25,d,.007);m.rotation.z=-.2+i*.13}linee=false;ostacoli.push([-.8,-10,.7],[0,-10,.7],[.8,-10,.7]);
  this.ersilia=GENTE.ersilia().metti(0,-11.3,0)}}
];
function costruisci(i){seme=1000+i*77;for(const o of[...LV.children]){LV.remove(o);o.traverse(m=>{m.geometry&&m.geometry.dispose();m.dispose&&m.isInstancedMesh&&m.dispose()})}
 liv=LIVELLI[i];liv.cap=i;ostacoli=[];isole=[];semi=[];animati=[];ombrelli=[];DOVE=LV;linee=!!liv.bianco;terreno();linee=false;
 linee=!!liv.bianco;liv.arreda();massi(26);linee=false;prato();
 liv.semi.forEach(([x,z],k)=>nuovoSeme(x,quota(x,z)+.95,z,`c${i+1}-${k}`));if(liv.uscita){argano(...liv.uscita)}
 DOVE=S;perno.visible=i<5;raggi.forEach(r=>r.visible=i<5);brume.forEach(r=>r.visible=i<5);mante.forEach(m=>m.g.visible=i<5);nuvole.visible=!!MOODS[i].nuv;perno.rotation.y=MOODS[i].giro;
 colosso.visible=!!liv.colosso}
function nuovoSeme(x,y,z,id,su=LV,c=['#c9fff0','#6ff0d8']){const g=gruppo(x,y,z,su);linee=true;const a=pezzo(new T.OctahedronGeometry(.2,0),luceM(c[0]),0,0,0,g,.02);linee=false;a.scale.y=1.5;a.castShadow=false;g.add(aloneLuce(c[1],1.9));const s={g,x,y,z,id,preso:0};semi.push(s);return s}
