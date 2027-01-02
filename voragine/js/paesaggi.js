/* I paesaggi: ogni anello ha il suo, come in natura. C'è il bosco fitto e c'è la terra spoglia, chi ha più pietre e chi più cespugli, e i fiumi scorrono in meno di un anello su tre.
   Per terra: alberi, sassi, cespugli. e = erba, i = fiori, l = felci, v = quanta vegetazione del regno resta, t = quanto si vede la terra nuda, a/s = misura di alberi e sassi */
const PAESAGGI={
 r:{n:'Radura',d:'un po\' di tutto',q:[4,3,3],e:1,i:1,l:1,v:1,t:0,a:[.85,1.25],s:[.8,1.2]},
 b:{n:'Bosco fitto',d:'tanto legno, poche pietre',q:[9,2,3],e:.9,i:.5,l:2.4,v:1,t:0,a:[.85,1.55],s:[.7,1]},
 p:{n:'Prateria',d:'erba e bacche, pochi alberi',q:[1.3,1.6,5],e:1.35,i:2.6,l:.7,v:.45,t:0,a:[1.1,1.6],s:[.7,1.1]},
 s:{n:'Pietraia',d:'tante pietre, poco legno',q:[1.2,9,1.6],e:.22,i:.25,l:.25,v:.5,t:.5,a:[.7,1],s:[.7,1.75]},
 c:{n:'Macchia',d:'cespugli dappertutto, alberi bassi',q:[2.4,2.4,8],e:.7,i:1.2,l:1.6,v:.7,t:.18,a:[.6,.85],s:[.7,1.1]},
 n:{n:'Terra spoglia',d:'cresce poco o niente',q:[1,2,1.3],e:.05,i:0,l:0,v:.3,t:.72,a:[.75,1.1],s:[.7,1.2],secchi:1}};
/* un anello dopo l'altro: due vicini non si somigliano mai */
const PAE='rbspr'+'pbcrb'+'psrbp'+'nscnr'+'bcbrc'+'bnsbr'+'srnsc'+'nsnrs'+'nbcns'+'pbcpn';
/* dove scorre un fiume: mai nei regni asciutti, spesso in quello delle acque */
const FIUMI=new Set([1,2,4,6,7,8,10,12,14,21,24,32,43,46,47]);
/* che alberi crescono: nei regni aridi e fra i ferri solo legna secca, nel ghiaccio i pini */
const ALBERI_R=['albero','albero','albero','alberoSecco','albero','pino','alberoSecco','alberoSecco','alberoSecco','albero'];
function paesaggio(D){const n=D.n,k=PAE[n-1],p=D.pa={k,...PAESAGGI[k],f:FIUMI.has(n)},L=D.F.liv,m=D.cielo,bruna=new T.Color(D.r.q==2?'#8f9296':'#a58a68');D.tolti=[];
 L.erba=floor(L.erba*p.e);L.fiori=floor(L.fiori*p.i);L.felci=floor(L.felci*p.l);
 if(p.t&&D.i!=5)for(const[c,l]of[['erbaA',.78],['erbaB',1.05]])m[c]='#'+new T.Color(m[c]).lerp(bruna.clone().multiplyScalar(l*(D.buio?.6:1)),p.t*(D.r.secco?.3:1)).getHexString();
 const ch=ALBERI_R[D.i];D.albero=p.secchi&&ch!='pino'?'alberoSecco':ch;return D}
/* le piante del regno: dove cresce poco ne restano meno. Il posto lo tengono finché il resto non ha trovato il suo, così chi aveva già costruito non si trova niente addosso */
function piantaM(tipo,x,z,s){const da=LV.children.length,o=ostacoli.length;PIANTE_M[tipo](x,z,s);if(h2(x*3.1+MO.n,z*2.7)<MO.pa.v)return;for(const g of LV.children.slice(da)){LV.remove(g);g.traverse(m=>m.geometry&&m.geometry!=sasso&&m.geometry.dispose())}MO.tolti.push(...ostacoli.slice(o))}
const liberaTolti=()=>{for(const o of MO.tolti){const i=ostacoli.indexOf(o);i>=0&&ostacoli.splice(i,1)}MO.tolti=[]};

/* ---------- Un albero solo, disegnato tante volte: le parti dello stesso colore diventano una, così un bosco pesa come una radura ---------- */
let stampi=new Map();
function fondi(g){const M=new Map(),inv=new T.Matrix4(),_m=new T.Matrix4();g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();const via=[];g.traverse(o=>{if(!o.isMesh)return;if(o.material.transparent)return;const k=o.material.uuid,e=M.get(k)||{m:o.material,d:o.customDepthMaterial,c:o.castShadow,r:o.receiveShadow,p:[],n:[],u:[],i:[]};M.set(k,e);_m.multiplyMatrices(inv,o.matrixWorld);const q=o.geometry.clone().applyMatrix4(_m),a=e.p.length/3;e.p.push(...q.attributes.position.array);e.n.push(...q.attributes.normal.array);q.attributes.uv?e.u.push(...q.attributes.uv.array):e.u.push(...new Array(q.attributes.position.count*2).fill(0));if(q.index)for(const x of q.index.array)e.i.push(x+a);else for(let i=0;i<q.attributes.position.count;i++)e.i.push(i+a);via.push(o)});
 const L=[...M.values()].map(e=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(e.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(e.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(e.u,2));b.setIndex(e.i);return{...e,b}});for(const o of via)o.parent&&o.parent.remove(o);return L}
const posaParti=(g,L)=>{for(const e of L){const m=new T.Mesh(e.b,e.m);m.castShadow=e.c;m.receiveShadow=e.r;if(e.d)m.customDepthMaterial=e.d;g.add(m)}};
function alberoM(x,z,s){const tipo=MO.albero,da=LV.children.length,o=ostacoli.length,k=tipo+floor(h2(x,z)*3);let L=stampi.get(k);if(!L){PIANTE_M[tipo](x,z,1);const g=LV.children[da];g.rotation.set(0,0,0);g.scale.setScalar(1);g.position.set(0,0,0);L=fondi(g);LV.remove(g);ostacoli.length=o;stampi.set(k,L)}
 const g=gruppo(x,suolo(x,z)-.1,z,LV);posaParti(g,L);g.rotation.y=h2(z,x)*6.283;g.scale.setScalar(s);ostacoli.push([x,z,(tipo=='albero'?.7:tipo=='pino'?.85:.45)*s]);return g}

/* ---------- Materiali: quanti e dove dipende dal paesaggio, ma quello che serve per un riparo e per l'argano c'è sempre ---------- */
function creaNodiM(){nodi=[];stampi=new Map();liberaTolti();seme=61000+MO.n*23;const L=terreF(),p=MO.pa,conta=[0,0,0,0,0,0],metti=(tipo,t,n,a=.85,b=1.2)=>{for(let i=0;i<n;i++)for(let j=0;j<30;j++){const an=rnd()*6.283,d=t.r*lerp(.25,.92,Math.sqrt(rnd())),x=t.x+cos(an)*d,z=t.z+sin(an)*d,s=tra(a,b);if(inTerra(x,z,2)&&libero(x,z,tipo?max(1,s*.9):1.5)&&hypot(x-MO.uscita[0],z-MO.uscita[1])>3.4&&hypot(x,z-10)>3.5&&hypot(x-MO.corda[0],z-MO.corda[1])>3.2+(tipo?0:.6)&&daTratto(x,z,MO.staz.zona)>1.9&&ponti.every(p=>hypot(x-p.a[0],z-p.a[1])>3.2&&hypot(x-p.b[0],z-p.b[1])>3.2)){nodo(tipo,x,z,s);conta[tipo]++;break}}};
 L.forEach((t,i)=>{const b=MO.borgo&&i==1?.5:1,/* ogni terra va un po' per conto suo */gr=i?.9:1.75,q=k=>p.q[k]*b*gr*lerp(.55,1.45,h2(MO.n*7+i*3,k+11)),int=x=>floor(x+h2(MO.n+i*5,x*9));metti(0,t,min(17,int(q(0))),...p.a);metti(1,t,min(16,int(q(1))),...p.s);metti(2,t,min(15,int(q(2))));metti(3,t,MO.n>9?2:i%2);metti(4,t,MO.n>24?2:i==2?2:0);metti(5,t,i==3?4:MO.i>3&&i==2?2:0)});
 /* il minimo per cavarsela, nella terra di mezzo */for(const[k,m]of[[0,5],[1,5],[2,6]])if(conta[k]<m)metti(k,L[0],m-conta[k],...(k==0?p.a:k==1?p.s:[.85,1.2]))
 /* e almeno tre cespugli con le bacche, anche dove non cresce niente */for(let i=0;i<14&&nodi.filter(n=>n.tipo==2&&NT.bacche(n.i)).length<3;i++)metti(2,L[i%L.length],1)}
/* la prima volta si dice com'è il posto */
function diPaesaggio(){const p=MO.pa;avviso(`${p.n}: ${p.d}. ${p.f?'Qui scorre un fiume':MO.r.secco?'Niente fiumi, e piove poco':'Niente fiumi: per bere c\'è la pioggia, o un pozzo'}`,5200)}
