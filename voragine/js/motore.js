/* Motore grafico: luce a due toni, pennellate, cielo, pareti della voragine */
const $=i=>document.getElementById(i), T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), {sin,cos,PI,abs,floor,min,max,hypot,atan2}=Math;
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
let seme=7; const rnd=()=>(seme=(seme*16807)%2147483647)/2147483647, tra=(a,b)=>a+(b-a)*rnd();
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>max(a,min(b,x)), liscio=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h2=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-floor(s)};
const rumore=(x,y)=>{const i=floor(x),j=floor(y),u=liscio(0,1,x-i),v=liscio(0,1,y-j);return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)*2-1};

/* ---------- Atmosfere: una per capitolo ---------- */
const MOODS=[
 {alto:'#5f97b8',oriz:'#bfd3d8',fondo:'#3f6b80',sole:'#fff0c4',neb:.0062,luce:0,erbaA:'#2c7a35',erbaB:'#74bd48',lum:'#fff6dc',omb:'#56758c',giro:0,nuv:1},
 {alto:'#8a6f86',oriz:'#f0bf86',fondo:'#7a4a5e',sole:'#ffc27a',neb:.0085,luce:.3,erbaA:'#94602c',erbaB:'#e0a848',lum:'#ffe0ac',omb:'#74587f',giro:.62,nuv:0},
 {alto:'#2d4a55',oriz:'#7fa8a0',fondo:'#23444e',sole:'#d8f0c8',neb:.0095,luce:.35,erbaA:'#2f6656',erbaB:'#86b680',lum:'#dcefd2',omb:'#3d5f70',giro:PI,nuv:0},
 {alto:'#6d5f8c',oriz:'#e3b9b4',fondo:'#5d4a7c',sole:'#ffd3c0',neb:.0085,luce:.25,erbaA:'#5f6f5a',erbaB:'#b3b37c',lum:'#ffe6d6',omb:'#6d608f',giro:-.6,nuv:0},
 {alto:'#0b1540',oriz:'#2b7f98',fondo:'#3a1f7a',sole:'#8fd0ff',neb:.0095,luce:1,erbaA:'#2f7f88',erbaB:'#7fdcc4',lum:'#9bd4e2',omb:'#3d5090',giro:0.70,nuv:0},
 {alto:'#f1ece0',oriz:'#fbf8f0',fondo:'#efe8da',sole:'#ffffff',neb:.012,luce:0,erbaA:'#ddd6c6',erbaB:'#f8f4ea',lum:'#ffffff',omb:'#b9b6c4',giro:0,nuv:0}];
const U={strato:{value:0},vic:{value:-999},t:{value:0},neb:{value:.006},oriz:{value:new T.Color()},fondo:{value:new T.Color()},alto:{value:new T.Color()},eroe:{value:V(0,0,0)},luce:{value:0},ea:{value:new T.Color()},eb:{value:new T.Color()},sole:{value:new T.Color()},lum:{value:new T.Color()},omb:{value:new T.Color()},pen:{value:null},prof:{value:1}};

const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
let dpr=min(devicePixelRatio,2); R.setPixelRatio(dpr);
R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
let DOVE; /* gruppo in cui finiscono gli oggetti creati */
const S=new T.Scene(), cam=new T.PerspectiveCamera(50,1,.1,900);

/* ---------- Materiali a tinte piatte, con nebbia che cambia con la quota ---------- */
const rampa=new Uint8Array(64).map((_,i)=>i*4);const grad=new T.DataTexture(rampa,64,1,T.LuminanceFormat);grad.minFilter=grad.magFilter=T.LinearFilter;grad.needsUpdate=true;
/* pennellate: una trama ripetibile che dà ai fondali l'aspetto dipinto a mano */
{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,512,512);
 for(let i=0;i<2600;i++){const f=1-i/2600,w=8+f*70*rnd(),h=2+f*13*rnd(),v=rnd()<.5?0:255,a=(rnd()-.5)*.9,px=rnd()*512,py=rnd()*512;x.fillStyle=`rgba(${v},${v},${v},${.05+rnd()*.1})`;for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(px+ox<-90||px+ox>602||py+oy<-90||py+oy>602)continue;x.beginPath();x.ellipse(px+ox,py+oy,w,h,a,0,7);x.fill()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;U.pen.value=t}
const nebV=`vec4 nW=vec4(transformed,1.);
#ifdef USE_INSTANCING
nW=instanceMatrix*nW;
#endif
vN=(modelMatrix*nW).xyz;`;
/* guardando giù si riconoscono gli strati che verranno: ognuno ha il suo colore */
const fasce=`vec3 fascia(float y){float q=clamp(uStrato+max(0.,-y-24.)/62.,0.,5.);vec3 r=mix(vec3(.47,.64,.66),vec3(.90,.66,.40),smoothstep(.15,.85,q));r=mix(r,vec3(.36,.66,.58),smoothstep(1.15,1.85,q));r=mix(r,vec3(.70,.56,.80),smoothstep(2.15,2.85,q));r=mix(r,vec3(.24,.50,.86),smoothstep(3.15,3.85,q));return mix(r,vec3(.93,.95,.90),smoothstep(4.2,4.9,q));}
`;
const nebF=`float nd=distance(vN,cameraPosition),giu=max(0.,-vN.y-14.);float nf=1.-exp(-nd*uNeb*.55-giu*.0026*uProf);nf=min(nf,mix(1.,.74,smoothstep(10.,80.,giu)));
gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(mix(uFondo,uOriz,smoothstep(-95.,18.,vN.y)),fascia(vN.y),smoothstep(6.,60.,giu)),clamp(nf,0.,1.));`;
/* Luce da cartone: due soli toni, con l'ombra colorata. p = quanto è dipinto, piatto = mai in ombra, omb = forza dell'ombra */
const pitt=p=>`vec3 na=abs(normalize(vNw));vec3 pw=vN*${p<2?'vec3(.21)':p<3?'vec3(.085,.022,.085)':'vec3(.05,.014,.05)'};float br=texture2D(uPen,pw.xz).r*na.y+texture2D(uPen,pw.xy).r*na.z+texture2D(uPen,pw.zy).r*na.x;br=clamp((br/(na.x+na.y+na.z)-.5)*1.9+.5,0.,1.);`;
const cel=o=>`${o.p?pitt(o.p):'float br=.5;'}vec3 bs=diffuseColor.rgb*(.74+.52*br);float lu=dot(outgoingLight,vec3(1.))/max(.001,dot(diffuseColor.rgb,vec3(1.)));
${o.prato?'float mu=smoothstep(.42,.62,normalize(vNw).y+(br-.5)*.7);bs=mix(bs,mix(uEa,uEb,br*.9)*1.,mu*(1.-smoothstep(-20.,-60.,vN.y)));bs=mix(bs,fascia(vN.y)*(.75+.5*br),mu*smoothstep(-20.,-60.,vN.y));':''}
float li=${o.vero?'smoothstep(.6,1.12,lu)':o.piatto?'1.':`smoothstep(${o.p?'.8,.95':'.865,.89'},lu+(br-.5)*.3)`};${o.macchie?'float mk=texture2D(uPen,vN.xz*.017+vec2(.37,.1)).r;li*=smoothstep(.43,.5,mk+smoothstep(9.,2.,distance(vN.xz,vec2(1.,-19.)))*.12);':''}gl_FragColor.rgb=bs*mix(mix(uLum,uOmb,${(o.omb??1).toFixed(2)}),uLum,li)+vec3(1.,.55,.2)*bs*clamp(lu-1.22,0.,.8);
${o.piatto?'':'gl_FragColor.rgb*=mix(.8,1.07,smoothstep(.5,1.2,lu));'}
${o.vero?`vec3 vk=normalize(vViewPosition);float bo=pow(1.-clamp(dot(normal,vk),0.,1.),3.);${o.pelle?'gl_FragColor.rgb+=bs*vec3(.3,.07,.03)*li*(1.-li)*2.;':''}gl_FragColor.rgb+=(bs*.5+.05)*uLum*bo*(.12+.4*li);float hs=pow(clamp(dot(reflect(-vk,normal),normalize(vec3(-.4,.7,.6))),0.,1.),${o.luce||12}.);gl_FragColor.rgb+=uLum*hs*${(o.forza??.08).toFixed(3)}*li;`:''}
${o.rim?`vec3 vd0=normalize(vViewPosition);float rm=pow(1.-clamp(dot(normal,vd0),0.,1.),3.);gl_FragColor.rgb+=(bs*.7+.12)*uLum*rm*(.25+.6*li);`:''}
${o.lucido?`float sp=dot(reflect(-vd0,normal),normalize(vec3(-.45,.75,.5)));gl_FragColor.rgb+=uLum*(smoothstep(.9,.94,sp)*.5+smoothstep(.2,.9,sp)*.1);gl_FragColor.rgb*=mix(1.,.72,smoothstep(-.1,-.7,sp));`:''}`;
/* nei primi piani la pianta che sta tra l'obiettivo e chi parla non si disegna */
const pianta=`
#ifdef USE_INSTANCING
if((viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z>-uVic)gl_Position=vec4(2.,2.,2.,1.);
#endif
`;
function vesti(m,vtx='',frag='',o={}){const nudo=m.isMeshBasicMaterial;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.t,uNeb:U.neb,uProf:U.prof,uOriz:U.oriz,uFondo:U.fondo,uEroe:U.eroe,uLuce:U.luce,uEa:U.ea,uEb:U.eb,uLum:U.lum,uOmb:U.omb,uPen:U.pen,uVic:U.vic,uStrato:U.strato});
  const nw=o.p?`vec3 nn=objectNormal;
#ifdef USE_INSTANCING
nn=mat3(instanceMatrix)*nn;
#endif
vNw=mat3(modelMatrix)*nn;`:'';
  s.vertexShader='varying vec3 vN,vNw;uniform float uT,uVic;uniform vec3 uEroe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vtx).replace('#include <fog_vertex>',nw+nebV+pianta);
  s.fragmentShader=s.fragmentShader.replace(/\( gl_FrontFacing \) \? (\w+) : \w+/g,'$1');
  s.fragmentShader='varying vec3 vN,vNw;uniform sampler2D uPen;uniform float uNeb,uT,uLuce,uProf,uStrato;uniform vec3 uOriz,uFondo,uEa,uEb,uLum,uOmb;\n'+fasce+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+frag).replace('#include <fog_fragment>',(nudo?'':cel(o))+nebF)};
 m.customProgramCacheKey=()=>vtx+'|'+frag+JSON.stringify(o)+nudo; return m}
const cache={}; let linee=false; /* solo i personaggi hanno il contorno, come nei cartoni */
const toon=(c,o={})=>{const k=c+linee+JSON.stringify(o);return cache[k]||(cache[k]=(({p=linee?0:1,piatto,omb,prato,lucido,rim=linee&&!piatto,...q})=>vesti(new T.MeshToonMaterial({color:c,gradientMap:grad,...q}),'','',{p,piatto,omb,prato,lucido,rim}))(o))};
/* roccia incisa: strati, crepe e facce a tinta piatta, col tratto sottile qualunque sia la distanza */
const roccia=`vec3 wr=abs(vNw)+.0001;float wz=wr.z/(wr.x+wr.z);wz=smoothstep(.3,.7,wz);
float g1=mix(texture2D(uPen,vN.zy*vec2(.011,.016)).r,texture2D(uPen,vN.xy*vec2(.011,.016)).r,wz),g2=mix(texture2D(uPen,vN.zy*vec2(.026,.013)+g1*.35).r,texture2D(uPen,vN.xy*vec2(.026,.013)+g1*.35).r,wz);
float par=1.-smoothstep(.35,.7,normalize(vNw).y),lum=dot(diffuseColor.rgb,vec3(.33)),fondo=smoothstep(-18.,-62.,vN.y);diffuseColor.rgb=mix(diffuseColor.rgb,fascia(vN.y)*(.5+.75*lum),fondo*.72);
float ss=vN.y*.21+g1*6.,fw=fwidth(ss),st=fract(ss);diffuseColor.rgb*=mix(1.,mix(.86,1.12,smoothstep(.0,fw+.02,st-.45)),par);
float sl=1.-smoothstep(.02,.02+fw*1.3,min(st,1.-st)*.6);diffuseColor.rgb*=1.-.42*sl*par*clamp(1.4-fw*2.4,0.,1.);
float fc=fwidth(g2)+.0004,cr=1.-smoothstep(.5,1.7,abs(g2-.44)/fc);diffuseColor.rgb*=1.-.4*cr*par*clamp(1.-fc*9.,0.,1.);diffuseColor.rgb*=1.+.16*par*smoothstep(-fc,fc,g2-.56);`;
const toonV=vesti(new T.MeshToonMaterial({vertexColors:true,gradientMap:grad}),'',roccia,{p:3,prato:1});
const luceM=(c,o={})=>vesti(new T.MeshBasicMaterial({color:c,...o}));
const bordi={};
const bordo=t=>bordi[t]||(bordi[t]=vesti(new T.MeshBasicMaterial({color:'#54353a',side:T.BackSide}),`transformed+=normalize(normal)*${(t*.62).toFixed(4)};`));
function pezzo(geo,mat,x=0,y=0,z=0,su=DOVE,filo=.014){const m=new T.Mesh(geo,typeof mat=='string'?toon(mat):mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=m.material.side!=T.DoubleSide;su.add(m);
 if(geo.foglie){m.material=foglia(mat);m.customDepthMaterial=ombraF}
 if(filo&&linee&&!mat.nudo){const o=new T.Mesh(geo,bordo(filo));m.add(o)}return m}
const gruppo=(x=0,y=0,z=0,su=DOVE)=>{const g=new T.Group();g.position.set(x,y,z);su.add(g);return g};
const sfera=(r,a=20,b=14)=>new T.SphereGeometry(r,a,b);
const tornio=(p,n=24)=>{let area=0;p.forEach((q,i)=>{const w=p[(i+1)%p.length];area+=q[0]*w[1]-w[0]*q[1]});if(area<0)p=[...p].reverse();const g=new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),n);g.computeVertexNormals();return g};
const capsula=(r1,r2,l)=>{const p=[];for(let i=0;i<=6;i++){const a=-PI/2+i/6*PI/2;p.push([max(.0001,cos(a)*r2),-l+sin(a)*r2])}for(let i=0;i<=6;i++){const a=i/6*PI/2;p.push([max(.0001,cos(a)*r1),sin(a)*r1])}return tornio(p,14)};
function sbozza(g,f,s){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+f*rumore(x*s+y*s*.7+9,z*s-y*s*.6+4);p.setXYZ(i,x*k,y*(1+(k-1)*.5),z*k)}g.computeVertexNormals();return g}

const tela=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
/* ---------- Cielo ---------- */
const cielo=new T.Mesh(new T.SphereGeometry(700,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:U.alto,o:U.oriz,f:U.fondo,l:U.luce,t:U.t,s:U.sole},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 a,o,f,s;uniform float l,t;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
 float fb(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
 void main(){vec3 v=normalize(d);vec3 c=mix(o,a,smoothstep(.0,.62,v.y));
 vec2 p=v.xz/(v.y+.28)*1.7+vec2(t*.006,0.);float k=fb(p*vec2(1.,1.6));
 float m=smoothstep(.52,.56,k)*smoothstep(.02,.2,v.y);float m2=smoothstep(.6,.63,k)*smoothstep(.02,.2,v.y);
 c=mix(c,mix(o,vec3(1.),.35),m*.55*(1.-l*.8));c=mix(c,mix(s,vec3(1.),.6),m2*.6*(1.-l*.85));
 vec2 g=floor(vec2(atan(v.z,v.x)*70.,v.y*85.));vec2 q=fract(vec2(atan(v.z,v.x)*70.,v.y*85.))-.5;
 c+=step(.975,h(g))*smoothstep(.22,.0,length(q))*l*smoothstep(.1,.4,v.y)*(.6+.4*sin(t*2.+h(g+3.)*40.));
 gl_FragColor=vec4(c,1.);}`})); cielo.frustumCulled=false; S.add(cielo);

const sole=new T.DirectionalLight('#fff',.7), emi=new T.HemisphereLight('#fff','#fff',.5); S.add(sole,sole.target,emi);
sole.castShadow=true; sole.shadow.mapSize.set(2048,2048); Object.assign(sole.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:110}); sole.shadow.bias=-.0006; sole.shadow.normalBias=.05;

/* il mondo lontano gira attorno al centro della voragine: ogni capitolo ha un panorama diverso */
const perno=new T.Group(),mondo=new T.Group();perno.position.z=-98;mondo.position.z=98;perno.add(mondo);S.add(perno);DOVE=mondo;
const dolce0=p=>new T.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0))).getPoints(28).map(q=>[max(.001,q.x),q.y]);
/* ---------- La voragine: pareti a gradoni ---------- */
const CZ=-98, RG=125, PASSO=34, col=new T.Color(), col2=new T.Color();
const raggio=(a,n,y)=>RG+n*7+rumore(cos(a)*5+n*3,sin(a)*5+n)*5+rumore(cos(a)*17+y*.09,sin(a)*17+y*.02)*3+abs(rumore(cos(a)*34,sin(a)*34+n))*7-3;
const scalino=(a,n)=>raggio(a,n,n*PASSO);
{const N=340,righe=[];
 for(let n=3;n>=-11;n--){righe.push([n,1,'e'],[n,.97,'e']);for(const k of n>-5?[.88,.7,.55,.4,.25,.12,.02]:[.84,.5,.2,.02])righe.push([n,k,'r'])}
 const P=righe.map(([n,k])=>Array.from({length:N+1},(_,i)=>{const a=i%N/N*PI*2,y=(n-1+k)*PASSO+rumore(a*9,n)*1.1*(k>.9?1:0),r=raggio(a,n,y)-(k>.96&&k<1?.9:0);return[cos(a)*r,y,CZ+sin(a)*r]}));
 const pos=[],cc=[],idx=[],rocce=['#8fa5a6','#7b9299','#9fb0aa','#6d858f','#879c9b'];
 righe.forEach(([n,k],j)=>{for(let i=0;i<=N;i++){pos.push(...P[j][i]);const a=i%N/N*PI*2;col.set(rocce[(floor(k*5+rumore(a*6,n+k*2)*1.6)+n*2+90)%5]);if(k>.5&&rumore(a*31,n*3)>.25-(k-.5)*1.4)col.set('#56805c');if(k<.1)col.set('#6f7f86');cc.push(col.r,col.g,col.b);
  if(j<righe.length-1&&i<N){const q=j*(N+1)+i,w=q+N+1;idx.push(q,w,q+1,q+1,w,w+1)}}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(idx);g.computeVertexNormals();
 DOVE.add(new T.Mesh(g,toonV))}
const D=new T.Object3D();
function molti(geo,mat,n,f,ombra=false){const m=new T.InstancedMesh(geo,mat,n);let k=0;for(let i=0;i<n;i++){D.rotation.set(0,0,0);D.scale.set(1,1,1);const c=f(i,D);if(c===false)continue;D.updateMatrix();m.setMatrixAt(k,D.matrix);if(c)m.setColorAt(k,col.set(c));k++}m.count=k;m.frustumCulled=false;m.castShadow=ombra;m.receiveShadow=ombra;DOVE.add(m);return m}
/* divide un gruppo di copie ferme in riquadri: quelli fuori dall'inquadratura non si disegnano affatto */
function riquadri(m,passo){const c={},e=m.instanceMatrix.array,su=m.parent;m.geometry.computeBoundingSphere();const bs=m.geometry.boundingSphere,rg=bs.radius+bs.center.length();
 for(let i=0;i<m.count;i++){const k=floor(e[i*16+12]/passo)+','+floor(e[i*16+13]/passo/2)+','+floor(e[i*16+14]/passo);(c[k]=c[k]||[]).push(i)}
 const o=Object.values(c).map(l=>{const g=new T.BufferGeometry();g.index=m.geometry.index;Object.assign(g.attributes,m.geometry.attributes);const q=new T.InstancedMesh(g,m.material,l.length),b=new T.Box3();let s=0;
  l.forEach((i,j)=>{q.instanceMatrix.array.set(e.subarray(i*16,i*16+16),j*16);if(m.instanceColor){if(!q.instanceColor)q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(l.length*3),3);q.instanceColor.array.set(m.instanceColor.array.subarray(i*3,i*3+3),j*3)}
   b.expandByPoint(col3.set(e[i*16+12],e[i*16+13],e[i*16+14]));for(const a of[0,4,8])s=max(s,hypot(e[i*16+a],e[i*16+a+1],e[i*16+a+2]))});
  g.boundingSphere=b.getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=rg*s+.6;q.castShadow=m.castShadow;q.receiveShadow=m.receiveShadow;su.add(q);return q});
 su.remove(m);return o}
const col3=new T.Vector3();
const muschio=sbozza(new T.IcosahedronGeometry(1,2),.3,2.2);
const fogliaT=tela(256,256,x=>{for(let i=0;i<120;i++){const a=rnd()*6.3,q=Math.sqrt(rnd())*96,v=floor(178+77*(i/120)*(.6+.4*rnd()));x.save();x.translate(128+cos(a)*q,128+sin(a)*q);x.rotate(a+(rnd()-.5)*1.6);x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(-17,0);x.quadraticCurveTo(0,-13,21,0);x.quadraticCurveTo(0,13,-17,0);x.fill();x.restore()}});
const ombraF=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:fogliaT,alphaTest:.5});
function fronde(n,l){const pos=[],nor=[],uv=[],q=new T.Quaternion(),v=V(0,0,0);for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.4,r=Math.sqrt(1-y*y),d=V(cos(a)*r,y,sin(a)*r);q.setFromUnitVectors(V(0,0,1),d.clone().add(V(tra(-.5,.5),tra(-.3,.5),tra(-.5,.5))).normalize());const s=l*tra(.8,1.2);
 for(const [a0,b0] of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){v.set(a0*s,b0*s,0).applyQuaternion(q).addScaledVector(d,.62);pos.push(v.x,v.y,v.z);const nn=v.clone().normalize().lerp(d,.5);nor.push(nn.x,nn.y,nn.z);uv.push(a0*.5+.5,b0*.5+.5)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.foglie=true;return g}
const fogliaC={},foglia=c=>fogliaC[c]||(fogliaC[c]=vesti(new T.MeshLambertMaterial({color:c,map:fogliaT,alphaTest:.5,side:T.DoubleSide}),'float ve=sin(uT*1.3+position.x*3.+position.y*2.)*.025;transformed.x+=ve;transformed.y+=ve*.5;','',{p:1,omb:.8})), chioma=fronde(46,.52), cespo=fronde(15,.72);
riquadri(molti(cespo,foglia('#ffffff'),1900,(i,o)=>{const n=floor(tra(-6,4)),a=rnd()*PI*2,r=scalino(a,n)+tra(1,5.5),s=tra(1.3,4);o.position.set(cos(a)*r,n*PASSO+s*.5,CZ+sin(a)*r);if(hypot(o.position.x,o.position.z)<44)return false;o.scale.set(s,s*tra(.8,1.3),s);o.rotation.y=rnd()*6;return col.set(['#3f7354','#5a8a55','#356a5c','#6f9858'][i%4]).lerp(col2.set('#5a57b0'),clamp(-n/8)).getStyle()}),70);
/* case sull'orlo, lontane: danno la scala */
{const cg=new T.BoxGeometry(1,1,1),tg=new T.ConeGeometry(.85,1,4);tg.rotateY(PI/4);const pos=[];
 for(let i=0;i<70;i++){const a=-PI/2+tra(-.8,.8),n=i%4?1:0,r=scalino(a,n)+tra(1.5,5),s=tra(1.8,3.2);pos.push([cos(a)*r,n*PASSO,CZ+sin(a)*r,s,a])}
 molti(cg,toon('#ffffff'),70,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1]+p[3]*.7,p[2]);o.scale.set(p[3],p[3]*1.6,p[3]);o.rotation.y=p[4];return['#fff3dc','#f5dfc0','#ffe9d0'][i%3]});
 molti(tg,toon('#ffffff'),70,(i,o)=>{const p=pos[i];o.position.set(p[0],p[1]+p[3]*1.95,p[2]);o.scale.set(p[3]*1.05,p[3]*.95,p[3]*1.05);o.rotation.y=p[4];return['#e0694f','#e88a4a','#c9566a'][i%3]});
 molti(new T.PlaneGeometry(.3,.4),luceM('#ffe59a'),70,(i,o)=>{const p=pos[i],a=p[4];o.position.set(p[0]-cos(a)*p[3]*.52,p[1]+p[3]*.85,p[2]-sin(a)*p[3]*.52);o.rotation.y=-a-PI/2;o.scale.setScalar(p[3])})}

/* ---------- Guglie di roccia nel vuoto, con ponti ---------- */
const guglie=[[-42,-6,-78,9],[40,36,-74,9],[-7,-12,-104,12],[70,58,-118,13],[-74,50,-122,14],[24,62,-150,10],[-27,40,-140,8]];
const gruppiG=[];for(const [x,y,z,r] of guglie){DOVE=new T.Group();mondo.add(DOVE);gruppiG.push({g:DOVE,x,z,r});
 const g=new T.CylinderGeometry(r,r*.8,420,26,64),p=g.attributes.position,cc=[];
 for(let i=0;i<p.count;i++){const yy=p.getY(i),a=atan2(p.getZ(i),p.getX(i)),k=1+.2*rumore(cos(a)*2+yy*.07+x,sin(a)*2+yy*.05)+.08*(abs(floor(yy/19))%2);if(hypot(p.getX(i),p.getZ(i))>.1){p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
  if(yy>206)col.set('#86c55b');else col.set(['#8fa3a2','#7c9298','#9aaba4'][abs(floor(yy/11+rumore(a*3,yy*.1)*2))%3]);cc.push(col.r,col.g,col.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.computeVertexNormals();const m=new T.Mesh(g,toonV);m.receiveShadow=false;m.position.set(x,y-210,z);DOVE.add(m);
 for(let i=0;i<9;i++){const a=rnd()*6.3,s=tra(1.6,3.4),c=pezzo(cespo,['#3f7354','#356a5c','#4f8055'][i%3],x+cos(a)*r*1.02,y-tra(4,70),z+sin(a)*r*1.02,DOVE,0);c.scale.set(s,s*.8,s);c.castShadow=false}
 for(let i=0;i<7;i++){const a=rnd()*6.3,s=tra(1.5,3.2),q=tra(.35,.8)*r;const c=pezzo(chioma,['#4f8a55','#7ba85a','#467f63'][i%3],x+cos(a)*q,y+s*.6,z+sin(a)*q,DOVE,0);c.scale.set(s,s*1.1,s);c.castShadow=false}}
DOVE=mondo;
function arcoPietra(x,y,z,r,sp,su=DOVE,c='#cfc4b4',filo=.03){const g=gruppo(x,y,z,su);for(let i=0;i<11;i++){const a=i/10*PI,b=pezzo(new T.BoxGeometry(sp*1.05,r*.33,sp*1.2),c,cos(a)*r,sin(a)*r+r*1.1,0,g,filo);b.rotation.z=a+tra(-.04,.04)}
 for(const s of[-1,1])for(let k=0;k<3;k++){const b=pezzo(new T.BoxGeometry(sp*1.15,r*.4,sp*1.3),c,s*r,r*(.17+k*.39),0,g,filo);b.rotation.y=tra(-.08,.08)}return g}
arcoPietra(-42,-6,-78,5,2.4,gruppiG[0].g,'#9fb0ae',.06);arcoPietra(-9,-26,-104,8,3.4,gruppiG[2].g,'#c6bccb',.08);

/* ---------- Cascate ---------- */
const acqua=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{t:U.t,o:U.oriz,f:U.fondo,nb:U.neb,l:U.luce,pr:U.prof,uStrato:U.strato,tin:{value:new T.Vector4(1,1,1,0)}},
 vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`uniform float uStrato;${fasce}varying vec2 u;varying vec3 w;uniform float t,nb,l,pr;uniform vec3 o,f;uniform vec4 tin;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
 float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
 void main(){float k=n(vec2(u.x*9.,w.y*.22+t*2.2))*.6+n(vec2(u.x*22.,w.y*.4+t*3.4))*.4;vec3 c=mix(vec3(.42,.78,.93),vec3(1.),step(.5,k)*.75+.1);c=mix(c,vec3(.35,.95,1.),l*.4);c=mix(c,tin.rgb*(.45+.75*c.r),tin.a);
 float b=smoothstep(0.,.16+.1*k,u.x)*smoothstep(0.,.16+.1*k,1.-u.x);float nf=1.-exp(-distance(w,cameraPosition)*nb*.4-max(0.,-w.y-10.)*.0016*pr);
 gl_FragColor=vec4(mix(c,mix(mix(f,o,smoothstep(-95.,18.,w.y)),mix(fascia(w.y),vec3(1.),.35),smoothstep(-20.,-70.,w.y)),nf),step(.4,b)*.93);}`});
for(const [a,l,n0,n1] of[[-PI/2-.16,9,3,-9],[-PI/2+.2,5,3,-4],[-PI/2-.6,8,3,-8],[-PI/2+.62,7,3,-9],[-2.7,6,3,-5],[-.35,5,2,-3],[1.9,3.4,2,1]])for(let n=n0;n>=n1;n--){const r=scalino(a,n)-1.9,m=new T.Mesh(new T.PlaneGeometry(l*(1+(n0-n)*.06),PASSO+1.5),acqua);m.position.set(cos(a)*r,n*PASSO-PASSO/2+.6,CZ+sin(a)*r);m.rotation.y=-a-PI/2;DOVE.add(m)}

DOVE=S;
/* ---------- Raggi, bruma, nuvole ---------- */
const alone=tela(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff80');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128)});
const fascio=tela(128,256,(x)=>{for(let i=0;i<128;i++){x.fillStyle=`rgba(255,255,255,${sin(i/127*PI)**2})`;x.fillRect(i,0,1,256)}x.globalCompositeOperation='destination-in';const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#fff0');g.addColorStop(.25,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,256)});
const raggi=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(16+i*3,170),new T.MeshBasicMaterial({map:fascio,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.2}));m.position.set(-62+i*25,-10,-88-i%3*22);m.rotation.z=-.34;S.add(m);raggi.push(m)}
const brume=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.PlaneGeometry(190,190),new T.MeshBasicMaterial({map:alone,transparent:true,depthWrite:false,opacity:.12}));m.rotation.x=-PI/2;m.position.set(tra(-45,45),-90-i*70,CZ+tra(-30,30));S.add(m);brume.push(m)}
const nuvG=sbozza(new T.IcosahedronGeometry(1,3),.16,1.6), nuvM=toon('#ffffff',{omb:.38,p:2});
DOVE=mondo;const nuvole=molti(nuvG,nuvM,110,(i,o)=>{const c=floor(i/11),a=-PI/2+(c-4.5)*.27,q=i%11-5,s=(13-abs(q)*1.9)*tra(.8,1.15);o.position.set(cos(a)*330+q*9.5*-sin(a),108+h2(c,3)*40+s*.45,CZ+sin(a)*330+q*9.5*cos(a));o.scale.set(s*1.2,s,s)});
DOVE=S;

/* ---------- Dentro l'abisso: quello che si vede affacciandosi ---------- */
const moti=[];/* si muovono sempre, in ogni strato */
const vuoto=new T.Group();DOVE=vuoto;S.add(vuoto);
/* il fondo: un lago di luce che gira piano */
const lago=new T.Mesh(new T.CircleGeometry(120,64).rotateX(-PI/2),new T.ShaderMaterial({uniforms:{t:U.t,pen:U.pen},
 vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float t;uniform sampler2D pen;void main(){float r=length(p)/62.,a=atan(p.y,p.x);float g=a+log(r+.03)*2.6+t*.07;vec2 q=vec2(cos(g),sin(g))*r;
 float k=texture2D(pen,q*.55+.5).r*.6+texture2D(pen,q*1.3+t*.004).r*.4;float b=.5+.5*sin(g*3.+k*5.);vec3 c=mix(vec3(.16,.62,.98),vec3(.66,.95,1.),smoothstep(.45,.5,b));c=mix(c,vec3(1.,.93,.70),smoothstep(.62,.66,b*k*1.9));
 c=mix(vec3(1.,.99,.92),c,smoothstep(.05,.5,r+(k-.5)*.25));gl_FragColor=vec4(c,1.);}`}));lago.position.set(0,-392,CZ);vuoto.add(lago);
/* bagliore che sale dal fondo */
const luceFondo=[0,1].map(i=>{const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:alone,color:['#fff2c8','#8fd8ff'][i],transparent:true,opacity:[.75,.4][i],depthWrite:false,blending:T.AdditiveBlending}));m.scale.set([120,210][i],1,[120,210][i]);m.position.set(0,[-370,-270][i],CZ);vuoto.add(m);return m});
/* isole sospese a spirale: roccia, prato, alberi, un filo d'acqua */
const ISOLE=Array.from({length:22},(_,i)=>{const y=-26-i*14.5+tra(-5,5),a=i*2.05+.6,R0=(RG+y/PASSO*7)*tra(.34,.66),s=tra(4.5,9.5);return[cos(a)*R0,y,CZ+sin(a)*R0,s]});
{const cono=sbozza(tornio(dolce0([[.001,-1.9],[.22,-1.5],[.5,-.75],[.86,-.3],[1,-.06],[.96,0],[.001,0]]),30),.16,1.6),cg=cono.attributes.position,cc=[];for(let i=0;i<cg.count;i++){col.set(['#9aa39c','#7f8c90','#b3aa9c'][abs(floor(cg.getY(i)*7+rumore(cg.getX(i)*3,cg.getZ(i)*3)*1.4))%3]);cc.push(col.r,col.g,col.b)}cono.setAttribute('color',new T.Float32BufferAttribute(cc,3));
 molti(cono,toonV,ISOLE.length,(i,o)=>{const[x,y,z,s]=ISOLE[i];o.position.set(x,y,z);o.rotation.y=i;o.scale.set(s,s*1.15,s)});
 molti(chioma,foglia('#ffffff'),ISOLE.length*6,(i,o)=>{const[x,y,z,s]=ISOLE[floor(i/6)],a=i*2.4,q=s*tra(.1,.72),k=s*tra(.2,.36);o.position.set(x+cos(a)*q,y+k*.75,z+sin(a)*q);o.scale.set(k,k*1.15,k);const p=y<-300?['#bfe8ff','#eaf8ff']:y<-215?['#c48ad8','#e6b0dc']:y<-150?['#3f9a86','#7ac8a0']:y<-82?['#d9862c','#f0b44a']:['#4f8a55','#86b85a'];return p[i%2]});
 for(let i=0;i<ISOLE.length;i+=2){const[x,y,z,s]=ISOLE[i],h=tra(34,60),m=new T.Mesh(new T.PlaneGeometry(s*.42,h),acqua);const a=atan2(-x,-(z-CZ));m.position.set(x+sin(a)*s*.96,y-h/2+.3,z+cos(a)*s*.96);m.rotation.y=a;vuoto.add(m)}}
/* mare di nuvole, ad anello lungo le pareti: in mezzo resta il pozzo */
const mari=[[-66,46],[-168,40],[-262,30]].map(([y,n],j)=>{const g=gruppo(0,y,CZ,vuoto);DOVE=g;molti(nuvG,toon('#ffffff',{omb:.5,p:2,piatto:1}),n*2,(i,o)=>{const a=i/(n*2)*PI*2+tra(-.06,.06),R0=(RG+y/PASSO*7)*(i%2?tra(.86,.97):tra(.72,.88)),s=tra(5,11)*(1-j*.12);o.position.set(cos(a)*R0,tra(-3,3),sin(a)*R0);o.scale.set(s*1.5,s*.55,s*1.2);o.rotation.y=a});DOVE=vuoto;moti.push(t=>g.rotation.y=t*.006*(j%2?-1:1));return g});
/* cristalli accesi nelle pareti */
molti(new T.OctahedronGeometry(1,0),luceM('#ffffff'),420,(i,o)=>{const n=-floor(tra(1,11)),a=rnd()*PI*2,r=scalino(a,n)+tra(.2,2.2),s=tra(.35,1.15);o.position.set(cos(a)*r,n*PASSO+s*1.3,CZ+sin(a)*r);o.scale.set(s*.55,s*2.1,s*.55);o.rotation.set(tra(-.4,.4),rnd()*3,tra(-.4,.4));const q=(-n*PASSO-24)/62;return['#c9fff0','#ffd98a','#9ff5c8','#ffb8f0','#9fe0ff','#fffbe6'][clamp(Math.round(q),0,5)]});
/* stormi che girano nel vuoto */
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.55, 0,0,-.45, 1.5,0,-.25, 0,0,.55, -1.5,0,-.25, 0,0,-.45],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(6).fill([0,1,0]).flat(),3));
 const m=vesti(new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide}),'transformed.y+=abs(position.x)*sin(uT*6.+instanceMatrix[3].x*3.+instanceMatrix[3].z)*.55;');
 [[-22,52,1],[-48,38,-1],[-104,44,1],[6,60,-1]].forEach(([y,R0,v],j)=>{const u=gruppo(0,y,CZ,vuoto);DOVE=u;molti(g,m,26,(i,o)=>{const a=-j*1.7+(i%13)*.034+(i>12?.02:0),f=i%13*.9*(i%2?1:-1);o.position.set(cos(a)*(R0+f),tra(-1.6,1.6),sin(a)*(R0+f));o.rotation.y=v>0?-a+PI:-a;o.scale.setScalar(tra(.42,.7))});DOVE=vuoto;moti.push(t=>u.rotation.y=-t*.07*v)})}
DOVE=S;
