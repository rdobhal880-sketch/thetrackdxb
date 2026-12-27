// Single-cylinder four-stroke, tyres, wind and kerbs, all synthesised. The race music is a recording that loops without a seam.
export class Sound{constructor(){this.on=true;}
  start(){if(this.c){this.c.resume?.();return;}try{const c=this.c=new (window.AudioContext||window.webkitAudioContext)();const M=this.m=c.createGain();M.gain.value=.0;const cp=c.createDynamicsCompressor();M.connect(cp);cp.connect(c.destination);
      // one firing pulse per two crank turns, with exhaust harmonics
      const N=64,re=new Float32Array(N),im=new Float32Array(N);for(let i=1;i<N;i++){const f=Math.exp(-i/15)*(1+.9*Math.exp(-((i-5)**2)/6)+.55*Math.exp(-((i-13)**2)/16));re[i]=f*Math.cos(i*i*.33);im[i]=f*Math.sin(i*i*.33);}const w=c.createPeriodicWave(re,im);
      this.eng=[0,1,2].map(i=>{const o=c.createOscillator();o.setPeriodicWave(w);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;f.Q.value=.8;const g=c.createGain();g.gain.value=0;o.connect(f);f.connect(g);g.connect(M);o.start();return{o,f,g};});
      const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const nz=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const F=c.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(F);F.connect(g);g.connect(M);s.start();return{F,g};};
      this.sq=nz('bandpass',850,7);this.sq2=nz('bandpass',1320,9);this.wind=nz('lowpass',520,.4);this.mech=nz('bandpass',2400,.8);this.sand=nz('lowpass',900,.5);this.b=b;}catch(e){this.c=null;}}
  set(k,v,t=.05){if(isFinite(v))k.setTargetAtTime(v,this.c.currentTime,t);}
  update(p,near,first){if(!this.c)return;const live=this.on&&p;this.set(this.m.gain,live?.55*(this.vol??1):0,.08);if(!live)return;const L=[p,...near];
    this.eng.forEach((e,i)=>{const q=L[i];if(!q){this.set(e.g.gain,0);return;}const at=i?1/(1+(q.dist/5)**2):1;this.set(e.o.frequency,q.rpm/120*(1+i*.013),.03);this.set(e.f.frequency,(500+q.rpm*.33+q.thr*900)*(i?.7:1));this.set(e.g.gain,(i?.42:.36)*at*(.45+.55*q.thr)*(.6+q.rpm/9000));});
    const s=Math.max(0,Math.min(1,(p.slip-.06)/.09))*(p.surf==0?0:1);this.set(this.sq.g.gain,s*.2);this.set(this.sq2.g.gain,s*s*.12);this.set(this.sq.F.frequency,780+p.v*12);
    this.set(this.wind.g.gain,Math.min(.34,(p.v/24)**2*(first?.34:.16)));this.set(this.mech.g.gain,.012+p.thr*.014);this.set(this.sand.g.gain,p.surf==0?Math.min(.4,p.v*.03):p.surf==3?Math.min(.3,p.v*.018)*(.5+.5*Math.sin(performance.now()*.11)):0);}
  beep(f=660,d=.12,v=.2){if(!this.c||!this.on)return;const c=this.c,o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+d);}
  thump(v){if(!this.c||!this.on)return;const c=this.c,s=c.createBufferSource();s.buffer=this.b;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=260;const g=c.createGain();g.gain.setValueAtTime(Math.min(.9,v*.16),c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.22);s.connect(f);f.connect(g);g.connect(c.destination);s.start();s.stop(c.currentTime+.25);}
  // plastic on plastic: a dull knock with a short crack on top
  crunch(v){if(!this.c||!this.on)return;const c=this.c,t=c.currentTime,k=Math.min(1,v/6);for(const[f,q,g,d]of[[1700,1.2,.30,.07],[620,2.2,.55,.13],[2900,.8,.16*k,.16]]){const s=c.createBufferSource();s.buffer=this.b;s.playbackRate.value=.8+Math.random()*.5;const F=c.createBiquadFilter();F.type='bandpass';F.frequency.value=f;F.Q.value=q;const G=c.createGain();G.gain.setValueAtTime(g*(.35+k*.9)*(this.vol??1),t);G.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(F);F.connect(G);G.connect(c.destination);s.start(t,Math.random());s.stop(t+d+.02);}}}
// Race music: 64 bars at 144 beats a minute. It starts low on the grid, opens up with speed, jumps to its big section on the last lap and sinks under water while you're paused.
const BAR=240/144,LOOP=64*BAR,PRE=.35;
export class Music{constructor(snd){this.s=snd;this.on=true;this.vol=.5;this.st='off';}
  get c(){return this.s.c;}
  async load(){if(this.buf||this.busy||!this.c)return;this.busy=1;try{const r=await fetch('snd/race1.mp3');if(!r.ok)throw 0;this.buf=await this.c.decodeAudioData(await r.arrayBuffer());}catch(e){this.fail=(this.fail||0)+1;}this.busy=0;if(this.buf&&this.want!=null&&this.on)this.play(this.want);}
  nodes(){if(this.g)return;const c=this.c;this.g=c.createGain();this.g.gain.value=0;this.f=c.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=900;this.f.Q.value=.5;this.f.connect(this.g);this.g.connect(c.destination);}
  level(){return this.on&&this.st!='off'?Math.pow(this.vol,1.5)*(this.st=='pause'?.55:1)*.95:0;}
  now(){this.c&&this.g&&this.g.gain.setTargetAtTime(this.level(),this.c.currentTime,.12);}
  // from: the bar to start on. A running tune changes over on its next bar line, so the beat never trips
  play(from=0){this.st='run';this.want=from;if(!this.c||!this.on)return;if(!this.buf){this.load();return;}this.want=null;this.nodes();const c=this.c,t=c.currentTime;let at=t+.03;if(this.src){const p=(t-this.t0)/BAR;at=this.t0+Math.ceil(p+.02)*BAR;}
    const s=c.createBufferSource(),g=c.createGain();s.buffer=this.buf;s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+LOOP;s.connect(g);g.connect(this.f);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+.02);s.start(at,PRE+from*BAR);if(this.src){this.src.g.gain.setValueAtTime(1,at);this.src.g.gain.linearRampToValueAtTime(0,at+.05);this.src.s.stop(at+.1);}this.src={s,g};this.t0=at-from*BAR;this.now();}
  open(v,go){if(!this.g||this.st=='off')return;const f=this.st=='pause'?420:go?2200+Math.pow(Math.min(1,v/20),1.5)*15500:1100;if(Math.abs(f-(this.lf||0))>120){this.lf=f;this.f.frequency.setTargetAtTime(f,this.c.currentTime,.25);}}
  pause(p){if(this.st=='off')return;this.st=p?'pause':'run';this.open(0,!p);this.now();}
  stop(d=.5){this.st='off';this.want=null;if(!this.src)return;const c=this.c,q=this.src;this.src=null;this.g.gain.setTargetAtTime(0,c.currentTime,d/2);q.s.stop(c.currentTime+d*3);}
  set(on,vol){const was=this.on;this.on=on;this.vol=vol;if(on&&!was&&this.st=='run'&&!this.src){this.play(16);return;}this.now();}}
