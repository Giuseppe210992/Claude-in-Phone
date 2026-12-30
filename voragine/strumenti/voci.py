"""Genera le voci del gioco dalla sceneggiatura (js/storia.js).
Motore: Kokoro-82M (Apache 2.0), voci italiane if_sara e im_nicola mescolate con altri timbri.
Uso: python voci.py modello.onnx cartella_voci  (servono: kokoro-onnx, soundfile, node, ffmpeg)"""
import sys,os,json,glob,subprocess,tempfile,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from kokoro_onnx import Kokoro
QUI=os.path.dirname(os.path.abspath(__file__));VOCI=os.path.join(QUI,'..','voci')
# personaggio: (miscela di timbri, velocità, altezza, effetto ffmpeg)
CAST={
 'M':({'if_sara':.62,'jf_tebukuro':.38},1.08,1.10,''),
 'B':({'im_nicola':.7,'am_puck':.3},1.12,1.62,',aecho=0.8:0.6:14:0.28'),
 'D':({'im_nicola':.75,'bm_george':.25},.9,.93,''),
 'E':({'if_sara':.75,'bf_emma':.25},.9,.88,''),
 'N':({'if_sara':.7,'af_heart':.3},.98,1.0,''),
 'T':({'im_nicola':.65,'am_michael':.35},1.0,1.08,''),
 'G':({'im_nicola':1},.82,.84,',bass=g=5,aecho=0.9:0.8:70|160:0.2|0.12'),
 'X':({'if_sara':.62,'jf_tebukuro':.38},.98,1.10,',vibrato=f=7:d=0.5,aecho=0.8:0.6:55:0.5')}
CAST['O']=CAST['D'];CAST['V']=CAST['N']
def main(modello,cart):
    storia=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).SCENE))',os.path.join(QUI,'..','js','storia.js')]))
    grezze={f.split(os.sep)[-1][:-4]:np.fromfile(f,dtype=np.float32).reshape(-1,1,256) for f in glob.glob(cart+'/*.bin')}
    mix={c:sum(p*grezze[v] for v,p in m[0].items()).astype(np.float32) for c,m in CAST.items()}
    npz=tempfile.mktemp('.npz');np.savez(npz,**grezze);k=Kokoro(modello,npz);os.makedirs(VOCI,exist_ok=True)
    solo=set(sys.argv[3:])
    def una(a):
        s,i,(c,testo)=a;_,vel,alt,fx=CAST[c];x,sr=k.create(testo.replace('...',', '),voice=mix[c],lang='it',speed=vel/ (alt**.0))
        x=x/max(1e-3,abs(x).max())*.9;w=tempfile.mktemp('.wav');sf.write(w,x,sr)
        # altezza senza cambiare la durata, poi volume uniforme
        af=f'asetrate={int(sr*alt)},aresample={sr},atempo={1/alt:.4f}{fx},loudnorm=I=-16:TP=-1.5:LRA=11'
        subprocess.check_call(['ffmpeg','-loglevel','error','-y','-i',w,'-af',af,'-ar','24000','-ac','1','-b:a','48k',f'{VOCI}/{s}_{i}.mp3']);os.remove(w)
    lav=[(s,i,r) for s,rr in storia.items() for i,r in enumerate(rr) if not solo or s in solo]
    with ThreadPoolExecutor(3) as e:list(e.map(una,lav))
    print(len(lav),'battute')
main(sys.argv[1],sys.argv[2])
