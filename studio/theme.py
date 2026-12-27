# Original title music: D minor, 128 bpm. 9 bars of build, lights out, 4 bars of theme, final hit.
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
SR=44100;BPM=128;B=60/BPM;BAR=4*B;N=int((13*BAR+4.2)*SR);rng=np.random.default_rng(7)
bus={k:np.zeros((N,2),np.float32) for k in('str','brass','drum','low','fx','pad','bell')}
mid=lambda n:440*2**((n-69)/12)
def put(b,t,x,g=1.,pan=0.):
    i=int(t*SR);x=x[:max(0,N-i)];l=np.cos((pan+1)*np.pi/4)*1.414;r=np.sin((pan+1)*np.pi/4)*1.414;bus[b][i:i+len(x),0]+=x*g*l;bus[b][i:i+len(x),1]+=x*g*r
def env(n,a,r,hold=1.):
    e=np.ones(n);A=max(1,int(a*SR));R=max(1,int(r*SR));e[:A]=np.linspace(0,1,A)**.7
    if R<n:e[-R:]*=np.linspace(1,0,R)**1.6
    return e*hold
def tone(f,d,fc,voices=5,det=8,pw=1.,vib=0,top=11000):
    n=int(d*SR);t=np.arange(n)/SR;y=np.zeros(n);fc=np.broadcast_to(fc,(n,));dec=slice(None)
    for v in range(voices):
        c=(v-(voices-1)/2)/max(1,(voices-1)/2)*det if voices>1 else 0;ff=f*2**(c/1200);ph=2*np.pi*ff*t+(vib*np.sin(2*np.pi*5.3*t)*np.clip((t-.18)*4,0,1) if vib else 0)
        p0=rng.random(60)*6.28
        for k in range(1,min(48,int(top/ff))+1):y+=np.sin(k*ph+p0[k])*k**-pw*np.exp(-(k*ff/fc)**2)
    return y/voices
def lp(x,f,o=2):return sosfilt(butter(o,f/(SR/2),output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
def bp(x,a,b):return sosfilt(butter(2,[a/(SR/2),b/(SR/2)],'band',output='sos'),x)
nz=lambda d:rng.standard_normal(int(d*SR))
def sweep(f0,f1,tau,d):t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*(f1*t+(f0-f1)*tau*(1-np.exp(-t/tau))))
def kick():t=np.arange(int(.32*SR))/SR;return np.tanh(2.2*sweep(170,46,.028,.32)*np.exp(-t/.13))+.25*hp(nz(.32),3000)*np.exp(-t/.004)
def taiko(f=62):t=np.arange(int(.9*SR))/SR;return np.tanh(1.8*sweep(f*2.1,f,.035,.9)*np.exp(-t/.22))+.55*lp(nz(.9),700)*np.exp(-t/.05)+.12*bp(nz(.9),900,3000)*np.exp(-t/.02)
def snare():t=np.arange(int(.3*SR))/SR;return .9*bp(nz(.3),900,8500)*np.exp(-t/.075)+.6*np.sin(2*np.pi*192*t)*np.exp(-t/.05)
def hat(d=.05):t=np.arange(int(.12*SR))/SR;return hp(nz(.12),7500)*np.exp(-t/d*2.4)
def boom():t=np.arange(int(3.2*SR))/SR;return np.tanh(1.7*sweep(110,31,.09,3.2)*np.exp(-t/.95))+.45*lp(nz(3.2),1800)*np.exp(-t/.22)
def crash():t=np.arange(int(2.6*SR))/SR;return hp(nz(2.6),4200)*np.exp(-t/.75)
def braam(n,d=1.7):
    m=int(d*SR);t=np.arange(m)/SR;fc=350+2600*np.exp(-t/.33)*np.clip(t/.05,0,1);x=tone(mid(n),d,fc,7,14,.75)+.8*tone(mid(n+12),d,fc*1.1,5,11,.8)+.35*tone(mid(n+19),d,fc,3,9,.9);return np.tanh(2.6*x/1.6)*env(m,.018,d*.62)
def stac(n,v=1.,d=.15):m=int(d*SR);t=np.arange(m)/SR;return tone(mid(n),d,900+3600*v*np.exp(-t/.05),4,9,.95)*env(m,.008,.085)*v
def horn(n,d,v=1.):m=int(d*SR);t=np.arange(m)/SR;fc=(500+3000*v*np.clip(t/.07,0,1)*(.62+.38*np.exp(-t/.3)));return np.tanh(1.5*tone(mid(n),d,fc,5,7,.72,.09))*env(m,.03,.13)*v
def pad(notes,d):m=int(d*SR);return sum(tone(mid(n),d,1500,5,12,1.15) for n in notes)/len(notes)*env(m,.25,.5)
def bell(n,d=1.8):t=np.arange(int(d*SR))/SR;f=mid(n);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*2.01*f*t)*np.exp(-t/.4)+.25*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/.09))*np.exp(-t/.7)
def riser(d,a=300,b=9000):
    n=int(d*SR);t=np.arange(n)/n;x=nz(d);out=np.zeros(n);S=24
    for i in range(S):
        c=a*(b/a)**((i+.5)/S);w=np.exp(-((t-(i+.5)/S)*S/1.3)**2);out+=bp(x,c*.7,min(c*1.4,20000))*w
    g=np.sin(2*np.pi*np.cumsum(110*2**(t*2.6))/SR)*.25;return (out*1.6+g)*t**2.1
def flyby(d=1.5,f0=96,f1=68):
    n=int(d*SR);t=np.arange(n)/SR;u=(t-d*.45)*14;dop=f1+(f0-f1)/(1+np.exp(u*.55));ph=np.cumsum(dop)/SR;y=sum(np.sin(2*np.pi*k*ph+k*k*.4)*np.exp(-k/13)*(1+.9*np.exp(-((k-5)**2)/6)) for k in range(1,40));return np.tanh(y*.35)/(1+(u/5)**2)*np.clip(t/.1,0,1)*np.clip((d-t)/.2,0,1)
q=B/4;at=lambda bar,beat=0:bar*BAR+beat*B
# --- bars 0-1: heartbeat, clock, a bell on the line
for b in range(2):
    for k in(0,.5):put('drum',at(b,k),taiko(48),.62 if k==0 else .42)
    for k in(2,2.5):put('drum',at(b,k),taiko(48),.5 if k==2 else .34)
    for i in range(16):put('fx',at(b,i*.25),hat(.03),.05+.05*b+(.05 if i%4==0 else 0),(-1)**i*.4)
put('low',0,tone(mid(26),BAR*2,260,5,10,1.)*env(int(BAR*2*SR),1.2,.2),.55)
for t,n in((0,74),(1.5,81),(3,77),(4,74),(5.5,82),(6.5,81)):put('bell',at(0,t),bell(n),.17,.3 if n>78 else -.3)
put('fx',at(1,0),riser(BAR),.55);put('fx',at(1,2.4),flyby(1.5),.42,-.5)
# --- bars 2-5: ostinato, drums, long horns
OST=[0,0,12,0,7,0,10,0, 0,12,0,7,0,3,7,10];roots=[50,46,53,48]
CH=[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64]]
def scale(root,o):
    maj=root in(46,53,48);m={0:0,3:4 if maj else 3,7:7,10:9 if maj else 10,12:12};return root+m[o]
for b in range(4):
    r=roots[b];put('low',at(2+b),braam(r-24 if r>=48 else r-12,1.85),.62);put('drum',at(2+b),boom(),.55 if b else .95)
    if b==0:put('fx',at(2),crash(),.32)
    for i,o in enumerate(OST):
        v=.95 if i%4==0 else .62;put('str',at(2+b)+i*q,stac(scale(r,o),v),.40,-.35);put('str',at(2+b)+i*q,stac(scale(r,o)+12,v*.8),.22+.05*b,.35)
    for k,g in((0,1),(.75,.6),(1.5,.8),(2.5,.7),(3,.95),(3.5,.65),(3.75,.5)):put('drum',at(2+b,k),taiko(62 if k%1==0 else 84),.60*g,rng.uniform(-.3,.3))
    for i in range(16):put('drum',at(2+b)+i*q,hat(.035),.10 if i%2 else .17,.2)
    if b>0:
        for k in(1,3):put('drum',at(2+b,k),snare(),.30)
    put('brass',at(2+b),horn([57,58,60,64][b],BAR*.98,.62),.42,.15);put('brass',at(2+b),horn([50,50,57,55][b],BAR*.98,.55),.34,-.2)
put('fx',at(3,1),flyby(1.6,104,72),.40,.6);put('fx',at(5),riser(BAR,250,7000),.42)
# --- bars 6-7: brake / roll / throttle / repeat, a hit on each half bar
for h,(r,ch) in enumerate(((43,[43,50,55,58]),(46,[46,53,58,62]),(45,[45,52,57,61]),(45,[45,52,57,64]))):
    t=at(6,h*2);put('low',t,braam(r-12,1.05),.80);put('drum',t,boom(),.75);put('drum',t,kick(),.8);put('fx',t,crash(),.2)
    for n in ch:put('brass',t,horn(n+12,B*.55,.95),.20);put('brass',t+B*1.5,horn(n+12,B*.35,.8),.15)
    for i in range(8):
        n=ch[[0,2,1,3,2,3,1,2][i]]+12;put('str',t+i*q,stac(n,.95),.42,-.35);put('str',t+i*q,stac(n+12,.85),.32,.35)
for i in range(32):put('drum',at(6)+i*q,snare(),.07+.30*(i/31)**2);put('drum',at(6)+i*q,hat(.03),.14)
for i in range(16):put('drum',at(7,2)+i*q/2,snare(),.10+.26*(i/15)**1.5)
put('fx',at(6),riser(BAR*2,200,11000),.62)
# --- bar 8: five lights, then nothing
put('low',at(8),tone(mid(26),B*3.3,200,5,9,1.)*env(int(B*3.3*SR),.05,.1),.5)
for i in range(5):
    t=at(8,i*.75);n=int(.16*SR);x=np.arange(n)/SR;put('drum',t,taiko(44),.85);put('fx',t,(np.sin(2*np.pi*622*x)+.3*np.sin(2*np.pi*1244*x))*env(n,.003,.06),.20)
put('fx',at(8,1.4),riser(B*2.05,500,9000),.5)
# --- bars 9-12: the theme.  bar 13: last hit
th=[(0,62,1.5),(1.5,64,.5),(2,65,1),(3,69,1),(4,70,1.5),(5.5,69,.5),(6,65,2),(8,72,1.5),(9.5,69,.5),(10,67,1),(11,65,1),(12,64,1.5),(13.5,67,.5),(14,76,2)]
for t,n,d in th:
    T=at(9,t);put('brass',T,horn(n,d*B*.96,1.),.62,-.1);put('brass',T,horn(n-12,d*B*.96,.9),.42,.25);put('brass',T,horn(n-5 if n in(62,69,76) else n-4,d*B*.96,.75),.26,.45);put('str',T,tone(mid(n+12),d*B*.98,4200,6,10,1.,.08)*env(int(d*B*.98*SR),.05,.1),.22,-.5)
R2=[50,46,53,48]
for b in range(4):
    r=R2[b];t=at(9+b);put('low',t,braam(r-24 if r>=48 else r-12,1.8),.55);put('drum',t,boom(),1. if b==0 else .45);put('pad',t,pad([n+12 for n in CH[b]],BAR*1.02),.42)
    if b%2==0:put('fx',t,crash(),.40)
    for k in(0,1.5,2,3.5) if b%2 else(0,1,1.75,2.5):put('drum',t+k*B,kick(),.78)
    for k in(1,3):put('drum',t+k*B,snare(),.62)
    for i in range(16):
        put('drum',t+i*q,hat(.04),.22 if i%4==2 else .13,.25);o=OST[i];put('str',t+i*q,stac(scale(r,o)+12,.95 if i%4==0 else .65),.30,-.4);put('str',t+i*q,stac(scale(r,o)+24,.6),.16,.4)
    if b==3:
        for i in range(8):put('drum',t+2*B+i*q,taiko(70+i*5),.42)
t=at(13);put('drum',t,boom(),1.1);put('fx',t,crash(),.45);put('low',t,braam(26,3.4),.8)
for n in(50,57,62,65,69,74):put('brass',t,horn(n,2.4,.9)*np.linspace(1,.0,int(2.4*SR))**1.2,.26)
put('pad',t,pad([62,69,74,81],3.4),.3);put('bell',t,bell(86,2.5),.16);put('fx',t+.5,flyby(2.2,100,62),.32,.4)
# --- mix: duck under the kicks, room, glue
ir=rng.standard_normal((int(2.4*SR),2))*np.exp(-np.arange(int(2.4*SR))/SR/.52)[:,None];ir[:int(.018*SR)]=0;ir=np.stack([hp(lp(ir[:,c],6500),240) for c in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
G=dict(str=.80,brass=.92,drum=.92,low=.66,fx=.62,pad=.62,bell=1.);send=dict(str=.32,brass=.34,drum=.16,low=.08,fx=.26,pad=.4,bell=.6)
mix=sum(bus[k]*G[k] for k in bus);wet=sum(bus[k]*G[k]*send[k] for k in bus);wet=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1);mix=mix+wet
lo=np.stack([lp(mix[:,c],110) for c in(0,1)],1);mix=mix-lo+lo.mean(1,keepdims=True)*.9;mix=np.stack([hp(mix[:,c],28) for c in(0,1)],1)
# slow gain ride so the build sits under the drop, silence before lights out
e=np.interp(np.arange(N)/SR,[0,at(2)-.01,at(2),at(6),at(8)-.02,at(8),at(8,3.45),at(8,3.5),at(9)-.012,at(9),at(13),N/SR-1.2,N/SR],[.95,.95,.88,.92,.98,.95,.95,.02,.02,1.04,1.04,.8,0])
mix*=e[:,None];pk=np.percentile(np.abs(mix),99.7);mix=np.tanh(mix/pk*1.05)*.93;wavfile.write('/home/claude/music/theme.wav',SR,(mix*32000).astype(np.int16))
r=lambda a,b:20*np.log10(np.sqrt((mix[int(a*SR):int(b*SR)]**2).mean())+1e-9)
print('bars rms',[round(r(at(i),at(i+1)),1) for i in range(14)],'gap',round(r(at(8,3.6),at(9)-.02),1),'len',N/SR)
F=np.abs(np.fft.rfft(mix[int(at(9)*SR):int(at(12)*SR)].mean(1)));f=np.fft.rfftfreq(int(at(12)*SR)-int(at(9)*SR),1/SR);T=(F**2).sum();print('bands',{k:round(10*np.log10((F[(f>=a)&(f<b)]**2).sum()/T),1) for k,a,b in(('sub',20,60),('bass',60,200),('lowmid',200,600),('mid',600,2000),('high',2000,6000),('air',6000,16000))})
