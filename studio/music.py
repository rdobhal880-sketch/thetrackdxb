# Original score for the opening film. 120 bpm, D minor to D major, 28 bars. Recorded instruments: VSCO 2 Community Edition (CC0).
import numpy as np,soundfile as sf,glob,re,os
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
SR=44100;B=.5;BAR=2.;T=57.5;N=int(T*SR);R='/home/claude/ext/VSCO-2-CE/';rng=np.random.default_rng(11)
P={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
BUS={k:np.zeros((N,2),np.float32) for k in('str','spic','brass','organ','drum','low','fx','solo')}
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
            v=1. if i in acc else .52;u=t+b*BAR+i*.125;play('vcs',root+o,u,.16,.46*g*v,v*.95,-.35,'spic',.002,.12);play('vas',root+12+o,u,.16,.36*g*v,v*.95,.3,'spic',.002,.12)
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
b=lambda bar,beat=0:bar*BAR+beat*B
# ---------- 0-10 s: the grid before dawn breaks. A clock, one low note, an organ coming up through it
for i in range(20):tick(i*B,.55+.03*i)
for i in range(0,20,2):one(V1+'bass/bdrum_muted_mf_1.wav',i*B,.42+.02*i,0,.62);one(V1+'bass/bdrum_muted_mp_1.wav',i*B+.19,.3+.015*i,0,.62)
play('ped',38,0,9.7,.40,.9,0,'organ',2.2,.8,[.25,.5,.75,1]);play('cb',26 if 26 in K['cb'] else 38,0,9.6,.34,.4,0,'low',1.6,.8,[.3,.7,1,1])
chord('vc',[38,45],0.6,9.0,.26,.2,[.1,.5,.9,1],att=1.5);chord('va',[57,62],4,5.8,.20,.2,[0,.6,1],att=1.2)
for t,n,d in((1.,62,1.9),(3.,65,.95),(4.,64,1.9),(6.,69,1.9),(8.,67,.95),(9.,65,1.)):play('vc',n,t,d,.42,.3,-.12,'solo',.12,.7);play('org',n,t,d+.2,.10,.9,.2,'organ',.2,1.)
organ([50,57,62],4,5.9,.55,None,[.05,.35,.7,1.1]);fly(.4,3.4,58,49,.30,.9,-.9)
breath(5.2,1.2,0,1.);breath(6.6,1.2,1,1.)
for t in(8.,9.):click(t,1.);big(t,.62);braam(t,26,.85,.42)
rise(10.,.5,'Short')
# ---------- 10-14 s: five lights, then nothing but a heart
for i in range(5):t=10+i*.5;beep(t);tick(t,1.);big(t,.50+.07*i);chord('vc',[38,44,50][:1+min(2,i//2)],t,.46,.5,.9,None,att=.01,rel=.1);play('tb',26+12,t,.4,.30+.05*i,.9,0,'brass',.02,.15)
chord('tr',[74,75],10,2.45,.20,.6,[.2,.6,1.2],att=.3,rel=.05) if K['tr'] else None
organ([50,57,62,63],10,2.4,.55,38,[.4,.7,1.2],.3,.06);rise(12.5,.9,'Median')
for t,g in((12.95,.8),(13.14,.55),(13.62,.9),(13.80,.6)):one(V1+'bass/bdrum_muted_mf_1.wav',t,g,0,.6)
breath(12.75,1.1,0,1.3)
# ---------- 14-22 s: go. bass line climbs a step each bar
PR=[(38,'m',[50,57,62,65]),(40,'M',[52,55,60,67]),(41,'M',[53,57,60,65]),(43,'m',[55,58,62,67])]
for j,(r,m,c) in enumerate(PR):
    t=b(7+j);braam(t,r-12,1.6,.85 if j else 1.1);big(t,1.);spics(t,{38:38,40:36,41:41,43:43}[r],m,.95+.05*j,.45*(j>1))
    if j==0:crash(t,1.2);one(PC+'gongHit_f.wav',t,.3,0,.7,'fx',5,3)
    for k,g in((.75,.7),(1.5,.8),(2,.95),(2.75,.7),(3.25,.6),(3.5,.75)):mid(t+k*B,g,rng.uniform(-.4,.4))
    for k in range(16):small(t+k*.125,.45 if k%4 else .8,.4*(-1)**k)
    chord('vc',[c[0],c[1]],t,1.95,.34,.9,[.7,1]);chord('va',c[1:3],t,1.95,.28,.9,[.7,1]);chord('hn',c[:3],t,1.9,.34+.04*j,.7,[.55,1.],'brass',.1,.3)
fly(14.05,2.,104,70,1.);fly(16.9,1.6,110,76,.7,.8,-.8);fly(19.,1.7,100,68,.7);rise(22,.9)
# ---------- 22-30 s: the theme arrives, organ under it
PR=[(34,'M',[46,53,58,62]),(36,'M',[48,55,60,64]),(38,'m',[50,57,62,65]),(33,'M',[45,52,57,61])]
TH=[(0,65,2),(2,67,1),(3,69,1),(4,67,3),(7,64,1),(8,69,2),(10,74,2),(12,73,3),(15,76,1)]
for j,(r,m,c) in enumerate(PR):
    t=b(11+j);braam(t,r-12 if r>=36 else r,1.7,.9);big(t,1.);big(t+1.,.6);spics(t,r+12 if r<36 else r,m,1.,.75);organ(c,t,1.95,.8,r+12 if r<36 else r,[.8,1.])
    if j%2==0:crash(t,.9)
    for k,g in((.5,.6),(.75,.7),(1.5,.8),(2.5,.7),(2.75,.8),(3.25,.65),(3.5,.8),(3.75,.7)):mid(t+k*B,g,rng.uniform(-.4,.4))
    for k in range(16):small(t+k*.125,.5 if k%4 else .85,.4*(-1)**k)
    for k in(1,3):snare(t+k*B,.8)
    chord('vc',c[:2],t,1.95,.36,.9);chord('va',c[1:],t,1.95,.30,.9);chord('tb',c[:3],t,1.9,.30,.9,None,'brass',.06,.3)
for q,n,d in TH:
    t=22+q*B
    for i,o,g,p in(('hn',-12,.62,-.25),('hn',0,.50,.3),('vn',0,.42,-.4),('vn',12,.30,.35),('va',-12,.30,.1)):play(i,n+o,t,d*B*.97,g,.95,p,'brass' if i=='hn' else 'str',.05,.25,None,1)
fly(24.,1.7,108,72,.6,.8,-.8);fly(27.5,1.6,102,70,.6);rise(30,1.1);one(PC+'Snare2-rollSN_v5_rr1_Sum.wav',28.9,.5,0,1,'drum',1.1,.1)
# ---------- 30-38 s: the duel. half time, everything
PR=[(38,'m',[50,57,62,65]),(41,'M',[53,57,60,65]),(36,'M',[48,55,60,64]),(43,'m',[55,58,62,67])]
TH=[(0,74,2),(2,77,1),(3,76,1),(4,72,3),(7,69,1),(8,76,2),(10,79,2),(12,79,1),(13,77,1),(14,74,1),(15,70,1)]
for j,(r,m,c) in enumerate(PR):
    t=b(15+j);braam(t,r-12,1.9,1.15);big(t,1.15);big(t+1,.85);crash(t,1.);spics(t,r,m,1.05,1.);organ(c+[c[1]+12,c[2]+12],t,1.97,1.,r,[.9,1.])
    for k,g in((.75,.8),(1.25,.6),(1.5,.85),(2.5,.8),(2.75,.8),(3,.9),(3.25,.8),(3.5,.9),(3.75,.9)):mid(t+k*B,g,rng.uniform(-.5,.5))
    for k in range(16):small(t+k*.125,.6 if k%4 else .95,.4*(-1)**k)
    for k in(2,):snare(t+k*B,1.)
    for i in range(0,16,3):play('tbs',r,t+i*.125,.2,.36,.95,-.2,'brass',.003,.12)
    chord('vc',c[:2],t,1.97,.40,.95);chord('va',c[1:],t,1.97,.34,.95);chord('tb',c[:3],t,1.95,.38,.95,None,'brass',.04,.3);one(PC+'Anvil_Hit1_v3_Sum.wav',t+1,.16,.3,.7)
for q,n,d in TH:
    t=30+q*B
    for i,o,g,p in(('hn',-12,.70,-.25),('tp',0,.52,.15),('tp',-12,.34,-.15),('vn',0,.50,-.4),('vn',12,.38,.35),('hn',-5 if n in(74,77,79) else -12,.40,.4)):play(i,n+o,t,d*B*.97,g,.98,p,'brass' if i in('hn','tp') else 'str',.04,.22,None,1)
fly(31.2,1.5,112,78,.5);fly(35.,1.6,112,78,.6,.8,-.8);rise(38,1.2)
# ---------- 38-40 s: time stretches at the line
organ([57,64,69,73],38,1.75,.55,33,[1.,.5,.9],.02,.10);chord('vn',[81,88],38,1.8,.30,.6,[.4,.7,1.1],att=.2,rel=.05);braam(38,33,1.5,.8);big(38,1.1);chord('va',[69,73],38,1.8,.24,.6,[.3,1.])
for i,t in enumerate((38.6,39.1,39.5)):one(V1+'bass/bdrum_muted_ff_1.wav',t,.7,0,.6)
rise(40,1.3,'Short');one(PC+'Snare2-rollSN_v5_rr1_Sum.wav',38.95,.55,0,1,'drum',1.05,.05)
# ---------- 40-50 s: it turns to major. the podium
PR=[(38,'M',[50,57,62,66]),(43,'M',[55,59,62,67]),(35,'m',[47,54,59,62]),(33,'M',[45,52,57,61]),(38,'M',[50,57,62,66])]
TH=[(0,78,2),(2,74,1),(3,76,1),(4,74,3),(7,71,1),(8,78,2),(10,81,2),(12,76,2),(14,73,1),(15,76,1),(16,78,1.5),(17.5,76,.5),(18,74,2)]
for j,(r,m,c) in enumerate(PR):
    t=b(20+j);braam(t,r-12 if r>=36 else r,1.8,.8);big(t,1.1);crash(t,1.1 if j in(0,4) else .7);organ(c+[c[1]+12,c[2]+12,c[3]+12],t,1.98,1.15,r+12 if r<36 else r);spics(t,r+12 if r<36 else r,m,.8,.8)
    for k in(1,2,3,3.5):mid(t+k*B,.75,rng.uniform(-.4,.4))
    if j<4:
        for k in range(8):small(t+k*.25,.7,.4*(-1)**k)
        snare(t+2*B,.8)
    chord('vc',c[:2],t,1.98,.40,.9);chord('va',c[1:],t,1.98,.36,.9);chord('tb',c[:3],t,1.95,.38,.9,None,'brass',.05,.35);chord('hn',c[1:],t,1.95,.36,.9,None,'brass',.05,.35)
for q,n,d in TH:
    t=40+q*B
    for i,o,g,p in(('tp',0,.56,.12),('tp',-12,.36,-.2),('hn',-12,.60,-.3),('vn',0,.52,-.4),('vn',12 if n<=79 else 0,.40,.35)):play(i,n+o,t,d*B*.97,g,.97,p,'brass' if i in('hn','tp') else 'str',.04,.25,None,1)
one(PC+'gongHit_fff.wav',40,.34,0,.8,'fx',7,4);crowd(39.9,10.8,1.);crowd(38.4,1.8,.35);rise(50,.8,'Long')
# ---------- 50-57 s: quiet. the clock is waiting for you
big(50,.85);braam(50,26,2.4,.5);organ([50,57,62,66],50,4.4,.42,38,[1.,.5,.35],.3,1.6);chord('va',[62,66],50,4.5,.22,.3,[1,.6,.3],att=.3,rel=1.4);chord('vc',[38,50],50,5.0,.30,.3,[1,.7,.35],att=.3,rel=1.4)
for i in range(1,9):tick(50+i*B,1.)
for t,n,d in((51.,74,1.4),(52.5,76,.5),(53.,78,1.4),(54.5,81,2.2)):play('vn',n,t,d,.24,.2,0,'solo',.2,1.0);play('hn',n-12,t,d,.20,.2,.2,'solo',.15,.8)
click(54.5,.7);big(54.5,.6)
# ---------- mix
ir=rng.standard_normal((int(3.4*SR),2));q=np.arange(len(ir))/SR;ir*=(np.exp(-q/.62)*np.clip(q/.02,0,1))[:,None];ir=lp(hp(ir,220),6200);ir/=np.sqrt((ir**2).sum(0))
G=dict(str=.80,spic=.62,brass=.72,organ=.74,drum=1.18,low=.31,fx=.80,solo=.8);S=dict(str=.42,spic=.24,brass=.38,organ=.34,drum=.22,low=.05,fx=.26,solo=.6)
for k in BUS:print(k,round(20*np.log10(np.sqrt((BUS[k][int(30*SR):int(38*SR)]**2).mean())+1e-9),1),end=' ')
drumenv=lp(np.abs(BUS['drum']).max(1),9);duck=1/(1+2.4*np.clip(drumenv,0,1))
for k in('low','organ','str','spic'):BUS[k]*=duck[:,None]
BUS['str']=hp(BUS['str'],90);BUS['brass']=hp(BUS['brass'],80);BUS['organ']=hp(BUS['organ'],40)
mix=sum(BUS[k]*G[k] for k in BUS);wet=sum(BUS[k]*G[k]*S[k] for k in BUS);wet=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)*.9;mix=mix+wet
air=hp(mix,5200);mix=mix+air*1.5;mu=lp(hp(mix,180),420);mix=mix-mu*.22
lo=lp(mix,95);mix=mix-lo+lo.mean(1,keepdims=True)
tt=np.arange(N)/SR;ride=np.interp(tt,[0,8,10,12.46,12.5,13.96,14,22,30,38,40,50,51,56,T],[.95,1.0,.95,1.0,.5,.9,1.0,.98,1.0,1.06,1.0,1.06,1.1,1.05,0]);cut=np.interp(tt,[0,12.44,12.50,12.62,13.97,14,39.86,39.9,39.995,40],[1,1,.22,.35,.35,1,1,.15,.15,1]);mix*=(ride*cut)[:,None]
pk=np.percentile(np.abs(mix),99.97);x=mix/pk*1.12
# gentle two-stage compression so quiet parts carry on a phone speaker and the peaks stay whole
env=np.sqrt(np.clip(lp((x**2).mean(1),6),1e-9,None));g=np.where(env>.18,(env/.18)**-.38,1.);x=x*lp(g,8)[:,None]*1.12;x=np.tanh(x)*.97
sf.write('/home/claude/music/film.wav',x.astype(np.float32),SR)
r=lambda a,z:round(float(20*np.log10(np.sqrt((x[int(a*SR):int(z*SR)]**2).mean())+1e-9)),1)
print('\nlevels',{f'{a}-{z}':r(a,z) for a,z in((0,4),(4,8),(8,10),(10,12.5),(12.6,13.9),(14,18),(18,22),(22,26),(26,30),(30,34),(34,38),(38,39.8),(40,45),(45,50),(50,54),(54,57))})
for a,z in((14,22),(22,30),(30,38),(40,50)):
    F=np.abs(np.fft.rfft(x[int(a*SR):int(z*SR)].mean(1)))**2;f=np.fft.rfftfreq(int(z*SR)-int(a*SR),1/SR);print(a,{k:round(10*np.log10(F[(f>=p)&(f<q)].sum()/F.sum()),1) for k,p,q in(('sub',20,60),('bass',60,200),('lowmid',200,600),('mid',600,2000),('high',2000,6000),('air',6000,16000))})

NM='C C# D D# E F F# G G# A A# B'.split()
for a,z in((14,16),(16,18),(18,20),(20,22),(22,24),(24,26),(26,28),(28,30),(30,32),(32,34),(34,36),(36,38),(40,42),(42,44),(44,46),(46,48),(48,50)):
    n=int((z-a-.2)*SR);F=np.abs(np.fft.rfft(x[int((a+.15)*SR):int((a+.15)*SR)+n].mean(1)*np.hanning(n)))**2;f=np.fft.rfftfreq(n,1/SR);m=(f>110)&(f<1400);c=np.zeros(12);np.add.at(c,(np.round(69+12*np.log2(f[m]/440)).astype(int))%12,F[m]);o=np.argsort(-c)[:5];print(a,[NM[i]+':%d'%(100*c[i]/c.sum()) for i in o])
print('nan',np.isnan(x).sum(),'clip',(np.abs(x)>.955).mean())
