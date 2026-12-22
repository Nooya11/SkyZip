# 하늘냥이 ZIP 티저용 오리지널 배경음 — 직접 합성 (피아노 + 오르골 + 패드)
import numpy as np, wave
from scipy.signal import fftconvolve, butter, sosfilt
SR=44100; BPM=76; BEAT=60/BPM; BAR=4*BEAT; TOTAL=41.2
N=int(SR*TOTAL)+SR; out=np.zeros((N,2))
rng=np.random.default_rng(7)
f=lambda m:440*2**((m-69)/12)
def piano(m,dur,vel):
    L=int(SR*(dur+2.2)); t=np.arange(L)/SR; fr=f(m); s=np.zeros(L)
    for n in range(1,9):
        fn=fr*n*(1+0.0004*n*n)
        if fn>SR/2.2: break
        s+=(1/n**1.6)*np.sin(2*np.pi*fn*t+rng.random())*np.exp(-t*(0.9+0.55*n)*(1+fr/900))
    env=np.minimum(1,t/0.006); rel=np.where(t>dur,np.exp(-(t-dur)*6),1)
    return s*env*rel*vel
def bell(m,dur,vel):
    L=int(SR*(dur+2.5)); t=np.arange(L)/SR; fr=f(m)
    s=np.sin(2*np.pi*fr*t)*np.exp(-t*1.6)+0.35*np.sin(2*np.pi*fr*3.01*t)*np.exp(-t*3.5)+0.12*np.sin(2*np.pi*fr*5.4*t)*np.exp(-t*7)
    return s*np.minimum(1,t/0.003)*vel
def pad(ms,dur,vel):
    L=int(SR*(dur+1.5)); t=np.arange(L)/SR; s=np.zeros(L)
    for m in ms:
        for d in (-0.12,0.12): s+=np.sin(2*np.pi*f(m)*(1+d/100)*t)+0.18*np.sin(2*np.pi*2*f(m)*t)
    env=np.clip(t/1.2,0,1)*np.where(t>dur,np.exp(-(t-dur)*2.2),1)
    return s*env*vel/len(ms)
def add(sig,start,pan=0.0):
    i=int(start*SR); j=min(N,i+len(sig)); sig=sig[:j-i]
    out[i:j,0]+=sig*np.sqrt(0.5*(1-pan)); out[i:j,1]+=sig*np.sqrt(0.5*(1+pan))
N_={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'Bb':10,'B':11}
def n(s):  # 'A4' -> midi
    name,o=s[:-1],int(s[-1]); return 12*(o+1)+N_[name]
CH={'F':[41,48,53,57],'C/E':[40,48,52,55],'Dm':[38,45,50,53],'Bb':[34,41,46,50],'C':[36,43,48,52],'Gm':[43,50,55,58]}
prog=['F','C/E','Dm','Bb','F','C','Dm','Bb','Gm','C','F','F']
mel={2:[(0,'A4',1.5),(1.5,'C5',.5),(2,'D5',2)],3:[(0,'F5',1.5),(1.5,'D5',.5),(2,'C5',2)],
 4:[(0,'A4',1),(1,'C5',1),(2,'F5',1.5),(3.5,'E5',.5)],5:[(0,'E5',1.5),(1.5,'D5',.5),(2,'C5',2)],
 6:[(0,'D5',1),(1,'F5',1),(2,'A5',2)],7:[(0,'G5',1.5),(1.5,'F5',.5),(2,'D5',2)],
 8:[(0,'Bb4',1),(1,'D5',1),(2,'G5',1.5),(3.5,'F5',.5)],9:[(0,'E5',2),(2,'D5',1),(3,'E5',1)],
 10:[(0,'F5',4)]}
pat=[0,1,2,3,2,1,2,1]
for b,c in enumerate(prog):
    t0=b*BAR; tones=CH[c]
    last=b==len(prog)-1
    if last:
        for k,m in enumerate(tones+[60,65,69]): add(piano(m,3.5,.32),t0+k*0.07,-0.2+0.06*k)
        add(bell(n('F6'),2,.16),t0+0.6,0.3); add(bell(n('C6'),2,.12),t0+1.0,-0.3); add(bell(n('A6'),2,.1),t0+1.4,0.2)
        continue
    for k,ix in enumerate(pat):
        v=.30 if k==0 else .17
        add(piano(tones[ix],BEAT*0.9 if k==0 else BEAT*0.5,v*(0.7 if b<2 else 1)),t0+k*BEAT/2,-0.25)
    add(pad([m+12 for m in tones[1:]],BAR,.05 if b>=2 else .035),t0,0)
    for (bt,nm,d) in mel.get(b,[]):
        m=n(nm); add(piano(m,d*BEAT,.36),t0+bt*BEAT,0.15); add(bell(m+12,d*BEAT,.09),t0+bt*BEAT+0.01,0.35)
# 첫 두 마디 반짝임 (하늘 장면)
for k,(bt,nm) in enumerate([(0.5,'C6'),(1.5,'F6'),(3,'A6'),(5,'G6'),(6.5,'C7')]): add(bell(n(nm),1,.07),bt*BEAT,(-1)**k*0.4)
# 리버브
IRL=int(SR*2.2); tt=np.arange(IRL)/SR
ir=rng.standard_normal((IRL,2))*np.exp(-tt*3.2)[:,None]; ir[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR))[:,None]
sos=butter(2,6000,'low',fs=SR,output='sos'); ir=sosfilt(sos,ir,axis=0); ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(out[:,c],ir[:,c])[:N] for c in range(2)],1)
mix=out*0.78+wet*0.42
mix=sosfilt(butter(1,40,'high',fs=SR,output='sos'),mix,axis=0)
L=int(TOTAL*SR); mix=mix[:L]
t=np.arange(L)/SR; mix*=np.clip(t/0.8,0,1)[:,None]*np.clip((TOTAL-t)/3.5,0,1)[:,None]
mix/=np.abs(mix).max()/0.89
print('rms dBFS',20*np.log10(np.sqrt((mix**2).mean())))
w=wave.open('/tmp/claude-0/s/712691199616/scratchpad/music/haneul-bgm.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
