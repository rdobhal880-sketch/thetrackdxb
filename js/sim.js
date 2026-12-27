// A session: the player's kart, rivals, timing, telemetry and the recording used for replays. No drawing here.
import {getTrack,sample,pos,locate,mod,wrapA,fmt,fmtS} from './track.js';
import {Kart,KART,engineForce,rpmOf,autopilot,limit} from './physics.js';
import {analyseCorner} from './coach.js';
const G=9.81,DT=1/240;
export const PEN={wrong:2,lost:1,cut:1}; // seconds added when the kart is put back on the track
const BUMP={r:.65,off:.42,e:.22,mu:.30,I:.155}; // two discs per kart, bounce, bumper friction, yaw inertia per kg
export const LEVELS={easy:{name:'Easy',lo:1.13,hi:1.25,line:.55,err:.05,noise:.02},medium:{name:'Medium',lo:1.045,hi:1.1,line:.8,err:.018,noise:.011},hard:{name:'Hard',lo:.985,hi:1.02,line:.98,err:.005,noise:.005}};
const NAMES=['Omar','Lina','Marco','Yusuf','Sofia','Kenji','Aisha','Leo','Priya','Tariq','Emma','Hugo','Noor','Diego','Zara','Felix'];
export const botName=i=>NAMES[i%NAMES.length];
const cache={};
// speed profile for a target lap time, using the same kart but less of its grip
export function profile(T,ratio){const key=T.id+ratio.toFixed(3);if(cache[key])return cache[key];const n=T.n,v=new Float32Array(n),run=g=>{const A=KART.mu*.94*G*g,B=.6*G*g,ac=Math.min(1,.62+.38*g);
    for(let i=0;i<n;i++){const k=Math.abs((T.lk[mod(i-1,n)]+2*T.lk[i]+T.lk[(i+1)%n])/4);v[i]=k<1e-4?23.4:Math.min(23.4,Math.sqrt(A/k));}
    for(let p=0;p<2;p++)for(let i=0;i<n;i++){const j=(i+1)%n,a=(engineForce(v[i])*ac-.33*v[i]*v[i])/245-.016*G-T.grade[i]*G,q=Math.sqrt(Math.max(1,v[i]*v[i]+2*a));if(q<v[j])v[j]=q;}
    for(let p=0;p<2;p++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,q=Math.sqrt(v[j]*v[j]+2*B*.9);if(q<v[i])v[i]=q;}
    let t=0;for(let i=0;i<n;i++)t+=2*Math.hypot(T.lx[(i+1)%n]-T.lx[i],T.lz[(i+1)%n]-T.lz[i])/(v[i]+v[(i+1)%n]);return t;};
  let lo=.2,hi=1.25;for(let q=0;q<18;q++){const m=(lo+hi)/2;run(m)>T.ideal*ratio?lo=m:hi=m;}run((lo+hi)/2);return cache[key]=v;}
class Bot{constructor(T,o,i){this.T=T;Object.assign(this,o);const L=LEVELS[o.level];this.L=L;this.pace=L.lo+(L.hi-L.lo)*((i*0.618+.37*Math.random())%1);this.v=0;this.yw=0;this.yr=0;this.kick=0;this.prof=profile(T,this.pace);this.off=0;this.d=0;this.dv=0;this.noise=0;this.slow=1;this.loc={s:0,d:0,i:0};this.th=0;this.steer=0;this.ax=0;this.ay=0;this.o={};this.react=.18+Math.random()*(o.level=='hard'?.2:.5);this.phase=Math.random()*9;}
  place(s,d,v){this.s=s;this.d=d;this.v=v;this.off=d-this.T.d[mod(s,this.T.n)|0]*this.L.line;this.sync(0);}
  sync(dt){const T=this.T,o=pos(T,this.s,this.d,this.o);this.x=o.x;this.y=o.y;this.z=o.z;const k=sample(T,T.lk,this.s),slip=Math.max(-.03,Math.min(.03,k*this.v*this.v/G*.02)),hd=o.h+Math.atan2(this.dv,Math.max(4,this.v))-0;let th=wrapA(hd+slip*.8);this.h0b=dt?wrapA(this.h0b+wrapA(th-this.h0b)*Math.min(1,dt*9)):th;this.th=wrapA(this.h0b+this.yw);
    const st=Math.atan(KART.L*k)+Math.sign(k)*.0-slip*.3;this.steer+=(st*1.25-this.steer)*(dt?Math.min(1,dt*9):1);this.ay=k*this.v*this.v;this.loc.s=mod(this.s,T.n);this.loc.d=this.d;}
  step(dt,all,go,time){const T=this.T,n=T.n,L=this.L;let vt=0;if(go){this.noise+=((Math.random()-.5)*L.noise*8-this.noise)*dt*1.3;const s=mod(this.s+this.v*.08,n);vt=sample(T,this.prof,s)*(1+this.noise)*this.slow;
      if(Math.random()<L.err*dt*1.2)this.slow=.8+Math.random()*.08;this.slow+=(1-this.slow)*dt*.55;
      let want=sample(T,T.d,this.s)*L.line+Math.sin(time*.23+this.phase)*(1-L.line)*.9,w=sample(T,T.w,this.s)-.72,avoid=false;
      for(const k of all){if(k===this)continue;let g=k.prog-this.prog;g=mod(g+n/2,n)-n/2;const lat=k.loc.d-this.d;
        if(g>0&&g<9&&Math.abs(lat)<1.75){const cl=this.v-k.v;if(cl>-.3||g<3.2){const room=[w-(k.loc.d+1.7),(k.loc.d-1.7)+w],side=Math.abs(want-(k.loc.d+1.6))<Math.abs(want-(k.loc.d-1.6))?0:1,pick=room[side]>0?side:room[1-side]>0?1-side:-1;if(pick>=0&&g<8){want=k.loc.d+(pick?-1.62:1.62);avoid=true;}
            if(Math.abs(lat)<1.38&&g<2.9)vt=Math.min(vt,Math.max(0,k.v-(2.6-g)*1.6));else if(Math.abs(lat)<1.38&&g<5)vt=Math.min(vt,k.v+2.2);}}
        else if(Math.abs(g)<1.9&&Math.abs(lat)<1.5&&k!==this)want+=lat>0?-.7:.7;}
      // after a knock the driver first has to catch the kart: no steering for a moment, and none at all while it is sideways
      if(this.kick>0||this.yw){this.kick-=dt;const a=Math.abs(this.yw),spun=a>.75;this.yr+=(spun?-this.yr*2.2:-this.yw*34-this.yr*7)*dt;this.yw=wrapA(this.yw+this.yr*dt);if(spun){vt=0;if(Math.abs(this.yr)<.5&&this.v<3)this.yr=-Math.sign(this.yw)*1.9;}else if(a>.2)vt=Math.min(vt,this.v*.985);if(a<.012&&Math.abs(this.yr)<.05&&this.kick<=0)this.yw=this.yr=0;}
      want=Math.max(-w,Math.min(w,want));if(this.kick>0)want=this.d+this.dv*.45;const dd=Math.max(-2.1,Math.min(2.1,(want-this.d)*1.7))*Math.min(1,this.v/7);this.dv+=(dd-this.dv)*Math.min(1,dt*4);this.d+=this.dv*dt;const W=w+.9;if(Math.abs(this.d)>W){this.d=Math.sign(this.d)*W;this.dv*=-.2;}if(avoid)vt*=.985;}
    const amax=(engineForce(this.v)-.33*this.v*this.v)/245+.3;let a=Math.max(-7,Math.min(amax,(vt-this.v)*6));if(!go)a=-2;this.v=Math.max(0,this.v+a*dt);this.ax+=(a-this.ax)*Math.min(1,dt*8);const adv=this.v*dt*T.n/T.len*1;this.s+=adv/(1-this.d*sample(T,T.k,this.s));this.prog=this.s;this.rpm=rpmOf(this.v,a>0?1:0);this.thr=a>0?1:.1;this.sync(dt);}}
export class Session{
  // o: layout, mode practice|race|drill, laps, minutes, bots[], assist, driver, kart, name, weight, surfaceAt, best(ghost), line, corner
  constructor(o){Object.assign(this,o);const T=this.T=getTrack(o.layout);T.len??=T.n;const n=T.n;this.time=0;this.clock=0;this.phase='grid';this.events=[];this.done=false;this.contacts=0;
    const p=this.p=new Kart(T,{driver:o.weight,assist:o.assist,surfaceAt:o.surfaceAt});this.k=[{me:true,name:o.name||'You',number:o.kart||7,level:'you',helmet:0,loc:p.loc}];
    o.bots.forEach((b,i)=>this.k.push(Object.assign(new Bot(T,{name:b.name,level:b.level},i),{number:b.number,helmet:i+1})));
    const N=this.k.length;let order=this.k.map((_,i)=>i);
    if(o.mode=='race'){order=[...this.k.keys()].slice(1).sort((a,b)=>this.k[a].pace-this.k[b].pace);order.splice(o.grid=='front'?0:o.grid=='back'?order.length:order.length>>1,0,0);}
    order.forEach((ix,g)=>{const k=this.k[ix];k.grid=g;let s,d,v;if(o.mode=='race'){s=-3.1-g*3.95;d=g%2?1.75:-1.75;v=0;}else if(o.mode=='drill'){const c=T.corners[o.corner];s=c.a-34;d=sample(T,T.d,s);v=sample(T,T.v,s)*.9;}else{s=-46-(g?g*n/(N+1):0);d=sample(T,T.d,s)*.8;v=g?8:9;}
      k.start=s;k.prog=s;k.laps=[];k.cur={t0:null,sec:[]};if(k.me)p.reset(s,d,v);else k.place(s,d,v);});
    this.sync();this.lights=o.mode=='race'?-1.2:9;if(o.mode!='race'){this.phase='run';}
    this.tel=this.newTel();this.ls=mod(p.loc.s,n)|0;this.lapOff=0;this.coach=null;this.drill={n:0,best:null,last:null,list:[]};this.cornerStats=T.corners.map(()=>({n:0,sum:0,best:9,k:{}}));
    this.rec=[];this.recT=0;this.recN=0;this.order();}
  newTel(){const n=this.T.n,f=()=>new Float32Array(n);return{t:f().fill(NaN),v:f(),d:f(),th:f(),br:f(),sl:f(),lap:0};}
  sync(){const p=this.p,k=this.k[0];k.x=p.x;k.y=p.y;k.z=p.z;k.th=p.th;k.steer=p.steer;k.v=p.vx;k.rev=p.rev;k.ax=p.ax;k.ay=p.ay;k.rpm=rpmOf(Math.abs(k.v),p.rev?.4:p.thr);k.thr=p.thr;const c=Math.cos(p.th),n=Math.sin(p.th);k.wx=p.vx*c-p.vy*n;k.wz=p.vx*n+p.vy*c;}
  order(){this.rank=[...this.k].sort((a,b)=>this.mode=='race'?(b.fin?1e6-b.fin:b.prog)-(a.fin?1e6-a.fin:a.prog):(bestOf(a)-bestOf(b))||0);this.rank.forEach((k,i)=>k.pos=i+1);}
  update(dt,inp){this.real();if(this.done)return;this.acc=(this.acc||0)+Math.min(dt,.05);while(this.acc>=DT){this.acc-=DT;this.tick(DT,inp);if(this.done)break;}if(!this.done)this.ahead();}
  // The physics moves in fixed steps, the screen doesn't. ahead() carries every kart forward to the exact time of the frame; real() puts it back before the next step.
  ahead(){this.sync();const a=this.acc,p=this.p;this.k.forEach((k,i)=>{const t=i?a+(this.sub%4)*DT:a,o=k.h0||(k.h0={});o.x=k.x;o.y=k.y;o.z=k.z;o.th=k.th;o.prog=k.prog;const v=k.v||0,th=k.th,w=i?(k.v*sample(this.T,this.T.lk,k.prog)):(p.r||0),h=th+w*t*.5;
      if(i){const q=pos(this.T,k.s+v*t/(1-k.d*sample(this.T,this.T.k,k.s))*this.T.n/this.T.len,k.d+k.dv*t,this.q||(this.q={}));k.x=q.x;k.y=q.y;k.z=q.z;}else{k.x+=k.wx*t;k.z+=k.wz*t;}
      k.th=wrapA(th+w*t);if(i)k.prog+=v*t;k.on=1;});}
  real(){for(const k of this.k)if(k.on){const o=k.h0;k.x=o.x;k.y=o.y;k.z=o.z;k.th=o.th;k.prog=o.prog;k.on=0;}}
  tick(dt,inp){const T=this.T,n=T.n,p=this.p,me=this.k[0];this.clock+=dt;
    if(this.phase=='grid'){this.lights+=dt;const L=Math.min(5,Math.max(0,Math.floor(this.lights/.8)));if(L!=this.lit){this.lit=L;this.onLight?.(L);}if(this.lights>4.9+(this.holdT??=Math.random()*.9)){this.phase='run';this.lit=6;this.onLight?.(6);this.t0=this.time;for(const k of this.k)k.cur.t0=0;this.time=0;this.ev('start',0,'Lights out');}}
    const go=this.phase!='grid';if(go)this.time+=dt;
    p.step(dt,inp.steer,go?inp.thr:0,go?inp.brk:1);
    if(!go){p.vx=0;p.vy=0;p.r=0;p.rev=0;p.rt=0;}
    this.sub=(this.sub||0)+1;
    // laps by distance along the centreline
    const s=p.loc.s,prev=mod(me.prog,n);let ds=mod(s-prev+n/2,n)-n/2;const old=me.prog;if(Math.abs(ds)<20)me.prog+=ds;
    this.crossing(me,old,me.prog,dt);this.telemetry(dt,s);if(go&&!this.free)this.guard(dt,inp,ds);if(this.done)return;
    const off=p.surf==0||Math.abs(p.loc.d)>sample(T,T.w,s)+1.6;if(off&&p.vx>2){this.lapOff+=dt;this.offT=(this.offT||0)+dt;if(this.offT>.35&&!this.offFlag){this.offFlag=true;this.ev('off',0,'Off the track',p.vx*.6);}}else{this.offT=0;this.offFlag=false;}
    if(p.hit>1.6&&!this.hitFlag){this.hitFlag=true;this.contacts++;this.onHit?.(p.hit);this.ev('hit',0,'Into the barrier',p.hit*2);}else if(p.hit<.2)this.hitFlag=false;
    if(Math.abs(p.slipR)>.42&&p.vx>5&&!this.spin){this.spin=true;this.ev('spin',0,'Big slide',7);}else if(p.slipR<.15)this.spin=false;
    if(this.sub%4==0){const d4=dt*4;this.sync();me.loc=p.loc;for(let i=1;i<this.k.length;i++){const b=this.k[i],o=b.prog;b.step(d4,this.k,go&&this.time>b.react||this.mode!='race',this.clock);if(b.fin)b.slow=Math.min(b.slow,.8);this.crossing(b,o,b.prog,d4);}
      this.bump();const pr=this.rank.map(k=>k);this.order();if(this.mode=='race'&&go&&this.time>4)for(const k of this.rank){const q=pr.indexOf(k)+1;if(k.pos<q&&!k.fin){const b=pr[k.pos-1];if(b&&b!==k&&!b.fin){if(k.me)this.ev('pass',0,`Past ${b.name} for P${k.pos}`,9);else if(b.me)this.ev('lost',this.k.indexOf(k),`${k.name} takes P${k.pos}`,5);else if(k.pos<=3)this.ev('pass',this.k.indexOf(k),`${k.name} up to P${k.pos}`,3);}}}
      this.recT+=d4;if(this.recT>=.05&&this.recN<26000){this.recT-=.05;this.record();}}
    if(this.mode=='practice'&&this.minutes&&this.time>=this.minutes*60&&!this.flag){this.flag=true;this.onFlag?.();}
    if(this.mode=='race'&&this.k[0].fin){this.wait=(this.wait||0)+dt;if(this.wait>2.5+(this.pen||0))this.finish();}
  }
  // Marshals. Driving or rolling back the wrong way, parked against a wall, or lost in the sand: the kart is put back on the track with a small time penalty.
  guard(dt,inp,ds){const T=this.T,n=T.n,p=this.p,me=this.k[0],al=Math.cos(p.th-T.h[p.loc.i]);if(!isFinite(p.x+p.z+p.th+p.vx+p.vy+p.r)){this.putBack('lost',this.peak??me.start);return;}
    if(this.peak==null||me.prog>this.peak)this.peak=me.prog;const lost=this.peak-me.prog,W=this.wd??={w:0,l:0,s:0},v=p.rev?-p.vx:p.vx,back=ds<0;
    // turned round and driving off, or going backwards further than it takes to get out of a wall
    if(lost>1.2&&back&&(al<-.2&&p.vx>.6||p.rev&&al>0&&lost>5)){W.w+=dt;if(W.w>.25&&!this.warned){this.warned=1;this.onWarn?.();}}else if(!back&&lost<1){W.w=0;this.warned=0;}
    if(lost>14||W.w>1.5||p.rev&&al>0&&lost>9){this.putBack('wrong',this.peak);return;}
    const out=Math.abs(p.loc.d)-sample(T,T.w,p.loc.s);W.l=out>2.6&&p.surf==0?W.l+dt:Math.max(0,W.l-dt*2);
    // all four wheels over the edge on the inside of a corner, still moving: that is a cut
    const kk=(T.k[p.loc.i]+T.k[(p.loc.i+4)%n]+T.k[(p.loc.i+n-4)%n])/3,cut=out>.72&&p.vx>5&&kk*p.loc.d>0&&Math.abs(kk)>.012;W.c=cut?(W.c||0)+dt:Math.max(0,(W.c||0)-dt*.5);if(W.c>.28&&this.clock-(this.cutAt??-9)>4){this.cutAt=this.clock;W.c=0;if(this.mode!='drill'){this.pen=(this.pen||0)+PEN.cut;if(me.cur.t0!=null)me.cur.t0-=PEN.cut;this.lapOff+=.5;}this.ev('cut',0,'Corner cut',3);this.onCut?.(this.mode=='drill'?0:PEN.cut);}
    // going nowhere although the driver is trying: pinned, beached, or pointing at a wall
    const still=Math.abs(p.vx)<.9&&Math.abs(p.vy)<.9,tries=inp.thr>.3||p.rev;W.s=still&&tries?W.s+dt:al<-.2&&p.vx<2?W.s+dt*.5:Math.max(0,W.s-dt*3);
    if(W.l>2.2||W.s>1.7)this.putBack('lost',Math.max(this.peak-6,Math.min(this.peak,me.prog)));}
  putBack(why,at){const T=this.T,n=T.n,p=this.p,me=this.k[0],near=q=>{for(let i=1;i<this.k.length;i++){const b=this.k[i];let g=mod(b.prog-q+n/2,n)-n/2;if(g>-7&&g<4.5)return true;}return false;};
    let q=at,m=0;while(near(q)&&m++<10)q-=2.5;const s=mod(q,n),d=sample(T,T.d,s)*.85,v=Math.min(9,sample(T,limit(T),s)*.7),t=this.time;p.reset(s,d,v);me.prog=q;me.loc=p.loc;this.ls=s|0;this.wd={w:0,l:0,s:0};this.warned=0;this.offT=0;this.offFlag=false;this.hitFlag=false;
    const pen=this.mode=='drill'||this.phase=='grid'?0:PEN[why]||0;if(pen){this.pen=(this.pen||0)+pen;if(me.cur.t0!=null)me.cur.t0-=pen;}this.backs=(this.backs||0)+1;this.sync();this.ev('back',0,why=='wrong'?'Wrong way':'Put back on the track',1);this.onBack?.({why,pen});}
  crossing(k,a,b,dt){const T=this.T,n=T.n;if(b<=a)return;const lapA=Math.floor(a/n),lapB=Math.floor(b/n),tt=x=>this.time-dt*(b-x)/(b-a);
    if(k.fin)return;
    for(let j=0;j<2;j++){const x=lapA*n+T.sectors[j];if(a<x&&b>=x&&k.cur.t0!=null&&k.cur.sec.length==j)k.cur.sec.push(tt(x)-k.cur.t0-(j?k.cur.sec[0]:0));}
    if(lapB>lapA&&lapB>=0){const t=tt(lapB*n);if(this.mode=='race'&&lapB==0){if(k.me){this.tel=this.newTel();this.lapOff=0;}k.max=0;return;}
      if(k.max!=null&&lapB<=k.max)return;k.max=lapB;
      if(k.cur.t0!=null&&k.cur.sec.length==2){const lt=t-k.cur.t0,sec=[...k.cur.sec,lt-k.cur.sec[0]-k.cur.sec[1]],pb=bestOf(k),lap={t:lt,sec,at:this.time,off:k.me&&this.lapOff>.4};const fb=Math.min(...this.k.map(bestOf));k.laps.push(lap);
        if(k.me){this.tel.lap=lt;{const E=this.tel;let miss=0;for(let i=1;i<n;i++)if(isNaN(E.t[i])){miss++;for(const q of['t','v','d','th','br','sl'])E[q][i]=E[q][i-1];}if(isNaN(E.t[0]))E.t[0]=0;if(!E.v[0])E.v[0]=E.v[1];if(miss>6)E.bad=true;}if(!this.tel.bad&&lt<(this.bestTel?.lap??1e9))this.bestTel=this.tel;this.lastTel=this.tel;this.onLap?.(lap,lt<pb);}
        if(lt<fb)this.ev('fast',this.k.indexOf(k),`Fastest lap ${fmt(lt)}`,k.me?8:2,lt);}
      k.cur={t0:t,sec:[]};if(k.me){this.tel=this.newTel();this.lapOff=0;}
      if(this.mode=='race'){if(lapB>=this.laps||this.chequer){k.fin=t+(k.me&&this.pen||0);if(!this.chequer){this.chequer=true;this.ev('win',this.k.indexOf(k),`${k.name} wins`,8);}if(k.me)this.ev('finish',0,`Finish: P${this.k.filter(q=>q.fin).length}`,9);}}
      else if(k.me&&this.flag){this.finish();}}}
  telemetry(dt,s){const i=s|0,T=this.T,n=T.n,p=this.p,k=this.k[0],L=this.tel;const adv=mod(i-this.ls,n);if(adv>0&&adv<20){for(let j=1;j<=adv;j++){const q=(this.ls+j)%n;const L=q>i&&this.lastTel?this.lastTel:this.tel;L.t[q]=q>i&&L.lap?L.lap:k.cur.t0!=null?this.time-k.cur.t0:this.time;L.v[q]=p.vx;L.d[q]=p.loc.d;L.th[q]=p.thr;L.br[q]=p.brk;L.sl[q]=p.slip;}
      // finished a corner window?
      for(let c=0;c<T.corners.length;c++){const q=T.corners[c];if(mod(q.b-this.ls-1,n)<adv)this.cornerEnd(q,c,L);}this.ls=i;}
    if(this.mode=='drill'){const c=T.corners[this.corner];if(mod(s-c.b,n)<20&&this.time>1.5&&!this.reset){this.reset=.8;}if(this.reset){this.reset-=dt;if(this.reset<=0){this.reset=0;this.again();}}}}
  again(){const T=this.T,c=T.corners[this.corner],s=c.a-34;this.p.reset(s,sample(T,T.d,s),sample(T,T.v,s)*.9);const k=this.k[0];k.prog=s;k.cur={t0:null,sec:[]};k.max=null;this.time=0;this.tel=this.newTel();this.ls=mod(s,T.n)|0;this.onReset?.();}
  cornerEnd(c,i,L){const T=this.T;let A=L;if(c.a>c.b){const P=this.lastTel;if(!P)return;A={};for(const k of['t','v','d','th','br','sl'])A[k]=L[k].map((q,j)=>j>=c.a?P[k][j]:q);A.lap=P.lap;}
    const r=analyseCorner(T,c,A);if(!r||!isFinite(r.t))return;const q=this.cornerStats[i];q.n++;q.sum+=r.loss;if(r.loss<q.best)q.best=r.loss;q.k[r.k]=(q.k[r.k]||0)+1;q.last=r;(q.all??=[]).push(r);this.coach=r;this.onCorner?.(r);
    if(this.mode=='drill'&&i==this.corner){this.drill.n++;this.drill.last=r;this.drill.list.push(r.t);if(!this.drill.best||r.t<this.drill.best)this.drill.best=r.t;}}
  // Karts touching. Each kart is two discs, the plastic bumper all round. Both get the same push in opposite directions, and a push away from the middle turns the kart.
  bump(){const K=this.k,n=K.length,me=K[0],p=this.p,R=BUMP.r*2;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=K[i],b=K[j];if(Math.abs(b.x-a.x)>2.3||Math.abs(b.z-a.z)>2.3||Math.abs(b.y-a.y)>1.2){if(!i)b.touch=0;continue;}
      const ca=Math.cos(a.th),sa=Math.sin(a.th),cb=Math.cos(b.th),sb=Math.sin(b.th);let o=0,nx,nz,ra,rb;
      for(const u of[1,-1])for(const w of[1,-1]){const ax=a.x+ca*BUMP.off*u,az=a.z+sa*BUMP.off*u,bx=b.x+cb*BUMP.off*w,bz=b.z+sb*BUMP.off*w,dx=ax-bx,dz=az-bz,q=Math.hypot(dx,dz);if(q<R&&q>.01&&R-q>o){o=R-q;nx=dx/q;nz=dz/q;const mx=(ax+bx)/2,mz=(az+bz)/2;ra=[mx-a.x,mz-a.z];rb=[mx-b.x,mz-b.z];}}
      if(!o){if(!i&&Math.hypot(b.x-a.x,b.z-a.z)>2.25)b.touch=0;continue;}
      const m1=i?235:p.m,m2=235,I1=m1*BUMP.I*1.1,I2=m2*BUMP.I*1.1,va=this.vel(a,i),vb=this.vel(b,1),wa=i?a.yr:p.r,wb=b.yr,rx=(va[0]-wa*ra[1])-(vb[0]-wb*rb[1]),rz=(va[1]+wa*ra[0])-(vb[1]+wb*rb[0]),vn=rx*nx+rz*nz;
      this.shift(a,i,nx*o*.5,nz*o*.5);this.shift(b,1,-nx*o*.5,-nz*o*.5);if(vn>=0)continue;
      const ta=ra[0]*nz-ra[1]*nx,tb=rb[0]*nz-rb[1]*nx,J=-(1+BUMP.e)*vn/(1/m1+1/m2+ta*ta/I1+tb*tb/I2),tx=-nz,tz=nx,vt=rx*tx+rz*tz,Jt=Math.max(-BUMP.mu*J,Math.min(BUMP.mu*J,-vt/(1/m1+1/m2)*.5)),jx=nx*J+tx*Jt,jz=nz*J+tz*Jt;
      this.shove(a,i,jx/m1,jz/m1,(ra[0]*jz-ra[1]*jx)/I1);this.shove(b,1,-jx/m2,-jz/m2,-(rb[0]*jz-rb[1]*jx)/I2);
      if(!i){const hard=-vn;p.knock=Math.max(p.knock,Math.min(.7,hard*.16));this.touchV=Math.max(hard,(this.touchV||0)*.9);if(hard>.7&&!b.touch){b.touch=1;this.contacts++;const back=(b.x-a.x)*ca+(b.z-a.z)*sa;this.onHit?.(hard,{kart:b,x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:a.y,nx,nz});this.ev('hit',0,hard>4?`Crash with ${b.name}`:back<-.7?`${b.name} hits you from behind`:`Contact with ${b.name}`,Math.min(9,hard*2));}}}}
  vel(k,i){if(!i){const p=this.p,c=Math.cos(p.th),s=Math.sin(p.th);return[p.vx*c-p.vy*s,p.vx*s+p.vy*c];}const h=this.T.h[mod(k.s,this.T.n)|0],c=Math.cos(h),s=Math.sin(h);return[k.v*c-k.dv*s,k.v*s+k.dv*c];}
  shift(k,i,x,z){if(!i){this.p.x+=x;this.p.z+=z;k.x+=x;k.z+=z;return;}const h=this.T.h[mod(k.s,this.T.n)|0],c=Math.cos(h),s=Math.sin(h),W=sample(this.T,this.T.w,k.s)+.2;k.s+=x*c+z*s;k.prog=k.s;k.d=Math.max(-W,Math.min(W,k.d-x*s+z*c));k.x+=x;k.z+=z;}
  shove(k,i,x,z,w){if(!i){const p=this.p,c=Math.cos(p.th),s=Math.sin(p.th);p.vx+=x*c+z*s;p.vy+=-x*s+z*c;p.r+=Math.max(-3.4,Math.min(3.4,w));return;}const h=this.T.h[mod(k.s,this.T.n)|0],c=Math.cos(h),s=Math.sin(h),l=x*c+z*s,q=-x*s+z*c;k.v=Math.max(0,k.v+l);k.dv=Math.max(-4,Math.min(4,k.dv+q));k.yr=Math.max(-5,Math.min(5,k.yr+w*1.3));k.kick=Math.max(k.kick,Math.min(.8,Math.hypot(x,z)*.35));}
  ev(type,k,txt,score=5,val){const l=this.events.at(-1);if(l&&l.type==type&&l.k==k&&this.clock-l.t<2.5)return;this.events.push({t:this.clock,type,k,txt,score,val});this.onEvent?.(this.events.at(-1));}
  record(){const a=new Float32Array(this.k.length*7+1);a[0]=this.clock;this.k.forEach((k,i)=>a.set([k.x,k.y,k.z,k.th,k.steer,k.v,k.prog],1+i*7));this.rec.push(a);this.recN++;}
  delta(ref){const k=this.k[0];if(k.cur.t0==null||!ref)return null;const s=mod(this.p.loc.s,this.T.n),t=this.time-k.cur.t0,r=sample(this.T,ref,s>this.T.n-1.01?this.T.n-1.01:s);return isFinite(r)&&t>.5?t-r:null;}
  finish(){if(this.done)return;this.done=true;this.order();this.onDone?.();}
  results(){const T=this.T,me=this.k[0],R=this.rank.map(k=>({name:k.name,number:k.number,level:k.level,me:!!k.me,laps:k.laps.map(l=>({t:+l.t.toFixed(3),sec:l.sec.map(q=>+q.toFixed(3)),off:!!l.off})),fin:k.fin||null,pos:k.pos}));
    return{kind:'session',id:Date.now(),date:new Date().toISOString(),layout:T.id,mode:this.mode,tod:this.tod,laps:me.laps.map(l=>({t:+l.t.toFixed(3),off:!!l.off})),best:me.laps.length?+Math.min(...me.laps.map(l=>l.t)).toFixed(3):null,pos:me.pos,ideal:T.ideal,line:!!this.line,assist:this.assist,contacts:this.contacts,pen:this.pen||0,drivers:R,trace:this.bestTel?Array.from({length:Math.ceil(T.n/6)},(_,i)=>Math.round(this.bestTel.v[i*6]*36)/10):null,
      corners:this.cornerStats.map((c,i)=>c.n?{n:c.n,avg:+(c.sum/c.n).toFixed(3),best:+c.best.toFixed(3),k:Object.entries(c.k).sort((a,b)=>b[1]-a[1])[0][0],txt:worst(c,Object.entries(c.k).sort((a,b)=>b[1]-a[1])[0][0])}:null)};}
}
const worst=(c,k)=>{const a=c.all.filter(q=>q.k==k).sort((x,y)=>y.loss-x.loss);return a[Math.min(a.length-1,a.length>>1)].txt;};
export const bestOf=k=>k.laps.length?Math.min(...k.laps.map(l=>l.t)):1e9;
