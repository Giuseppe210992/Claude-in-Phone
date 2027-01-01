/* Il sediolino dell'argano: un piccolo ascensore di legno appeso a una fune. Ci si siede, ci si cala lungo la parete e si arriva seduti nell'anello sotto.
   corsaS = {pt:[[secondi,x,y,z]..], g sediolino, cima:[x,y,z]|null (null: la fune si perde in alto), su:[da,a] quando si sta seduti, fine} */
const PUNTA_A=[2.95,2.4];/* la punta del braccio: altezza e quanto sporge */
/* un argano sta vicino al bordo, col braccio sul vuoto: da un punto vicino all'orlo trova posto e direzione */
function postoArgano(x,z){const a=atan2(x,z),s=sin(a),c=cos(a);let d=0;while(d<12&&inTerra(x+s*d,z+c*d,0))d+=.1;const k=max(0,d-1.35);return{x:x+s*k,z:z+c*k,a,bx:x+s*(d-.55),bz:z+c*(d-.55),vx:x+s*(k+PUNTA_A[1]),vz:z+c*(k+PUNTA_A[1])}}
/* i sediolini stanno in un gruppo loro: quelli che vanno e vengono non devono spostare gli oggetti delle prove */
const SEDIE=new T.Group();S.add(SEDIE);const viaSedie=()=>{for(const g of[...SEDIE.children])g.via&&g.via()};
function sediolino(){const da=DOVE;DOVE=SEDIE;const g=gruppo(0,0,0),B=(x,y,z,c,X,Y,Z)=>pezzo(new T.BoxGeometry(x,y,z),c,X,Y,Z,g,.008),L='#9a6a42',S_='#6b4a34',F='#4a5560',C='#d8bf92';
 for(let i=0;i<4;i++)B(.66,.05,.12,i%2?L:'#a8764c',0,.4,-.2+i*.13);for(const x of[-.31,.31]){B(.06,.44,.06,S_,x,.2,-.22);B(.06,.9,.06,S_,x,.84,-.27);B(.06,.05,.5,L,x,.68,0);B(.05,.3,.05,S_,x,.54,.2);B(.05,.38,.05,F,x,.22,.2)}
 for(let i=0;i<3;i++)B(.58,.09,.04,i%2?L:'#a8764c',0,.72+i*.17,-.28);B(.66,.04,.22,L,0,.03,.3);B(.7,.05,.05,F,0,.1,-.22);
 /* quattro funi che si uniscono nell'anello di ferro, poi la fune lunga */const fune=(a,b,r=.014)=>{const v=new T.Vector3().subVectors(b,a),m=pezzo(new T.CylinderGeometry(r,r,1,6),C,0,0,0,g,0);m.scale.y=v.length();m.position.copy(a).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m},N_=new T.Vector3(0,2.15,-.04);
 for(const x of[-.31,.31]){fune(new T.Vector3(x,1.28,-.27),N_);fune(new T.Vector3(x,.7,.22),N_)}pezzo(new T.TorusGeometry(.07,.018,8,18),F,0,2.2,-.04,g,0);
 const l=pezzo(sfera(.07,12,10),luceM('#ffd36b'),.4,1.12,-.27,g,0);B(.16,.03,.03,F,.36,1.24,-.27);pezzo(new T.ConeGeometry(.09,.07,8),F,.4,1.2,-.27,g,0);
 const f=pezzo(new T.CylinderGeometry(.02,.02,1,6),C,0,0,0,SEDIE,0);f.castShadow=false;DOVE=da;
 /* posa il sediolino e tende la fune fino in cima */const giu=new T.Vector3(),su=new T.Vector3(),v=new T.Vector3(),Y=new T.Vector3(0,1,0);
 g.posa=(x,y,z,d,cima,osc=0)=>{g.position.set(x,y,z);g.rotation.set(osc*.6,d,osc);g.updateMatrixWorld();giu.set(0,2.26,-.04).applyMatrix4(g.matrixWorld);cima?su.set(...cima):su.set(giu.x,giu.y+45,giu.z);v.subVectors(su,giu);f.scale.y=max(.01,v.length());f.position.copy(giu).addScaledVector(v,.5);f.quaternion.setFromUnitVectors(Y,v.normalize())};
 g.via=()=>{SEDIE.remove(g);SEDIE.remove(f);for(const o of[g,f])o.traverse(m=>m.geometry&&m.geometry.dispose())};g.mostra=si=>{g.visible=f.visible=si};return g}
/* accanto a ogni argano pronto c'è sempre il suo sediolino, tranne quando qualcuno lo sta usando */
function preparaArgano(A,arg){A.arg=arg;arg.fune.visible=false;A.sedia=sediolino();A.sedia.posa(A.bx,quota(A.bx,A.bz)+.02,A.bz,A.a,[A.vx,suolo(A.x,A.z)+PUNTA_A[0],A.vz]);A.sedia.mostra(false)}
function muoviArgani(){for(const a of amici.values())if(a.sg&&(a.mondo!=quiM()||!a.f.g.visible)){a.sg.via();a.sg=null}const A=MO?MO.verr:isolaA&&isolaA.p;if(!A||!A.sedia)return;const su=A.arg.visible&&!(MO&&MO.su<1)&&!(corsaS&&corsaS.cima)&&![...amici.values()].some(a=>a.sg&&a.sg.parent&&hypot(a.x-A.vx,a.z-A.vz)<2.6);if(A.sedia.visible!=su)A.sedia.mostra(su)}
/* quello che cigola */
const cigola=()=>{rumoreFx(.16,900+Math.random()*500,.12,'bandpass',1500);if(audio.ctx)nota(190+Math.random()*60,audio.ctx.currentTime,.14,.05,'sawtooth',audio.fx)};
function avviaCorsa(o){interazioni=interazioni.filter(i=>i.nome!='Scendi');vai();obiettivo('');apriBarra(false);if(MO&&MO.vola)smonta(1);corsaS={t:0,cig:.4,g:sediolino(),...o};P.v=P.vy=0;plana=vuolePlanare=false;scattoT=fendT=-1;invuln=max(invuln,o.pt[o.pt.length-1][0]+2);modo('corsa',true);muoviSedia(0)}
/* giù: si sale sul sediolino all'orlo, il braccio lo porta sul vuoto e la fune si srotola */
function calati(n,A){if(corsaS)return;const a=A.a,g=quota(A.bx,A.bz)+.02,y=quota(P.x,P.z,P.y),c=[A.vx,suolo(A.x,A.z)+PUNTA_A[0],A.vz];cartello(0,'Scendi verso',`Anello ${n}`);
 avviaCorsa({pt:[[0,P.x,y,P.z],[.9,A.bx,g,A.bz],[1.5,A.bx,g,A.bz],[2.7,A.vx,g+.25,A.vz],[6.4,A.vx,g-8.5,A.vz]],sed0:[A.bx,g,A.bz],cima:c,su:[1.05,99],d:a,cam:[a+.75,.16],via:5.6,poi:()=>vaiMondo(n)})}
/* su: il sediolino aspetta accanto alla corda e sale verso l'alto */
function risali(f){if(corsaS)return;const y=quota(P.x,P.z,P.y);avviaCorsa({pt:[[0,P.x,y,P.z],[.7,P.x,y,P.z],[4.6,P.x,y+13,P.z]],cima:null,su:[.2,99],d:direz,via:3.7,poi:f})}
/* si arriva: dall'alto, appesi alla fune; oppure dal basso, accanto all'argano dell'orlo */
function arrivaSedia(A){const x=P.x,z=P.z;if(A){const g=quota(A.bx,A.bz)+.02,c=[A.vx,suolo(A.x,A.z)+PUNTA_A[0],A.vz];P.x=A.vx;P.z=A.vz;avviaCorsa({pt:[[0,A.vx,g-7,A.vz],[3,A.vx,g+.25,A.vz],[4.2,A.bx,g,A.bz],[4.6,A.bx,g,A.bz],[5.3,A.bx-sin(A.a)*1.6,quota(A.bx-sin(A.a)*1.6,A.bz-cos(A.a)*1.6),A.bz-cos(A.a)*1.6]],cima:c,su:[-1,4.5],d:A.a,resta:[4.2,A.bx,g,A.bz],cam:[A.a+.75,.16]});yaw=A.a+.75;pit=.16}
 else{const y=quota(x,z);avviaCorsa({pt:[[0,x,y+15,z],[4.2,x,y+.02,z],[4.7,x,y+.02,z],[5.2,x,y,z]],cima:null,su:[-1,4.6],d:direz,resta:[4.7,x,y+.02,z]})}taglio=true}
function muoviSedia(dt){const c=corsaS;c.t+=dt;const L=c.pt;let i=1;while(i<L.length-1&&L[i][0]<c.t)i++;const A=L[i-1],B=L[i],k=clamp((c.t-A[0])/(B[0]-A[0])),u=i==1&&c.sed0?k:i==L.length-1&&c.via||i==1&&!c.sed0?k<.5?k*(1-(1-k*2)*.4):k:liscio(0,1,k),x0=P.x,z0=P.z;
 P.x=lerp(A[1],B[1],u);P.y=lerp(A[2],B[2],u);P.z=lerp(A[3],B[3],u);P.vy=0;aTerra=true;plana=false;alt=0;const sed=c.t>=c.su[0]&&c.t<c.su[1],cammina=!sed&&dt>0?hypot(P.x-x0,P.z-z0)/dt:0;P.v=min(3,cammina);c.sed=sed;
 direz=gira(direz,cammina>.4?atan2(P.x-x0,P.z-z0):c.d,1-Math.exp(-dt*(sed?9:12)));if(c.cam){yaw=gira(yaw,c.cam[0],1-Math.exp(-dt*1.9));pit=lerp(pit,c.cam[1],1-Math.exp(-dt*1.9))}
 /* il sediolino: fermo ad aspettare, sotto chi è seduto, e lasciato vuoto quando ci si alza */
 const mosso=sed&&abs(B[2]-A[2])>1,osc=mosso?sin(c.t*2.1)*.045:0;if(sed)c.g.posa(P.x,P.y,P.z,direz,c.cima,osc);else if(c.sed0&&c.t<c.su[0])c.g.posa(...c.sed0,c.d,c.cima);else if(c.resta)c.g.posa(...c.resta.slice(1),c.d,c.cima);
 if(mosso&&(c.cig-=dt)<0){c.cig=.55;cigola()}
 if(c.via&&c.t>c.via&&!c.fatto){c.fatto=1;c.poi()}if(!c.via&&c.t>=L[L.length-1][0]){const g=c.g,r=c.resta;corsaS=null;modo('corsa',false);P.v=0;sicuro={x:P.x,z:P.z};fx.tonfo();/* il sediolino torna su da solo, se era appeso alla fune lunga */if(!c.cima){let h=0;const q=quadro;animati.push((t,dt)=>{if(!g.parent||q!=quadro)return;h+=dt;g.posa(r[1],r[2]+h*h*.9,r[3],c.d,null,sin(h*3)*.03);if(h>5)g.via()})}else g.via()}
 else if(c.via&&c.t>c.via+6){/* la discesa non è partita: si torna a terra */const p=c.pt[0];P.x=p[1];P.y=p[2];P.z=p[3];fineCorsa();riparti_()}}
const riparti_=()=>{if(MO&&fattoM(MO.n))mondoFinito(false)};
function fineCorsa(){if(!corsaS)return;corsaS.g.via();corsaS=null;modo('corsa',false)}
/* un amico che scende o sale: si vede seduto, con la sua fune */
function sediaAmico(a){if(!a.sed||!a.f.g.visible){if(a.sg){a.sg.via();a.sg=null}return}if(!a.sg||!a.sg.parent)a.sg=sediolino();const A=MO?MO.verr:isolaA&&isolaA.p,c=A&&hypot(a.x-A.vx,a.z-A.vz)<2.4&&a.y<suolo(A.x,A.z)+1?[A.vx,suolo(A.x,A.z)+PUNTA_A[0],A.vz]:null;a.sg.posa(a.x,a.y,a.z,a.d,c)}
