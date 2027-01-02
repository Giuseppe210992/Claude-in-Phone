/* La vecchia torre: muro di pietra, scala a chiocciola tutta attorno con la ringhiera, terrazza coi merli e una lanterna in cima.
   Nasce dal vuoto accanto a una terrazza, su una roccia che scende nell'abisso, così non tocca quello che la gente ha costruito.
   Negli anelli che ce l'hanno c'è sempre: prima della prova, durante e dopo. */
const TOR={R:2.3,S:3.2,F:3.88,B:4.7,passo:.225,alza:.3};/* muro, mezzo della scala, ringhiera, piede; giro e salita di ogni gradino */
let suTorre=-1;
/* un posto lungo l'orlo, lontano da ponti e altre terre */
function postoTorre(T0){const v0=atan2(T0.x,T0.z-CZ);let meglio=null,mv=-1e9;for(let i=0;i<32;i++){const a=v0+(i%2?1:-1)*Math.ceil(i/2)*.196,sx=sin(a),cz=cos(a);let d=3;while(inTerra(T0.x+sx*d,T0.z+cz*d,.15)&&d<40)d+=.15;const e=d,D=e+TOR.B-1.1,x=T0.x+sx*D,z=T0.z+cz*D;
  if(hypot(x,z-CZ)>RG-14)continue;/* solo il lato verso la terrazza può toccare terra */let tocca=0;for(let k=0;k<24;k++){const b=k/24*6.283,dx=sin(b),dz=cos(b);if(dx*-sx+dz*-cz<.45&&inTerra(x+dx*TOR.B,z+dz*TOR.B,-1))tocca++;if(k%2&&dx*-sx+dz*-cz<.45&&inTerra(x+dx*(TOR.B+3),z+dz*(TOR.B+3),-1))tocca+=.5}
  let pt=99;for(const p of ponti)for(let k=0;k<=12;k++)pt=min(pt,hypot(x-lerp(p.a[0],p.b[0],k/12),z-lerp(p.a[1],p.b[1],k/12)));
  const pre=[T0.x+sx*(e-1.9),T0.z+cz*(e-1.9)],v=-tocca*6-max(0,9-pt)*4-(libero(...pre,.8)?0:9)-i*.12;if(v>mv){mv=v;meglio={x,z,a,pre,orlo:[T0.x+sx*(e-.7),T0.z+cz*(e-.7)]}}}return meglio}
/* g da 0 a 1: più si scende, più la torre è alta e la scala è rotta */
function creaTorre(T0,n,g){const Q0=postoTorre(T0),{x:cx,z:cz}=Q0,y0=suolo(...Q0.orlo)+.28,N=30+floor(g*20),sx=n%2?1:-1,m=muratore(),R=TOR.R,top=y0+N*TOR.alza+TOR.alza,a0=Q0.a+PI+sx*.95;
 const pie='#a2968b',mu='#b9ab9d',fa='#8d8077',gr='#c4b7a6',sc='#7d7169',da=DOVE;DOVE=LV;m.x=cx;m.z=cz;const dritto=m.gira,verso=a=>{const s=sin(a),c=cos(a);m.gira=(u,r)=>[s*r+c*u,c*r-s*u]},libera=()=>m.gira=dritto;
 /* la roccia che la regge, fino nel buio */
 let ry=TOR.B,yy=y0-.5;m.cono(0,0,yy,y0,TOR.B-.05,TOR.B,pie,28,3);for(let i=0;i<9;i++){const r2=ry*(.93-.012*i)+(i%2?.12:-.1),y2=yy-3.2-i*.5;m.cono(0,0,y2,yy,r2,ry,i%2?'#85796f':'#8f8378',18,3);ry=r2;yy=y2}
 /* il muro, con le fasce */
 m.cono(0,0,y0,y0+.5,R+.16,R+.1,fa,26,3);m.cono(0,0,y0+.5,top-.5,R,R,mu,26,3);for(let y=y0+2.1;y<top-1.6;y+=2.1)m.cono(0,0,y,y+.16,R+.05,R+.05,fa,26);
 m.cono(0,0,top-.5,top-.16,R,R+.18,fa,26,3);m.cono(0,0,top-.16,top,R+.2,R+.2,gr,26,3);
 /* finestrelle accese, mai dietro un gradino */
 for(let i=0;i<floor(N/5);i++){const k=4+i*5,y=y0+(k+1)*TOR.alza+1.55;if(y+1.2>top-.6)break;verso(a0+sx*k*TOR.passo);m.box(-.3,y,R-.25,.3,y+.95,R+.07,fa,3);m.box(-.2,y+.95,R-.25,.2,y+1.12,R+.07,fa,3);m.box(-.17,y+.12,R-.2,.17,y+.82,R+.1,'#ffdf90',0,1.5);m.box(-.38,y-.1,R-.2,.38,y,R+.17,gr,3)}
 /* la scala: dove è crollata si salta */
 const rotti=new Set(),nr=1+floor(g*2.5);for(let i=0;i<nr;i++){const k=floor((i+1)*(N-4)/(nr+1))+2;rotti.add(k);rotti.add(k+1)}
 const passi=[],trave=(p,q,w,h,c)=>{const dx=q[0]-p[0],dz=q[2]-p[2],l=hypot(dx,dz)||1,nx=dz/l*w,nz=-dx/l*w,P_=([x,y,z],s,t)=>[x+nx*s,y+t*h,z+nz*s];libera();m.faccia([P_(p,1,1),P_(q,1,1),P_(q,-1,1),P_(p,-1,1)],c,1);m.faccia([P_(p,-1,0),P_(q,-1,0),P_(q,1,0),P_(p,1,0)],c,1);m.faccia([P_(p,1,0),P_(q,1,0),P_(q,1,1),P_(p,1,1)],c,1);m.faccia([P_(q,-1,0),P_(p,-1,0),P_(p,-1,1),P_(q,-1,1)],c,1)};
 const palo=i=>{const a=a0+sx*i*TOR.passo,y=y0+(i+1)*TOR.alza;return[sin(a)*4.02,y+.78,cos(a)*4.02]};
 for(let i=0;i<N;i++){const a=a0+sx*i*TOR.passo,y=y0+(i+1)*TOR.alza,rotto=rotti.has(i);verso(a);if(rotto){/* il mozzicone resta nel muro */m.box(-.34,y-.26,R-.1,.3,y-.04,R+.24+.2*(i%2),sc,3);continue}
  m.box(-.44,y-.15,R-.1,.44,y,4.12,gr,3);m.box(-.3,y-.42,R-.1,.3,y-.15,3.3,sc,3);passi.push({x:cx+sin(a)*TOR.S,z:cz+cos(a)*TOR.S,r:.9,y,i});isole.push(passi[passi.length-1]);
  const p=palo(i);if(!(i%2)||rotti.has(i+1)||rotti.has(i-1)||i==N-1)m.box(-.05,y,3.97,.05,y+.84,4.07,L2);if(i<N-1&&!rotti.has(i+1))trave(p,palo(i+1),.05,.09,L1)}
 /* la terrazza: merli tutt'attorno, aperta dove arriva la scala */
 const af=a0+sx*(N-1)*TOR.passo;for(let i=0;i<11;i++){const d=(i+1.5)/13,a=af+sx*.25+d*6.283;verso(a);m.box(-.36,top,R-.24,.36,top+.55,R+.16,mu,3);m.box(-.41,top+.55,R-.29,.41,top+.64,R+.21,gr,3);ostacoli.push([cx+sin(a)*(R-.06),cz+cos(a)*(R-.06),.22,top+.5])}
 libera();m.cono(0,0,top,top+.18,.42,.36,fa,10,3);m.cono(0,0,top+.18,top+.8,.13,.11,sc,8,3);m.cono(0,0,top+.8,top+.98,.2,.42,fa,10);
 verso(af+PI);m.box(-.05,top,1.55,.05,top+3.1,1.65,L2);m.box(.05,top+2.3,1.58,1.15,top+2.95,1.62,'#d1432f',6);m.box(.05,top+2.52,1.57,1.15,top+2.7,1.63,'#fff1cf',6);libera();
 const geo=new T.BufferGeometry();for(const[k,d,q]of[['position','p',3],['normal','n',3],['color','c',3],['aT','t',1],['aL','l',1]])geo.setAttribute(k,new T.Float32BufferAttribute(m[d],q));geo.computeBoundingSphere();const g3=new T.Mesh(geo,blocM());g3.castShadow=g3.receiveShadow=true;LV.add(g3);
 const lu=new T.Mesh(sfera(.3,14,10),luceM('#ffd98a'));lu.position.set(cx,top+1.15,cz);const al=aloneLuce('#ffc46a',3.4);al.position.copy(lu.position);LV.add(lu,al);animati.push(t=>al.material.opacity=.5+.14*sin(t*3.1)*sin(t*1.3));DOVE=da;
 ostacoli.push([cx,cz,R,top-.45],[cx,cz,.3,top+1.2]);isole.push({x:cx,z:cz,r:TOR.B,y:y0},{x:cx,z:cz,r:R+.22,y:top});
 return{x:cx,z:cz,y0,top,N,passi,pre:Q0.pre,orlo:Q0.orlo,a0,sx,inizio:[cx+sin(a0-sx*.3)*TOR.S,cz+cos(a0-sx*.3)*TOR.S],an:null}}
/* ogni fotogramma: dove si può cadere, la ringhiera, l'inquadratura che gira insieme alla scala */
function muoviTorre(){const q=FO&&FO.torre;suTorre=-1;if(!q){liv.cade=0;return}const dx=P.x-q.x,dz=P.z-q.z,d=hypot(dx,dz);if(d>45||suPonte(P.x,P.z)||MO&&MO.vola){liv.cade=0;q.an=null;return}
 const terra=inTerra(P.x,P.z,-.1);/* camminando non si cade mai: l'orlo e la ringhiera trattengono. Saltando da in alto si vola via */liv.cade=!aTerra&&(d<TOR.B?P.y-q.y0>1.6:!terra||P.y-suolo(P.x,P.z)>1.6)?1:0;
 if(d<TOR.B&&P.y>q.y0+.2&&P.y<q.top+.1){const i=q.passi.findIndex(p=>abs(P.y-p.y)<.2&&hypot(P.x-p.x,P.z-p.z)<p.r+.25);if(i>=0&&aTerra)suTorre=q.passi[i].i;
  const an=atan2(dx,dz);if(q.an!=null&&d>1.5){const v=atan2(sin(an-q.an),cos(an-q.an));if(abs(v)<.3&&idC===null)yaw+=v}q.an=an}else q.an=null}
