# Race music: 144 beats a minute, D minor, 64 bars that loop without a seam. The same clock and theme as the film, over a driven bass.
import os;os.environ['LEN']='112';os.environ['BEAT']=str(60/144)
from band import *
import band,pyloudnorm as pyln
from scipy.ndimage import maximum_filter1d,uniform_filter1d
b=lambda bar,beat=0:bar*BAR+beat*B
BARS=64;L=BARS*BAR
R=lambda n:n # roots as midi notes
def drums(t,k=4,h=1,c=1,g=1.):
    for i in range(k):kick(t+i*4*B/k,g)
    for i in range(16):
        if h:hat(t+i*S16,(.55 if i%4 else .8)*h)
    if h:
        for i in range(4):hat(t+(i+.5)*B,.85*h,1)
    if c:clap(t+B,.7*c);clap(t+3*B,.8*c)
def toms(t,g=1.,full=0):
    for k,v in(((.75,.7),(1.5,.8),(2.5,.7),(2.75,.8),(3.25,.7),(3.5,.85)) if not full else ((.75,.8),(1.25,.6),(1.5,.85),(2.5,.8),(2.75,.8),(3,.9),(3.25,.8),(3.5,.9),(3.75,.9))):mid(t+k*B,v*g,rng.uniform(-.5,.5))
def theme(bar,notes,layers):
    for q,n,d in notes:
        t=b(bar)+q*B
        for i,o,g,p in layers:play(i,n+o,t,d*B*.96,g,.95,p,'brass' if i in('hn','tp') else 'str',.04,.22,None,1)
CH={'Dm':(38,'m',[50,57,62,65]),'Bb':(34,'M',[46,53,58,62]),'F':(41,'M',[53,57,60,65]),'C':(36,'M',[48,55,60,64]),'Gm':(43,'m',[55,58,62,67]),'A':(33,'M',[45,52,57,61])}
low=lambda r:r-12 if r>=36 else r
arpn=lambda c:[c[1]+12 if c[1]<60 else c[1],c[2]+12 if c[2]<62 else c[2],c[3]+12 if c[3]<64 else c[3],c[0]+24]
# 0-15: the engine starts. pulse, clock, strings join
for j in range(16):
    r,m,c=CH[['Dm','Dm','Bb','C'][j%4]];t=b(j);op=min(1,j/8);pump(t,low(r),.95,(420+900*op,560+1000*op));kick(t,1.);kick(t+2*B,1.)
    if j>=4:drums(t,4,.8,.0 if j<8 else .8)
    for i in range(4):tick(t+i*B,.7)
    if j>=4:spics(t,r+12 if r<36 else r,m,.62+.03*j,.0 if j<8 else .4)
    if j>=8:toms(t,.6);chord('vc',c[:2],t,BAR*.98,.28,.9,[.7,1]);wide([c[0]+12,c[1]+12],t,BAR*.98,.5,1700)
    if j%8==0:braam(t,low(r),1.7,.55);big(t,.8)
rise(b(8),.7);rise(b(16),1.);rev(b(16),2.2,80,210,.8);whoosh(b(16),1.8,.7)
# 16-31: the theme, horns over strings
P1=['Dm','Bb','F','C','Dm','Bb','Gm','A'];TH=[(0,65,2),(2,67,1),(3,69,1),(4,65,3),(7,62,1),(8,69,2),(10,72,2),(12,67,3),(15,64,1),(16,69,2),(18,72,1),(19,74,1),(20,74,3),(23,70,1),(24,70,2),(26,74,2),(28,73,3),(31,69,1)]
for h in range(2):
    for j,nm in enumerate(P1):
        r,m,c=CH[nm];t=b(16+h*8+j);pump(t,low(r),1.,(1000,1900));drums(t,4,.9,.9);spics(t,r+12 if r<36 else r,m,.95,.6+.3*h);toms(t,.7+.1*h);wide([c[0]+12,c[1]+12,c[2]+12],t,BAR*.98,.7,2800);chord('vc',c[:2],t,BAR*.98,.32,.9);chord('va',c[1:3],t,BAR*.98,.28,.9);organ(c,t,BAR*.98,.45+.2*h,None,[.8,1.])
        if h:arp(t,arpn(c),.7)
        if j%4==0:braam(t,low(r),1.6,.7);big(t,.9);crash(t,.7)
    theme(16+h*8,TH,[('hn',-12,.60,-.25),('hn',0,.46,.3),('va',-12,.28,.1),('vn',0,.36+.1*h,-.4)]+([('vn',12,.30,.35)] if h else []))
    rise(b(24+h*8),.8)
rev(b(32),1.6,90,60,.6)
# 32-39: air. the pulse closes down, the clock comes forward, then it all winds up
for j in range(8):
    r,m,c=CH[['Dm','Bb','F','C','Dm','Bb','Gm','A'][j]];t=b(32+j);u=j/7;pump(t,low(r),.62+.3*u,(300+1500*u**2,360+1900*u**2));organ(c,t,BAR*.98,.6+.3*u,None,[.7,1.]);kick(t,.9)
    if j>=4:
        kick(t+2*B,.9)
        for i in range(16):hat(t+i*S16,.3+.4*u)
    for i in range(4):tick(t+i*B,1.)
    one(V1+'bass/bdrum_muted_mf_1.wav',t+B*1.5,.6,0,.62);chord('tr',[c[2]+12,c[3]+12],t,BAR*.98,.10+.12*u,.6,[.8,1.],att=.1,rel=.1)
theme(32,[(0,74,3),(3,77,1),(4,74,4),(8,72,3),(11,69,1),(12,67,4),(16,69,3),(19,74,1),(20,77,4),(24,79,3),(27,77,1),(28,76,4)],[('vn',0,.30,0.),('va',-12,.22,.2)])
for i in range(32):snare(b(38)+i*S16,.12+.025*i)
rise(b(40),1.3);rev(b(40),2.6,70,235,1.);whoosh(b(40),2.2,.9)
# 40-55: everything
TH2=[(0,74,2),(2,77,1),(3,76,1),(4,74,3),(7,70,1),(8,77,2),(10,81,2),(12,79,3),(15,76,1),(16,77,2),(18,81,1),(19,82,1),(20,81,3),(23,77,1),(24,79,2),(26,82,2),(28,81,2),(30,76,1),(31,73,1)]
for h in range(2):
    for j,nm in enumerate(P1):
        r,m,c=CH[nm];t=b(40+h*8+j);pump(t,low(r),1.15,(1500,2900));drums(t,4,1.05,1.);spics(t,r+12 if r<36 else r,m,1.05,1.);toms(t,.95,1);wide([c[0]+12,c[1]+12,c[2]+12,c[3]+12],t,BAR*.98,1.,4000);arp(t,arpn(c),.9,cut=4400);organ(c+[c[1]+12],t,BAR*.98,.85,None,[.9,1.]);chord('tb',c[:3],t,BAR*.96,.34,.95,None,'brass',.04,.3);braam(t,low(r),1.5,.75 if j%2 else .95);big(t,1.)
        for k in(.5,1.5,2.5,3.5) if j in(3,7) else(3.5,):kick(t+k*B,.8)
        if j%2==0:crash(t,.8)
        for i in range(0,16,3):play('tbs',(r if r>=34 else r+12),t+i*S16,.16,.30,.95,-.2,'brass',.003,.1)
    theme(40+h*8,TH2,[('hn',-12,.66,-.25),('tp',0,.44,.15),('tp',-12,.32,-.15),('vn',0,.46,-.4),('vn',12 ,.30,.35)])
    rise(b(48+h*8),1.)
fly(b(44),1.6,110,74,.5);fly(b(52),1.6,112,76,.5,.8,-.8);rev(b(56),1.4,90,60,.5)
# 56-63: settle back to the pulse, ready to go round again
for j in range(8):
    r,m,c=CH[['Dm','Dm','Bb','C'][j%4]];t=b(56+j);u=1-j/8;pump(t,low(r),1.,(420+900*u,500+1000*u));drums(t,4 if j<6 else 2,.8*u+.2,.7 if j<4 else 0);spics(t,r+12 if r<36 else r,m,.9*u+.1,.3 if j<4 else 0)
    for i in range(4):tick(t+i*B,.7)
    if j<4:toms(t,.6)
    if j%4==0:braam(t,low(r),1.7,.55);big(t,.8)
x=master(dict(str=.70,spic=.62,brass=.72,organ=.56,drum=.95,low=.24,fx=.62,solo=.8,kick=1.05,syn=.95,pad=.62),dict(str=.36,spic=.20,brass=.32,organ=.28,drum=.18,fx=.24,solo=.5,syn=.05,pad=.2),dict(low=.75,organ=.45,str=.30,pad=.75,syn=.55,brass=.22,spic=.2))
n=int(round(L*SR));y=x[:n].copy();tail=x[n:n+int(3.5*SR)];y[:len(tail)]+=tail # the ringing of the last bar carries over the join
M=pyln.Meter(SR);y*=10**((-15.5-M.integrated_loudness(y))/20)
for _ in range(2):
    q=np.concatenate([y[-4000:],y,y[:4000]]);g=np.minimum(1,.80/np.maximum(1e-6,maximum_filter1d(np.abs(q).max(1),int(.010*SR))));g=uniform_filter1d(g,int(.008*SR));y=(q*g[:,None])[4000:-4000]
print('loop',n/SR,'s, loudness',round(M.integrated_loudness(y),1),'peak',np.abs(y).max());print({f'bars {a}-{z}':round(M.integrated_loudness(y[int(b(a)*SR):int(b(z)*SR)]),1) for a,z in((0,8),(8,16),(16,24),(24,32),(32,40),(40,56),(56,64))})
print('join step',float(np.abs(y[0]-y[-1]).max()),'typical step',float(np.abs(np.diff(y[:,0])).mean()))
P=int(.35*SR);sf.write('/home/claude/music/race.wav',np.concatenate([y[-P:],y,y[:P]]).astype(np.float32),SR);print('loop points',P/SR,P/SR+n/SR)
