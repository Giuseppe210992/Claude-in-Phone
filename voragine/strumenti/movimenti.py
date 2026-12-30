"""Trasferisce sul corpo dei personaggi i movimenti ripresi dal vero (Carnegie Mellon University Motion Capture Database,
http://mocap.cs.cmu.edu, uso e modifica liberi) e scrive js/riprese.js.
Uso: python movimenti.py cmu_2020_dfe3e9e0.h5   (file distribuito da dm_control; servono h5py e scipy)
Per ogni istante: bacino, busto, petto, testa, braccia come rotazioni; gambe come punto d'arrivo della caviglia, verso del ginocchio, piede."""
import sys,os,json,base64,struct,h5py,numpy as np
from scipy.spatial.transform import Rotation as Ro,Slerp
from scipy.signal import savgol_filter
QUI=os.path.dirname(os.path.abspath(__file__));H=h5py.File(sys.argv[1],'r');DT=.03
b=open(os.path.join(QUI,'..','umani','mirta.bin'),'rb').read();n=struct.unpack('<I',b[:4])[0];OS={k:np.array(v) for k,v in json.loads(b[4:4+n])['ossa'].items()}
C=np.array([[1,0,0],[0,0,1],[0,-1,0.]]);GAMBA=OS['cosciaR'][1]-OS['piedeR'][1];ALT=OS['piedeR'][1]
I=dict(femL=1,tibL=2,piL=3,ditL=4,femR=6,tibR=7,piR=8,ditR=9,up=11,tor=12,testa=15,omL=18,raL=19,poL=20,maL=21,diL=22,thL=23,omR=25,raR=26,poR=27,maR=28,diR=29,thR=30)
nz=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
def base(y,x):y=nz(y);x=nz(x-(x*y).sum(-1,keepdims=True)*y);return np.stack([x,y,np.cross(x,y)],-1)
PALLA=np.array([0,-ALT,.105]);TALLONE=np.array([0,-ALT,-.045])
def leggi(k):
    w=H['CMU_'+k]['walkers/walker_0'];p=w['body_positions'][:].T.reshape(-1,31,3)@C.T;q=w['body_quaternions'][:].T.reshape(-1,31,4);R=C@Ro.from_quat(q[...,[1,2,3,0]].reshape(-1,4)).as_matrix().reshape(-1,31,3,3);return p.astype(float),R
_rif={}
def riferimento(sog):
    """com'è messo l'interprete quando sta dritto e fermo: serve a togliere l'inclinazione dovuta ai marcatori"""
    if sog not in _rif:
        m=None
        for k in [k[4:] for k in H if k[4:7]==sog]:
            p,R=leggi(k)
            if len(p)<24:continue
            v=np.abs(np.diff(p[:,[0,15,20,27,3,8]],axis=0)).sum((1,2));c=np.convolve(v,np.ones(20),'valid')+3*np.maximum(0,1.08-p[:len(v)-19,0,1]);i=int(np.argmin(c))
            if m is None or c[i]<m[0]:m=(c[i],k,i)
        p,R=leggi(m[1]);s=slice(m[2],m[2]+20);q=lambda i:np.median(np.arctan2(-R[s,i,1,2],np.hypot(R[s,i,0,2],R[s,i,2,2])));_rif[sog]=(q(I['up']),q(I['tor']),q(I['testa']));print('  dritto',sog,m[1],np.degrees(_rif[sog]).round())
    return _rif[sog]
def liscia(x,w=5):return savgol_filter(x,w,2,axis=0) if len(x)>w else x
def persona(k,a=0,z=None,verso='moto',fermo=False,suolo=None):
    """restituisce il movimento sul nostro scheletro, con i piedi bloccati negli appoggi"""
    p,R=leggi(k);p=liscia(p);p0=p[:,0].copy();sl=slice(a,z)
    if verso=='moto':d=p0[sl][-1]-p0[sl][0];g=np.arctan2(d[0],d[2])
    else:
        f=R[sl][:verso if isinstance(verso,int) and verso>0 else None,0,:,2].mean(0);g=np.arctan2(f[0],f[2])
    G=Ro.from_euler('y',-g).as_matrix();p=p@G.T;R=G@R;T=len(p)
    p=p-np.array([p[a,0,0],0,p[a,0,2]]);lun=np.median(np.linalg.norm(p[:,I['femL']]-p[:,I['tibL']],axis=1)+np.linalg.norm(p[:,I['tibL']]-p[:,I['piL']],axis=1));p=p*GAMBA/lun*.995
    bac=R[:,0];anche=(p[:,I['femL']]+p[:,I['femR']])/2;cos=(OS['cosciaL']+OS['cosciaR'])/2-OS['bacino'];cos[0]=0;hip=anche-bac@cos
    P={}
    for l in 'RL':
        F=R[:,I['pi'+l]]@Ro.from_euler('x',90,degrees=True).as_matrix()
        P[l]=[p[:,I['pi'+l]].copy(),F,p[:,I['tib'+l]]-(p[:,I['fem'+l]]+p[:,I['pi'+l]])/2,R[:,I['tib'+l]][:,:,2]]
    # quando il piede è piatto la suola è orizzontale: corregge l'inclinazione media dell'appoggio
    for l in 'RL':
        c,F=P[l][:2];pit=np.arctan2(-F[:,1,2],np.hypot(F[:,0,2],F[:,2,2]));v=np.linalg.norm(np.gradient(c,DT,axis=0),axis=1);bas=(c[:,1]<np.percentile(c[:,1],4)+.02)&(v<(.35 if not fermo else .15))
        if bas.sum()<3:bas=c[:,1]<np.percentile(c[:,1],12)
        P[l][1]=F@Ro.from_euler('x',-np.median(pit[bas])).as_matrix()
    q=np.concatenate([P[l][0]+P[l][1]@v for l in 'RL' for v in(PALLA,TALLONE)])[:,1];su=np.percentile(q,3) if suolo is None else suolo
    for l in 'RL':P[l][0][:,1]-=su
    hip[:,1]-=su
    # appoggi: la punta del piede resta ferma nel mondo
    for l in 'RL':
        c,F=P[l][:2];pal=c+F@PALLA;tal=c+F@TALLONE;v=np.linalg.norm(np.gradient(pal,DT,axis=0)[:,[0,2]],axis=1);g=(pal[:,1]<.045)&(v<max(.45,.28*np.percentile(np.linalg.norm(np.gradient(hip,DT,axis=0),axis=1),50)))
        for i in range(1,T-1):
            if g[i-1] and g[i+1]:g[i]=True
        off=np.full((T,3),np.nan);i=0
        while i<T:
            if g[i]:
                j=i
                while j<T and g[j]:j+=1
                if j-i>=2:m=pal[i:j].mean(0);off[i:j,0]=m[0]-pal[i:j,0];off[i:j,2]=m[2]-pal[i:j,2];off[i:j,1]=-pal[i:j,1]
                i=j
            else:i+=1
        ok=~np.isnan(off[:,0]);t=np.arange(T)
        if ok.any():
            for a3 in range(3):
                o=np.interp(t,t[ok],off[ok,a3]);d=np.min(np.abs(t[:,None]-t[ok][None]),1);off[:,a3]=o*np.clip(1-d/6,0,1)
            c+=off
        # mai sotto terra
        lo=np.minimum((c+F@PALLA)[:,1],(c+F@TALLONE)[:,1]);c[:,1]+=np.maximum(0,-lo)
    # braccia
    rest=lambda a,b2,x:base(OS[a]-OS[b2],np.array(x,float))
    U,X={},{}
    for l in 'RL':
        om,ra,po,ma,di,th=[p[:,I[x+l]] for x in('om','ra','po','ma','di','th')];cer=-R[:,I['ra'+l]][:,:,0]
        U['br'+l]=base(om-ra,cer)@rest('braccio'+l,'avambraccio'+l,[1,0,0]).T;U['av'+l]=base(ra-po,cer)@rest('avambraccio'+l,'mano'+l,[1,0,0]).T
        pol=th-ma;d=ma-di;y=nz(d);zz=nz(pol-(pol*y).sum(-1,keepdims=True)*y);M=np.stack([np.cross(y,zz),y,zz],-1)
        r=OS['mano'+l]-OS['dita'+l];y0=nz(r);z0=np.array([0,0,1.]);z0=nz(z0-(z0@y0)*y0);M0=np.stack([np.cross(y0,z0),y0,z0],-1);loc=np.swapaxes(U['av'+l],1,2)@(M@M0.T);rv=Ro.from_matrix(loc).as_rotvec();a1=np.linalg.norm(rv,axis=1,keepdims=True);U['ma'+l]=Ro.from_rotvec(rv*np.minimum(1,.8/np.maximum(a1,1e-6))).as_matrix()
    bu,pe,te=[R[:,I[n]]@Ro.from_euler('x',-a0*f).as_matrix() for n,a0,f in zip(('up','tor','testa'),riferimento(k[:3]),(.8,.8,1))];inv=lambda M:np.swapaxes(M,1,2)
    Q=[bac,inv(bac)@bu,inv(bu)@pe,inv(pe)@te]
    for l in 'RL':Q+=[inv(pe)@U['br'+l],inv(U['br'+l])@U['av'+l],U['ma'+l]]
    out={'hip':hip,'Q':[Ro.from_matrix(m).as_quat() for m in Q],'leg':{l:(P[l][0],nz(P[l][2]*3+P[l][3]*.12),Ro.from_matrix(P[l][1]).as_quat()) for l in 'RL'}}
    return imballa(out)[sl]
def imballa(o):
    c=[o['hip']]+o['Q']
    for l in 'RL':c+=[*o['leg'][l]]
    return np.concatenate(c,1)
# colonne: 0-2 bacino; 3-42 dieci rotazioni; poi per gamba 3+3+4
QC=[3+4*i for i in range(10)]+[49,59];PC=[0,43,53];DC=[46,56]
def segni(A):
    for c in QC:
        for i in range(1,len(A)):
            if (A[i,c:c+4]*A[i-1,c:c+4]).sum()<0:A[i,c:c+4]*=-1
    return A
def norma(A):
    for c in QC:A[:,c:c+4]=nz(A[:,c:c+4])
    for c in DC:A[:,c:c+3]=nz(A[:,c:c+3])
    return A
def ricampiona(A,t):
    A=segni(A.copy());i=np.clip(np.floor(t).astype(int),0,len(A)-2);f=(t-i)[:,None];return norma(A[i]*(1-f)+A[i+1]*f)
def allinea(B,rif):
    for c in QC:
        if (B[0,c:c+4]*rif[c:c+4]).sum()<0:B[:,c:c+4]*=-1
    return B
def specchio(A):
    B=A.copy()
    for c in QC:B[:,[c+1,c+2]]*=-1
    for c in PC+DC:B[:,c]*=-1
    o=list(range(19))+list(range(31,43))+list(range(19,31))+list(range(53,63))+list(range(43,53));return segni(B[:,o])
def passi(k,**o):
    """divide una camminata o corsa in cicli, da piede destro tutto avanti a piede destro tutto avanti; i cicli che partono dal sinistro si specchiano"""
    A=segni(persona(k,**o));r=[]
    for X in(A,specchio(A)):
        z=liscia(X[:,45]-X[:,2],7);p=[i for i in range(1,len(X)-1) if z[i]>z[i-1] and z[i]>=z[i+1] and z[i]>.12]
        for i,j in zip(p,p[1:]):
            if 14<j-i<45:r.append((X,i,j))
    return r
def errore(a,b2):
    e=0
    for c in QC[:-2]:e+=1-abs((a[c:c+4]*b2[c:c+4]).sum())
    return e*4+abs(a[43:46]-a[:3]-b2[43:46]+b2[:3]).sum()+abs(a[53:56]-a[:3]-b2[53:56]+b2[:3]).sum()
def anello(pezzi,N,cuc=5):
    """mette in fila cicli veri diversi fra loro, della stessa durata, e cuce le giunzioni"""
    pr=[]
    for A,i,j in pezzi:
        t=np.linspace(i,j,N+1);B=ricampiona(A,t);v=(B[-1,2]-B[0,2])/((j-i)*DT);x0=np.linspace(B[0,0],B[-1,0],N+1);z0=np.linspace(B[0,2],B[-1,2],N+1)
        for c in PC:B[:,c]-=x0;B[:,c+2]-=z0
        pr.append((B,(j-i)*DT,v))
    m0=np.mean([B[:-1,2].mean() for B,_,_ in pr])
    for B,_,_ in pr:
        s=B[:-1,2].mean();B[:,[2,45,55]]-=s;s=B[:-1,0].mean();B[:,[0,43,53]]-=s
    out=[];K=len(pr)
    for n,(B,_,_) in enumerate(pr):
        nx=pr[(n+1)%K][0][0].copy();E=B[:-1].copy();fin=B[-1].copy()
        for c in QC:
            if (fin[c:c+4]*nx[c:c+4]).sum()<0:nx[c:c+4]*=-1
        d=nx-fin;w=np.clip((np.arange(N)-(N-cuc))/cuc,0,1)**2*.5;E+=w[:,None]*d
        pv=pr[n-1][0][-1].copy();in0=B[0]
        for c in QC:
            if (in0[c:c+4]*pv[c:c+4]).sum()<0:pv[c:c+4]*=-1
        w=np.clip((cuc-np.arange(N))/cuc,0,1)**2*.5;E+=w[:,None]*(pv-in0);out.append(norma(E))
    A=segni(np.concatenate(out));return A,float(np.mean([v for *_,v in pr])),float(np.mean([d for _,d,_ in pr]))
def migliore(k,lo,hi,**o):
    """il tratto di corsa che si richiude meglio, girato in modo da partire dal piede destro avanti"""
    A=segni(persona(k,**o));e,i,j=min((errore(A[i],A[j]),i,j) for i in range(1,len(A)-lo-1) for j in range(i+lo,min(i+hi,len(A)-1)));return A,i,j,e
def ciclo_chiuso(k,N,lo=19,hi=28,**o):
    A,i,j,e=migliore(k,lo,hi,**o);B,v,d=anello([(A,i,j)],N);s=int(np.argmax(B[:,45]-B[:,2]));return segni(np.roll(B,-s,0)),v,d,e
def fila(cc,cuc=4):
    out=[];K=len(cc)
    for n,B in enumerate(cc):
        E=B.copy();N=len(B)
        for altro,lato in((cc[(n+1)%K],1),(cc[n-1],0)):
            # differenza tra questo ciclo e il vicino, sciolta a metà sulla giunzione
            D=allinea(altro.copy(),B[0] if lato else B[-1]);D=D[:cuc] if lato else D[-cuc:]
        out.append(E)
    A=np.concatenate(out);N=len(cc[0]);R=A.copy();T=len(A)
    for n in range(K):
        g=n*N;prima=cc[n-1];dopo=cc[n]
        for h in range(-cuc,cuc):
            w=(h+cuc+.5)/(2*cuc);w=w*w*(3-2*w);a=prima[h%N];b2=dopo[h%N].copy()
            for c in QC:
                if (a[c:c+4]*b2[c:c+4]).sum()<0:b2[c:c+4]*=-1
            R[(g+h)%T]=a*(1-w)+b2*w
    return segni(norma(R))
def fermo(k,a,z,passo=3,cuc=24,**o):
    """attesa: un tratto lungo che torna su se stesso"""
    A=segni(persona(k,a=0,verso=z,fermo=True,**o))[a:z];m=A[:,[0,2]].mean(0)
    for c in PC:A[:,c]-=m[0];A[:,c+2]-=m[1]
    w=(np.arange(cuc)+.5)[:,None]/cuc;w=w*w*(3-2*w);T=A[-cuc:].copy();allinea(T,A[0]);B=A[:-cuc].copy();B[:cuc]=T*(1-w)+B[:cuc]*w;B=norma(B)
    B=savgol_filter(B,7,2,axis=0,mode='wrap');return segni(norma(B[::passo]))
def quieto(k,n,hi=3.2):
    """il tratto lungo n più naturale per chi aspetta: mani basse e tranquille, ma non immobile"""
    p,R=leggi(k);v=np.linalg.norm(np.diff(p[:,[20,27]]-p[:,[0]],axis=0),axis=2).sum(1)/DT;alte=(p[1:,[20,27],1]-p[1:,[0],1]).max(1)>-.02;c=np.convolve(v+6*alte,np.ones(n)/n,'valid');i=int(np.argmin(c));print('  quieto',k,i,round(float(c[i]),2));return i,i+n
def tratto(k,a,z,**o):
    A=segni(persona(k,**o));return A[a:z]
def senza_strada(A):
    for c in(0,2):
        m=A[:,c].copy();m=np.linspace(m[0],m[-1],len(m))
        for q in PC:A[:,q+c]-=m
    return A

# ---------- scelta delle riprese ----------
def in_aria(A):
    # la quota la decide il gioco: qui resta solo la posa
    d=A[:,1]-.8
    for c in(1,44,54):A[:,c]-=d
    return A
def principale():
    out={}
    def metti(n,A,v=0,ciclo=0,dur=0,fps=1/DT):out[n]=dict(A=norma(segni(A)),v=round(float(v),3),fps=round(float(fps),2),ciclo=ciclo,dur=round(float(dur),3))
    N=24
    def camm(n,ks,quali=None):
        cc=[]
        for k in ks:cc+=[(e,A,i,j) for A,i,j in passi(k) for e in [errore(A[i],A[j])] if e<.25]
        cc.sort(key=lambda x:x[0]);cc=cc[:4];BB=[anello([(A,i,j)],N) for _,A,i,j in cc];v=np.mean([b[1] for b in BB]);d=np.mean([b[2] for b in BB])
        metti(n,fila([b[0] for b in BB]),v,ciclo=N,dur=d);print(n,round(v,2),round(d,2),[round(b[1],2) for b in BB])
    camm('passo',['016_47','016_58']);camm('svelta',['016_21','016_22']);camm('trotto',['016_35','016_36'])
    def cor(n,ks,lo=19,hi=28):
        BB=[ciclo_chiuso(k,N,lo,hi) for k in ks];q=[]
        for b in BB:
            q.append(b[0]);M=specchio(b[0]);s=int(np.argmax(M[:,45]-M[:,2]));q.append(segni(np.roll(M,-s,0)))
        v=np.mean([b[1] for b in BB]);metti(n,fila(q),v,ciclo=N,dur=np.mean([b[2] for b in BB]));print(n,round(v,2),round(np.mean([b[2] for b in BB]),2))
    cor('corsa',['016_45','016_46']);cor('scatto',['143_01','127_08'],18,23)
    metti('salto',in_aria(senza_strada(tratto('127_27',16,34))));metti('balzo',in_aria(senza_strada(tratto('016_02',62,76,verso=1))));metti('atterra',senza_strada(tratto('016_02',74,98,verso=1)))
    metti('capriola',senza_strada(tratto('127_23',20,62)))
    metti('attesa',fermo('040_12',*quieto('040_12',330)),ciclo=1,fps=1/DT/3);metti('attesa2',fermo('041_10',*quieto('041_10',330)),ciclo=1,fps=1/DT/3)
    for n,(k,a,z) in PARLA.items():metti(n,fermo(k,a,z,2),ciclo=1,fps=1/DT/2)
    m={};buf=b'';
    for n,o in out.items():
        A=o['A'].copy()
        for c in PC:A[:,c:c+3]/=4
        q=np.clip(np.round(A*32767),-32767,32767).astype('<i2');m[n]=[len(buf)//126,len(A),o['v'],o['fps'],o['ciclo'],o['dur']];buf+=q.tobytes()
    # differenze tra istanti vicini: il testo si comprime molto meglio
    open(os.path.join(QUI,'..','js','riprese.js'),'w').write('/* Movimenti ripresi da persone vere: Carnegie Mellon University Motion Capture Database (mocap.cs.cmu.edu), adattati con strumenti/movimenti.py */\nconst RIPRESE='+json.dumps(m)+',RIPRESE_DATI="'+base64.b64encode(buf).decode()+'";\n');print(len(buf),'byte',{k:v[1:] for k,v in m.items()})
PARLA=dict(parla1=('029_07',60,500),parla2=('032_07',60,460),parla3=('029_02',60,460))
if __name__=='__main__':principale()
