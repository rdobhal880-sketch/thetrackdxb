# Instruments shared by the opening score and the race music. Recorded instruments: VSCO 2 Community Edition (CC0).
import numpy as np,soundfile as sf,glob,re,os
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
SR=44100;B=float(os.environ.get('BEAT','.5'));BAR=4*B;S16=B/4;T=float(os.environ['LEN']);N=int(T*SR);R='/home/claude/ext/VSCO-2-CE/';rng=np.random.default_rng(11);CH=os.environ.get('CHOP')
P={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
BUS={k:np.zeros((N,2),np.float32) for k in('str','spic','brass','organ','drum','low','fx','solo','kick','syn','pad')}
def flt(x,f,t,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x,axis=0)
lp=lambda x,f,o=2:flt(x,f,'low',o);hp=lambda x,f,o=2:flt(x,f,'high',o);bp=lambda x,a,b:flt(x,[a,b],'band')
cache={}
IDX={os.path.basename(p):p for p in glob.glob(R+'**/*.wav',recursive=True)}
def load(p):
    p=p if os.path.exists(p) else IDX[os.path.basename(p)]
    if p in cache:return cache[p]
    x,s=sf.read(p,dtype='float32');x=x if x.ndim>1 else np.stack([x,x],1)
    if s!=SR:x=resample_poly(x,SR,s,axis=0)
    e=np.abs(x).max(1);th=e.max()*.04;i=max(0,int(np.argmax(e>th))-60);cache[p]=x[i:];return cache[p]
def bank(d,pat):
    o={}
    for p in glob.glob(R+d+'/*.wav'):
        g=re.search(pat,os.path.basename(p))
        if not g:continue
        n=P[g[1]]+12*(int(g[2])+2);o.setdefault(n,{}).setdefault(int(g[3]),[]).append(p)
    return o
PT=r'_([A-G]#?)(\d)_v(\d)'
K=dict(vc=bank('Strings/Cello Section/susvib',PT),va=bank('Strings/Viola Section/susvib',PT),vn=bank('Strings/Violin Section/susVib',PT),tr=bank('Strings/Violin Section/Trem',PT),cb=bank('Strings/Solo Contrabass/SusVib',PT),
  vcs=bank('Strings/Cello Section/spic',PT),vas=bank('Strings/Viola Section/spic',PT),vns=bank('Strings/Violin Section/Spic',PT),cbs=bank('Strings/Solo Contrabass/Spic',PT),
  hn=bank('Brass/F Horn/sus',PT),tb=bank('Brass/Tenor Trombone/sus',PT),tu=bank('Brass/Tuba/sus',PT),tp=bank('Brass/Trumpet/sus',PT),tbs=bank('Brass/Tenor Trombone/stac',PT))
K['org']={35+int(re.search(r'_(\d+)',os.path.basename(p))[1]):{1:[p]} for p in glob.glob(R+'Keys/Organ/Loud/Rode_Man*.wav')};K['ped']={35+int(re.search(r'_(\d+)',os.path.basename(p))[1]):{1:[p]} for p in glob.glob(R+'Keys/Organ/Loud/Rode_Pedal*.wav')}
print({k:(len(v),min(v),max(v)) for k,v in K.items() if v},[k for k,v in K.items() if not v])
rr=0
def get(i,n,vel):
    global rr;b=K[i];a=min(b,key=lambda q:(abs(q-n),q));L=sorted(b[a]);l=L[min(len(L)-1,int(vel*len(L)))];S=b[a][l];rr+=1;x=load(S[rr%len(S)]);r=2**((n-a)/12)
    if abs(r-1)>1e-4:
        m=int(len(x)/r);t=np.arange(m)*r;j=t.astype(int);f=(t-j)[:,None];j=np.minimum(j,len(x)-2);x=x[j]*(1-f)+x[j+1]*f
    k=(i,a,l)
    if k not in cache:q=x[int(.02*SR):int(.9*SR)];cache[k]=.14/max(1e-4,float(np.sqrt((q**2).mean())))
    return x*cache[k]
def put(bus,t,x,g=1.,pan=0.):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)]
    if not len(x):return
    l=np.cos((pan+1)*np.pi/4)*1.414;r=np.sin((pan+1)*np.pi/4)*1.414;x=x if x.ndim>1 else np.stack([x,x],1);BUS[bus][i:i+len(x),0]+=x[:,0]*g*l;BUS[bus][i:i+len(x),1]+=x[:,1]*g*r
def play(i,n,t,d,g=1.,vel=.9,pan=0.,bus='str',att=.03,rel=.35,dyn=None,wide=0):
    for c in range(1+wide):
        x=get(i,n+(0 if not c else (.07 if c%2 else -.07)),vel);m=min(len(x),int((d+rel)*SR));x=x[:m].copy();e=np.ones(m,np.float32);a=int(att*SR);e[:a]=np.linspace(0,1,a)**.8;q=min(m,int(rel*SR));e[-q:]*=np.cos(np.linspace(0,np.pi/2,q))**1.4
        if dyn:e*=np.interp(np.arange(m)/SR/d,np.linspace(0,1,len(dyn)),dyn)
        put(bus,t+rng.uniform(0,.012)+c*.009,x*e[:,None],g/(1+wide*.55),pan+(0 if not c else (.22 if c%2 else -.22)))
def one(p,t,g=1.,pan=0.,sp=1.,bus='drum',cut=None,fade=.4):
    x=load(R+p)
    if sp!=1:j=np.arange(int(len(x)/sp))*sp;k=j.astype(int);k=np.minimum(k,len(x)-2);f=(j-k)[:,None];x=x[k]*(1-f)+x[k+1]*f
    x=x/np.abs(x).max()
    if cut:m=min(len(x),int(cut*SR));x=x[:m].copy();q=min(m,int(fade*SR));x[-q:]*=np.linspace(1,0,q)[:,None]
    put(bus,t,x*.8,g,pan)
nz=lambda d:rng.standard_normal(int(d*SR)).astype(np.float32)
def sweep(a,b,tau,d):t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*(b*t+(a-b)*tau*(1-np.exp(-t/tau))))
def sub(t,g=1.,f=36.7):q=np.arange(int(2.6*SR))/SR;put('low',t,np.tanh(1.6*sweep(f*3,f,.07,2.6)*np.exp(-q/.8)),g*.55)
PC='Percussion/';V1='VSCO 1 Percussion/drums/'
def big(t,g=1.):
    one(PC+'BDrumNewhit_v7_rr1_Sum.wav',t,.95*g,0,.86);one(V1+'bass/bdrum_fff_1.wav',t,.75*g,-.1,.8);one(V1+'other/ethnicLowOpen_hit_f_%d.wav'%rng.integers(1,5),t,.55*g,.25,.62);one(V1+'other/ethnicLowOpen_hit_f_%d.wav'%rng.integers(1,5),t+.008,.5*g,-.3,.55);sub(t,.9*g)
def mid(t,g=1.,p=0.):one(V1+'other/ethnicLowOpen_hit_f_%d.wav'%rng.integers(1,5),t,.62*g,p,.72+.1*rng.random());one(PC+'BDrumNewhit_v5_rr%d_Sum.wav'%rng.integers(1,3),t,.35*g,p*.5,1.05)
def small(t,g=1.,p=0.):one(V1+'other/ethnicHighOpen_hit_f_%d.wav'%rng.integers(1,3),t,.32*g,p,.8+.1*rng.random())
def snare(t,g=1.):one(PC+'Snare2-HitSN_v%d_rr%d_Sum.wav'%(9 if g>.6 else 5,rng.integers(1,3)),t,.42*g,.08,.94)
def crash(t,g=1.):one(PC+'cymbal-crash1_ff_rr%d.wav'%rng.integers(1,3),t,.36*g,.2)
def rise(t1,g=1.,k='Median'):x=load(R+PC+'susCymb1-cresc-%s_v1.wav'%k);i=int(np.argmax(sosfilt(butter(2,8/(SR/2),output='sos'),np.abs(x).max(1))));put('fx',t1-i/SR,x/np.abs(x).max(),.42*g)
def tick(t,g=1.):
    n=int(.05*SR);q=np.arange(n)/SR;x=bp(nz(.05),2300,7200)*np.exp(-q/.004)+.5*np.sin(2*np.pi*3150*q)*np.exp(-q/.007)+.35*np.sin(2*np.pi*1420*q)*np.exp(-q/.010);put('fx',t,x,.16*g,.12);one(PC+'Claves1_Hit_v1_rr%d_Sum.wav'%rng.integers(1,3),t,.05*g,-.1,1.2,'fx')
def braam(t,r,d=1.7,g=1.):
    for i,n,p,v in(('tu',r,0,.99),('tb',r,-.35,.99),('tb',r+7,.3,.99),('tb',r+12,-.1,.99),('hn',r+12,.4,.99),('hn',r+19,-.45,.99),('cb',r,.1,.99)):play(i,n,t,d,.55*g,v,p,'low' if n<=r else 'brass',.02,.7,[1,.92,.66,.42],1)
    q=np.arange(int((d+.5)*SR))/SR;f=440*2**((r-69)/12);x=sum(np.sin(2*np.pi*f*k*q+k)*k**-.7*np.exp(-(k*f/(300+1700*np.exp(-q/.4)))**2) for k in range(1,34));put('low',t,np.tanh(1.5*x)*np.clip(q/.02,0,1)*np.exp(-q/(d*.55)),.20*g);sub(t,.8*g,440*2**((r-69)/12) if r>=26 else 36.7)
def chord(ins,ns,t,d,g,vel=.8,dyn=None,bus='str',att=.12,rel=.6,wide=1):
    for j,n in enumerate(ns):play(ins,n,t,d,g,vel,(-.4+.8*j/max(1,len(ns)-1)),bus,att,rel,dyn,wide)
def organ(ns,t,d,g=1.,ped=None,dyn=None,att=.06,rel=1.1):
    for j,n in enumerate(ns):play('org',n,t,d,.30*g,.9,(-.35+.7*j/max(1,len(ns)-1)),'organ',att,rel,dyn)
    if ped:play('ped',ped,t,d,.55*g,.9,0,'organ',att,rel,dyn)
def spics(t,root,mode,g,hi=0,bars=1,acc=(0,3,6,8,11,14)):
    m={'m':[0,0,3,0,7,0,3,0,10,0,7,3,0,7,3,2],'M':[0,0,4,0,7,0,4,0,12,0,7,4,0,7,4,2]}[mode]
    for b in range(bars):
        for i,o in enumerate(m):
            v=1. if i in acc else .52;u=t+b*BAR+i*S16;play('vcs',root+o,u,.16,.46*g*v,v*.95,-.35,'spic',.002,.12);play('vas',root+12+o,u,.16,.36*g*v,v*.95,.3,'spic',.002,.12)
            if i%2==0 or v==1:play('cbs',root-12 if root-12>=28 else root,u,.18,.40*g*v,.9,.1,'spic',.002,.12)
            if hi:play('vns',root+24+o,u,.14,.30*g*v*hi,v*.95,-.15,'spic',.002,.1)
def fly(t,d=1.8,f0=92,f1=66,g=1.,p0=-.8,p1=.8):
    n=int(d*SR);q=np.arange(n)/SR;u=(q-d*.42)*13;dop=f1+(f0-f1)/(1+np.exp(u*.5));ph=np.cumsum(dop)/SR;y=sum(np.sin(2*np.pi*k*ph+k*k*.4)*np.exp(-k/12)*(1+.9*np.exp(-((k-5)**2)/6)) for k in range(1,36));y=np.tanh(y*.4)/(1+(u/4.5)**2)*np.clip(q/.2,0,1)*np.clip((d-q)/.3,0,1);y+=lp(nz(d),900)[:n]*.5/(1+(u/3)**2)
    a=np.linspace(p0,p1,n);put('fx',t,np.stack([y*np.cos((a+1)*np.pi/4),y*np.sin((a+1)*np.pi/4)],1)*1.3,.42*g)
def crowd(t,d,g=1.,att=.4):
    n=int(d*SR);q=np.arange(n)/SR;y=np.zeros((n,2))
    for f,w,a in((520,160,1),(980,260,.8),(1500,400,.55),(2600,700,.28)):
        for c in(0,1):y[:,c]+=bp(nz(d),f-w/2,f+w/2)*a*(1+.35*np.sin(2*np.pi*(.7+.4*c)*q+f)+.25*lp(nz(d),6)*40)
    for _ in range(int(d*9)):
        u=rng.uniform(.1,d-.8);k=int(.7*SR);z=np.arange(k)/SR;f=rng.uniform(420,980);v=sum(np.sin(2*np.pi*f*h*z+3*np.sin(2*np.pi*5*z)*.12)/h for h in(1,2,3))*np.sin(np.pi*z/.7)**1.5*.03;i=int(u*SR);s=rng.random();y[i:i+k,0]+=v[:n-i]*s;y[i:i+k,1]+=v[:n-i]*(1-s)
    put('fx',t,y*(np.clip(q/att,0,1)*np.clip((d-q)/1.6,0,1))[:,None],.5*g)
def click(t,g=1.):
    n=int(.22*SR);q=np.arange(n)/SR;x=bp(nz(.22),700,3800)*np.exp(-q/.010)+.8*np.sin(2*np.pi*230*q)*np.exp(-q/.028)+.5*bp(nz(.22),2500,9000)*(np.exp(-np.abs(q-.045)/.004));put('fx',t,x,.5*g)
def breath(t,d=1.1,out=0,g=1.):n=int(d*SR);q=np.arange(n)/n;x=bp(nz(d),500 if out else 900,2300 if out else 4200)*np.sin(np.pi*q)**(1.3 if out else 1.8);put('fx',t,x,.075*g)
def beep(t,f=622,d=.14,g=1.):n=int(d*SR);q=np.arange(n)/SR;put('fx',t,(np.sin(2*np.pi*f*q)+.25*np.sin(4*np.pi*f*q))*np.clip(q/.003,0,1)*np.clip((d-q)/.04,0,1),.13*g)

# ---------- electronic half: kick, driven bass, hats, claps, wide saws, engine sweeps. All synthesised here
KICKS=[]
def kick(t,g=1.):
    KICKS.append((t,g));q=np.arange(int(.34*SR))/SR;f=47+150*np.exp(-q/.022)+420*np.exp(-q/.004);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-q/.13);x=np.tanh(x*2.6);x[:int(.006*SR)]+=.35*rng.standard_normal(int(.006*SR));x*=np.clip((.34-q)/.05,0,1);put('kick',t,x.astype(np.float32),.62*g)
_h=[hp(nz(.12),7200) for _ in range(6)];_c=[bp(nz(.4),900,5200) for _ in range(4)]
def hat(t,g=1.,o=0):x=_h[rng.integers(6)].copy();q=np.arange(len(x))/SR;put('syn',t,x*np.exp(-q/(.055 if o else .016)),.115*g,.25*(-1)**int(t*8))
def clap(t,g=1.):
    x=_c[rng.integers(4)].copy();q=np.arange(len(x))/SR;e=sum(np.where(q>d,np.exp(-(q-d)/.007),0) for d in(0,.011,.022))*.6+np.where(q>.028,np.exp(-(q-.028)/.075),0);put('drum',t,x*e,.34*g);snare(t,.75*g)
def saw(f,d,n=2,det=.006):
    q=np.arange(int(d*SR))/SR;y=np.zeros(len(q))
    for i in range(n):
        ph=(f*(1+det*(i-(n-1)/2))*q+rng.random())%1;y+=2*ph-1
    return y/n
def bassnote(t,n,d,g=1.,cut=900,drive=3.):
    f=440*2**((n-69)/12);y=saw(f,d+.02,2,.009)+.7*np.sign(np.sin(2*np.pi*f/2*np.arange(int((d+.02)*SR))/SR))*.6;q=np.arange(len(y))/SR
    K=len(y);F=np.fft.rfft(y*np.clip(q/.002,0,1));fr=np.fft.rfftfreq(K,1/SR);a=np.fft.irfft(F/(1+(fr/cut)**4),K);b2=np.fft.irfft(F/(1+(fr/(cut*3.2))**4),K);e=np.exp(-q/.045);y=a*(1-e)+b2*e;y=np.tanh(y*drive)*np.clip((d+.02-q)/.015,0,1)*np.exp(-q/(d*2.4));put('syn',t,y.astype(np.float32),.30*g)
ACC=[1.,.55,.7,.95,.55,.7,1.,.6,.85,.55,.95,.6,.75,1.,.6,.8]
def pump(t,root,g=1.,cut=(700,700),bars=1,pat=None):
    pat=pat or[0,0,12,0,0,12,0,7,0,0,12,0,10,0,12,7]
    for b in range(bars):
        for i in range(16):
            k=(b*16+i)/(bars*16);bassnote(t+b*BAR+i*S16,root+pat[i],S16*.82,g*ACC[i],cut[0]*(cut[1]/cut[0])**k)
def wide(ns,t,d,g=1.,cut=2600,dyn=(1,1)):
    q=np.arange(int(d*SR))/SR
    for j,n in enumerate(ns):
        f=440*2**((n-69)/12);y=np.stack([saw(f,d,5,.011)[:len(q)],saw(f,d,5,.011)[:len(q)]],1);y=lp(hp(y,160),cut);put('pad',t,(y*(np.interp(q/d,np.linspace(0,1,len(dyn)),dyn)*np.clip(q/.02,0,1)*np.clip((d-q)/.04,0,1))[:,None]).astype(np.float32),.13*g)
def arp(t,ns,g=1.,step=None,bars=1,cut=3200):
    st=step or S16;m=int(round(bars*BAR/st))
    for i in range(m):
        n=ns[[0,1,2,3,2,1,3,2][i%8]%len(ns)]+12*((i//8)%2);f=440*2**((n-69)/12);y=saw(f,st*1.6,2,.008);q=np.arange(len(y))/SR;y=lp(y,cut)*np.exp(-q/.085)*np.clip(q/.002,0,1);put('syn',t+i*st,y.astype(np.float32),.13*g*(1 if i%4==0 else .7),.55*(-1)**i)
def rev(t1,d=2.,f0=70,f1=210,g=1.):
    n=int(d*SR);q=np.arange(n)/SR;u=q/d;f=f0+(f1-f0)*u**1.6;ph=np.cumsum(f)/SR;y=sum(np.sin(2*np.pi*k*ph+k*k*.4)*np.exp(-k/14)*(1+.9*np.exp(-((k-5)**2)/6)) for k in range(1,30));y=np.tanh(y*.5)*u**1.4;a=np.sin(q*5)*.4;put('fx',t1-d,np.stack([y*np.cos((a+1)*np.pi/4),y*np.sin((a+1)*np.pi/4)],1)*1.3,.24*g)
def whoosh(t1,d=1.5,g=1.):n=int(d*SR);u=np.linspace(0,1,n);x=nz(d)[:n];lo=lp(x,900);hi2=hp(x,2500);put('fx',t1-d,(lo*(1-u)+hi2*u)*u**3,.5*g)
def side(depth=.72,rel=.17):
    e=np.zeros(N,np.float32);q=np.arange(int(.5*SR))/SR;s=np.exp(-q/rel)
    for t,g in KICKS:
        i=int(t*SR)
        if 0<=i<N:m=min(len(s),N-i);e[i:i+m]=np.maximum(e[i:i+m],s[:m]*min(1,g))
    return 1-depth*e
def master(G,S,dep,ir_len=.62):
    ir=rng.standard_normal((int(3.0*SR),2));q=np.arange(len(ir))/SR;ir*=(np.exp(-q/ir_len)*np.clip(q/.02,0,1))[:,None];ir=lp(hp(ir,240),6400);ir/=np.sqrt((ir**2).sum(0));sc=side()
    drumenv=lp(np.abs(BUS['drum']).max(1),9);duck=1/(1+2.0*np.clip(drumenv,0,1))
    for k in('low','organ','str','spic'):BUS[k]*=duck[:,None]
    for k,d in dep.items():BUS[k]*=(1-d*(1-sc))[:,None]
    BUS['str']=hp(BUS['str'],100);BUS['brass']=hp(BUS['brass'],90);BUS['organ']=hp(BUS['organ'],45);BUS['pad']=hp(BUS['pad'],200)
    mix=sum(BUS[k]*G[k] for k in BUS);wet=sum(BUS[k]*G[k]*S.get(k,0) for k in BUS);wet=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)*.9
    mix=mix+hp(wet,180);air=hp(mix,5200);mix=mix+air*1.1;mu=lp(hp(mix,200),420);mix=mix-mu*.25;lo=lp(mix,110);mix=mix-lo+lo.mean(1,keepdims=True);return mix+bp(mix,950,6200)*.95-lp(mix,62)*.42
