"""Genera le voci del gioco dalla sceneggiatura (js/storia.js).
Motore: Supertonic 3 (44,1 kHz, italiano) tramite sherpa-onnx. Le altezze restano quasi quelle originali:
spostarle molto era ciò che rendeva finte le voci di prima.
Uso: python voci.py cartella_modello [scene...]   (servono: sherpa-onnx, soundfile, node, ffmpeg)"""
import sys,os,json,re,subprocess,tempfile,numpy as np,soundfile as sf,sherpa_onnx as so
QUI=os.path.dirname(os.path.abspath(__file__));VOCI=os.path.join(QUI,'..','voci')
# personaggio: (voce, velocità, altezza, effetto ffmpeg)
CAST={
 'M':(1,1.02,1.04,''),
 'B':(8,1.08,1.12,',aecho=0.85:0.5:11:0.22'),
 'D':(9,.92,.97,''),
 'E':(4,.88,.97,''),
 'N':(3,.98,1.0,''),
 'T':(5,.98,1.0,''),
 'G':(6,.84,.95,',bass=g=4,aecho=0.9:0.7:60|140:0.16|0.1'),
 'X':(1,.96,1.04,',aecho=0.8:0.6:55:0.45')}
CAST['O']=CAST['D'];CAST['V']=CAST['N']
# respiri e sospiri: solo nella voce, mai nel testo a schermo
FIATO={}
def pulisci(t):return re.sub(r'\s+',' ',t.replace('…','...').replace('«','').replace('»','').replace('—',',')).strip()
def main(m):
    storia=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).SCENE))',os.path.join(QUI,'..','js','storia.js')]))
    p=lambda n:os.path.join(m,n)
    M=so.OfflineTtsSupertonicModelConfig(duration_predictor=p('duration_predictor.onnx'),text_encoder=p('text_encoder.onnx'),vector_estimator=p('vector_estimator.onnx'),vocoder=p('vocoder.onnx'),tts_json=p('tts.json'),unicode_indexer=p('unicode_indexer.bin'),voice_style=p('voice.bin'))
    tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=M,num_threads=2)));os.makedirs(VOCI,exist_ok=True);solo=set(sys.argv[2:]);n=0
    for s,rr in storia.items():
        if solo and s not in solo:continue
        for i,(c,testo) in enumerate(rr):
            sid,vel,alt,fx=CAST[c];g=so.GenerationConfig();g.sid=sid;g.num_steps=20;g.speed=vel/alt;g.extra={'lang':'it'}
            a=tts.generate(FIATO.get(f'{s}_{i}','')+pulisci(testo),g);x=np.array(a.samples);x=x/max(1e-3,abs(x).max())*.9;w=tempfile.mktemp('.wav');sf.write(w,x,a.sample_rate)
            # altezza e durata si muovono insieme, come accelerando appena un nastro: nessun artefatto
            subprocess.check_call(['ffmpeg','-loglevel','error','-y','-i',w,'-af',f'asetrate={int(a.sample_rate*alt)},aresample=44100{fx},loudnorm=I=-16:TP=-1.5:LRA=11','-ar','44100','-ac','1','-b:a','64k',f'{VOCI}/{s}_{i}.mp3']);os.remove(w);n+=1
    print(n,'battute')
main(sys.argv[1])
