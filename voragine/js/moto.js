/* Movimento: piedi piantati a terra, busto che accompagna, mani che impugnano davvero.
   Gambe e braccia si calcolano dal punto dove devono arrivare (piede sul prato, mano sul manico), non oscillando come pendoli. */
const _a=V(0,0,0),_b=V(0,0,0),_c=V(0,0,0),_n=V(0,0,0),_x=V(0,0,0),_w=V(0,0,0),_m1=new T.Matrix4(),_m2=new T.Matrix4(),_m3=new T.Matrix4(),_q1=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),_eu=new T.Euler();
/* due segmenti: a (coscia o braccio), b (stinco o avambraccio), c (piede o mano). s = 1 il ginocchio va verso il polo, s = -1 il gomito */
function arto(a,b,c,x,y,z,px,py,pz,s,w=1){const B=b.position,C=c.position,l=B.length(),m=C.length();_a.set(x,y,z).sub(a.position);const d=clamp(_a.length(),abs(l-m)+.08,(l+m)*.997);_a.normalize();
 const f=PI-Math.acos(clamp((l*l+m*m-d*d)/(2*l*m),-1,1)),r=s*(f-s*(atan2(B.z,-B.y)-atan2(C.z,-C.y)));if(w<1){_q2.copy(a.quaternion);_q3.copy(b.quaternion)}
 b.rotation.set(r,0,0);_c.copy(C).applyQuaternion(b.quaternion).add(B).normalize();_x.set(1,0,0).addScaledVector(_c,-_c.x).normalize();_n.crossVectors(_c,_x);_m1.makeBasis(_c,_x,_n);
 _b.set(px*s,py*s,pz*s).cross(_a).normalize();_n.crossVectors(_a,_b);_m2.makeBasis(_a,_b,_n);a.quaternion.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
 if(w<1){_q1.copy(a.quaternion);a.quaternion.copy(_q2).slerp(_q1,w);_q1.copy(b.quaternion);b.quaternion.copy(_q3).slerp(_q1,w)}}
/* piedi: ognuno {x,y,z,p,g} nello spazio del corpo; y = altezza da terra, p = punta giù (rad), g = punta in fuori */
const SUOLA=.055;
function poggia(os,R,L){for(const [k,f,s] of[['R',R,-1],['L',L,1]]){const co=os['coscia'+k],st=os['stinco'+k],pi=os['piede'+k],a0=pi.a0,q=f.p>0?-.11:.04;
  _w.set(f.x,f.y-SUOLA+SUOLA*cos(f.p)-q*sin(f.p),f.z-q+SUOLA*sin(f.p)+q*cos(f.p)).multiplyScalar(os.kk);_w.x+=s*os.lg;_w.y+=a0+(f.t||0);_w.sub(os.bacino.position);_q1.copy(os.bacino.quaternion).conjugate();_w.applyQuaternion(_q1);
  arto(co,st,pi,_w.x,_w.y,_w.z,s*.12,0,1,1);_q2.copy(os.bacino.quaternion).multiply(co.quaternion).multiply(st.quaternion).conjugate();pi.quaternion.copy(_q2).multiply(_q1.setFromEuler(_eu.set(f.p,s*f.g,0,'YXZ')))}}
const misuraPiedi=u=>{for(const k of'RL')u.os['piede'+k].a0=u.m.ossa['piede'+k][1]};
/* da spazio del corpo a spazio del petto */
function versoPetto(os){for(const k of['bacino','busto','petto'])os[k].updateMatrix();return _m3.copy(os.bacino.matrix).multiply(os.busto.matrix).multiply(os.petto.matrix).invert()}
const mano=(os,k,x,y,z,w,px=.5,py=-.8,pz=-.35)=>{const s=k=='R'?-1:1;arto(os['braccio'+k],os['avambraccio'+k],os['mano'+k],x,y,z,s*px,py,pz,-1,w)};
const pugno=(os,k,v)=>os['dita'+k].rotation.z=(k=='R'?1:-1)*v;

/* ---------- Riprese dal vero: ogni posa sono 63 numeri (bacino, dieci rotazioni, due gambe) ---------- */
const RIP={},QP=[3,7,11,15,19,23,27,31,35,39,49,59],NOMIQ=['bacino','busto','petto','testa','braccioR','avambraccioR','manoR','braccioL','avambraccioL','manoL'],POS=[0,1,2,43,44,45,53,54,55];
{const s=atob(RIPRESE_DATI),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);const d=new Int16Array(b.buffer);for(const n in RIPRESE){const[o,l,v,f,c,dur]=RIPRESE[n];RIP[n]={d:d.subarray(o*63,(o+l)*63),n:l,v,f,c,L:v*dur}}}
const nuovaPosa=()=>new Float32Array(63);
function mescolaPose(a,b,w){if(w<=0)return a;for(const q of QP){const s=a[q]*b[q]+a[q+1]*b[q+1]+a[q+2]*b[q+2]+a[q+3]*b[q+3]<0?-1:1;let l=0;for(let i=q;i<q+4;i++){a[i]+=(b[i]*s-a[i])*w;l+=a[i]*a[i]}l=1/Math.sqrt(l);for(let i=q;i<q+4;i++)a[i]*=l}for(const i of POS)a[i]+=(b[i]-a[i])*w;for(const q of[46,56])for(let i=q;i<q+3;i++)a[i]+=(b[i]-a[i])*w;return a}
const _r2=nuovaPosa(),_r3=nuovaPosa(),_r4=nuovaPosa();
function leggiPosa(n,x,o){const r=RIP[n],N=r.n;if(r.c)x=((x%N)+N)%N;else x=clamp(x,0,N-1.001);const i=floor(x),j=(i+1)%N,d=r.d;for(let k=0;k<63;k++){o[k]=d[i*63+k]/32767;_r2[k]=d[j*63+k]/32767}for(const k of POS){o[k]*=4;_r2[k]*=4}return mescolaPose(o,_r2,x-i)}
/* cammina, passo svelto, trotto, corsa, scatto: si mescolano secondo la velocità, sempre a piedi pari */
const ANDATURE=['passo','svelta','trotto','corsa','scatto'];
const quale=v=>{let i=0;while(i<3&&v>RIP[ANDATURE[i+1]].v)i++;return[i,clamp((v-RIP[ANDATURE[i]].v)/(RIP[ANDATURE[i+1]].v-RIP[ANDATURE[i]].v))]};
const falcata=v=>{const[i,k]=quale(v);return lerp(RIP[ANDATURE[i]].L,RIP[ANDATURE[i+1]].L,k)};
function posaAndatura(v,u,o){const[i,k]=quale(v);leggiPosa(ANDATURE[i],u*24,o);if(k>0)mescolaPose(o,leggiPosa(ANDATURE[i+1],u*24,_r3),k);
 /* gambe corte: i passi sono da corsa, ma busto, testa e braccia restano quelli di una corsetta, dritti e sciolti */
 if(v>2){const w=clamp((v-2)/.8)*.85;leggiPosa('trotto',u*24,_r4);for(const q of QP.slice(0,10)){const s=o[q]*_r4[q]+o[q+1]*_r4[q+1]+o[q+2]*_r4[q+2]+o[q+3]*_r4[q+3]<0?-1:1;let l=0;for(let j=q;j<q+4;j++){o[j]=o[j]*(1-w)+_r4[j]*s*w;l+=o[j]*o[j]}l=1/Math.sqrt(l);for(let j=q;j<q+4;j++)o[j]*=l}}return o}
/* mette la posa sul corpo con peso w: le gambe si ricalcolano dal punto in cui poggia il piede */
const _qb=new T.Quaternion(),_ag=V(0,0,0);
function vestiPosa(os,p,w,su=0){const kk=os.kk;_ag.set(p[0]*kk,(p[1]-.0629)*kk+os.base+su,p[2]*kk);os.bacino.position.lerp(_ag,w);for(let i=0;i<10;i++){const q=QP[i];_q1.set(p[q],p[q+1],p[q+2],p[q+3]);const b=os[NOMIQ[i]];w>=1?b.quaternion.copy(_q1):b.quaternion.slerp(_q1,w)}}
/* gambe: parte calcolata (R, L come in poggia) e parte ripresa */
function gambe(os,R,L,p,w,gR=0,gL=0){if(w<=0)return poggia(os,R,L);if(w<1)poggia(os,R,L);
 for(const[k,c,g]of[['R',43,gR],['L',53,gL]]){const co=os['coscia'+k],st=os['stinco'+k],pi=os['piede'+k];let qa,qb,qc;if(w<1){qa=co.quaternion.clone();qb=st.quaternion.clone();qc=pi.quaternion.clone()}
  _qb.copy(os.bacino.quaternion).conjugate();const kk=os.kk;_w.set(p[c]*kk+(k=='R'?-1:1)*os.lg,(p[c+1]-.0629)*kk+pi.a0+g,p[c+2]*kk).sub(os.bacino.position).applyQuaternion(_qb);_ag.set(p[c+3],p[c+4],p[c+5]).applyQuaternion(_qb);
  arto(co,st,pi,_w.x,_w.y,_w.z,_ag.x,_ag.y,_ag.z,1);_q2.copy(os.bacino.quaternion).multiply(co.quaternion).multiply(st.quaternion).conjugate();_q1.set(p[c+6],p[c+7],p[c+8],p[c+9]);pi.quaternion.copy(_q2).multiply(_q1);
  if(w<1){for(const[b,q]of[[co,qa],[st,qb],[pi,qc]]){_q1.copy(b.quaternion);b.quaternion.copy(q).slerp(_q1,w)}}}}
const pM=nuovaPosa(),pA=nuovaPosa(),_r3b=nuovaPosa(),_sp=nuovaPosa();
/* destra e sinistra scambiate */
function specchia(p){_sp.set(p);const c=(a,b,n)=>{for(let i=0;i<n;i++)p[a+i]=_sp[b+i]};c(19,31,12);c(31,19,12);c(43,53,10);c(53,43,10);for(const q of QP){p[q+1]*=-1;p[q+2]*=-1}for(const q of[0,43,46,53,56])p[q]*=-1;return p}

/* ---------- Corsa da cartone: disegnata per corpi con testa grande e gambe corte ----------
   u = ciclo di due passi (0 = appoggia il destro), w = quanto pesa. Falcata ampia, tallone su, ginocchio alto, un balzo a ogni passo */
const CD=.29,VOLO=[/* z, y, punta giù; da stacco ad appoggio */[-.47,.03,.95],[-.5,.3,1.5],[-.12,.43,1.05],[.34,.4,.25],[.46,.16,-.3],[.38,0,-.22]];
const piedeCorsa=(u,S,X)=>{u=((u%1)+1)%1;const o={x:X,g:.04};if(u<CD){const k=u/CD;o.z=lerp(.44,-.54,k)*S;o.y=0;o.p=lerp(-.22,0,liscio(0,.18,k))+.95*liscio(.5,1,k);return o}
 const q=(u-CD)/(1-CD)*5,i=min(4,floor(q)),t=q-i,h=j=>{const A=VOLO[max(0,i-1)],B=VOLO[i],C=VOLO[i+1],D=VOLO[min(5,i+2)];return .5*(2*B[j]+(C[j]-A[j])*t+(2*A[j]-5*B[j]+4*C[j]-D[j])*t*t+(3*B[j]-A[j]-3*C[j]+D[j])*t*t*t)};
 o.z=h(0)*S/.87;o.y=max(0,h(1));o.p=h(2);return o};
const rot=(b,x,y,z,w)=>b.quaternion.slerp(_q1.setFromEuler(_eu.set(x,y,z,'XYZ')),w);
function corpoCorsa(os,u,w,o={}){if(w<.002)return;const cc=cos(u*PI*2),st=cos((u-CD/2)*PI*2),su=-cos((u-CD/2)*PI*4),inc=.21+(o.inc||0),kk=os.kk;
 _ag.set(-st*.022*kk,os.bacino.y0+(-.075+su*.08)*kk+(o.y||0),0);os.bacino.position.lerp(_ag,w);
 rot(os.bacino,inc*.45,cc*.2,-st*.06,w);rot(os.busto,inc*.3-su*.03,-cc*.2,st*.05,w);rot(os.petto,inc*.25-su*.03,-cc*.24,st*.03,w);
 /* la testa resta ferma sull'orizzonte e molleggia appena in ritardo */rot(os.testa,-inc*.8+cos((u-CD/2-.07)*PI*4)*.05+(o.gx||0),cc*.2+(o.gy||0),-st*.035,w);
 for(const[k,s,a]of[['R',-1,cc],['L',1,-cc]]){/* a>0 braccio dietro */rot(os['braccio'+k],a*.95+.02,-s*(.18-.22*min(0,a)),s*(.3+.1*max(0,a)),w);rot(os['avambraccio'+k],-1.4+.3*a,0,0,w);rot(os['mano'+k],-.05,0,0,w);if(w>.5)pugno(os,k,1.05)}}
const _gc={};
function gambeCorsa(os,u,w,S,gR=0,gL=0){if(w<.002)return;const B=['cosciaR','stincoR','piedeR','cosciaL','stincoL','piedeL'];if(w<1)for(const b of B)(_gc[b]=_gc[b]||new T.Quaternion()).copy(os[b].quaternion);
 const R=piedeCorsa(u,S,-.075),Lf=piedeCorsa(u+.5,S,.075);R.t=gR;Lf.t=gL;poggia(os,R,Lf);if(w<1)for(const b of B){_q1.copy(os[b].quaternion);os[b].quaternion.copy(_gc[b]).slerp(_q1,w)}}

/* seduti su una bestia volante: gambe a cavallo, mani avanti sul collo. Il corpo resta alla quota dei piedi */
function posaSella(os,T1){os.testa.quaternion.multiply(_q1.setFromEuler(_eu.set(-.08,0,0)));poggia(os,{x:-.2,y:.2,z:.03,p:.35,g:.35,t:0},{x:.2,y:.2,z:.03,p:.35,g:.35,t:0});for(const k of'RL'){const s=k=='R'?-1:1;mano(os,k,s*.1,-.2+sin(T1*6)*.008,.25,1,.7,-.6,-.2);pugno(os,k,1.1)}}
/* ---------- Mirta ---------- */
const piccone=gruppo(0,0,0),vela=gruppo(0,0,0),M={u:0,y:0,vy:0,aria:0,plana:0,tuffo:0,arma:0,guarda:0,giroV:0,d0:0,v0:0,acc:0,alt:0,gR:0,gL:0,sp:0,spv:0,parla:0,rot:0,rk:0,col:0,att:0,ak:99,tt:0,lead:1,gu:[0,0]};
const lama=(()=>{const N=18,g=new T.BufferGeometry(),c=[],i=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3));for(let k=0;k<N;k++){const a=Math.pow(k/(N-1),1.6);c.push(a*.35,a*.3,a*.2,a,a*.92,a*.7);if(k<N-1)i.push(k*2,k*2+1,k*2+2,k*2+2,k*2+1,k*2+3)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.frustumCulled=false;m.n=N;return m})();
function preparaMirta(){misuraPiedi(uM);uM.os.petto.add(piccone,lama);
 {const m=pezzo(new T.CylinderGeometry(.012,.015,.74,10).translate(0,.21,0),cuoio('#a07f58'),0,0,0,piccone,0),p=[];for(let i=0;i<=10;i++){const a=(i/10-.5)*2.1;p.push(V(0,.56+(cos(a)-1)*.2,sin(a)*.235))}const g=new T.TubeGeometry(new T.CatmullRomCurve3(p),24,.017,7),q=g.attributes.position;for(let i=0;i<q.count;i++){const k=1-Math.pow(abs(q.getZ(i))/.215,3)*.75;q.setX(i,q.getX(i)*k)}g.computeVertexNormals();pezzo(g,metallo('#aebcc4'),0,0,0,piccone,0);pezzo(new T.CylinderGeometry(.022,.022,.07,10),metallo('#7c8890'),0,.55,0,piccone,0);testeAttrezzo();piccone.visible=false}
 /* la vela è una copia della mappa della nonna, tesa su due canne */
 {mir.add(vela);const g=new T.PlaneGeometry(2.3,1.15,16,6).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,.3-x*x*.27+sin((x/2.3+.5)*PI*4)**2*.05-z*z*.16)}g.computeVertexNormals();
  const tx=tela(512,256,x=>{x.fillStyle='#ead9ae';x.fillRect(0,0,512,256);for(let i=0;i<260;i++){x.fillStyle=`rgba(150,110,60,${Math.random()*.07})`;x.beginPath();x.arc(Math.random()*512,Math.random()*256,Math.random()*26,0,7);x.fill()}x.strokeStyle='#5f4630';x.lineWidth=2.5;for(let i=0;i<8;i++){x.beginPath();for(let a=0;a<=6.4;a+=.15){const r=16+i*13+rumore(a*1.7,i)*8;x.lineTo(256+cos(a)*r*1.9,128+sin(a)*r)}x.globalAlpha=1-i*.08;x.stroke()}x.globalAlpha=1;x.strokeStyle='#a8483c';x.setLineDash([9,7]);x.lineWidth=4;x.beginPath();x.moveTo(20,30);x.bezierCurveTo(170,40,120,170,256,128);x.stroke();x.setLineDash([]);x.strokeStyle='#8a5a3a';x.lineWidth=9;x.strokeRect(5,5,502,246)});
  const s=pezzo(g,vesti(new T.MeshToonMaterial({map:tx,emissive:new T.Color('#5c4c30'),emissiveMap:tx,gradientMap:grad,side:T.DoubleSide}),'','',{vero:1,forza:.03}),0,0,0,vela,0);s.castShadow=true;
  const leg=cuoio('#8a6245');for(const k of[-1,1]){const c=new T.CatmullRomCurve3([V(k*.33,-.62,0),V(k*.37,-.3,0),V(k*.5,.22,0)]);pezzo(new T.TubeGeometry(c,10,.011,6),leg,0,0,0,vela,0);pezzo(new T.CylinderGeometry(.013,.013,.16,8).rotateX(PI/2),leg,k*.33,-.62,0,vela,0)}
  const c=new T.CatmullRomCurve3([-1.12,-.7,0,.7,1.12].map(x=>V(x,.29-x*x*.27,0)));pezzo(new T.TubeGeometry(c,20,.014,6),leg,0,0,0,vela,0);vela.visible=false}}
/* colpi: posizione dell'impugnatura e direzione del manico, nello spazio del petto */
const GUARDIA=[-.03,-.17,.24,.42,.8,.42],COLPI=[
 {d:.37,q:.43,t:[-.7,.75],w:[-.2,.04,.13,-.8,.3,-.5],m:[0,-.05,.33,-.05,.02,1],e:[.2,-.1,.17,.93,-.12,.05],su:.05,avanti:.24},
 {d:.35,q:.43,t:[.8,-.75],w:[.2,-.13,.13,.85,-.15,-.45],m:[0,-.02,.33,.05,.12,1],e:[-.2,.06,.17,-.9,.35,.05],su:.05,avanti:.24},
 {d:.6,q:.5,t:[0,0],w:[0,.32,.06,0,.45,-.9],m:[0,.16,.32,0,.75,.65],e:[0,-.2,.31,0,-.45,.9],su:-.26,giu:.55,avanti:.3}];
const colpo={n:0,k:1,p0:[...GUARDIA],ora:[...GUARDIA],coda:false,fine:-9};
const _pp=[0,0,0,0,0,0];
function posaColpo(k,o=_pp){const C=COLPI[colpo.n],u=(a,b,q)=>{for(let i=0;i<6;i++)o[i]=lerp(a[i],b[i],q)};if(k<.3)u(colpo.p0,C.w,1-Math.pow(1-k/.3,2.4));else if(k<.54){const q=liscio(.3,.54,k),a=(1-q)*(1-q),b=2*q*(1-q),c=q*q;for(let i=0;i<6;i++)o[i]=a*C.w[i]+b*(2*C.m[i]-.5*(C.w[i]+C.e[i]))+c*C.e[i]}else if(k<.74)u(C.e,C.e,0);else u(C.e,GUARDIA,liscio(.74,1,k));return o}
const passoUno=(u,S,d,c)=>{const o={};if(u<d){const k=u/d;o.z=lerp(.47,-.53,k)*S;o.y=0;o.p=liscio(.5,1,k)*lerp(.55,.95,c)-(1-liscio(0,.2,k))*lerp(.32,.06,c)}else{const k=(u-d)/(1-d),e=k*k*(3-2*k);o.z=lerp(-.53,.47,e)*S+sin(k*PI)*.05*c;o.y=lerp(.06,.3,c)*Math.pow(sin(PI*Math.pow(k,lerp(.85,.7,c))),1.1);o.p=lerp(lerp(.55,.95,c)+sin(min(1,k*2.2)*PI)*lerp(.1,.55,c),-lerp(.32,.06,c),liscio(.12,.95,k))}return o};
const mescola=(a,b,w)=>{for(const k of['x','y','z','p','g'])a[k]=lerp(a[k],b[k],w)};
/* cosa merita uno sguardo: nemici, poi persone, poi scoperte */
function sguardo(){let b=null,m=64;const v=(x,y,z,p=1)=>{const d=((x-P.x)**2+(z-P.z)**2)*p;if(d<m&&d>.2){m=d;b=[x,y,z]}};if(bestie.length)bestie.forEach(e=>v(e.x,e.g.position.y+1,e.z,.2));else{for(const p of[liv.dolfo,liv.nives,liv.tullio,liv.ersilia])p&&v(p.x,p.g.position.y+p.alt,p.z,1.4);semi.forEach(s=>s.preso||v(s.x,s.y,s.z,2));M.fermoLungo&&v(Q.x,P.y+.4,Q.z,6)}return b}
function muoviMirta(dt,o){const{giu,posa,ix}=o,os=uM.os,L=(a,b,r)=>lerp(a,b,1-Math.exp(-dt*r)),vol=!!(MO&&MO.vola||corsaS&&corsaS.sed),v=giu||vol?0:P.v,an=clamp(v/.7),c=clamp((v-1)/1.9),inScena=!!scena;
 /* pesi delle pose, sempre morbidi */
 M.aria=L(M.aria,!aTerra&&!giu&&!vol?1:0,aTerra?20:13);const pl=giu?disc.k:plana?1:0;M.plana=L(M.plana,pl,11);M.guarda=L(M.guarda,bestie.length&&!inScena&&!giu?1:0,9);const att=fendT>0;M.arma=L(M.arma,(att||colpo.fine>t-.25||bestie.length)&&!inScena&&!giu&&!plana&&scattoT<=0?1:0,att?32:12);
 const vk=v/os.kk,wc=liscio(.9,1.6,v),fc=v/1.5,f=lerp(max(vk,.3)/falcata(vk),fc,wc),d=lerp(.62,.32,c),S=falcata(vk)*d*min(1,vk/.3);M.u=(M.u+dt*f*(an>.03?1:0))%12;const u=M.u,cc=cos(u*PI*2),st=cos((u-d/2)*PI*2),Sc=vk*CD/max(.1,fc);
 if(aTerra&&!giu&&an>.4){const q=floor(u*2);if(q!=M.q){M.q=q;fx.passo();if(c>.8)polverone(P.x-sin(direz)*.2,P.y,P.z-cos(direz)*.2,1)}}
 const gv=dt>0?atan2(sin(direz-M.d0),cos(direz-M.d0))/dt:0;M.d0=direz;M.giroV=L(M.giroV,clamp(gv,-7,7),9);M.acc=L(M.acc,clamp((v-M.v0)/max(dt,.004),-24,24),8);M.v0=v;
 /* molla: atterraggi, colpi, danni */M.vy+=(-M.y*210-M.vy*17)*dt;M.y=clamp(M.y+M.vy*dt,-.33,.06);
 /* piedi */
 const X=os.cosciaR.position.x*-1,R=passoUno(u%1,S,d,c),Lf=passoUno((u+.5)%1,S,d,c);R.x=-lerp(X,.055,c);Lf.x=-R.x;R.g=Lf.g=lerp(.1,.02,c);
 const peso=clamp(sin(t*.33)*2.2,-1,1),q0=1-an;mescola(R,{x:-X*1.1,y:0,z:.045,p:0,g:.13},q0);mescola(Lf,{x:X*1.12,y:0,z:-.04,p:0,g:.24},q0);
 const gua=M.guarda*q0;mescola(R,{x:-.17,y:0,z:-.17,p:.12,g:.55},gua);mescola(Lf,{x:.12,y:0,z:.17,p:0,g:.05},gua);
 /* il terreno sotto ciascun piede */
 if(!giu){const sd=sin(direz),cd=cos(direz),h=p=>aTerra?clamp(quota(P.x+cd*p.x+sd*p.z,P.z-sd*p.x+cd*p.z,P.y+.45)-P.y,-.24,.3):0;M.gR=L(M.gR,h(R),22);M.gL=L(M.gL,h(Lf),22);R.t=M.gR;Lf.t=M.gL}else M.gR=M.gL=0;
 let by=-lerp(.008,lerp(.014,.052,c),an)-cos((u-d/2)*PI*4)*lerp(-.013,.034,c)*an+M.y+min(0,M.gR,M.gL)*.75-gua*.1,bx=-st*.02*an+peso*.024*q0*(1-gua),bz=0;
 let yaw0=cc*lerp(.09,.17,c)*an+gua*-.35,rol=-st*lerp(.05,.065,c)*an+peso*.034*q0*(1-gua),inc=lerp(.015,.21,c)*an+clamp(M.acc*.008,-.13,.16)+gua*.06;
 /* braccia sciolte: opposte alle gambe */
 const A=lerp(.4,.72,c)*an,br=(k,s,w)=>{const a=os['braccio'+k],b=os['avambraccio'+k];a.rotation.set(w*A+.1*c*an+sin(t*.9+s)*.02*q0-.04,-s*.38*c*an,s*(.05+.1*c*an+.015*sin(t*1.8)*q0));b.rotation.set(-lerp(.16,lerp(.3,1.5,c),an)+w*lerp(.12,.34,c)*an,0,0);os['mano'+k].rotation.set(-.05,0,0);pugno(os,k,lerp(.3,.85,c*an))};br('R',-1,cc);br('L',1,-cc);
 /* aria: slancio, poi discesa a gambe pronte */
 if(M.aria>.01){const w=M.aria*(1-M.plana),k=clamp(P.vy/5,-1,1),su=max(0,k),gi=max(0,-k),a=M.lead>0?R:Lf,b=M.lead>0?Lf:R,sa=M.lead>0?-1:1;
  mescola(a,{x:sa*.1,y:lerp(.24,.17,gi)+su*.12,z:lerp(.2,.16,gi),p:lerp(.3,.1,gi),g:.05},w);mescola(b,{x:-sa*.1,y:lerp(.2,.09,gi),z:lerp(-.26,-.12,gi),p:lerp(1,.35,gi),g:.08},w);inc+=w*(.1*su+.1*gi);
  for(const[k2,s]of[['R',-1],['L',1]]){const e=os['braccio'+k2].rotation,h=os['avambraccio'+k2].rotation,opp=(s<0)==(M.lead>0);e.x=lerp(e.x,opp?.5-.8*gi:-.9+.3*gi,w);e.z=lerp(e.z,s*(.28+.5*gi),w);h.x=lerp(h.x,-.85+.25*gi,w)}}
 if(giu){const w=1-M.plana;for(const[p,s]of[[R,-1],[Lf,1]])mescola(p,{x:s*.2,y:.3+sin(t*4.3+s)*.05,z:-.22+sin(t*3.1+s)*.06,p:1.1,g:.2},w);for(const[k,s]of[['R',-1],['L',1]]){os['braccio'+k].rotation.set(-.35+sin(t*5+s)*.06,0,s*(1.32+sin(t*4+s)*.07));os['avambraccio'+k].rotation.set(-.75+sin(t*6+s*2)*.08,0,0);pugno(os,k,.1)}by-=.05*w}
 /* planata: appesa alle maniglie, le gambe dondolano */
 if(M.plana>.01){const w=M.plana,os1=sin(t*2.1)*.05;mescola(R,{x:-.08,y:.05,z:-.24+os1-M.acc*.006,p:.9,g:.05},w);mescola(Lf,{x:.09,y:.1,z:-.34-os1,p:1.1,g:.05},w);inc=lerp(inc,.26,w)}
 const kr=0;
 /* colpi: il corpo carica, poi scarica avanti */
 let tor=0,chi=0;if(att){const C=COLPI[colpo.n],k=colpo.k=1-fendT/C.d,car=liscio(0,.28,k)*(1-liscio(.3,.5,k)),sca=liscio(.3,.52,k)*(1-liscio(.76,1,k));tor=C.t[0]*car+C.t[1]*sca;chi=(C.giu?-.3:0)*car+(C.giu||.13)*sca;const av=(car*.4+sca)*C.avanti,a=colpo.n%2?R:Lf,b=colpo.n%2?Lf:R;a.z=lerp(a.z,av,.85);a.y*=.3;a.p*=.2;b.z=lerp(b.z,-av*.95,.85);b.p=lerp(b.p,.45,sca);b.y*=.3;by-=sca*(C.giu?.13:.07)}
 const ba=os.bacino;ba.position.set(bx*os.kk,ba.y0+by*os.kk,bz);ba.rotation.set(inc*.5+kr*.5+chi*.25,yaw0+tor*.3,rol);os.busto.rotation.set(inc*.35+kr*.65+chi*.35,-yaw0*1.05+tor*.35,-rol*.9);os.petto.rotation.set(inc*.25+kr*.5+chi*.4+sin(t*1.8)*.012,-yaw0*.75+tor*.35,-rol*.45);
 /* sguardo */
 const g=!inScena&&!giu&&!posa&&!att?sguardo():null;let gy=0,gx=0;if(g){const a=atan2(sin(atan2(g[0]-P.x,g[2]-P.z)-direz),cos(atan2(g[0]-P.x,g[2]-P.z)-direz));if(abs(a)<1.7){gy=clamp(a,-1,1);gx=-clamp((g[1]-P.y-uM.occhi[1])/max(1,hypot(g[0]-P.x,g[2]-P.z)),-.5,.5)}}M.gu[0]=L(M.gu[0],gy*(1-.4*c),4);M.gu[1]=L(M.gu[1],gx,4);
 os.testa.rotation.set(-(inc+chi*.6)*.8+kr*.6+M.gu[1]*.7+sin(t*.9)*.018+M.parla*sin(t*3.1)*.04,yaw0*.75-tor*.75+M.gu[0]*.75+(posa?.2:0)+M.giroV*.03,-rol*.3+sin(t*.7)*.02*q0);
 /* riprese dal vero sopra il calcolo: restano calcolati i colpi, la guardia, la vela e la caduta */
 M.col=L(M.col,att?1:0,att?34:9);M.rot=L(M.rot,scattoT>0?1:0,scattoT>0?30:11);if(scattoT>0)M.rk=1-scattoT/SCATTO;if(!aTerra)M.ak=0;else if(M.ak<1)M.ak+=dt/.62;
 M.parla=L(M.parla,parlando('M')&&!posa?1:0,5);const wm=giu?0:(1-gua)*(1-M.plana)*(1-M.col);if(wm>.001){
  M.tt+=dt;leggiPosa('attesa',M.tt*11.1,pM);{const k=liscio(9,10,M.tt%20)*(1-liscio(19,20,M.tt%20));if(k>0)mescolaPose(pM,leggiPosa('attesa2',M.tt*11.1,pA),k)}
  if(an>.01){const k=clamp(v/.5);mescolaPose(pM,posaAndatura(vk,u,pA),k*k*(3-2*k))}
  if(M.parla>.01)mescolaPose(pM,leggiPosa('parla'+(1+floor(t/9)%3),t*16.2,pA),M.parla*(1-.9*max(0,1-min(t%9,9-t%9)/.6))*q0);
  /* atterraggio da fermi: le ginocchia cedono e poi ci si rialza */const wa=aTerra&&M.ak<1?(M.aa||0)*(1-liscio(.45,1,M.ak))*(1-clamp(v/2)):0;if(wa>0)mescolaPose(pM,leggiPosa('atterra',M.ak*23,pA),wa);if(!aTerra)M.aa=clamp(-P.vy/5);
  if(M.aria>.01){const s=clamp(.5-P.vy/14.5)*.999;leggiPosa('balzo',s*13,pA);mescolaPose(pA,leggiPosa('salto',s*17,_r3b),clamp((v-.8)/1.6));if(M.lead<0)specchia(pA);mescolaPose(pM,pA,min(1,M.aria*1.15))}
  if(M.rot>.01)mescolaPose(pM,leggiPosa('capriola',M.rk*41,pA),M.rot);
  vestiPosa(os,pM,wm,(M.y+min(0,M.gR,M.gL)*.75)*(1-M.rot));for(const k of'RL')pugno(os,k,lerp(.35,.8,c*an));
  if(M.rot<.5){_q1.setFromEuler(_eu.set(M.gu[1]*.7-.3*c*an*(1-M.aria*.5),M.gu[0]*.7+(posa?.2:0)+M.giroV*.03,0,'YXZ'));os.testa.quaternion.multiply(_q1)}}
 const wC=wm*wc*(1-min(1,M.aria*1.15))*(1-M.rot);corpoCorsa(os,u,wC,{inc:clamp(M.acc*.008,-.12,.12),y:M.y+min(0,M.gR,M.gL)*.75,gx:M.gu[1]*.6,gy:M.gu[0]*.6});
 /* braccia guidate */
 
 if(M.arma>.02){posaColpo(att?colpo.k:1,colpo.ora);const p=colpo.ora;_a.set(p[3],p[4],p[5]).normalize();const ax=_a.x,ay=_a.y,az=_a.z;impugna(piccone,p);piccone.position.multiplyScalar(os.km);const bob=att?0:sin(t*2)*.006;for(const[k,q]of[['R',.14],['L',-.1]]){mano(os,k,(p[0]+ax*q)*os.km,(p[1]+ay*q)*os.km+bob,(p[2]+az*q)*os.km+.03,min(1,M.arma*1.1),.75,-.75,-.2);pugno(os,k,1.25)}piccone.position.y+=bob;piccone.position.z+=.03}
 piccone.visible=M.arma>.25;uM.zaino.portato.visible=!piccone.visible;
 lama.material.opacity=0;if(att){const k=colpo.k,o1=clamp((k-.3)/.1)*(1-clamp((k-.6)/.16));if(o1>0){lama.material.opacity=o1*(colpo.n==2?1:.8);const a=lama.geometry.attributes.position.array;for(let i=0;i<lama.n;i++){const p=posaColpo(clamp(.3+(min(k,.54)-.3)*(i/(lama.n-1)),.3,.54));_a.set(p[3],p[4],p[5]).normalize();for(const[j,q]of[[0,.4],[3,.74]]){a[i*6+j]=p[0]*os.km+_a.x*q;a[i*6+j+1]=p[1]*os.km+_a.y*q;a[i*6+j+2]=p[2]*os.km+_a.z*q}}lama.geometry.attributes.position.needsUpdate=true}}
 vela.visible=M.plana>.06;if(M.plana>.02){const k=M.plana,m=versoPetto(os);vela.position.set(0,1.7,.02);vela.scale.set(.15+.85*k,k,.3+.7*k);vela.rotation.set(-.12+sin(t*2.3)*.025,0,sin(t*1.7)*.03);for(const q of'RL'){const s=q=='R'?-1:1;_w.set(s*.33*vela.scale.x,1.08,.03).applyMatrix4(m);mano(os,q,_w.x,_w.y,_w.z,k,.9,-.3,-.2);pugno(os,q,1.2)}}
 M.fermoLungo=fermo>2.5;
 if(posa){const sa=t%8>5.4?1:0;M.sal=L(M.sal||0,sa,7);if(M.sal>.02){mano(os,'L',.3+sin(t*9)*.05,.3,.1,M.sal,.8,-.7,0);pugno(os,'L',0)}}
 gambe(os,R,Lf,pM,wm,M.gR*(1-M.rot),M.gL*(1-M.rot));gambeCorsa(os,u,wC,Sc,M.gR,M.gL);if(vol)posaSella(os,t);{const si=typeof NT!='undefined',q=si&&!giu&&!io&&!inScena?gestoOra():0;M.ge=M.ge||attrezzi(os);M.q=M.ge.muovi(dt,q,GESTO.c,{x:P.x,y:P.y,z:P.z,d:direz,pesca:si&&RF.on&&NT.pesca()})&&q==5}
 /* corpo intero: caduta, piega in curva, rotazione della capriola attorno al bacino */
 const mx=giu?lerp(1.2,.12,M.plana):0,ce=giu?.8:.4;mir.rotation.set(mx,0,giu?-ix*.42+sin(t*2.3)*.05:clamp(-M.giroV*.03,-.2,.2)*c*(1-M.arma)-(plana?ix*.25:0));mir.position.set(0,(giu?ce-ce*cos(mx):0)+(giu?.35:0)+/* la testa grande non deve affondare nel prato */.17*M.rot*sin(clamp(M.rk*1.45)*PI),giu?-ce*sin(mx):0);uM.zaino.visible=!M.q;if(M.q){mir.rotation.set(-PI/2,0,0);mir.position.set(0,.17,uM.alto*.48)}
 /* zaino, sciarpa e lanterna restano indietro e poi arrivano */
 const forza=-P.vy*.012*M.aria+cos((u-d/2)*PI*4)*.05*c*an;M.spv+=((forza-M.sp)*160-M.spv*11)*dt;M.sp=clamp(M.sp+M.spv*dt,-.2,.25);const Z=uM.zaino;Z.rotation.x=M.sp*.8;Z.position.y=Z.y0+M.sp*.12;uM.lan.rotation.set(-inc+cc*.3*c*an+M.sp,0,cc*.12*an);
 sciarpa.forEach((s,i)=>s.rotation.x=(giu?2.1:.32+c*an*.95+M.aria*clamp(-P.vy*.16,-.2,1.2)+M.plana*.6)+sin(t*(7+c*5)+i*1.7)*(.08+.13*c))}
/* ---------- Bricco: stesse riprese, a misura delle sue gambe ---------- */
const BM={u:.3,aria:0,sq:0,tt:7,an:0,giu:0,parla:0,gu:0,salto:0};
function preparaBricco(){misuraPiedi(uB)}
function muoviBricco(dt,o){const os=uB.os,L=(a,b,r)=>lerp(a,b,1-Math.exp(-dt*r)),k=os.kk,v=o.v/k;BM.tt+=dt;BM.aria=L(BM.aria,o.aria?1:0,14);BM.giu=L(BM.giu,o.giu?1:0,8);BM.parla=L(BM.parla,o.parla?1:0,6);const an=clamp(v/.7);
 const wc=liscio(.9,1.6,o.v),fc=min(o.v,4.5)/1.32,wB=wc*(1-BM.aria)*(1-BM.giu);BM.u=(BM.u+dt*lerp(min(2.5,max(v,.3)/falcata(v)),fc,wc)*(an>.03?1:0))%12;leggiPosa(floor(BM.tt/14)%2?'attesa':'attesa2',BM.tt*12.5,pM);if(an>.01)mescolaPose(pM,posaAndatura(v,BM.u,pA),an*an*(3-2*an));
 const tp=BM.tt+3;if(BM.parla>.01)mescolaPose(pM,leggiPosa('parla'+(1+floor(tp/9)%3),tp*18.5,pA),BM.parla*(1-.9*max(0,1-min(tp%9,9-tp%9)/.6))*(1-an));
 if(BM.aria>.01){const s=clamp(.5-o.vy/13)*.999;leggiPosa('balzo',s*13,pA);if(an>.3)mescolaPose(pA,leggiPosa('salto',s*17,_r3b),an);mescolaPose(pM,pA,BM.aria)}
 vestiPosa(os,pM,1,-o.sq*.22);BM.gu=L(BM.gu,o.testa||0,5);if(!o.giu)corpoCorsa(os,BM.u,wB,{y:-o.sq*.22});if(wB<.5)os.testa.quaternion.multiply(_q1.setFromEuler(_eu.set(BM.parla*sin(t*3.4)*.04-(o.su||0)-.25*an*clamp((o.v-1)/2),BM.gu,sin(t*.8)*.03,'YXZ')));for(const q of'RL')pugno(os,q,.35+.6*an);
 if(BM.giu>.01){const w=BM.giu;for(const[q,s]of[['R',-1],['L',1]]){for(const[n,x,z]of[['braccio',-.5+sin(t*6+s)*.3,s*(1.7+sin(t*8+s)*.35)],['avambraccio',-.5+sin(t*7+s*2)*.2,0]]){const b=os[n+q];_q1.setFromEuler(_eu.set(x,0,z,'XYZ'));b.quaternion.slerp(_q1,w)}pugno(os,q,.05)}}
 gambe(os,null,null,pM,1);if(!o.giu)gambeCorsa(os,BM.u,wB,v*CD/max(.1,fc));if(BM.giu>.01)for(const[q,s]of[['R',-1],['L',1]])for(const[n,x,z]of[['coscia',-.35+sin(t*7+s*1.5)*.45,s*.2],['stinco',.9+sin(t*7+s*1.5+1)*.4,0]]){_q1.setFromEuler(_eu.set(x,0,z,'XYZ'));os[n+q].quaternion.slerp(_q1,BM.giu)}
 const p=o.parla,f=.82+sin(t*2.6)*.1+(p?abs(sin(t*9))*.45:0);bri.brace.material.color.setRGB(f,f*.97,f*.92);bri.alone.material.opacity=clamp(f*.42);bri.cristallo.material.color.set('#ffe9b0');
 bri.muoviManto(t,o.giu?1.6:min(1.3,o.v/4),o.giu?.38:BM.aria*clamp(-o.vy*.05,0,.25));
 uB.viso({...(p?sillabe(t+.7):{}),chiudi:palpebre(t+1.7),sorridi:o.triste?0:o.giu?0:.5,triste:o.triste?1:o.giu?.9:.05,...(o.giu&&!p?{apri:.55}:{})},.35)}
/* mette il piccone lungo una direzione, con la lama nel verso del colpo */
function impugna(g,p){_a.set(p[3],p[4],p[5]).normalize();const n=colpo.n;_b.set(n==2?0:1,0,n==2?1:.3);if(abs(_a.dot(_b))>.97)_b.set(0,1,0);_x.crossVectors(_a,_b).normalize();_n.crossVectors(_x,_a);g.quaternion.setFromRotationMatrix(_m1.makeBasis(_x,_a,_n));g.position.set(p[0],p[1],p[2])}
