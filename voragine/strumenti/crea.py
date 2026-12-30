"""Costruisce i personaggi umani dai dati CC0 di MakeHuman.
Uso: python crea.py cartella_assets cartella_uscita [nomi]"""
import sys,os,json,struct,gzip,numpy as np
from PIL import Image,ImageFilter
QUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,QUI)
A,OUT=sys.argv[1]+'/',sys.argv[2];SOLO=sys.argv[3:]
def pack(f):
    b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    T={'Uint32Array':'u4','Float32Array':'f4','Uint8Array':'u1','Uint16Array':'u2'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,B=pack(A+'base.pack');TM,TA=pack(A+'targets.pack');CAT=json.load(open(A+'catalog.json'))
P0=B['positions'].reshape(-1,3).astype('f8');NV=len(P0);BN=[b['name'] for b in BM['bones']]
def bersaglio(n):
    o,c,s=TM['targets'][n];d=np.zeros((NV,3));k=slice(o,o+c)
    for a,ax in enumerate('xyz'):
        v=(TA[ax+'lo'][k].astype('u2')|(TA[ax+'hi'][k].astype('u2')<<8)).view('i2');d[np.cumsum(TA['idx'][k].astype(int)),a]=np.cumsum(v.astype('i8')).astype('i2')*s
    return d
W=np.zeros((NV,len(BN)))
for v in range(NV):
    for k in range(B['wOff'][v],B['wOff'][v+1]):W[v,B['wBone'][k]]+=B['wVal'][k]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def corpo(o):
    """genere, età (0.1875 bambino, 0.5 giovane, 1 anziano), muscoli, peso, altezza"""
    e=o['eta'];E={'child':max(0,min(1,(.5-e)/.3125)),'young':max(0,1-abs(e-.5)/(.3125 if e<.5 else .5)),'old':max(0,(e-.5)*2)}
    G={o['g']:1};t=lambda x,a:{f'min{a}':max(0,1-2*x),f'average{a}':1-abs(2*x-1),f'max{a}':max(0,2*x-1)}
    P=P0.copy();M,K=t(o.get('m',.5),'muscle'),t(o.get('p',.5),'weight');h=o.get('h',.5)
    def somma(n,w):
        nonlocal P
        if w>1e-4 and n in TM['targets']:P=P+bersaglio(n)*w
    for g in G:
        for a,wa in E.items():
            somma(f'macrodetails/caucasian-{g}-{a}',wa)
            for m,wm in M.items():
                for k,wk in K.items():
                    somma(f'macrodetails/universal-{g}-{a}-{m}-{k}',wa*wm*wk)
                    somma(f'macrodetails/height/{g}-{a}-{m}-{k}-'+('maxheight' if h>.5 else 'minheight'),wa*wm*wk*abs(2*h-1))
                    somma(f'macrodetails/proportions/{g}-{a}-{m}-{k}-idealproportions',wa*wm*wk*o.get('prop',.4))
    for n,w in o.get('viso',{}).items():
        assert n in TM['targets'],n;somma(n,w)
    return P
def allinea(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def asse(v,g):
    v=v/np.linalg.norm(v);g=np.radians(g);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+np.sin(g)*K+(1-np.cos(g))*K@K
def posa(P,o):
    J={k:P[v].mean(0) for k,v in BM['joints'].items()};par={b['name']:b['parent'] for b in BM['bones']};H=lambda b:J[b+'____head'];M={}
    fatti=[];resto=list(BN)
    while resto:
        for b in list(resto):
            if par[b] is None or par[b] in fatti:fatti.append(b);resto.remove(b)
    for b in fatti:
        Mp=M[par[b]] if par[b] else np.eye(4);R=np.eye(3);s=1 if b.endswith('.L') else -1;Rp=Mp[:3,:3];ph=Rp@H(b)+Mp[:3,3];n=b[:-2]
        dir_=lambda a,c:Rp@(H(c+b[-2:])-H(a+b[-2:]))
        ap=o.get('braccia',.16)
        if n=='upperarm01':R=allinea(dir_('upperarm01','lowerarm01'),np.array([s*ap,-1,-.02]))
        elif n=='shoulder01':
            q=allinea(dir_('upperarm01','lowerarm01'),np.array([s*ap,-1,-.02]));an=np.degrees(np.arccos(np.clip((np.trace(q)-1)/2,-1,1)));R=asse(np.array([0,0,-s]),an*.22)
        elif n=='lowerarm01':R=allinea(dir_('lowerarm01','wrist'),np.array([s*.1,-1,.16]))
        elif n=='wrist':R=allinea(dir_('wrist','finger3-1'),np.array([s*.02,-1,.14]))
        elif n=='upperleg01':R=allinea(dir_('upperleg01','lowerleg01'),np.array([s*o.get('gambe',.035),-1,.02]))
        elif n=='lowerleg01':R=allinea(dir_('lowerleg01','foot'),np.array([s*.02,-1,-.05]))
        elif n=='foot':R=Rp.T@asse(np.array([0,1,0]),s*7)
        elif n[:6]=='finger':
            i,j=int(n[6]),int(n[8]);nn=np.cross(H('finger2-1'+b[-2:])-H('wrist'+b[-2:]),H('finger5-1'+b[-2:])-H('wrist'+b[-2:]))*s
            f=dir_(n,n[:-1]+str(j+1)) if j<3 else Rp@(J[b+'____tail']-H(b));nn=Rp@nn;nn/=np.linalg.norm(nn)
            if (Rp.T@nn)[1]>0:nn=-nn
            R=asse(np.cross(f,nn),(0,8,20,24,28,33)[i] if j>1 else (0,2,14,17,20,24)[i])
        T=np.eye(4);T[:3,:3]=R;T[:3,3]=ph-R@ph;M[b]=T@Mp
    return J,np.stack([M[b] for b in BN])
def applica(V,Wv,M):return np.einsum('vb,bij,vj->vi',Wv,M[:,:3,:3],V)+Wv@M[:,:3,3]
OSSA=['bacino','busto','petto','testa']+[n+l for l in 'RL' for n in('braccio','avambraccio','mano','dita','coscia','stinco','piede')]
RAD={'bacino':'spine05','busto':'spine04','petto':'spine02','testa':'neck02'}
for l in 'RL':RAD.update({n+l:f'{m}.{l}' for n,m in(('braccio','upperarm01'),('avambraccio','lowerarm01'),('mano','wrist'),('dita','finger3-1'),('coscia','upperleg01'),('stinco','lowerleg01'),('piede','foot'))})
_par={b['name']:b['parent'] for b in BM['bones']};_inv={RAD[k]:i for i,k in enumerate(OSSA)}
def _dove(b):
    if b[:6]=='finger' and b[6]!='1':return OSSA.index('dita'+b[-1]) # le quattro dita si chiudono insieme, il pollice resta alla mano
    while b and b not in _inv:b=_par[b]
    return _inv[b] if b else 0
RID=np.zeros((len(BN),len(OSSA)));
for i,b in enumerate(BN):RID[i,_dove(b)]=1
def norma(P,F):
    N=np.zeros_like(P);a,b,c,d=(P[F[:,i]] for i in range(4));n=np.cross(c-a,d-b)
    for i in range(4):np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def facce(a):
    F=a['faceVerts'].astype(int).reshape(-1,4).copy();U=a['faceUVs'].astype(int).reshape(-1,4).copy()
    if 'faceSizes' in a:t=a['faceSizes']==3;F[t,3]=F[t,2];U[t,3]=U[t,2]
    return F,U
def smonta(F,U,uv):
    k=F.reshape(-1).astype('i8')*1000003+U.reshape(-1);_,i,inv=np.unique(k,return_index=True,return_inverse=True);v=F.reshape(-1)[i];t=uv[U.reshape(-1)[i]];q=inv.reshape(-1,4)
    tri=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])];return v,t,tri
ESPR={'chiudi':{'eye-left-closure':1,'eye-right-closure':1},'apri':{'mouth-open':.62},'sorridi':{'mouth-corner-puller':.75,'eye-left-slit':.25,'eye-right-slit':.25},'triste':{'eyebrows-left-inner-up':.9,'eyebrows-right-inner-up':.9,'mouth-depression':.5},'o':{'mouth-protusion':.5,'mouth-pursing':.55,'mouth-open':.28}}
def tinta(im,regole):
    x=np.asarray(im.convert('RGB')).astype('f4')/255;l=x@[.3,.59,.11];mx,mn=x.max(2),x.min(2);sat=(mx-mn)/np.maximum(mx,.01);out=x.copy()
    for r in regole:
        m={'tutto':np.ones_like(l),'colore':np.clip((sat-.22)*8,0,1),'grigio':np.clip((.22-sat)*8,0,1)}[r['dove']][...,None];c=np.array([int(r['c'][i:i+2],16) for i in(1,3,5)])/255
        med=np.median(l[(m[...,0]>.5)&(l>.08)]) if r.get('med',1) else .5;y=np.clip((l/med)**r.get('gam',1),0,2.2)[...,None]*c;out=out*(1-m)+np.clip(y,0,1)*m
    return Image.fromarray((np.clip(out,0,1)*255).astype('u1'))
def crea(nome,o):
    P=corpo(o);J,M=posa(P,o);parti=[];dele=np.zeros(NV,bool);Q=applica(P,W,M);suolo=None
    voce=lambda cat,i:next(x for x in CAT[cat] if x['id']==i)
    lista=[('occhi',{'file':'proxies/eyes_low-poly.pack','material':voce('eyes',o['occhi'])['material']},None),('sopr',voce('eyebrows',o['sopr']),o.get('tSop')),('ciglia',voce('eyelashes',o.get('ciglia','eyelashes02')),None),('denti',voce('teeth','teeth_base'),None),('capelli',voce('hair',o['capelli']),o.get('tCap'))]+[(f'veste{k}',voce('outfits',i),t) for k,(i,t) in enumerate(o['vesti'])]+([('scarpe',voce('shoes',o['scarpe'][0]),o['scarpe'][1])] if o['scarpe'] else [])
    E={}
    for e,d in ESPR.items():
        D=np.zeros((NV,3))
        for t,w in d.items():D+=bersaglio('expression/units/caucasian/'+t)*w
        E[e]=D
    def proxy(voc):
        m,a=pack(A+voc['file']);r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);of=a['offsets'].reshape(-1,3);sc=np.array([abs(P[i,k]-P[j,k])/d for k,(i,j,d) in enumerate(m['scale'])])
        V=(P[r]*w[...,None]).sum(1)+of*sc;WW=(W[r]*np.clip(w,0,None)[...,None]).sum(1);WW/=np.maximum(WW.sum(1,keepdims=True),1e-9)
        return m,a,V,WW,(lambda D:(D[r]*w[...,None]).sum(1))
    pr=[]
    for n,voc,t in lista:
        m,a,V,WW,md=proxy(voc);
        if len(a['deleteVerts']) and n!='capelli':dele[a['deleteVerts'].astype(int)]=1
        pr.append((n,voc,t,a,V,WW,md))
    # pelle
    # la pelle coperta dai vestiti si toglie, tranne vicino agli orli
    for n,voc,t,a,V,WW,md in pr:
        if n[:5] not in('veste','scarp'):continue
        FF,_=facce(a);e=np.sort(np.concatenate([FF[:,[0,1]],FF[:,[1,2]],FF[:,[2,3]],FF[:,[3,0]]]),1);e=e[e[:,0]!=e[:,1]];u,c=np.unique(e,axis=0,return_counts=True);orlo=np.zeros(len(V),bool);orlo[u[c==1]]=1
        Np=norma(P,facce(B)[0][facce(B)[0].max(1)<13380])
        for i in range(0,13380,1000):
            d=V[None]-P[i:min(13380,i+1000),None];q=(d**2).sum(2);j=q.argmin(1);k=np.arange(len(j));dd=np.sqrt(q[k,j]);fuori=(d[k,j]*Np[i:i+len(j)]).sum(1);dist=np.sqrt(((V[j][:,None]-V[orlo][None])**2).sum(2).min(1)) if orlo.any() else 9
            dele[i:i+len(j)]|=(dd<.55)&(fuori>-.12)&(dist>.42)
    F,U=facce(B);viva=~INT[F].all(1)&~dele[F].all(1)&(F.max(1)<13380)&((P0[F][:,:,1].max(1)>-6.6)|bool(o['scarpe']));uv=B['uvs'].reshape(-1,2);N=norma(Q,F[F.max(1)<13380])
    def parte(n,F,U,uv,Q,N,WW,md,tex,alfa,VV):
        v,t,tri=smonta(F,U,uv);w=WW[v]@RID;mor={}
        if md is not None:
            for e,D in E.items():
                d=md(D)[v];d=np.einsum('vb,bij,vj->vi',WW[v],M[:,:3,:3],d);mor[e]=d
        parti.append(dict(n=n,p=Q[v],nn=N[v],uv=t,w=w,tri=tri,mor=mor,tex=tex,alfa=alfa))
    parte('pelle',F[viva],U[viva],uv,Q,N,W,lambda D:D,('skin',o['pelle'],o.get('tPelle')),0,P)
    for n,voc,t,a,V,WW,md in pr:
        F,U=facce(a);QV=applica(V,WW,M)
        if n in('sopr','ciglia'):
            le=np.max([np.linalg.norm(V[F[:,i]]-V[F[:,(i+1)%4]],axis=1) for i in range(4)],0);print(n,'lati',np.median(le).round(3),np.sort(le)[-4:].round(2));ok=le<np.median(le)*4;F,U=F[ok],U[ok]
        if n=='denti':QV=QV+np.array([0,-.012,-.03]);F,U=F[F.min(1)>=1766+140],U[F.min(1)>=1766+140] # solo i denti
        NN=norma(QV,F);mt=voc['material']
        parte(n,F,U,a['uvs'].reshape(-1,2),QV,NN,WW,md if n in('sopr','ciglia','denti') else None,(mt['diffuse'],None,t),mt['alpha']=='mask',V)
    if o.get('barba'):
        J0={k:P0[v].mean(0) for k,v in BM['joints'].items()};bx=J0['oris05____tail'];FB=facce(B)[0];FB=FB[FB.max(1)<13380];x,y,z=P0.T;lab=(np.abs(x)<.33)&(y<YB+.12)&(y>YB-.13)
        reg=(z>.3)&~lab&(y>YB-.95)&((y<YB+.24)|((np.abs(x)>.62)&(y<YB+.75)&(z<.95)))&~((np.abs(x)<.16)&(y>YB+.2));fb=FB[reg[FB].all(1)];iv=np.unique(fb);mp=np.zeros(NV,int);mp[iv]=np.arange(len(iv));fb=mp[fb]
        LY=16;R=np.random.RandomState(4);n0=N[iv];lung=np.interp(y[iv],[YB-.7,YB-.25,YB+.1,YB+.5],[.62,.6,.3,.12])*o['barba']
        for l in range(LY):
            k=(l+.4)/LY;pp=Q[iv]+n0*(lung*k*.55)[:,None]+np.array([0,-1,.12])*(lung*k**1.4*.95)[:,None];uvb=np.c_[(x[iv]+1.2)/2.4,((y[iv]-YB+1)/1.8*.94+.03+l)/LY];nb=n0+np.array([0,.55,.25]);nb/=np.linalg.norm(nb,axis=1,keepdims=True);parte('barba',fb,fb,uvb,pp,nb,W[iv],lambda D,iv=iv:D[iv],('barba',None,None),1,None)
        bb=[p for p in parti if p['n']=='barba'];parti[:]=[p for p in parti if p['n']!='barba'];of=np.cumsum([0]+[len(p['p']) for p in bb]);parti.append(dict(bb[0],p=np.concatenate([p['p'] for p in bb]),nn=np.concatenate([p['nn'] for p in bb]),uv=np.concatenate([p['uv'] for p in bb]),w=np.concatenate([p['w'] for p in bb]),tri=np.concatenate([p['tri']+f for p,f in zip(bb,of)]),mor={e:np.concatenate([p['mor'][e] for p in bb]) for e in bb[0]['mor']}))
    # fondo scuro dietro ai denti
    dl=(P[BM['joints']['oris05____tail']].mean(0)-P0[BM['joints']['oris05____tail']].mean(0));th,ph=np.meshgrid(np.linspace(0,np.pi,9),np.linspace(0,2*np.pi,15));e=np.stack([np.sin(th)*np.sin(ph),np.cos(th),np.sin(th)*np.cos(ph)],-1).reshape(-1,3);V=e*[.27,.32,.36]+[0,6.62,.98]+dl;w=np.zeros((len(V),len(BN)));w[:,BN.index('head')]=1
    i,j=np.meshgrid(np.arange(14),np.arange(8),indexing='ij');a=(i*9+j).reshape(-1);parte('gola',np.c_[a,a+1,a+10,a+9],np.c_[a,a+1,a+10,a+9],np.full((len(V),2),.5),applica(V,w,M),e,w,None,('gola',None,None),0,None)
    if o.get('scialle'):
        # mantella che segue davvero spalle e vestito: raggio massimo per direzione, che scendendo non si stringe mai
        tutto=np.concatenate([p['p'] for p in parti if p['n'][:5] in('veste','pelle')]);NA,NL=64,14;top=Q[BM['joints']['neck01____head']].mean(0)+[0,.1,0];asz=top[2];R0=np.zeros((NL,NA));dy=3.1
        an=np.arctan2(tutto[:,0],tutto[:,2]-asz);ra=np.hypot(tutto[:,0],tutto[:,2]-asz);ia=np.round(an/(2*np.pi)*NA).astype(int)%NA
        for l in range(NL):
            yy=top[1]-dy*(l/(NL-1));m=np.abs(tutto[:,1]-yy)<.24
            np.maximum.at(R0[l],ia[m],ra[m])
        R0[0]=np.minimum(R0[0],.86)
        for q in range(3):
            for k in(-1,1):R0=np.maximum(R0,np.roll(R0,k,1)*.965)
        for l in range(1,NL):R0[l]=np.maximum(R0[l],R0[l-1]*1.01)
        for q in range(3):R0=np.maximum(R0*.98,(np.roll(R0,1,1)+np.roll(R0,-1,1)+R0*2)/4)
        aa=np.arange(NA+1)/NA*2*np.pi;V=[];uvs=[]
        for l in range(NL):
            f=l/(NL-1);rr=np.r_[R0[l],R0[l][0]]+.2+.06*f+.07*f*np.sin(aa*9);yy=top[1]-dy*f-.55*f*np.maximum(0,np.cos(aa))**4-.35*f*np.maximum(0,-np.cos(aa))**2
            V.append(np.c_[np.sin(aa)*rr,yy,np.cos(aa)*rr+asz]);uvs.append(np.c_[aa/(2*np.pi),np.full(NA+1,1-f)])
        V=np.concatenate(V);uvs=np.concatenate(uvs);i,j=np.meshgrid(np.arange(NL-1),np.arange(NA),indexing='ij');a=(i*(NA+1)+j).reshape(-1);F=np.c_[a,a+NA+1,a+NA+2,a+1];N1=norma(V,F);w=np.zeros((len(V),len(OSSA)));q=np.clip((np.abs(V[:,0])-1.2)/1.6,0,1)*.45;w[:,OSSA.index('petto')]=1-q;w[np.arange(len(V)),np.where(V[:,0]<0,OSSA.index('braccioR'),OSSA.index('braccioL'))]+=q
        parti.append(dict(n='scialle',p=V,nn=N1,uv=uvs,w=w,tri=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]),mor={},tex=('scialle',o['scialle'],None),alfa=1))
    y0=min(p['p'][:,1].min() for p in parti);alto=max(p['p'][:,1].max() for p in parti if p['n']=='pelle');S=o['alt']/(alto-y0);C=np.array([0,y0,Q[J and BM['joints']['spine05____head']].mean(0)[2]])
    ossa=[((applica(np.array([J[RAD[b]+'____head']]),np.eye(len(BN))[[BN.index(RAD[b])]],M)[0]-C)*S).round(4).tolist() for b in OSSA]
    testa=((Q[BM['joints']['eye.L____head']].mean(0)*[0,1,1]-C)*S).round(4).tolist()
    buf=b'';meta={'ossa':dict(zip(OSSA,ossa)),'occhi':testa,'parti':[]}
    def agg(x):
        nonlocal buf;o=len(buf);buf+=x.tobytes();buf+=b'\0'*(-len(buf)%4);return o
    os.makedirs(OUT,exist_ok=True)
    for p in parti:
        q=(p['p']-C)*S;c=(q.max(0)+q.min(0))/2;r=float(np.abs(q-c).max())
        idx=np.argsort(-p['w'],1)[:,:4];ww=np.take_along_axis(p['w'],idx,1);ww/=ww.sum(1,keepdims=True);wi=np.round(ww*255).astype(int);wi[:,0]+=255-wi.sum(1)
        d=dict(n=p['n'],v=len(q),t=int(p['tri'].size),c=c.round(5).tolist(),r=r,alfa=int(p['alfa']),p=agg(np.round((q-c)/r*32767).astype('i2')),nn=agg(np.round(np.c_[p['nn'],np.zeros(len(q))]*127).astype('i1')),uv=agg(np.round(np.clip(p['uv'],0,1)*65535).astype('u2')),bi=agg(idx.astype('u1')),bw=agg(wi.astype('u1')),i=agg(p['tri'].reshape(-1).astype('u2')))
        assert len(q)<65536
        if p['mor']:
            mm=np.stack(list(p['mor'].values()))*S;z=np.where(np.abs(mm).max((0,2))>2e-5)[0].astype('u2');rm=float(np.abs(mm).max())+1e-9;d.update(mr=rm,mi=agg(z),mn=len(z),m=agg(np.round(mm[:,z]/rm*32767).astype('i2')),mk=list(p['mor']))
        f,var,t=p['tex']
        if f=='scialle':
            h,w=256,1024;yy,xx=np.mgrid[:h,:w];c=np.array([int(var[i:i+2],16) for i in(1,3,5)])/255.;R=np.random.RandomState(2);tr=.86+.1*((xx//3+yy//3)%2)+.08*R.rand(h,w);x=c*tr[...,None]
            for a,b,k in((168,176,'#d9b98a'),(184,188,'#d9b98a'),(196,206,'#4b3a4a')):x[a:b]=np.array([int(k[i:i+2],16) for i in(1,3,5)])/255.*tr[a:b,:,None]
            al=np.ones((h,w));al[226:]=((xx[226:]%9)<5)*(yy[226:]<240+14*R.rand(w)[None]);im=Image.fromarray((np.dstack([x,al])*255).clip(0,255).astype('u1'),'RGBA')
        elif f=='gola':im=Image.new('RGB',(8,8),'#35100f')
        elif f=='barba':
            R=np.random.RandomState(7);w=1024;h=2048;hh=128;a=np.zeros((h,w));col=np.full((h,w),.72);pel=R.rand(9000,5)
            for l in range(16):
                for px,py,lu,to,la in pel:
                    if lu<l/16*.8:continue
                    r0=2 if l>8 else 3;X=int(px*(w-4));Y=int(py*(hh-14))+(15-l)*hh;L=9;a[Y:Y+L,X:X+r0]=1;col[Y:Y+L,X:X+r0]=.5+.5*to*(.65+.35*l/16)
            im=Image.fromarray(np.dstack([col*236,col*231,col*222,a*255]).clip(0,255).astype('u1'),'RGBA')
        else:im=Image.open(A+'textures/'+(f if f!='skin' else voce('skins',var)['material']['diffuse']));LT={'pelle':1024,'capelli':768,'occhi':256,'sopr':256,'ciglia':256,'denti':256,'barba':2048,'scialle':1024}.get(p['n'],1024 if p['n']!='scarpe' else 512)
        a=im.convert('RGBA').split()[3] if p['alfa'] else None;im=im.convert('RGBA');
        if t:im=tinta(im,t)
        im=im.convert('RGB')
        if f=='skin':
            x=np.asarray(im).astype('f4')/255;l=(x@[.3,.59,.11])[...,None];x=l+(x-l)*o.get('sat',.78);x=x**.88*np.array(o.get('inc',[1.03,1.0,1.0]));im=Image.fromarray((x.clip(0,1)*255).astype('u1'))
        if a is not None:
            # niente aloni: il colore si allarga oltre il bordo trasparente
            x=np.asarray(im).astype('f4');k=(np.asarray(a)>40)[...,None].astype('f4');m=(x*k).sum((0,1))/max(1,k.sum());im=Image.composite(im,Image.new('RGB',im.size,tuple(int(q) for q in m)),a.point(lambda q:255 if q>40 else 0));im=im.convert('RGBA');im.putalpha(a)
        im.thumbnail((LT,LT),Image.LANCZOS);fn=f"{nome}_{p['n']}."+('webp');im.save(f'{OUT}/{fn}',quality=84,method=6);d['tex']=fn;meta['parti'].append(d)
    # le immagini entrano nello stesso file: una sola richiesta per persona
    for d in meta['parti']:
        fn=f"{OUT}/{d.pop('tex')}";b=open(fn,'rb').read();d['img']=[len(buf),len(b)];buf+=b+b'\0'*(-len(b)%4);os.remove(fn)
    h=json.dumps(meta,separators=(',',':')).encode();h+=b' '*(-(len(h)+4)%4);open(f'{OUT}/{nome}.bin','wb').write(struct.pack('<I',len(h))+h+buf)
    print(nome,'KB',(len(buf)+len(h))//1024,[(d['n'],d['v']) for d in meta['parti']])
_j={k:P0[v].mean(0) for k,v in BM['joints'].items()};YB=float(np.mean([_j[k][1] for k in('oris01____tail','oris05____tail')]))
print('bocca',YB,_j['oris05____tail'],'mento',_j['jaw____tail'])
def _interno():
    # interno della bocca: punti che a riposo hanno altra pelle davanti
    F=facce(B)[0];F=F[F.max(1)<13380];T3=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);x,y,z=P0.T;c=np.where((np.abs(x)<.42)&(y>6.42)&(y<7.0)&(z>.2)&(np.arange(NV)<13380))[0];T3=T3[np.isin(T3,c).any(1)];a,b,d=(P0[T3[:,i]] for i in range(3));out=np.zeros(NV,bool)
    for i in c:
        p=P0[i]+[1e-4,2e-4,0];w0=(b[:,0]-p[0])*(d[:,1]-p[1])-(b[:,1]-p[1])*(d[:,0]-p[0]);w1=(d[:,0]-p[0])*(a[:,1]-p[1])-(d[:,1]-p[1])*(a[:,0]-p[0]);w2=(a[:,0]-p[0])*(b[:,1]-p[1])-(a[:,1]-p[1])*(b[:,0]-p[0])
        den=w0+w1+w2;ok=((w0>0)&(w1>0)&(w2>0))|((w0<0)&(w1<0)&(w2<0));zz=(w0*a[:,2]+w1*b[:,2]+w2*d[:,2])[ok]/den[ok];out[i]=(zz>P0[i,2]+.1).any()
    return out
INT=_interno();print('interno bocca',INT.sum())
exec(open(os.path.join(QUI,'cast.py')).read())
for n,o in CAST.items():
    if not SOLO or n in SOLO:crea(n,o)
