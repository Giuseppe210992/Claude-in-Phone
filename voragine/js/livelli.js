/* I sei strati: terreno, vegetazione, rovine e abitanti */
const LV=new T.Group();S.add(LV);
let liv,ostacoli=[],isole=[],semi=[],animati=[],ombrelli=[];
const sentiero=(x,z)=>abs(x-(sin(z*.16)*3.2-1))+rumore(x*.8,z*.8)*.5;
const orlo=a=>{const z=sin(a);return liv.raggio+rumore(cos(a)*2.2+liv.seme,z*2.2)*liv.bordo+(z>0?z*13:0)};
/* ---------- Terre laterali: altre terrazze lungo la parete, unite da ponti di corda ---------- */
let terre=[],ponti=[],zolle=[];
const TERRE=[/* angolo lungo la parete, raggio, quota. L'ultima è la più alta e lontana */
 [[.6,16,3],[-.58,15,-3],[1.12,13,10]],[[-.6,16,4],[.6,15,-4],[-1.13,13,11]],[[.6,15,4],[-.6,15,-3],[1.12,13,11]],[[-.6,16,5],[.6,15,-2],[-1.13,13,13]],[[.62,16,2],[-.62,15,-4],[1.15,13,9]],[[-.6,15,2],[.6,14,-2]]];
const orloT=(t,a)=>t.r+rumore(cos(a)*2+t.s,sin(a)*2+t.s)*1.7+max(0,cos(a)*t.fx+sin(a)*t.fz-.3)*14;
const terraDi=(x,z,m=0)=>terre.find(t=>{const d=hypot(x-t.x,z-t.z);return d<t.r+13&&d<orloT(t,atan2(z-t.z,x-t.x))-m});
const suoloT=(t,x,z)=>{const dx=x-t.x,dz=z-t.z,d=hypot(dx,dz);if(liv.piatto)return t.y-(d>orloT(t,atan2(dz,dx))-1.3?.45:0);return t.y+rumore(x*.13+t.s,z*.13)*.55*min(1,liv.onde+.2)+rumore(x*.3,z*.3+t.s)*.14+liscio(t.r*.35,t.r+4,dx*t.fx+dz*t.fz)*1.5-(d>orloT(t,atan2(dz,dx))-1.3?.45:0)};
/* quota lungo il ponte, con la pancia della corda; null se non ci si è sopra */
const pontePunto=(p,x,z,m=0)=>{const dx=x-p.a[0],dz=z-p.a[1],u=(dx*p.ux+dz*p.uz)/p.l,la=abs(dx*p.uz-dz*p.ux);return u>-.02&&u<1.02&&la<.95-m?u:null};
const ponteY=(p,u)=>lerp(p.a[2],p.b[2],clamp(u))-sin(clamp(u)*PI)*p.pancia;
const suPonte=(x,z,m=0)=>ponti.some(p=>pontePunto(p,x,z,m)!=null);
const suolo0=(x,z)=>{const d=hypot(x,z);return (rumore(x*.09+liv.seme-5,z*.09)*.9+rumore(x*.25+8,z*.25)*.18+liscio(8,24,z)*2.2+liscio(9,20,x)*1.6*liscio(-22,-6,z)-liscio(6,24,-z)*1.7)*liv.onde-(d>orlo(atan2(z,x))-1.5?.5:0)};
const suolo=(x,z)=>{if(terre.length&&hypot(x,z)>orlo(atan2(z,x))){const t=terraDi(x,z,-2);if(t)return suoloT(t,x,z)}return suolo0(x,z)};
const inTerra=(x,z,m=1.6)=>hypot(x,z-CZ)<RG-6&&(hypot(x,z)<orlo(atan2(z,x))-m||!!terraDi(x,z,m));
const libero=(x,z,m=0)=>ostacoli.every(o=>hypot(x-o[0],z-o[1])>o[2]+m);
/* altezza su cui si poggia: terreno oppure lastre sospese (contano solo se le si raggiunge da sopra) */
const quota=(x,z,y=5)=>{let q=inTerra(x,z,-.1)?suolo(x,z):-999;for(const i of isole)if(hypot(x-i.x,z-i.z)<i.r&&y>i.y-.55&&i.y>q)q=i.y;for(const p of ponti){const u=pontePunto(p,x,z);if(u!=null){const h=ponteY(p,u);if(y>h-.8&&h>q)q=h}}if(RF.on){const h=RF.cima(x,z,y);if(h>q)q=h}return q};
const sasso=sbozza(new T.SphereGeometry(1,18,12),.55,1.7);

/* ---------- Terreno e piante ---------- */
function terreno(c0){
{const A=c0?80:110,B=c0?20:34,X0=c0?c0.x:0,Z0=c0?c0.z:0,Y0=c0?c0.y:0,pos=[],cc=[],idx=[];
 for(let j=0;j<=B+9;j++)for(let i=0;i<=A;i++){const a=i/A*PI*2,o=(c0?orloT.bind(0,c0):orlo)(i==A?0:a);let r,y;
  if(j<=B){r=j/B*o;y=c0?suoloT(c0,X0+cos(a)*r,Z0+sin(a)*r):suolo0(cos(a)*r,sin(a)*r)}else{const k=(j-B-1)/8;r=o*(1-k*.6)+rumore(cos(a)*4+k*5,sin(a)*4+k*3)*2.2*min(1,k*4)+.12;y=(c0?suoloT(c0,X0+cos(a)*o,Z0+sin(a)*o):suolo0(cos(a)*o,sin(a)*o))-.35-k*(c0?46:34)+rumore(a*5,k*4)*1.4*k}
  const x=X0+cos(a)*r,z=Z0+sin(a)*r;pos.push(x,y,z);
  if(j<=B){const s=sentiero(x,z);col.set('#79b84f').lerp(col2.set('#9fd05e'),clamp(rumore(x*.2,z*.2)+.4));if(!c0&&liv.sentiero!==0&&s<1.5)col.lerp(col2.set(liv.strada),liscio(1.6,.9,s))}
  else col.set(liv.roccia[(j-B)%3]);
  cc.push(col.r,col.g,col.b)}
 for(let j=0;j<B+9;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,vesti(new T.MeshToonMaterial({vertexColors:true,gradientMap:grad,side:T.DoubleSide}),'','float vd=smoothstep(1.,1.2,diffuseColor.g/max(.01,diffuseColor.r));if(vNw.y<=.35){'+roccia+'}else diffuseColor.rgb=mix(diffuseColor.rgb,mix(uEa,uEb,.55),vd);',{p:1,macchie:1}));m.receiveShadow=true;LV.add(m)}
}
/* seminare: la terra di mezzo o una delle terre laterali */
function prato(c0){const X0=c0?c0.x:0,Z0=c0?c0.z:0,K=c0?c0.r/25:1,zolla={x:X0,z:Z0,r:c0?c0.r+3:26,m:[]};zolle.push(zolla);const lungo=(x,z)=>c0?9:sentiero(x,z);
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.035,0,0,.035,0,0,-.024,.24,.03,.024,.24,.03,0,.5,.12,.1,0,.1,.165,0,.08,.13,.2,.09,.175,.2,.08,.2,.4,.02],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:30},(_,i)=>i%3==1?1:0),3));g.setIndex([0,1,2,2,1,3,2,3,4,5,6,7,7,6,8,7,8,9]);
 const v=`vH=transformed.y*2.;vec3 b0=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float w0=sin(uT*1.7+b0.x*.35+b0.z*.28)+.5*sin(uT*3.1+b0.x*.9);
 vec2 dd=b0.xz-uEroe.xz;float vic=smoothstep(1.1,.1,length(dd));transformed.y*=1.-vic*.55;transformed.z+=vH*vH*.09*w0;`;
 const m=vesti(new T.MeshLambertMaterial({color:'#fff',side:T.DoubleSide}),v,'diffuseColor.rgb=mix(uEa,uEb,.3+.85*vH)*(1.+uLuce*.25*vH);',{macchie:1});
 const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);s.vertexShader='varying float vH;\n'+s.vertexShader;s.fragmentShader='varying float vH;\n'+s.fragmentShader.toString()};
 const e=molti(g,m,floor(liv.erba*(c0?K*K*.8:1)),(i,o)=>{const a=rnd()*PI*2,r=Math.sqrt(rnd())*(c0?c0.r+7:36),x=X0+cos(a)*r,z=Z0+sin(a)*r;if(!inTerra(x,z,.5)||(liv.sentiero!==0&&lungo(x,z)<1.35)||rumore(x*.35+3,z*.35)<-.5)return false;o.position.set(x,suolo(x,z)-.02,z);o.rotation.y=tra(-1.2,1.2);const s=tra(.5,1.05);o.scale.set(s*1.1,s*tra(.6,1.05),s)});e.receiveShadow=true;zolla.m.push(...riquadri(e,c0?13:11))}
{const pet=new T.SphereGeometry(.04,7,5);pet.scale(1,.45,1);pet.translate(0,.4,0);const p2=[];const g=new T.BufferGeometry();const base=pet.toNonIndexed(),bp=base.attributes.position,bn=base.attributes.normal,pp=[],nn=[];
 for(let k=0;k<5;k++){const a=k/5*PI*2;for(let i=0;i<bp.count;i++){pp.push(bp.getX(i)+cos(a)*.052,bp.getY(i),bp.getZ(i)+sin(a)*.052);nn.push(bn.getX(i),bn.getY(i),bn.getZ(i))}}
 g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));
 const pos=[];for(let i=0;i<liv.fiori*(c0?.55:1);i++){const c=floor(i/15)+(c0?floor(c0.s*9):0),x=X0+(h2(c,1)-.5)*42*K+tra(-1.2,1.2),z=Z0+(h2(c,2)-.5)*42*K+tra(-1.5,1.5);if(inTerra(x,z,1)&&lungo(x,z)>1.3)pos.push([x,suolo(x,z),z,tra(.8,1.35),c%3])}
 const fi=molti(g,vesti(new T.MeshToonMaterial({color:'#fff',gradientMap:grad}),'','diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,1.,.95),uLuce*.6)*(1.+uLuce*.9);'),pos.length,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1],p[2]);o.scale.setScalar(p[3]);o.rotation.set(tra(-.2,.2),rnd()*6,tra(-.2,.2));return['#ffffff','#ffb7c9','#ffe27a'][p[4]]});
 const cuore=new T.SphereGeometry(.03,6,5);cuore.translate(0,.415,0);const cu=molti(cuore,luceM('#ffb84a'),pos.length,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1],p[2]);o.scale.setScalar(p[3])});if(pos.length)zolla.m.push(...riquadri(fi,17),...riquadri(cu,17))}
{const pos=[],nor=[],idx=[];for(let k=0;k<9;k++){const a=k/9*PI*2+h2(k,1)*.5,L=.5+h2(k,2)*.35,o=pos.length/3;for(let i=0;i<=6;i++){const u=i/6,q=u*L,y=sin(u*2.1)*L*.75,w=.085*sin(PI*min(1,u*.93+.07))+.004;for(const e of[-1,1]){pos.push(cos(a)*q-sin(a)*w*e,y,sin(a)*q+cos(a)*w*e);nor.push(0,1,0)}if(i<6){const b=o+i*2;idx.push(b,b+1,b+2,b+2,b+1,b+3)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);
 const m=vesti(new T.MeshLambertMaterial({color:'#fff',side:T.DoubleSide}),'transformed.y+=sin(uT*1.4+position.x*5.)*.02;','diffuseColor.rgb=mix(uEa*.62,uEa*1.1,smoothstep(0.,.5,vN.y-floor(vN.y)));'.replace('smoothstep(0.,.5,vN.y-floor(vN.y))','diffuseColor.r'),{macchie:1});
 zolla.m.push(...riquadri(molti(g,m,floor(liv.felci*(c0?.4:1)),(i,o)=>{const a=rnd()*6.3,q=tra(6,30)*K,x=X0+cos(a)*q,z=Z0+sin(a)*q;if(!inTerra(x,z,.3)||lungo(x,z)<2.3||rumore(x*.22,z*.22)<-.05||!libero(x,z,.1)||hypot(x-liv.via[0],z-liv.via[1])<3)return false;o.position.set(x,suolo(x,z)-.03,z);o.rotation.y=rnd()*6;const s=tra(.7,1.5);o.scale.set(s,s,s);return['#ffffff','#777777','#bbbbbb'][i%3]},true),17))}
}
function massi(n){for(let i=0;i<n;i++){const x=tra(-24,24),z=tra(-23,18),s=i<8?tra(.7,1.5):tra(.2,.45);if(!inTerra(x,z,2)||sentiero(x,z)<2||!libero(x,z,1)||hypot(x-liv.via[0],z-liv.via[1])<4||hypot(x,z+5)<(liv.piazza||0)||ponti.some(p=>hypot(x-p.a[0],z-p.a[1])<4)||/* mai davanti a una scala */isole.some(p=>hypot(x-p.x,z-p.z)<p.r+s+1))continue;const m=pezzo(sasso,liv.massi[i%3],x,suolo(x,z)+s*.2,z);m.scale.set(s,s*.75,s);m.rotation.y=rnd()*6;if(s>.6)ostacoli.push([x,z,s*.95])}}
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
function argano(x,z){const g=gruppo(x,suolo(x,z),z);g.rotation.y=atan2(-x,-z)+PI;const L='#8a6245',C='#d8bf92',F='#5a6670',G=gruppo(0,0,0,g),asta=(a,b,r,c,f=.012)=>{const A=V(...a),B=V(...b),v=B.clone().sub(A),m=pezzo(new T.CylinderGeometry(r,r*1.08,v.length(),9),c,0,0,0,G,f);m.position.copy(A).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m};
 /* cavalletto: due gambe davanti e due dietro, la traversa in cima porta la trave */for(const s of[-1,1]){asta([s*.68,-.25,.12],[s*.42,2.34,0],.085,L);asta([s*.6,-.25,-1.15],[s*.4,2.2,-.06],.06,L);asta([s*.43,1.7,.02],[s*.06,2.52,.95],.045,L,.008)}asta([-.58,2.28,0],[.58,2.28,0],.075,L);asta([-.64,.5,.06],[.64,.5,.06],.045,L,.008);
 const b=pezzo(new T.CylinderGeometry(.08,.09,3,10).rotateX(PI/2),L,0,2.6,1,G,.014);b.rotation.x=-.18;/* legature, carrucole e la fune che dal rullo va in punta */for(const z of[.0,.95]){const m=pezzo(new T.TorusGeometry(.1,.025,6,14),C,0,2.42+z*.18,z,G,.003);m.rotation.x=-.18}
 const ruota=(y,z,r)=>{pezzo(new T.TorusGeometry(r,.028,7,18).rotateY(PI/2),F,0,y,z,G,.004);pezzo(new T.CylinderGeometry(r,r,.03,16).rotateZ(PI/2),'#b9925f',0,y,z,G,0);pezzo(new T.CylinderGeometry(.018,.018,.16,8).rotateZ(PI/2),F,0,y,z,G,0);for(const k of[-.05,.05])pezzo(new T.BoxGeometry(.018,r*2,.05),F,k,y+r*.6,z,G,0)};ruota(2.12,.2,.11);ruota(2.72,2.42,.12);asta([0,1.34,.1],[0,2.1,.31],.018,C,0);asta([0,2.02,.25],[0,2.62,2.34],.018,C,0);
 asta([.72,-.1,-.5],[.72,1.0,-.5],.04,L,.008);const l=pezzo(sfera(.12,14,12),luceM('#ffd36b'),.72,1.16,-.5,G,.01);void l;
 const r=g.rullo=gruppo(0,1.15,0,g);pezzo(new T.CylinderGeometry(.19,.19,.94,16).rotateZ(PI/2),'#b9925f',0,0,0,r,.012);for(let i=0;i<7;i++)pezzo(new T.TorusGeometry(.205,.03,6,18).rotateY(PI/2),C,-.24+i*.08,0,0,r,0);pezzo(new T.CylinderGeometry(.03,.03,1.5,8).rotateZ(PI/2),F,0,0,0,r,0);for(const s of[-1,1]){pezzo(new T.BoxGeometry(.05,.42,.06),F,s*.74,s*.19,0,r,.006);pezzo(new T.CylinderGeometry(.03,.03,.2,8).rotateZ(PI/2),'#6b4632',s*.85,s*.37,0,r,.006)}
 for(const q of[G,r])posaParti(q,fondi(q));g.fune=pezzo(new T.CylinderGeometry(.022,.022,7,6),C,0,-.78,2.52,g,.004);ostacoli.push([x,z,.6]);return g}
function campana(x,z,y,s,c){const g=gruppo(x,y,z);g.scale.setScalar(s);for(const k of[-1,1]){pezzo(new T.BoxGeometry(.3,3,.36),liv.pietra,k*1.05,1.4,0,g,.018);ostacoli.push([x+k*1.05*s,z,.2*s])}pezzo(new T.BoxGeometry(2.8,.34,.5),liv.pietra,0,3,0,g,.018);
 const b=g.batte=gruppo(0,2.75,0,g);linee=true;pezzo(tornio(dolce([[.001,-1.32],[.6,-1.38],[.66,-1.28],[.5,-.95],[.4,-.5],[.34,-.18],[.2,-.04],[.001,0]]),30),toon(c,{lucido:1,side:T.DoubleSide}),0,0,0,b,.014);pezzo(new T.TorusGeometry(.45,.03,8,30).rotateX(PI/2),toon('#efd9a0',{lucido:1}),0,-.85,0,b,.006);pezzo(sfera(.12,12,10),'#5a4038',0,-1.42,0,b,.01);linee=false;
 g.alone=aloneLuce('#ffe39a',3);g.alone.position.y=1.9;g.add(g.alone);g.alone.material.opacity=0;return g}
/* quadrante di pietra con la freccia da orientare */
function quadrante(x,z){const g=gruppo(x,suolo(x,z)-.1,z);pezzo(new T.CylinderGeometry(.95,1.08,.75,30),liv.pietra,0,.37,0,g,.02);const d=g.disco=gruppo(0,.76,0,g);pezzo(new T.CylinderGeometry(.82,.82,.1,30),'#cfc4b4',0,.03,0,d,.014);
 const sh=new T.Shape();[[0,.66],[.36,.14],[.14,.14],[.14,-.58],[-.14,-.58],[-.14,.14],[-.36,.14]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));const f=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}).rotateX(-PI/2),luceM('#ff9a5a'));f.position.y=.09;d.add(f);g.freccia=f;ostacoli.push([x,z,.8]);return g}
function scala(x,z,n,rot){for(let i=0;i<n;i++){const px=x+sin(rot)*i*.72,pz=z+cos(rot)*i*.72,y=suolo(x,z)+.32*(i+1),b=pezzo(new T.BoxGeometry(2.1,.34,.8),liv.pietra,px,y-.17,pz,LV,.016);b.rotation.y=rot;isole.push({x:px,z:pz,r:.95,y});if(i%4==3){const c=pezzo(new T.BoxGeometry(1.5,y+1.4,.6),liv.pietra,px,(y-.3)/2-.5,pz,LV,.016);c.rotation.y=rot}}
 return{x:x+sin(rot)*(n-1)*.72,z:z+cos(rot)*(n-1)*.72,y:suolo(x,z)+.32*n}}

/* ---------- Abitanti: stessa mano di Mirta, corpo semplice ---------- */
const GENTE={
 dolfo:()=>figura('dolfo',{sorriso:.15}),
 ersilia:()=>figura('ersilia',{sorriso:.35}),
 nives:()=>figura('nives',{serena:1}),tullio:()=>figura('tullio',{serena:1}),ada:()=>figura('ada',{serena:1}),rino:()=>figura('rino',{serena:1})};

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
  this.nives=GENTE.nives().metti(-1.5,5,.5);this.tullio=GENTE.tullio().metti(1.6,5,-.4);this.altri=[GENTE.ada().metti(-2.2,3,1.4),GENTE.rino().metti(2.4,3,-1.4)]}},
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
function costruisci(i,F=null){seme=F?F.seme:1000+i*77;for(const o of[...LV.children]){LV.remove(o);o.traverse(m=>{m.geometry&&m.geometry.dispose();m.dispose&&m.isInstancedMesh&&m.dispose()})}
 liv=F?F.liv:LIVELLI[i];liv.cap=i;ostacoli=[];isole=[];semi=[];animati=[];ombrelli=[];DOVE=LV;linee=!!liv.bianco;
 terre=(F?F.terre:TERRE[i]||[]).map(([a,r,y,da],k)=>({x:sin(a)*98,z:CZ+cos(a)*98,r,y,da:F?da:k==2?0:null,s:i*3.7+k*1.9+1+(F?F.n*.77:0),fx:sin(a),fz:cos(a),k}));ponti=[];zolle=[];posti={};
 terreno();terre.forEach(t=>terreno(t));linee=false;
 linee=!!liv.bianco;liv.arreda();terre.forEach((t,k)=>ponte(t.da==null?null:terre[t.da],t));terre.forEach(liv.arredaT||arredaTerra);massi(liv.rif?0:26);linee=false;prato();terre.forEach(t=>prato(t));meraviglia(F?F.mer:i);
 liv.semi.forEach(([x,z],k)=>nuovoSeme(x,quota(x,z)+.95,z,`c${i+1}-${k}`));if(liv.uscita){argano(...liv.uscita)}
 DOVE=S;perno.visible=vuoto.visible=i<5;raggi.forEach(r=>r.visible=i<5);brume.forEach(r=>r.visible=i<5);mante.forEach(m=>m.g.visible=i<5);nuvole.visible=!!MOODS[i].nuv;perno.rotation.y=MOODS[i].giro;/* le guglie che finirebbero addosso alle terre o davanti ai belvedere non ci sono */{const a=MOODS[i].giro;for(const q of gruppiG){const dx=q.x,dz=q.z-CZ,x=dx*cos(a)+dz*sin(a),z=CZ-dx*sin(a)+dz*cos(a);const vb=posti.vb||{x:0,z:-22},L=hypot(vb.x,vb.z-CZ),ux=-vb.x/L,uz=(CZ-vb.z)/L,av=(x-vb.x)*ux+(z-vb.z)*uz,la=abs((x-vb.x)*uz-(z-vb.z)*ux);q.g.visible=hypot(x,z-CZ)>22&&terre.every(t=>hypot(x-t.x,z-t.z)>t.r+q.r+18)&&!(av>-5&&av<L*.8&&la<q.r+13)}}
 colosso.visible=!!liv.colosso}
function nuovoSeme(x,y,z,id,su=LV,c=['#c9fff0','#6ff0d8']){const g=gruppo(x,y,z,su);linee=true;const a=pezzo(new T.OctahedronGeometry(.2,0),luceM(c[0]),0,0,0,g,.02);linee=false;a.scale.y=1.5;a.castShadow=false;g.add(aloneLuce(c[1],1.9));const s={g,x,y,z,id,preso:0};semi.push(s);return s}
/* ---------- Ponti di corda ---------- */
let posti={};/* luoghi notevoli dello strato: vedute, sfide, semi nascosti */
function ponte(da,t){const c0=da||{x:0,z:0},dir=atan2(t.x-c0.x,t.z-c0.z),capo=(c,o,rot)=>{/* il punto più comodo dell'orlo: senza alberi o colonne davanti */
  for(const k of[0,.1,-.1,.2,-.2,.3,-.3,.4,-.4,.5,-.5]){const a=rot+k,s=sin(a),q=cos(a),R0=o(atan2(q,s))-1.2;if([0,1.5,3,4.5].every(d=>libero(c.x+s*(R0-d),c.z+q*(R0-d),1)))return[c.x+s*R0,c.z+q*R0]}
  const s=sin(rot),q=cos(rot),R0=o(atan2(q,s))-1.2;return[c.x+s*R0,c.z+q*R0]};
 const a=capo(c0,da?orloT.bind(0,da):orlo,dir),b=capo(t,orloT.bind(0,t),dir+PI),dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz),p={a:[...a,suolo(...a)+.06],b:[...b,suolo(...b)+.06],l,ux:dx/l,uz:dz/l,pancia:min(1.5,l*.055)};ponti.push(p);
 const g=gruppo(0,0,0),L=liv.bianco?'#e8dcc4':['#9a7350','#8a5a3c','#7d6a55','#94786a','#6a7f95'][liv.cap],n=floor(l/.46),rot=atan2(p.ux,p.uz);
 const assi=molti(new T.BoxGeometry(1.72,.09,.36),toon('#ffffff'),n,(i,o)=>{const u=(i+.5)/n;o.position.set(a[0]+dx*u,ponteY(p,u)-.05,a[1]+dz*u);o.rotation.set((h2(i,3)-.5)*.07,rot+(h2(i,1)-.5)*.09,(h2(i,2)-.5)*.06);return col.set(L).multiplyScalar(.86+h2(i,5)*.3).getStyle()},true);assi.castShadow=true;
 for(const s of[-1,1]){const lato=(u,h)=>V(a[0]+dx*u+p.uz*s*.92,ponteY(p,u)+h,a[1]+dz*u-p.ux*s*.92);for(const h of[.05,.95]){const cu=new T.CatmullRomCurve3(Array.from({length:14},(_,i)=>lato(i/13,h-(h>.5?sin(i/13*PI)*.16:0))));pezzo(new T.TubeGeometry(cu,40,.032,6),'#cdb287',0,0,0,g,0)}
  molti(new T.CylinderGeometry(.013,.013,.88,5),toon('#cdb287'),floor(l/1.5),(i,o)=>{const u=(i+.5)/floor(l/1.5);o.position.copy(lato(u,.43))});
  for(const u of[0,1]){const q=lato(u,.55);pezzo(new T.CylinderGeometry(.1,.13,1.75,10),L,q.x,q.y,q.z,g,.014);const f=pezzo(sfera(.12,12,10),luceM(liv.cap==4?'#8ff5e0':'#ffd36b'),q.x,q.y+.98,q.z,g,0);f.castShadow=false}}
 return p}
/* un angolo libero della terra: distanza dal centro e direzione */
const angolo=(t,q,a,m=.8)=>{const lp=liv.foglio&&m>1.4?5:2.6;for(let i=0;i<60;i++){const b=a+(i%2?1:-1)*floor((i+1)/2)*.17,d=q*(1-floor(i/20)*.18),x=t.x+sin(b)*d,z=t.z+cos(b)*d;if(inTerra(x,z,1.6)&&libero(x,z,m)&&ponti.every(p=>hypot(x-p.a[0],z-p.a[1])>lp&&hypot(x-p.b[0],z-p.b[1])>lp))return[x,z]}return[t.x,t.z]};
function leggio(x,z,rot){const g=gruppo(x,suolo(x,z)-.05,z);g.rotation.y=rot;pezzo(new T.CylinderGeometry(1.55,1.75,.22,34),liv.pietra,0,.06,0,g,.016);pezzo(new T.CylinderGeometry(.16,.24,.95,12),liv.pietra,-.95,.6,.25,g,.014);const f=pezzo(new T.BoxGeometry(.74,.07,.52),liv.pietra,-.95,1.1,.25,g,.012);f.rotation.x=.42;const c=new T.Mesh(new T.PlaneGeometry(.6,.4).rotateX(-PI/2),toon('#f6ead0',{side:T.DoubleSide}));c.position.set(-.95,1.15,.25);c.rotation.x=.42;g.add(c);ostacoli.push([x+cos(rot)*-.95+sin(rot)*.25,z+sin(rot)*.95+cos(rot)*.25,.3]);
 const al=aloneLuce('#ffe39a',2.2);al.position.set(-.95,1.5,.25);g.add(al);animati.push(t=>al.material.opacity=g.vista?0:.5+.25*sin(t*2.4));return g}
const pianteDi=c=>[(x,z,s)=>albero(x,z,s),(x,z,s)=>alberoInverso(x,z,s),(x,z,s)=>albero(x,z,s,['#2f5f50','#3f7a62','#6a9a78']),(x,z,s)=>h2(x,z)<.5?colonna(x,z,1.6+s):albero(x,z,s,['#6f6a58','#928a62','#b8a878']),(x,z,s)=>ombrello(x,z,1.6+s*1.3,'#7fb8e8'),(x,z,s)=>colonna(x,z,1.2+s)][c];
function arredaTerra(t,k){const c=liv.cap,verso=atan2(-t.fx,-t.fz),R0=t.r;/* verso = la direzione del vuoto */
 /* belvedere sulla prima e sull'ultima terra */
 if(liv.foglio?k==0:k!=1){const[x,z]=angolo(t,orloT(t,atan2(cos(verso),sin(verso)))-2.4,verso,.4);posti[k?'vb':'va']={x,z,g:leggio(x,z,verso+PI)};isolaPiana(x,z)}
 const A=pianteDi(c),n=[7,5,6,7,8,4][c];
 for(let i=0;i<n;i++){const a=verso+PI+(i-(n-1)/2)*.62+tra(-.15,.15),[x,z]=angolo(t,R0*tra(.62,.92),a,1.6);if(hypot(x-t.x,z-t.z)>R0*.38)A(x,z,tra(.85,1.4))}
 if(k==1||k==2){const[x,z]=angolo(t,R0*.62,verso+(k==1?1.7:-1.6),2.2);arco(x,z,k==1?2.3:1.9,verso+.7,['#8ff5e0','#ffc04a','#a8e0c0','#ffc6a0','#8ff5e0','#d9b45a'][c])}
 if(c==0&&k==0){/* mulino di Cornice */const[x,z]=angolo(t,R0*.72,verso+2.2,2.4),g=gruppo(x,suolo(x,z)-.1,z);g.rotation.y=verso;pezzo(tornio([[.001,0],[1.55,0],[1.2,3.6],[.001,3.6]],20),'#f2e2c4',0,0,0,g,.02);pezzo(new T.ConeGeometry(1.5,1.5,20),'#cf6a4c',0,4.3,0,g,.02);pezzo(new T.BoxGeometry(.62,1.15,.1),'#7a5236',0,.6,1.45,g,.01);const e=gruppo(0,3.3,1.45,g);for(let i=0;i<4;i++){const q=gruppo(0,0,0,e);q.rotation.z=i*PI/2;pezzo(new T.BoxGeometry(.1,3,.08),'#8a6245',0,1.5,0,q,.01);pezzo(new T.BoxGeometry(.75,2.3,.03),'#fff3dc',.4,1.75,0,q,.01)}animati.push(t=>e.rotation.z=t*.5);ostacoli.push([x,z,1.6])}
 if(liv.foglio)return;const s0=angolo(t,R0*.5,verso+2.6),s1=angolo(t,R0*.55,verso-.9);(posti.semi=posti.semi||[]).push(k==0?s0:s1);if(k==1)posti.scia=t;if(k==2)posti.nido=t}
function isolaPiana(x,z){isole.push({x,z,r:1.5,y:suolo(x,z)+.12})}
/* ---------- La meraviglia di ogni strato, sospesa sopra il vuoto ---------- */
function meraviglia(i){const g=gruppo(0,0,CZ);const senzaOmbra=()=>g.traverse(o=>{o.castShadow=false});linee=false;DOVE=g;
 if(i==0){/* arco di roccia immenso con la cascata e l'arcobaleno */
  g.position.set(20,-34,-112);g.rotation.y=-.3;const cu=new T.CatmullRomCurve3([V(-44,-60,0),V(-40,6,2),V(-24,42,0),V(6,54,-2),V(32,38,0),V(42,2,2),V(46,-60,0)]),tg=new T.TubeGeometry(cu,90,8,20),p=tg.attributes.position,cc=[];
  for(let k=0;k<p.count;k++){const a=p.getX(k),b=p.getY(k),d=p.getZ(k),f=1+.16*rumore(a*.13+b*.08,d*.2+b*.11);p.setXYZ(k,a*(1+(f-1)*.3),b+(f-1)*14,d*f*1.25);col.set(['#a3a89c','#8f9a98','#b7ac98'][abs(floor(b*.11+rumore(a*.1,d*.2)))%3]);cc.push(col.r,col.g,col.b)}
  tg.setAttribute('color',new T.Float32BufferAttribute(cc,3));tg.computeVertexNormals();g.add(new T.Mesh(tg,toonV));
  const ca=new T.Mesh(new T.PlaneGeometry(17,150,1,1),acqua);ca.position.set(4,-27,8.5);g.add(ca);const ca2=new T.Mesh(new T.PlaneGeometry(6,120),acqua);ca2.position.set(-17,-20,8);g.add(ca2);
  molti(chioma,foglia('#ffffff'),46,(k,o)=>{const u=.2+.6*rnd(),q=cu.getPoint(u),s=tra(2.2,4.6);o.position.set(q.x+tra(-3,3),q.y+8.4,q.z+tra(-6,6));o.scale.set(s,s,s);return['#4f8a55','#86b85a','#6fa650'][k%3]});
  const ar=new T.Mesh(new T.RingGeometry(58,68,90,1,0,PI),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying float r;void main(){r=(length(position.xy)-58.)/10.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float r;void main(){vec3 c=clamp(abs(fract((1.-r)*.82+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);gl_FragColor=vec4(mix(vec3(1.),c,.62),smoothstep(0.,.18,r)*smoothstep(1.,.82,r)*.5);}'}));ar.position.set(0,-14,26);g.add(ar)}
 if(i==1){/* il più vecchio degli alberi rovesciati */
  g.position.set(4,0,-104);const F=gruppo(0,0,0,g),m=pezzo(sasso,'#8d7468',0,56,0,F);m.scale.set(27,10,24);pezzo(tornio([[.001,0],[22,-1],[25,-4],[20,-6],[.001,-5]].reverse(),40),'#b98a3c',0,66,0,F);
  DOVE=F;const T1='#7a5040';pezzo(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,58,0),V(3,40,1),V(-3,22,0),V(2,2,1),V(0,-12,0)]),50,4.6,16),T1,0,0,0,F);
  for(let k=0;k<11;k++){const a=k*.571;pezzo(new T.TubeGeometry(new T.CatmullRomCurve3([V(1,46,0),V(cos(a)*7,53,sin(a)*7),V(cos(a)*18,55,sin(a)*17),V(cos(a)*28,64,sin(a)*25),V(cos(a)*31,72,sin(a)*28)]),30,1.25,8),T1,0,0,0,F)}
  for(let k=0;k<9;k++){const a=k*.698+.3,y=22-k%3*9;pezzo(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,y+8,0),V(cos(a)*8,y+2,sin(a)*8),V(cos(a)*17,y-3,sin(a)*17)]),18,1.1,8),T1,0,0,0,F)}
  molti(chioma,foglia('#ffffff'),64,(k,o)=>{const a=k*2.4,u=(k+.5)/64,q=20*Math.sqrt(1-pow2(u*2-1))*tra(.55,1.15),s=tra(4.4,7.6);o.position.set(cos(a)*q,16-u*40,sin(a)*q);o.scale.set(s,s*.85,s);return['#c9742c','#e0983a','#f0bc55','#b8622a'][k%4]});
  molti(sfera(.5,10,8),luceM('#ffd070'),90,(k,o)=>{const a=k*2.4,q=tra(4,24);o.position.set(cos(a)*q,tra(-32,10),sin(a)*q);o.scale.setScalar(tra(.7,1.7))});
  DOVE=g;/* foglie che cadono verso l'alto */const fo=molti(new T.PlaneGeometry(.9,.55),luceM('#f2b04a',{side:T.DoubleSide}),110,(k,o)=>{});animati.push(t=>{for(let k=0;k<110;k++){const u=(t*.022*(1+h2(k,1))+h2(k,2))%1,a=h2(k,3)*6.3+u*4,q=10+h2(k,4)*32;D.position.set(cos(a)*q,-40+u*120,sin(a)*q);D.rotation.set(t+k,t*.7+k*2,0);D.scale.setScalar(sin(u*PI)*1.2+.001);D.updateMatrix();fo.setMatrixAt(k,D.matrix)}fo.instanceMatrix.needsUpdate=true});
  animati.push(t=>{F.position.y=sin(t*.22)*1.6;F.rotation.z=sin(t*.17)*.012})}
 if(i==2){/* la campana grande come una piazza, appesa a una roccia sospesa */
  g.position.set(0,0,-104);const m=pezzo(sasso,'#7d8f8a',0,62,0,g);m.scale.set(26,11,22);for(let k=0;k<4;k++){const a=k*PI/2+.6;for(let j=0;j<9;j++){const a1=pezzo(new T.TorusGeometry(1.5,.42,8,18),'#6c5a3c',cos(a)*(5+j*.95),32+j*2.55,sin(a)*(5+j*.95),g,0);a1.rotation.set(0,j%2?PI/2:0,0);a1.scale.y=1.35}}
  const B=gruppo(0,34,0,g),bz=vesti(new T.MeshToonMaterial({color:'#b98a45',gradientMap:grad,side:T.DoubleSide}),'','float ry=vN.y*.8+texture2D(uPen,vN.xz*.03).r*1.2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.62,.54),smoothstep(.42,.6,texture2D(uPen,vN.xy*.017+vN.zz*.01).r));diffuseColor.rgb*=1.-.35*(1.-smoothstep(.0,.12,abs(fract(ry*.16)-.5)-.34));',{p:2,lucido:1,rim:1});
  pezzo(tornio(dolce([[.001,-35],[18,-36.5],[20,-34],[15.4,-25],[12.6,-13],[10.4,-5],[6,-1],[.001,0]]),60),bz,0,0,0,B,0);pezzo(new T.TorusGeometry(13.6,.7,10,60).rotateX(PI/2),toon('#e6c987',{lucido:1,rim:1}),0,-20,0,B,0);pezzo(new T.TorusGeometry(19.4,.9,10,60).rotateX(PI/2),toon('#e6c987',{lucido:1,rim:1}),0,-34.6,0,B,0);pezzo(sfera(3.4,24,18),'#5a4038',0,-38,0,B,0);
  const al=aloneLuce('#ffe39a',70);al.position.y=-30;B.add(al);al.material.opacity=.3;for(let k=0;k<16;k++){const a=k/16*6.283,f=new T.Mesh(sfera(.55,10,8),luceM('#ffe9a8'));f.position.set(cos(a)*14.4,-20,sin(a)*14.4);B.add(f)}
  animati.push(t=>{B.rotation.z=sin(t*.45)*.05;B.rotation.x=sin(t*.37)*.03})}
 if(i==3){/* la scala che sale e non arriva */
  g.position.set(0,-70,-104);const N=330;molti(new T.BoxGeometry(6.4,.62,2.6),toon('#ffffff'),N,(k,o)=>{const a=k*.115,q=15+sin(k*.03)*2;if(k%83>78)return false;o.position.set(cos(a)*q,k*.56,sin(a)*q);o.rotation.y=-a;return['#d8c4b8','#c6b0a8','#e4d2c2'][k%3]});
  const c1=pezzo(new T.CylinderGeometry(6.5,9,190,22,30),toonColonna(),0,92,0,g,0);c1.castShadow=false;molti(new T.BoxGeometry(2.6,4.6,.4),luceM('#ffd9a0'),46,(k,o)=>{const a=k*2.4,y=8+k*3.8;o.position.set(cos(a)*7.6,y,sin(a)*7.6);o.rotation.y=-a+PI/2;o.scale.setScalar(.55)});
  for(let k=0;k<9;k++){const a=k*1.7,y=20+k*18;arcoPietra(cos(a)*21,y,sin(a)*21,5,2,g,'#cbb4ac',0).rotation.y=-a}
  /* scale spezzate che galleggiano intorno */const pz=[];for(let k=0;k<7;k++){const h=gruppo(cos(k*.9)*(34+k%3*7),30+k*17,sin(k*.9)*(30+k%2*9),g);h.rotation.y=k*1.3;for(let j=0;j<8;j++)pezzo(new T.BoxGeometry(4.4,.6,1.5),'#cdb6ac',0,j*.62,j*1.4,h,0);pz.push(h)}animati.push(t=>pz.forEach((h,k)=>{h.position.y=30+k*17+sin(t*.4+k)*1.8;h.rotation.z=sin(t*.3+k*2)*.07}))}
 if(i==4){/* la balena di luce e il suo banco di meduse */
  const W=gruppo(0,0,0,g),pe=vesti(new T.MeshToonMaterial({color:'#2f6fc0',gradientMap:grad,side:T.DoubleSide}),'','float vv=smoothstep(-.15,-.55,normalize(vNw).y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.95,1.),vv);vec2 gg=vec2(atan(vNw.x,vNw.y)*5.,vN.z*.35+vN.x*.35);float pu=smoothstep(.2,.06,length(fract(gg)-.5));diffuseColor.rgb+=vec3(.5,1.,.9)*pu*(1.-vv)*(.7+.3*sin(uT*2.+floor(gg.y)));',{p:1,rim:1,piatto:0});
  const co=tornio(dolce([[.001,-24],[1.4,-18],[3.4,-9],[5.4,0],[5.8,7],[4.6,13],[2.4,16.5],[.001,17.6]]),36).rotateX(PI/2);pezzo(co,pe,0,0,0,W,0).scale.set(1,.86,1);
  const pinna=(l,w,c)=>{const sh=new T.BufferGeometry(),p=[],id=[];for(let a=0;a<=10;a++)for(let b=0;b<=3;b++){const u=a/10;p.push(u*l,sin(u*PI)*.8,(b/3-.5)*w*sin(PI*min(1,u*.75+.25))-u*u*w*c)}for(let a=0;a<10;a++)for(let b=0;b<3;b++){const k=a*4+b;id.push(k,k+1,k+4,k+4,k+1,k+5)}sh.setAttribute('position',new T.Float32BufferAttribute(p,3));sh.setIndex(id);sh.computeVertexNormals();return sh};
  const pi=[-1,1].map(s=>{const q=gruppo(s*4.6,-1.6,5,W);q.scale.x=s;pezzo(pinna(13,5.4,1),pe,0,0,0,q,0);return q}),coda=gruppo(0,0,-23,W);for(const s of[-1,1]){const q=gruppo(0,0,0,coda);q.scale.x=s;pezzo(pinna(9,5,.9),pe,0,0,0,q,0)}
  for(const s of[-1,1]){const o=new T.Mesh(sfera(.42,14,10),luceM('#fff3c0'));o.position.set(s*4.6,-.4,12.4);W.add(o)}const al=aloneLuce('#7fe0ff',46);al.material.opacity=.35;W.add(al);
  animati.push(t=>{const a=t*.055+2.4,q=44;W.position.set(cos(a)*q,-13+sin(t*.21)*7,sin(a)*q);W.rotation.set(-cos(t*.21)*.12,-a,sin(t*.3)*.08);pi.forEach((p,k)=>p.rotation.z=(k?1:-1)*(sin(t*.8)*.32-.1));coda.rotation.x=sin(t*.8-1)*.3});
  const me=toon('#9fd8ff',{transparent:true,opacity:.8,side:T.DoubleSide,piatto:1}),cu=tornio(dolce([[.001,1],[.6,.86],[1,.3],[1.05,-.1],[.86,.02],[.001,.3]]),20),R1=Array.from({length:26},(_,k)=>[h2(k,1)*6.3,18+h2(k,2)*54,-44+h2(k,3)*62,1.2+h2(k,4)*2.8]);const M1=molti(cu,me,26,()=>{}),M2=molti(new T.CylinderGeometry(.05,.012,4.2,4).translate(0,-2,0),luceM('#bff4ff',{transparent:true,opacity:.7}),26*5,()=>{});
  animati.push(t=>{R1.forEach(([a,q,y,s],k)=>{const b=a+t*.012,p=sin(t*1.3+k);const X=cos(b)*q,Y=y+sin(t*.3+k)*3,Z=sin(b)*q;D.rotation.set(0,0,0);D.position.set(X,Y,Z);D.scale.set(s*(1+p*.12),s*(1-p*.16),s*(1+p*.12));D.updateMatrix();M1.setMatrixAt(k,D.matrix);for(let j=0;j<5;j++){D.position.set(X+cos(j*1.257)*s*.55,Y,Z+sin(j*1.257)*s*.55);D.rotation.set(sin(t+k+j)*.18,0,cos(t*.8+k+j)*.18);D.scale.setScalar(s*.8);D.updateMatrix();M2.setMatrixAt(k*5+j,D.matrix)}});M1.instanceMatrix.needsUpdate=M2.instanceMatrix.needsUpdate=true})}
 if(i==5){/* il mare disegnato a matita, con le barchette di carta */
  g.position.y=-9;const ma=new T.Mesh(new T.CircleGeometry(230,64).rotateX(-PI/2),new T.ShaderMaterial({uniforms:{t:U.t,pen:U.pen},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float t;uniform sampler2D pen;void main(){vec2 q=p+vec2(0.,t*.6);float w=sin(q.x*.16+sin(q.y*.05)*2.)*1.5+texture2D(pen,q*.006).r*7.;float v=(q.y+w)*.17,f=fwidth(v),l=1.-smoothstep(.06,.06+f*1.6,abs(fract(v)-.5));l*=smoothstep(.36,.55,texture2D(pen,vec2(q.x*.013,floor(v)*.137)).r);vec3 c=mix(vec3(.972,.958,.92),vec3(.80,.89,.93),smoothstep(.45,.6,texture2D(pen,p*.0035+t*.0006).r));c=mix(c,vec3(.27,.36,.52),l*.8*clamp(1.6-f*3.,0.,1.));gl_FragColor=vec4(mix(c,vec3(.984,.972,.94),smoothstep(90.,215.,length(p))),1.);}`}));g.add(ma);
  linee=true;const ba=[];for(let k=0;k<7;k++){const b=gruppo((h2(k,1)-.5)*120,.3,-40+h2(k,2)*95,g),c=['#fffdf6','#f2c9b8','#cfe0ee'][k%3];b.scale.setScalar(2.6+h2(k,3)*2);const sh=new T.BufferGeometry();sh.setAttribute('position',new T.Float32BufferAttribute([-2,1,0,0,0,.7,2,1,0, -2,1,0,2,1,0,0,0,-.7, -.9,.5,0,.9,.5,0,0,2.1,0, -2,1,0,-.6,0,0,0,0,.7, 2,1,0,0,0,.7,.6,0,0],3));sh.computeVertexNormals();pezzo(sh,toon(c,{side:T.DoubleSide}),0,0,0,b,0);ba.push(b)}linee=false;
  const so=gruppo(-34,52,-60,g);so.add(new T.Mesh(new T.CircleGeometry(13,48),new T.MeshBasicMaterial({color:'#ffd98a',transparent:true,opacity:.85,fog:false})));for(let k=0;k<14;k++){const r=new T.Mesh(new T.PlaneGeometry(.55,7+k%2*4),new T.MeshBasicMaterial({color:'#e8a860',fog:false}));const a=k/14*6.283;r.position.set(cos(a)*(20+k%2*2),sin(a)*(20+k%2*2),0);r.rotation.z=a-PI/2;so.add(r)}
  animati.push(t=>{so.rotation.z=t*.04;ba.forEach((b,k)=>{b.position.y=.4+sin(t*.8+k)*.5;b.rotation.set(sin(t*.7+k)*.08,k*1.3+t*.02,sin(t*.9+k*2)*.1)})})}
 DOVE=LV;senzaOmbra()}
const pow2=x=>x*x;
let _tc;const toonColonna=()=>_tc||(_tc=vesti(new T.MeshToonMaterial({color:'#bba49c',gradientMap:grad}),'','float ry=vN.y*.22,ff=fwidth(ry);diffuseColor.rgb*=1.-.4*(1.-smoothstep(.03,.03+ff*1.5,min(fract(ry),1.-fract(ry))));',{p:2}));
