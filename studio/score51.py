# The opening score: 51 seconds, 120 beats a minute, D minor to D major. Real orchestra recordings (CC0) over a driven electronic half.
import os;os.environ['LEN']='51.6';os.environ['BEAT']='.5'
from band import *
import band
import pyloudnorm as pyln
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
pump(6,26,.30,(120,260),2,[0]*16);wide([50,57],6,4,.35,700,(0,1));whoosh(10.,1.6,.6)
# ---------- 10-14 s: five lights, then nothing but a heart
for i in range(5):t=10+i*.5;beep(t);tick(t,1.);big(t,.50+.07*i);chord('vc',[38,44,50][:1+min(2,i//2)],t,.46,.5,.9,None,att=.01,rel=.1);play('tb',26+12,t,.4,.30+.05*i,.9,0,'brass',.02,.15)
chord('tr',[74,75],10,2.45,.20,.6,[.2,.6,1.2],att=.3,rel=.05) if K['tr'] else None
organ([50,57,62,63],10,2.4,.55,38,[.4,.7,1.2],.3,.06);rise(12.5,.9,'Median');pump(10,26,.62,(220,1500),1,[0]*16);bassnote(12,26,.12,.8,1600);bassnote(12.125,26,.12,.8,1800);bassnote(12.25,38,.12,.9,2200);bassnote(12.375,38,.11,1.,2600);rev(12.5,2.4,46,150,.9)
play('cb',38,12.55,.85,.30,.6,0,'low',.03,.06);rev(13.5,.9,58,128,.55)
for t,g in((12.62,.9),(12.80,.6),(13.12,1.0),(13.30,.7)):one(V1+'bass/bdrum_muted_mf_1.wav',t,g,0,.6)
breath(12.75,1.1,0,1.3)
# ---------- 14-22 s: go. bass line climbs a step each bar
PR=[(38,'m',[50,57,62,65]),(40,'M',[52,55,60,67]),(41,'M',[53,57,60,65]),(43,'m',[55,58,62,67])]
for j,(r,m,c) in enumerate(PR):
    t=b(7+j);braam(t,r-12,1.6,.85 if j else 1.1);big(t,1.);spics(t,{38:38,40:36,41:41,43:43}[r],m,.95+.05*j,.45*(j>1))
    if j==0:crash(t,1.2);one(PC+'gongHit_f.wav',t,.3,0,.7,'fx',5,3)
    for k,g in((.75,.7),(1.5,.8),(2,.95),(2.75,.7),(3.25,.6),(3.5,.75)):mid(t+k*B,g,rng.uniform(-.4,.4))
    for k in range(16):small(t+k*.125,.45 if k%4 else .8,.4*(-1)**k)
    chord('vc',[c[0],c[1]],t,1.95,.34,.9,[.7,1]);chord('va',c[1:3],t,1.95,.28,.9,[.7,1]);chord('hn',c[:3],t,1.9,.34+.04*j,.7,[.55,1.],'brass',.1,.3)
CUT=[(420,900),(700,1300),(900,1800),(1200,2600)]
for j,r in enumerate((26,28,29,31)):
    t=b(7+j);pump(t,r,1.05,CUT[j]);wide([r+24,r+31,r+36],t,1.98,.55+.08*j,1500+500*j)
    for k in range(4):kick(t+k*B,1.);hat(t+k*B+.25,.9,1)
    for i in range(16):hat(t+i*S16,.55 if i%4 else .8)
    clap(t+B,.75);clap(t+3*B,.85)
    if j==3:
        for i in range(8):snare(t+1+i*.125,.22+.05*i)
whoosh(22,1.9,.55);rev(22,1.7,80,205,.9)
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
for j,(r,c) in enumerate(((34,[58,62,65,70]),(36,[60,64,67,72]),(38,[62,65,69,74]),(33,[57,61,64,69]))):
    t=b(11+j);pump(t,r-12 if r>34 else r,1.05,(1100,2200));wide([r+12,r+19,r+24,r+28 if j!=2 else r+27],t,1.98,.85,3000);arp(t,[q+12 for q in c],.75)
    for k in range(4):kick(t+k*B,1.);hat(t+k*B+.25,1.,1)
    for i in range(16):hat(t+i*S16,.6 if i%4 else .85)
    clap(t+B,.9);clap(t+3*B,.95)
    if j in(1,3):kick(t+3.5*B,.9);kick(t+3.75*B,.8)
for i in range(16):snare(29+i*.0625,.12+.028*i)
whoosh(30,1.9,.6);rev(30,1.9,86,228,1.)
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
for j,(r,c) in enumerate(((38,[62,65,69,74]),(41,[60,65,69,72]),(36,[60,64,67,72]),(43,[62,67,70,74]))):
    t=b(15+j);pump(t,r-12,1.2,(1500,3000));wide([r+12,r+19,r+24,r+31],t,1.98,1.05,4200);arp(t,[q+12 for q in c],.95,cut=4600)
    for k in range(4):kick(t+k*B,1.);hat(t+k*B+.25,1.1,1)
    for i in range(16):hat(t+i*S16,.7 if i%4 else 1.)
    clap(t+B,1.);clap(t+3*B,1.05)
    for k in((3.5,) if j<2 else (.5,1.5,2.5,3.5)):kick(t+k*B,.85)
    if j==3:
        for i in range(8):kick(t+1+i*.125,.45+.04*i);snare(t+1+i*.125,.25+.05*i)
whoosh(38,1.6,.6);rev(38,1.8,92,240,1.)
fly(31.2,1.5,112,78,.5);fly(35.,1.6,112,78,.6,.8,-.8);rise(38,1.2)
# ---------- 38-40 s: time stretches at the line
organ([57,64,69,73],38,1.75,.55,33,[1.,.5,.9],.02,.10);chord('vn',[81,88],38,1.8,.30,.6,[.4,.7,1.1],att=.2,rel=.05);braam(38,33,1.5,.8);big(38,1.1);chord('va',[69,73],38,1.8,.24,.6,[.3,1.])
for i,t in enumerate((38.6,39.1,39.5)):one(V1+'bass/bdrum_muted_ff_1.wav',t,.7,0,.6)
pump(38,33,.55,(300,2600),1,[0]*16);kick(38,1.);kick(39,.8);whoosh(40,1.4,1.1);rise(40,1.3,'Short');one(PC+'Snare2-rollSN_v5_rr1_Sum.wav',38.95,.55,0,1,'drum',1.05,.05)
# ---------- 40-50 s: it turns to major. the podium
PR=[(38,'M',[50,57,62,66]),(43,'M',[55,59,62,67])]
TH=[(0,78,2),(2,74,1),(3,76,1),(4,74,3),(7,76,1)]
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
one(PC+'gongHit_fff.wav',40,.34,0,.8,'fx',7,4);crowd(39.9,4.4,.55);rise(44,.7,'Short')
for j,(r,c) in enumerate(((38,[62,66,69,74]),(43,[62,67,71,74]))):
    t=b(20+j);pump(t,r-12,.95,(1600,2400) if j==0 else (2000,700));wide([r+12,r+19,r+24,r+28],t,1.98,1.,3800);arp(t,[q+12 for q in c],.8,cut=4200)
    for k in range(4):kick(t+k*B,.95);hat(t+k*B+.25,.9,1)
    clap(t+B,.8);clap(t+3*B,.85)
# ---------- 44-51 s: quiet. the clock is waiting for you
big(44,.85);braam(44,26,2.4,.5);organ([50,57,62,66],44,5.2,.42,38,[1.,.5,.35],.3,1.6);chord('va',[62,66],44,4.5,.22,.3,[1,.6,.3],att=.3,rel=1.4);chord('vc',[38,50],44,5.0,.30,.3,[1,.7,.35],att=.3,rel=1.4)
for i in range(1,9):tick(44+i*B,1.)
for t,n,d in((45.,74,1.4),(46.5,76,.5),(47.,78,1.4),(48.5,81,2.2)):play('vn',n,t,d,.24,.2,0,'solo',.2,1.0);play('hn',n-12,t,d,.20,.2,.2,'solo',.15,.8)
click(48.5,.7);big(48.5,.6)
# ---------- mix
x=master(dict(str=.72,spic=.60,brass=.74,organ=.62,drum=1.0,low=.27,fx=.78,solo=.8,kick=1.15,syn=.92,pad=.62),dict(str=.40,spic=.22,brass=.36,organ=.32,drum=.20,fx=.26,solo=.6,syn=.06,pad=.22),dict(low=.75,organ=.45,str=.30,pad=.75,syn=.55,brass=.22,spic=.2))
tt=np.arange(N)/SR;MT=pyln.Meter(SR,block_size=.4)
def lufs(a,z):return MT.integrated_loudness(x[int(a*SR):int(z*SR)])
# each part is set to its own loudness, then the peaks are rounded off
SEC=[(0,10,-23.5),(10,12.5,-24),(12.5,13.5,-31),(14,22,-12.2),(22,30,-11.6),(30,38,-10.8),(38,40,-15.5),(40,44,-12.0),(44,51,-22)]
E=np.zeros(N)
for a,z,L in SEC:
    d=L-lufs(a,z);E[int(a*SR):int(z*SR)]=d;print((a,z),'gain',round(d,1))
E[int(13.5*SR):int(14*SR)]=E[int(14*SR)+5];E[int(51*SR):]=E[int(51*SR)-1];w=int(.02*SR);E=np.convolve(np.pad(E,w,'edge'),np.ones(2*w+1)/(2*w+1),'same')[w:-w]
x=x*(10**(E/20))[:,None];gate=np.interp(tt,[0,13.44,13.49,13.985,13.997,39.86,39.9,39.985,39.997,51.6],[1,1,0,0,1,1,.12,.12,1,1]);x*=gate[:,None]
# soft limiter: 5 ms look-ahead, 0.9 ceiling
pk=np.abs(x).max(1);from scipy.ndimage import maximum_filter1d,uniform_filter1d
for _ in range(2):
    pk=np.abs(x).max(1);g=np.minimum(1,.86/np.maximum(1e-6,maximum_filter1d(pk,int(.010*SR))));g=uniform_filter1d(g,int(.008*SR));x=x*g[:,None]
x=np.tanh(x*1.02)/1.02;x*=np.clip((51.4-tt)/1.2,0,1)[:,None]
sf.write('/home/claude/music/film51.wav',x.astype(np.float32),SR)
print('whole',round(lufs(0,51),1),'LUFS, peak',round(float(20*np.log10(np.abs(x).max())),2),'dB');print({f'{a}-{z}':round(lufs(a,z),1) for a,z,_ in SEC},'black',float(np.abs(x[int(13.52*SR):int(13.97*SR)]).max()))
for a,z in((14,22),(22,30),(30,38),(40,44)):
    F=np.abs(np.fft.rfft(x[int(a*SR):int(z*SR)].mean(1)))**2;f=np.fft.rfftfreq(int(z*SR)-int(a*SR),1/SR);print(a,{k:round(10*np.log10(F[(f>=p)&(f<q)].sum()/F.sum()),1) for k,p,q in(('sub',20,60),('bass',60,200),('lowmid',200,600),('mid',600,2000),('high',2000,6000),('air',6000,16000))})
# onsets a second: a plain measure of drive
for nm,w,S in(('old',sf.read('/home/claude/music/film.wav')[0],((14,22),(22,30),(30,38))),('new',x,((14,22),(22,30),(30,38)))):
    o=[]
    for a,z in S:
        y=w[int(a*SR):int(z*SR)].mean(1);H=441;P=np.array([np.abs(np.fft.rfft(y[i:i+1024]*np.hanning(1024))) for i in range(0,len(y)-1024,H)]);d=np.maximum(0,np.diff(np.log1p(P*20),axis=0)).mean(1);th=d.mean()+.5*d.std();o.append(round(sum(d[i]>th and d[i]>=d[i-1] and d[i]>d[i+1] for i in range(1,len(d)-1))/(z-a),1))
    print(nm,'hits per second',o)
