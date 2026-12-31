"""Voci del gioco, dal testo di js/storia.js. Motore: Qwen3-TTS (Apache 2.0), gira anche senza scheda grafica.
1. provini: da una descrizione nasce la voce di ogni personaggio (nessuna persona reale)
2. recita:  quella voce dice tutte le sue battute, una volta per ogni seme
3. scegli:  tiene la presa più chiara e viva, la pulisce e la scrive in voci/<scena>_<n>.mp3
Uso: python voci.py provini|recita|scegli cartella_modelli cartella_lavoro
Modelli: Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign in m_VoiceDesign, -Base in m_Base, un Whisper per faster-whisper in wsp, balacoon/utmos in utmos.
Servono: qwen-tts, soundfile, librosa, faster-whisper, node, ffmpeg."""
import sys,os,re,json,glob,subprocess,difflib
import numpy as np,soundfile as sf
QUI=os.path.dirname(os.path.abspath(__file__));VOCI=os.path.join(QUI,'..','voci')
X=" Native Italian, authentic Italian pronunciation. Natural film acting, intimate close microphone, soft real breaths and pauses, never shouting, never cartoonish, never like reading aloud. Calm, confidential, talking to a friend sitting close by."
CHI={
'M':"A young Italian woman, soft clear girlish voice, gentle and curious, relaxed medium pitch.",
'B':"A little Italian boy, sweet husky voice, playful and a bit shy, speaking softly.",
'D':"Old Italian man, gravelly warm low voice, village bell-ringer, slow.",
'E':"Elderly Italian woman, soft warm low voice, tender and wise.",
'N':"Italian woman in her forties, warm, slightly hoarse voice.",
'T':"Italian man in his fifties, deep, calm, dry voice.",
'G':"Very deep, slow, ancient male voice, sorrowful and gentle."}
STESSA={'O':'D','V':'N','X':'B','Y':'N','W':'T'}
PROVA="Sai, ci ho pensato tutta la notte. Non è lontano, ma la strada scende, e il vento porta via le parole."
# colore dell'ambiente, aggiunto dopo: il Guardiano è enorme, l'eco arriva da lontano, Bricco parla dentro un casco
FX={'G':'asetrate=24000*.9,aresample=24000,bass=g=5:f=110,aecho=0.9:0.7:70|160:0.2|0.12,','X':'highpass=f=260,aecho=0.8:0.6:90|210:0.35|0.22,','B':'aecho=0.95:0.5:9:0.1,'}
# passo del dialogo: il motore recita un po' lento per una conversazione
PASSO={'M':1.09,'B':1.09,'G':1.0,'X':1.0}
def storia():return json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).SCENE))',os.path.join(QUI,'..','js','storia.js')]))
def motore(m,quale):
    import torch;from qwen_tts import Qwen3TTSModel
    return torch,Qwen3TTSModel.from_pretrained(os.path.join(m,'m_'+quale),device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
def provini(m,w):
    torch,q=motore(m,'VoiceDesign');os.makedirs(w,exist_ok=True)
    for z in range(1,5):
        torch.manual_seed(z*31);a,sr=q.generate_voice_design(text=[PROVA]*len(CHI),instruct=[d+X for d in CHI.values()],language=['Italian']*len(CHI),max_new_tokens=200)
        for c,x in zip(CHI,a):sf.write(f'{w}/provino_{c}{z}.wav',x,sr)
    print('Ascolta i provini e copia il preferito di ognuno in rif_<lettera>.wav')
def recita(m,w,semi=(1,2,3)):
    torch,q=motore(m,'Base');L=[(f'{s}_{i}',c,t) for s,r in storia().items() for i,(c,t) in enumerate(r)]
    P={c:q.create_voice_clone_prompt(ref_audio=f'{w}/rif_{c}.wav',ref_text=None,x_vector_only_mode=True)[0] for c in CHI}
    for z in semi:
        da=[x for x in sorted(L,key=lambda x:len(x[2])) if not os.path.exists(f'{w}/{x[0]}.{z}.wav')]
        for k in range(0,len(da),8):
            b=da[k:k+8];torch.manual_seed(z*1000+k);a,sr=q.generate_voice_clone(text=[x[2].replace('Voragine','voragine') for x in b],language=['Italian']*len(b),voice_clone_prompt=[P[STESSA.get(x[1],x[1])] for x in b],max_new_tokens=30+max(len(x[2]) for x in b)*2,temperature=.9)
            for x,y in zip(b,a):sf.write(f'{w}/{x[0]}.{z}.wav',y,sr)
def giudizio(m,w):
    """chiarezza (cosa capisce un trascrittore), naturalezza (UTMOS, se c'è), melodia"""
    import librosa,torch;from faster_whisper import WhisperModel
    W=WhisperModel(os.path.join(m,'wsp'),device='cpu',compute_type='int8');n=lambda s:''.join(re.sub(r'[^a-zàèéìòù ]',' ',s.lower()).split());R={}
    f=os.path.join(m,'utmos','utmos.jit');U=torch.jit.load(f,map_location='cpu') if os.path.exists(f) and hasattr(torch.jit,'load') else None
    for s,r in storia().items():
        for i,(c,t) in enumerate(r):
            for p in glob.glob(f'{w}/{s}_{i}.*.wav'):
                b,_=librosa.load(p,sr=16000);u=' '.join(x.text for x in W.transcribe(b,language='it',beam_size=2)[0]);v=librosa.pyin(b,fmin=70,fmax=520,sr=16000,frame_length=1024)[0];v=v[~np.isnan(v)]
                R[os.path.basename(p)[:-4]]=dict(q=difflib.SequenceMatcher(None,n(t),n(u),autojunk=False).ratio(),var=float(np.std(12*np.log2(v))) if len(v) else 0,cps=len(t)/(len(b)/16000),mos=U(torch.tensor((b*32767).astype('int16')).unsqueeze(0)).item() if U else 4)
    return R
def voto(r):return 4*min(r['q'],.97)+.6*r['mos']+.12*min(r['var'],5)-.12*max(0,r['cps']-15)-.12*max(0,6-r['cps'])
def rifinisci(p,c,out):
    # toglie il silenzio ai bordi, dà lo stesso volume a tutti
    subprocess.check_call(['ffmpeg','-loglevel','error','-y','-i',p,'-af',f'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse,atempo={PASSO.get(c,1.04)},{FX.get(c,"")}loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100','-ar','44100','-ac','1','-b:a','64k',out])
def scegli(m,w):
    f=f'{w}/giudizi.json';R=json.load(open(f)) if os.path.exists(f) else giudizio(m,w);json.dump(R,open(f,'w'));tieni=set()
    for s,r in storia().items():
        for i,(c,t) in enumerate(r):
            k=max((k for k in R if k.rsplit('.',1)[0]==f'{s}_{i}'),key=lambda k:voto(R[k]));rifinisci(f'{w}/{k}.wav',c,f'{VOCI}/{s}_{i}.mp3');tieni.add(f'{s}_{i}.mp3')
    for x in os.listdir(VOCI):
        if x not in tieni:os.remove(f'{VOCI}/{x}')
    print(len(tieni),'battute')
if __name__=='__main__':globals()[sys.argv[1]](sys.argv[2],sys.argv[3])
