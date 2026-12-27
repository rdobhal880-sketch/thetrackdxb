// Rendering, cameras, input, session flow and replays.
import * as THREE from 'three';
import {Post} from './post.js';
import {Mirror} from './mirror.js';
import {loadPhotos} from './textures.js';
import {getHot,getTrack,mod,sample,pos,wrapA,fmt,fmtS,sgn} from './track.js';
import {Session,botName,bestOf} from './sim.js';
import {autopilot,rpmOf} from './physics.js';import {Quality,LEVELS} from './quality.js';
import {buildWorld} from './world.js';
import {makeKart,setAO} from './kart.js';
import {KAO} from './kartao.js';
import {Sound,Music} from './audio.js';import {FX} from './fx.js';
import {store} from './store.js';
import {initUI} from './ui.js';
import {tilt} from './tilt.js';
const $=i=>document.getElementById(i),V=THREE.Vector3,touch=matchMedia('(pointer:coarse)').matches,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
store.load();
const set=Object.assign({layout:'intl',mode:'practice',tod:'sunset',easy:1,medium:1,hard:1,names:{},laps:5,minutes:5,grid:'mid',assist:1,music:true,vib:true,mvol:50,evol:80,fov:106,head:100,shake:60,line:true,cones:true,coach:true,ghost:false,cam:'cockpit',weight:70,visor:true,blur:true,pedals:'thumb',sens:1,kart:7,name:'You',auto:false,sound:true,quality:'auto',corner:0,rivals:false,swap:false},store.settings);if(!set.v2){set.cam='cockpit';set.quality='auto';set.v2=1;store.set('cam','cockpit');store.set('quality','auto');store.set('v2',1);}
if(!set.v5){set.v5=1;set.pick=false;set.pedals='thumb';for(const k of['v5','pick','pedals'])store.set(k,set[k]);}
if(!set.v6){set.v6=1;if(set.assist==2||set.assist==null)set.assist=1;for(const k of['v6','assist'])store.set(k,set[k]);}
if(!set.v3){set.v3=1;set.assist=1;if(!['tilt','thumb','arrows'].includes(set.pedals))set.pedals='thumb';for(const k of['v3','assist','pedals'])store.set(k,set[k]);}
export const G={set,store,touch,state:'load',S:null};
const low=set.quality=='low',mob=touch&&set.quality!='high',lo=low||mob;
let renderer,scene,cam,world,post,mirror,karts=[],ghost,snd=new Sound(),ui,pr,last=0,frame=[],inp={steer:0,thr:0,brk:0},paused=false,camMode=set.cam,camS={x:0,y:3,z:0,h:0,fov:62},demoT=0,rep=null,menuCam=0;snd.on=set.sound;snd.vol=set.evol/80;const mus=new Music(snd);G.mus=mus;mus.on=set.music;mus.vol=set.mvol/100;
G.lo=lo;G.fmt=fmt;G.tilt=tilt;if(touch)tilt.init(()=>ui?.tilt());
// steering in use: tilt falls back to the thumb slider when the phone or app won't share its sensors
G.ctl=()=>set.pedals=='tilt'&&tilt.state=='off'?'thumb':set.pedals;
// Everything is built while the opening film plays, in short pieces with a breath in between, so the film and the button stay alive.
async function boot(){const bar=(p,t)=>{$('bar').style.width=p+'%';$('loadt').textContent=t;window.FILM?.progress?.(p);return new Promise(r=>setTimeout(r,30));},breathe=(ms=30)=>new Promise(r=>setTimeout(r,ms));
  // shaders are compiled by the graphics driver in the background where the browser allows it, instead of freezing the page
  const compile=async(o,c,to)=>{const was=renderer.getRenderTarget();renderer.setRenderTarget(to);let p;try{p=renderer.compileAsync(o,c);}catch(e){}renderer.setRenderTarget(was);await Promise.race([p,breathe(20000)]).catch(()=>{});for(const q of renderer.info.programs)if(!q.okd){q.okd=1;const t=performance.now();q.getUniforms();q.getAttributes();if(performance.now()-t>3)await breathe(6);}};
  try{await bar(12,'Starting the engine');renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:low,powerPreference:'high-performance'});}
  catch(e){$('loadt').textContent='This browser has 3D graphics switched off, so the circuit can’t be drawn. Try Chrome, Edge or Safari with hardware acceleration on.';window.FILM?.done.then(()=>window.FILM.shown());return;}
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.AgXToneMapping;renderer.info.autoReset=true;
  ql=new Quality(m=>store.set('auto5',set.auto5=m),setLevel,()=>{const S=G.S,q=G.state=='run'&&!paused&&S?.T;return G.state!='line'&&!rep&&(!q||Math.abs(sample(q,q.lk,S.p.loc.s+8))<.012);});const lv=set.quality=='auto'?ql.start(set.auto5):5;pr=Math.min(devicePixelRatio||1,low?1:LEVELS[lv][mob?1:0]);renderer.setPixelRatio(pr);scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(62,1,.055,2600);
  try{await Promise.race([document.fonts?.load?.('italic 800 40px Kanit'),new Promise(r=>setTimeout(r,1500))]);}catch(e){}
  const T=(...a)=>a.map(k=>[k,!/_m$|_env$|^scr$|^ground$/.test(k),!/_sky$|_env$|^leaf$|^frond$|^ground$/.test(k)]);const photos=await loadPhotos(T('road_c','road_m','old_c','old_m','red_c','green_c','sand_c','sand_m','kerb_c','conc_c','conc_m','cloth_m','leather_m','scr','ground','bark','leaf','frond','day_sky','day_env','evening_sky','evening_env'),f=>{$('bar').style.width=14+f*46+'%';window.FILM?.progress?.(14+f*46);$('loadt').textContent='Loading the real surfaces';});
  if(window.FILM)await window.FILM.quiet;
  setAO(KAO);await bar(62,'Laying the tarmac');world=buildWorld(scene,renderer,lo,photos);await bar(78,'Fuelling the karts');
  if(!low)try{post=new Post(renderer,mob,photos.scr);}catch(e){post=null;}
  if(post&&!mob)try{mirror=new Mirror(renderer,world,world.mirrorHide);}catch(e){mirror=null;}G._post=post;G._mir=mirror;if(set.quality=='auto')setLevel(lv,1);
  fx=new FX(scene,world,lo);resize();await bar(80,'Fuelling the karts');addEventListener('resize',()=>{resize.d=1;});$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();lostGL();});applyTime(set.tod);await bar(84,'Warming the tyres');ui=initUI(G);demo();await breathe();
  scene.updateMatrixWorld(true);await compile(scene,cam,post?post.m:null);await bar(90,'Warming the tyres');if(post)for(const[k,to]of post.passes())await compile(k,post.c,to);await bar(93,'Checking the lights');
  step(.016);if(post){const gl=renderer.getContext(),px=new Uint8Array(4);let sum=0;for(let i=1;i<8;i++){gl.readPixels(gl.drawingBufferWidth*i/8|0,gl.drawingBufferHeight*(i%3+1)/4|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);sum+=px[0]+px[1]+px[2];}if(!sum||gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)post=null;G.post=!!post;}await bar(96,'Checking the lights');for(const f of['cockpit','tv']){warmUp(f);await breathe();}await bar(100,'Ready');
  G.state='menu';ui.show(location.hash.slice(1)||'drive');if(window.FILM)window.FILM.ready=true;const go=window.FILM?await window.FILM.done:0;if(go=='drive')G.quick();$('load')?.classList.add('gone');setTimeout(()=>$('load')?.remove(),700);window.FILM?.shown?.();store.on(()=>ui.refresh());store.connect();last=performance.now();if(!G.manual)requestAnimationFrame(loop);}
// straight from the film onto the track: a practice session with the driver's own settings
G.quick=()=>{const m=set.mode;set.mode='practice';try{G.start();}finally{set.mode=m;}};
// sound and tilt may only be switched on inside a tap, so the film's button does it here, before anything has finished loading
if(window.FILM)window.FILM.tap=()=>{snd.on=set.sound;snd.start();mus.set(set.music,set.mvol/100);mus.load();if(touch&&set.pedals=='tilt')tilt.enable();};
// Tilt steering is always shown sideways. If the phone itself won't turn (rotation lock, iPhone Safari) the page is turned instead,
// and if it turns by itself in the middle of a corner the picture stays put for the driver.
let rot=0,vw=innerWidth,vh=innerHeight;const wantSide=()=>touch&&G.ctl()=='tilt'&&tilt.state=='on'&&['run','done','replay'].includes(G.state);
function resize(){const a=wantSide()?tilt.view():0,b=document.body,W=innerWidth,H=innerHeight;if(a!=rot){rot=a;b.classList.remove('r90','r180','r270');}if(rot)b.classList.add('r'+rot);const sw=rot==90||rot==270,w=sw?H:W,h=sw?W:H;b.style.setProperty('--w',w+'px');b.style.setProperty('--h',h+'px');b.style.setProperty('--W',W+'px');b.style.setProperty('--H',H+'px');const q=w+'x'+h+'x'+pr;if(q==resize.q)return;resize.q=q;vw=w;vh=h;G.vw=w;G.vh=h;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();post?.size(w,h,pr);mirror?.size(w*pr,h*pr);}
G.turn=()=>resize();// a finger's position in the picture, whichever way it is turned
G.pt=e=>rot==90?[e.clientY,innerWidth-e.clientX]:rot==270?[innerHeight-e.clientY,e.clientX]:rot==180?[innerWidth-e.clientX,innerHeight-e.clientY]:[e.clientX,e.clientY];
// The phone took the graphics memory away. Step the picture down and start again by itself instead of leaving a black screen.
$('failb').onclick=()=>location.reload();
function lostGL(){if(G.gone)return;G.gone=1;paused=true;snd.update(null);mus.stop(.2);const f=$('fail');f.hidden=false;try{const n=+(sessionStorage.getItem('gl')||0);sessionStorage.setItem('gl',n+1);store.set('auto5',{lv:Math.max(1,(ql?.level??4)-2),B:ql?.B||16.7,date:Date.now()});if(n<3)setTimeout(()=>{location.hash='drive';location.reload();},1600);}catch(e){}}
function applyTime(t){world.setTime(t);}
function warmUp(f){const L=[],S0=G.S.k[0];scene.traverse(o=>{if(o.isLight||o.isCamera||o===scene)return;L.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false;});try{camS.snap=true;place(f,S0,.016,{});draw(S0);}catch(e){}for(const[o,v,c]of L){o.visible=v;o.frustumCulled=c;}camS.snap=true;}
G.programs=()=>renderer.info.programs.length;
G.applyTime=t=>{applyTime(t);};G.setLayout=id=>{if(G.state=='menu')demo();};G.layoutBack=()=>world.setLayout(set.layout);
// ---- tyre marks, dust ----
let fx;
// ---- sessions ----
function setKarts(list){for(const k of karts){scene.remove(k);k.userData.dispose?.();}karts=list.map((k,i)=>{const m=makeKart(world.S,{number:k.number,helmet:k.helmet,hi:!low&&!i,phys:!low&&(!mob||!i)});m.userData.noBake=1;scene.add(m);return m;});
  if(!ghost){ghost=makeKart(world.S,{number:'',helmet:0,hi:false});ghost.userData.noBake=1;const mt=new THREE.MeshBasicMaterial({color:0x58d5ff,transparent:true,opacity:.2,depthWrite:false});ghost.traverse(o=>{if(o.isMesh){o.material=mt;o.castShadow=false;}});scene.add(ghost);}ghost.visible=false;fx.clear();}
function aids(){const id0=G.state=='run'&&!rep?G.S.T.id:'',use=id0=='intl'?'video':id0;for(const id in world.lineMesh)world.lineMesh[id].visible=set.line&&id==use;for(const id in world.cones)world.cones[id].visible=set.cones&&id==id0;}
// one place that turns a quality level into settings
let ql,mirN=1,fN=0;function setLevel(l,first){if(low)return;const P=G._post;mirror=l>3?G._mir:null;mirN=l==4?2:1;if(!mirror&&world)world.U.uRk.value=0;if(P){post=l>0?P:null;P.useAO=l>1;}pr=Math.min(devicePixelRatio||1,LEVELS[l][mob?1:0]);renderer.setPixelRatio(pr);if(!first){resize.q='';resize();}G.level=l;}
G.ql=()=>ql;G.resetQuality=()=>ql.reset();
function demo(){rep=null;G.state='menu';world.setLayout(set.layout);const S=G.S=new Session({layout:set.layout,mode:'practice',minutes:0,bots:['hard','hard','medium','hard'].map((l,i)=>({name:botName(i),level:l,number:[19,3,24,14][i]})),assist:1,weight:75,name:'',kart:set.kart,surfaceAt:world.surfaceAt});S.demo=true;setKarts(S.k);aids();camMode='tv';}
G.demo=()=>{demo();};
G.rivalList=()=>{const o=[];for(const l of['easy','medium','hard'])for(let i=0;i<set[l];i++){const n=o.length;o.push({level:l,name:set.names[n]||botName(n),number:[14,25,8,19,20,16,38,32,24,27,3,35,31,23][n%14]});}return o;};
G.start=()=>{if(touch&&set.pick){ui.pick();return;}snd.on=set.sound;snd.start();mus.set(set.music,set.mvol/100);mus.load();if(touch){try{document.documentElement.requestFullscreen?.()?.then?.(()=>screen.orientation?.lock?.('landscape')?.catch?.(()=>{}))?.catch?.(()=>{});}catch(e){}if(set.pedals=='tilt')tilt.enable().then(ok=>{ui.pads(true);if(!ok)ui.flash(tilt.msg()+' The joystick steers for now.',5000);});}const race=set.mode=='race',b=race||set.mode=='practice'&&set.rivals?G.rivalList():[];if(race&&!b.length)b.push({level:'medium',name:botName(0),number:14});for(const q of b)if(q.number==set.kart)q.number=44;
  const S=G.S=new Session({layout:set.layout,mode:set.mode,laps:set.laps,minutes:set.minutes,corner:set.corner,bots:b,assist:set.assist,weight:set.weight,name:set.name.trim()||'You',kart:set.kart,grid:set.grid,tod:set.tod,line:set.line,surfaceAt:world.surfaceAt});
  world.setLayout(set.layout);applyTime(set.tod);G.state='run';paused=false;rep=null;setKarts(S.k);camMode=set.cam;aids();camS.h=S.p.th;camS.snap=true;ui.hud(true,S);
  mus.stop(.2);mus.play(set.mode=='race'?0:4);let top=0;S.onLight=n=>{if(n==6)mus.play(16);ui.lights(n);snd.beep(n==6?1180:620,n==6?.5:.13,.22);};S.onLap=(l,pb)=>{if(!top&&(S.mode=='race'&&S.k[0].laps.length>=S.laps-1||S.mode!='race'&&pb&&S.k[0].laps.length>1)){top=1;mus.play(40);setTimeout(()=>top=0,60000);}ui.lap(l,pb,S);if(pb)snd.beep(990,.18,.16);};S.onCorner=r=>{if(set.coach||S.mode=='drill')ui.coach(r,S);};S.onHit=(v,c)=>{snd.thump(v);if(c)snd.crunch(v);shake=Math.min(1,Math.max(shake,v*.16));if(c){fx.knock(c,v);ui.knock(v,c);}if(touch&&set.vib&&navigator.vibrate){try{navigator.vibrate(v>4?[60,30,90]:v>1.5?50:25);}catch(e){}vibT=.25;}};S.onEvent=e=>{if(['pass','lost','win'].includes(e.type)||e.type=='hit'&&e.txt!='Into the barrier'&&e.score>3)ui.flash(e.txt,e.type=='hit'?1300:2300);};
  S.onCut=n=>{ui.flash('Corner cut'+(n?`, +${n} s`:''),1700);snd.beep(420,.14,.18);};S.onWarn=()=>{ui.flash('Wrong way',1400);snd.beep(330,.25,.2);};S.onBack=r=>{camS.snap=true;fx.clear();ui.flash((r.why=='wrong'?'Wrong way. ':'')+'Back on track'+(r.pen?`, +${r.pen} s`:''),2000);snd.beep(520,.12,.15);};
  S.onFlag=()=>mus.play(40)||ui.flash('Chequered flag. Finish this lap.');S.onReset=()=>{camS.snap=true;};S.onDone=()=>end();};
let shake=0;
function end(){const S=G.S,R=S.results();G.state='done';aids();snd.update(null);mus.stop(1.6);G.last=R;G.lastS=S;if(R.laps.length){store.addSession(R);const T=S.bestTel,b=store.best[R.layout];if(T&&(!b||T.lap<b.t)){const L=S.k[0].laps.find(l=>Math.abs(l.t-T.lap)<1e-3),n=S.T.n,dt=[],dd=[];for(let i=0;i<n;i+=3){dt.push(+T.t[i].toFixed(2));dd.push(+T.d[i].toFixed(2));}store.setBest({kind:'best',layout:R.layout,t:+T.lap.toFixed(3),sec:L.sec.map(q=>+q.toFixed(3)),dt,dd,date:R.date});R.pb=true;}}
  ui.hud(false);ui.ask(R,S);}
G.finish=()=>{const S=G.S;if(S.mode=='drill'){G.menu('improve');return;}ui.pause(false);paused=false;S.onDone=null;S.finish();end();};
G.pause=p=>{if(G.state!='run')return;paused=p??!paused;ui.pause(paused);mus.pause(paused);if(paused)snd.update(null);else last=performance.now();};
G.menu=t=>{if(touch&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});ui.hud(false);ui.pause(false);paused=false;snd.update(null);mus.stop(.6);demo();ui.show(t||'drive');};
const CAMS=['cockpit','onboard','tyre','foot','chase','far'],CN={chase:'Third person',far:'Third person, far',cockpit:'Driver’s eyes',onboard:'Onboard right',tyre:'Front tyre',foot:'Footwell'};
G.camera=()=>{if(rep){rep.cam=({auto:'cockpit',cockpit:'chase',chase:'auto'})[rep.cam]||'auto';camS.snap=true;return rep.cam;}camMode=set.cam=CAMS[(CAMS.indexOf(camMode)+1)%CAMS.length];store.set('cam',set.cam);camS.snap=true;ui.flash(CN[camMode],900);};
G.recover=()=>{const S=G.S;if(S.phase=='run'&&!S.done)S.putBack('lost',Math.min(S.peak??S.k[0].prog,S.k[0].prog));};
G.save=(k,v)=>{set[k]=v;store.set(k,v);if(k=='sound')snd.on=v;if(k=='evol')snd.vol=v/80;if(k=='music'||k=='mvol')mus.set(set.music,set.mvol/100);if(['line','cones'].includes(k))aids();if(k=='shake'||k=='head'||k=='fov')camS.snap=true;};
// ---- input ----
const key={},tc={steer:0,thr:0,brk:0,on:false};G.tc=tc;
addEventListener('keydown',e=>{if(e.target.matches?.('input,select,textarea'))return;const c=e.code;if(G.state=='run'||rep){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();}if(e.repeat)return;key[c]=1;if(c=='KeyC'&&(G.state=='run'||rep))G.camera();if((c=='KeyP'||c=='Escape')&&G.state=='run')G.pause();if(c=='KeyR'&&G.state=='run')G.recover();if(G.state=='run'&&(c=='KeyM'||c=='KeyT')){const k=c=='KeyM'?'music':'coach';G.save(k,!set[k]);ui.flash((k=='music'?'Music ':'Tips ')+(set[k]?'on':'off'),900);if(!set.coach)$('coach').className='';}if(rep&&c=='Space')ui.rp('play');if(rep&&c=='Escape')G.endReplay();});
addEventListener('keyup',e=>{key[e.code]=0;});addEventListener('blur',()=>{for(const k in key)key[k]=0;});document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state=='run'&&!paused)G.pause(true);});
let ks=0,kb=0;function readInput(dt){const L=key.ArrowLeft||key.KeyA,R=key.ArrowRight||key.KeyD,want=(R?1:0)-(L?1:0);ks+=clamp(want-ks,-dt*(want?4.6:7),dt*(want?4.6:7));let s=ks,t=key.ArrowUp||key.KeyW?1:0,b=0;kb+=clamp((key.ArrowDown||key.KeyS||key.Space?1:0)-kb,-dt*9,dt*(kb<.62?7:1.6));b=kb<.02?0:kb;
  if(touch){const m=G.ctl(),st=m=='tilt'?tilt.steer(set.sens):tc.steer;if(m=='tilt'||tc.on||!want&&Math.abs(ks)<.01)s=tc.sm=(tc.sm||0)+(st-(tc.sm||0))*Math.min(1,dt*(m=='arrows'?8:18));t=Math.max(t,tc.thr);b=Math.max(b,tc.brk);if((set.auto||m!='tilt')&&!b)t=1;}else if(set.auto&&!b)t=1;
  for(const g of navigator.getGamepads?.()||[])if(g?.connected){const a=g.axes[0]||0;if(Math.abs(a)>.07)s=Math.sign(a)*Math.pow((Math.abs(a)-.07)/.93,1.35);t=Math.max(t,g.buttons[7]?.value||0,g.buttons[0]?.value||0);b=Math.max(b,g.buttons[6]?.value||0,g.buttons[2]?.value||0);if(g.buttons[3]?.pressed&&!g._y)G.camera();g._y=0;break;}
  inp.steer=clamp(s,-1,1);inp.thr=t;inp.brk=b;}
// ---- cameras ----
// cameras bolted to the kart, in metres from the middle of the floor: where, looking at, lens
const FIX={onboard:[[-.35,.72,.62],[1.6,.28,.20],78],tyre:[[.16,.66,.86],[.66,.13,.46],56],foot:[[.345,.50,.0],[.70,.13,0],92]};
// shake at the driver's head, in metres: engine firing, tarmac grain, kerb ribs 25 cm apart
function shk(k,o){const t=performance.now()/1000,q=set.shake/60,g=Math.min(1,k.v/14),w=(f,p)=>Math.sin(t*f*6.2832+p);return q*((w(7.3,0)*.6+w(11.1,1.3)*.4)*.0011*g+(o.surf==3?(w(12.5,0)*.6+w(17.3,2)*.4)*.0036*g:0)+(o.surf==0?(w(5.3,0)*.6+w(8.9,1))*.006*g:0)+shake*w(14,.5)*.02);}
const tmp=new V(),look=new V(),q0={},hd={ay:0,ax:0,gz:0,b:0,v:new THREE.Vector2()},zero=new THREE.Vector2(),mePos=new V();let cut=true,view='tv',lastDraw=0;
// how far behind the kart the camera can go before a wall is in the way
function room(k,h,D){const W=G.S.p.walls,c=Math.cos(h),s=Math.sin(h);for(let q=.6;q<=D+.3;q+=.3){const x=k.x-c*q,z=k.z-s*q;for(const g of W.near(x,z)){if(g.l==1&&k.y<1||g.l==-1&&k.y>1)continue;const dx=g.bx-g.ax,dz=g.bz-g.az,t=clamp(((x-g.ax)*dx+(z-g.az)*dz)/g.q,0,1);if(Math.hypot(x-g.ax-dx*t,z-g.az-dz*t)<.34)return Math.max(1.25,q-.3);}}return D;}
function place(mode,k,dt,o={}){const snap=camS.snap;camS.snap=false;const c=Math.cos(k.th),s=Math.sin(k.th);cam.near=mode=='cockpit'?.05:FIX[mode]?.03:.12;cut=snap;view=mode;
  if(mode=='cockpit'){ // from the driver's own eyes: seat height from the real kart, head loaded by g-forces, gaze towards the next apex
    const H=hd,f=snap?1:Math.min(1,dt*7),T=G.S.T,t=performance.now()/1000;H.ay+=((k.ay||0)-H.ay)*f;H.ax+=((k.ax||0)-H.ax)*f;
    const la=5+k.v*.42,s0=k.prog??0,q=pos(T,s0+la,sample(T,T.d,s0+la)*.7,q0),gz=clamp(wrapA(Math.atan2(q.z-k.z,q.x-k.x)-k.th),-.6,.6)*.15;H.gz+=(gz-H.gz)*(snap?1:Math.min(1,dt*3.5));
    H.b+=(shk(k,o)-H.b)*Math.min(1,dt*40);H.look=(H.look||0)+((o.look||0)-(H.look||0))*Math.min(1,dt*9);
    // lens and head measured from the onboard lap: 108 degrees across, 13 degrees down, leaning and looking into the turn
    const K=set.head/100,g=clamp(H.ay/14,-1,1),ex=-.150+clamp(-H.ax*.0035,-.02,.03),ey=.800-Math.abs(g)*.012+H.b,ez=clamp(g,-1,1)*.045*K;
    tmp.set(ex,ey,ez).applyMatrix4(k.mesh.userData.B.matrixWorld);cam.position.copy(tmp);const h=k.th+H.gz*K+g*.12*K+H.look+(o.back?Math.PI:0),pt=-.228-(o.down?.42:0)+(o.pitch||0)*.75-clamp(-H.ax*.004,-.02,.035)+H.b*.6;look.set(tmp.x+Math.cos(h)*6*Math.cos(pt),tmp.y+Math.sin(pt)*6,tmp.z+Math.sin(h)*6*Math.cos(pt));cam.up.set(0,1,0);cam.lookAt(look);cam.rotateZ(-g*.25*K);const hf=clamp(set.fov,70,120)*Math.PI/360;cam.fov=cam.aspect<1?92:2*Math.atan(Math.tan(hf)/Math.max(cam.aspect,1.45))*57.2958;H.v.set(clamp(H.ay*.0022,-.03,.03),clamp(-H.ax*.004,-.03,.03)+H.b*2);}
  else if(FIX[mode]){const[p,l,fv]=FIX[mode],M=k.mesh.userData.B.matrixWorld;hd.b+=(shk(k,o)-hd.b)*Math.min(1,dt*40);tmp.set(p[0],p[1]+hd.b*.6,p[2]).applyMatrix4(M);look.set(l[0],l[1],l[2]).applyMatrix4(M);cam.position.copy(tmp);cam.up.set(0,1,0).transformDirection(M);cam.lookAt(look);cam.fov=cam.aspect<1?Math.min(100,fv*1.25):fv;}
  else if(mode=='chase'||mode=='far'){const D=mode=='far'?5.2:3.5,Ht=mode=='far'?2.1:1.42;camS.h=snap?k.th:camS.h+wrapA(k.th-camS.h)*Math.min(1,dt*13);camS.h=k.th-clamp(wrapA(k.th-camS.h),-.06,.06);const h=camS.h+(o.back?Math.PI:0),dw=room(k,h,D+k.v*.022),d=camS.d=snap||dw<(camS.d??9)?dw:camS.d+(dw-camS.d)*Math.min(1,dt*3);const ty=k.y+Ht+Math.max(0,D-d)*.22;camS.y=snap?ty:camS.y+(ty-camS.y)*Math.min(1,dt*9);cam.position.set(k.x-Math.cos(h)*d,camS.y,k.z-Math.sin(h)*d);const g=world.height(cam.position.x,cam.position.z)+.45;if(k.y>-.3&&k.y<.3&&cam.position.y<g)cam.position.y=g;look.set(k.x+Math.cos(h)*2.6,k.y+.58,k.z+Math.sin(h)*2.6);if(shake>.02)cam.position.y+=Math.sin(performance.now()*.075)*shake*.03;cam.up.set(0,1,0);cam.lookAt(look);cam.fov=(cam.aspect<1?70:52)+k.v*.3;}
  else if(mode=='heli'){const a=(o.t||0)*.12+1;tmp.set(k.x+Math.cos(a)*15,k.y+13,k.z+Math.sin(a)*15);cam.position.copy(tmp);cam.lookAt(k.x,k.y,k.z);cam.fov=44;}
  else{const T=G.S.T,sN=mod(k.prog,T.n);let bi=0,bd=1e9;T.corners.forEach((q,i)=>{let d=mod(sN-q.s+T.n/2,T.n)-T.n/2;d=Math.abs(d-6);if(d<bd){bd=d;bi=i;}});const q=T.corners[bi],side=q.dir=='R'?-1:1,w=T.w[q.s],lvl=T.y[q.s];const o2=pos(T,q.s+(bi%2?7:-5),side*(w+(lvl>.5?3.2:bi%3==0?7.5:5.6)),q0);tmp.set(o2.x,Math.max(o2.y,world.height(o2.x,o2.z))+(bi%3==1?1.05:bi%3==2?2.7:4.2),o2.z);
    if(camS.tv!=bi||snap){camS.tv=bi;camS.look=[k.x,k.y,k.z];}const f=Math.min(1,dt*9);camS.look[0]+=(k.x+Math.cos(k.th)*.7-camS.look[0])*f;camS.look[1]+=(k.y+.35-camS.look[1])*f;camS.look[2]+=(k.z+Math.sin(k.th)*.7-camS.look[2])*f;cam.position.copy(tmp);cam.up.set(0,1,0);cam.lookAt(...camS.look);const dist=tmp.distanceTo(look.set(k.x,k.y,k.z));cam.fov=clamp(2*Math.atan((cam.aspect<1?5.2:3.6)/dist)*57.3,11,58);}
  cam.updateProjectionMatrix();shake*=1-Math.min(1,dt*6);}
// ---- the measured lap, driven round the circuit in 3D ----
const LV=G.LV={t:0,play:true,rate:1,cam:'over',yaw:.62,pitch:innerHeight>innerWidth?.95:.62,dist:1};let hk=null;
G.line=on=>{if(on==(G.state=='line'))return;if(on){world.setLayout('intl');G.state='line';LV.play=true;karts.forEach((k,i)=>k.visible=!i);hk={thr:0,brk:0,prog:0};camS.snap=true;world.hot.visible=true;ghost.visible=false;aids();}else{world.hot.visible=false;karts.forEach(k=>{k.visible=true;k.scale.setScalar(1);});scene.fog.density=world.fd;G.state='menu';demo();}};
function lineStep(dt){const H=getHot();if(LV.play&&!LV.drag)LV.t=(LV.t+dt*LV.rate)%H.time;let a=0,b=H.n-1;while(b-a>1){const m=(a+b)>>1;H.t[m]<=LV.t?a=m:b=m;}if(LV.t>=H.t[H.n-1])a=H.n-1;const j=(a+1)%H.n,f=clamp((LV.t-H.t[a])/((j?H.t[j]:H.time)-H.t[a]||1),0,1),L=(q)=>q[a]+(q[j]-q[a])*f,T=H.T,i6=(a+6)%H.n,p6=(a+H.n-6)%H.n;let l=0;for(let m=-6;m<6;m++)l+=H.ds[mod(a+m,H.n)];
  const kap=wrapA(H.th[i6]-H.th[p6])/l,v=L(H.v),ax=L(H.a),z=H.zone[a];hk={...hk,x:L(H.x),z:L(H.z),y:T.y[a]+(T.y[j]-T.y[a])*f,th:H.th[a]+wrapA(H.th[j]-H.th[a])*f,v,ax,ay:v*v*kap,steer:clamp(kap*1.45,-.34,.34),prog:a+f,thr:z==0?1:z==1?.35:0,brk:z==2?clamp(-ax/5,.25,1):0,cur:{}};LV.s=a;LV.v=v;LV.zone=z;
  const first=LV.cam=='cockpit';pose(karts[0],hk,dt,first);const wide=innerWidth>820||innerHeight<=520,sx=wide?Math.min(480,innerWidth*(innerWidth>820?1:.48))/innerWidth:0,sy=wide?0:.50,ar=innerWidth*(1-sx)/(innerHeight*(1-sy));if(LV.cam=='over'){const D=Math.max(425/ar,350)/(1-sy)*LV.dist,cy=Math.cos(LV.yaw),sn=Math.sin(LV.yaw),r=D*Math.cos(LV.pitch),tx=16,tz=-6;cam.near=2;cam.position.set(tx+sn*r,D*Math.sin(LV.pitch),tz+cy*r);cam.up.set(0,1,0);cam.lookAt(tx,0,tz);cam.fov=42;cut=LV.cut;LV.cut=false;view='over';if(LV.play&&!LV.held)LV.yaw+=dt*.02;karts[0].scale.setScalar(3.2);scene.fog.density=.00025;for(const s of world.hotLabels){const q=D/330*(wide?1:.6);s.scale.set(15*q,7.5*q,1);}}
  else{karts[0].scale.setScalar(1);place(LV.cam=='chase'?'chase':'cockpit',hk,dt,{});if(!wide)cam.fov*=1.15;scene.fog.density=world.fd;}
  cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=-sx;cam.projectionMatrix.elements[9]=-sy;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  for(const s of world.hotLabels)s.visible=LV.cam=='over';world.hot.children[1].visible=world.hot.children[2].visible=LV.cam=='over';world.follow(hk.x,hk.y,hk.z);draw(hk);ui.line(LV,H);}
{const c=$('gl'),P=new Map();let pd=0;c.addEventListener('pointerdown',e=>{if(G.state!='line')return;LV.held=true;P.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);});c.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size==1){LV.yaw-=dx*.006;LV.pitch=clamp(LV.pitch+dy*.005,.14,1.5);}else{const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)LV.dist=clamp(LV.dist*pd/d,.22,1.4);pd=d;}});for(const k of['pointerup','pointercancel'])c.addEventListener(k,e=>{P.delete(e.pointerId);pd=0;});c.addEventListener('wheel',e=>{if(G.state!='line')return;e.preventDefault();LV.dist=clamp(LV.dist*Math.exp(e.deltaY*.001),.22,1.4);},{passive:false});}
// ---- opening film ----
// studio access for rendering the film; not in the published build
if(typeof __PROD__=='undefined')G.kit=()=>({mir:v=>{if(!v){if(mirror)G._m=mirror;mirror=null;}else mirror=G._m||mirror;},G,THREE,scene,world,cam,set,renderer,post:()=>post,fx,karts:()=>karts,setKarts,snap:()=>{camS.snap=true;},view:(v,c)=>{view=v;cut=!!c;camS.snap=false;},drive:dt=>{const S=G.S;autopilot(S.p,.96,inp);S.update(dt,inp);fx.step(dt);},pose:(m,k,dt,f)=>pose(m,k,dt,f),place,shoot,draw:k=>{world.follow(k.x,k.y,k.z);draw(k);}});
// ---- loop ----
function draw(k){const e=cam.position;if(!isFinite(e.x+e.y+e.z+cam.fov+cam.quaternion.w))return;if(!post){renderer.render(scene,cam);return;}const now=performance.now(),dt=clamp((now-lastDraw)/1000,.006,.1);lastDraw=now;if(k)mePos.set(k.x,k.y+.45,k.z);const n=world.time=='evening',su=world.time=='sunset';
  cam.updateMatrixWorld();if(mirror){if(cut||fN++%mirN==0)mirror.render(scene,cam,k?k.y:0,post);}else world.U.uRk.value=0;post.render(scene,cam,{exposure:world.exposure,dt,adapt:n?.12:view=='over'?0:.5,key:world.key,blur:set.blur?clamp((1/190)/dt,0,.6)*(view=='wall'?.18:1):0,first:view=='cockpit'||view=='nose'||!!FIX[view],visor:set.visor&&view=='cockpit',me:mePos,sunDir:world.dir,sunStrength:n?0:su?.9:.35,bloom:n?.16:su?.075:.045,th:n?1.1:su?2.6:3.4,heat:world.time=='day'?.00013:0,cut,head:view=='cockpit'?hd.v:zero,punch:su?1.13:1.04,contact:n||su?0:1});}
function pose(m,k,dt,first){k.mesh=m;const far=Math.hypot(cam.position.x-k.x,cam.position.z-k.z)*cam.fov>(lo?1700:3000);if(m.userData.far!=far){m.userData.far=far;for(const q of m.userData.small)q.visible=!far;}const T=G.S.T,i=mod(k.prog??0,T.n)|0,al=Math.cos(k.th-T.h[i]);m.userData.update({x:k.x,y:k.y,z:k.z,th:k.th,steer:k.steer,v:k.v,ax:k.ax,ay:k.ay,thr:k.thr,brk:k===G.S.k[0]&&G.state!='line'?G.S.p.brk:k.brk,locked:k===G.S.k[0]&&G.S.p.locked,pitch:Math.atan(T.grade[i]*al),bump:k.bump||0},dt,first,far);m.updateMatrixWorld();}
function step(dt){const S=G.S;
  
  if(G.state=='line'){lineStep(dt);return;}
  if(rep){replayStep(dt);return;}
  if(G.state=='run'&&!paused){readInput(dt);S.update(dt,inp);}
  else if(G.state=='menu'){autopilot(S.p,.95,inp);S.update(dt,inp);}
  else if(G.state=='done'&&!paused){autopilot(S.p,.6,inp);S.p.step(Math.min(dt,.02),inp.steer,inp.thr*.6,inp.brk);S.sync();}
  if(paused){place(camMode,S.k[0],0,{});draw(S.k[0]);return;}
  const me=S.k[0],first=camMode=='cockpit'&&G.state=='run';me.bump=S.p.surf==3?Math.sin(performance.now()*.08)*.008:0;S.k.forEach((k,i)=>pose(karts[i],k,dt,first&&!i));
  const p=S.p;if(G.state=='run'){if(touch&&set.vib&&navigator.vibrate&&(vibT-=dt)<=0){const h=p.hit>1?70:p.locked?22:p.surf==3&&me.v>4?14:sand0(p)&&me.v>4?10:p.slipR>.16&&me.v>5?9:0;if(h){try{navigator.vibrate(h);}catch(e){}vibT=h>50?.3:.075;}}const sand=p.surf==0;fx.skid(me,me.v>3&&sand?.8:me.v>4?clamp((p.slipR-.09)*9+(p.locked?.7:0),0,1):0,sand);fx.wheels(me,p.surf,p.slipR,p.locked,dt);}
  fx.step(dt);
  // ghost: the fastest line at reference pace, or your own best
  const gb=store.best[S.T.id];ghost.visible=false;if(G.state=='run'&&set.ghost&&S.mode!='race'&&me.cur.t0!=null){const t=S.time-me.cur.t0,T=S.T;let s=-1,d=0;if(gb){let a=0,b=gb.dt.length-1;while(b-a>1){const m=(a+b)>>1;gb.dt[m]<=t?a=m:b=m;}const f=(t-gb.dt[a])/((gb.dt[b]-gb.dt[a])||1);if(f<=1.5){s=(a+f)*3;d=gb.dd[a]+(gb.dd[b]-gb.dd[a])*clamp(f,0,1);}}else{let a=0,b=T.n-1;while(b-a>1){const m=(a+b)>>1;T.t[m]<=t?a=m:b=m;}s=a+(t-T.t[a])/((T.t[b]-T.t[a])||1);d=sample(T,T.d,s);}
    if(s>=0&&s<T.n){pos(T,s,d,q0);ghost.visible=Math.hypot(q0.x-me.x,q0.z-me.z)>1.6;ghost.userData.update({x:q0.x,y:q0.y,z:q0.z,th:q0.h,steer:.6*sample(T,T.lk,s),v:sample(T,T.v,s),ax:0,ay:0,pitch:Math.atan(sample(T,T.grade,s))},dt,false);}}
  let f=me;if(G.state=='menu'){menuCam+=dt;f=S.k[(menuCam/14|0)%S.k.length];place((menuCam/14|0)%4==3?'heli':'tv',f,dt,{t:menuCam});}
  else if(G.state=='done')place('tv',me,dt,{});else place(camMode,me,dt,{surf:p.surf,back:key.KeyV||tc.back,look:(key.KeyE?.9:0)-(key.KeyQ?.9:0),down:key.KeyX,pitch:Math.atan(sample(S.T,S.T.grade,p.loc.s))});
  world.follow(f.x,f.y,f.z);draw(f);
  if(G.state=='run'){ui.tick(S,dt,inp);const near=S.k.slice(1).map(k=>({rpm:k.rpm||1800,thr:k.thr||0,dist:Math.hypot(k.x-me.x,k.z-me.z)})).sort((a,b)=>a.dist-b.dist).slice(0,2);snd.update({rpm:me.rpm,thr:p.thr,v:me.v,slip:p.slip,surf:p.surf},near,camMode=='cockpit');mus.open(me.v,S.phase=='run');}}
let vibT=0;const sand0=p=>p.surf==0;function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-last)/1000);last=t;if(document.hidden)return;if(resize.d||touch){resize.d=0;resize();}// a new quality level empties the canvas, so it has to come before the drawing, never after it: that was a black flash
  if(set.quality=='auto'&&!low&&G.state!='line'&&!rep&&G.state!='load')ql.frame(dt,t);
  step(dt);}
let warm=60;
// ---- replay ----
function clips(S){const end=S.rec.length?S.rec.at(-1)[0]:0,ev=[...S.events],o=[];const add=(a,b,txt,k,score)=>o.push({a:clamp(a,0,end),b:clamp(b,0,end),txt,k,score});
  if(S.mode=='race'){add(0,ev.find(e=>e.type=='start')?.t+8||9,'Lights out',0,50);}
  const F=ev.filter(e=>e.type=='fast');const best=S.k[0].laps.length?S.k[0].laps.reduce((a,b)=>a.t<b.t?a:b):null,off=S.clock-S.time;
  if(best){const e=best.at+off,s=e-best.t;add(e-9,e+1.5,`${S.k[0].name}: best lap ${fmt(best.t)}`,0,40);}
  const hit1=ev.filter(e=>e.type=='hit').sort((a,b)=>b.score-a.score)[0];for(const e of ev)if(['pass','lost','spin','off','win'].includes(e.type)||e===hit1)add(e.t-4,e.t+3.2,e.txt,e.k,e.type=='hit'?3:e.score+(e.k==0?4:0));
  if(S.mode=='race'){const f=ev.find(e=>e.type=='finish');if(f)add(f.t-7,f.t+2.4,f.txt,0,45);}
  const keep=o.filter(c=>c.b-c.a>1.5).sort((a,b)=>b.score-a.score).slice(0,9).sort((a,b)=>a.a-b.a),m=[];for(const c of keep){const l=m.at(-1);if(l&&c.a<l.b-.5){if(c.score>l.score){l.txt=c.txt;l.k=c.k;l.score=c.score;}l.b=Math.min(Math.max(l.b,c.b),l.a+15);}else m.push({...c});}
  if(!m.length)m.push({a:Math.max(0,end-20),b:end,txt:'Session replay',k:0});
  const big=ev.filter(e=>['pass','lost','spin','finish'].includes(e.type)&&(e.k==0||e.type=='pass')).sort((a,b)=>b.score+(b.k==0?5:0)-a.score-(a.k==0?5:0)).slice(0,3);
  for(const e of big){const i=m.findIndex(c=>e.t>=c.a&&e.t<=c.b);if(i>=0&&!m[i].slow)m.splice(i+1,0,{a:clamp(e.t-1.5,0,end),b:clamp(e.t+1.1,0,end),txt:'Replay: '+e.txt,k:e.k,slow:.42,score:e.score});}
  return m;}
// ---- the TV director: every clip becomes a list of shots chosen from where the kart is on the track ----
const BANK={corner:['apex','crane','kerb','exit','apex2','rail'],straight:['head','rail','nose','heli','rear','onboard','low'],slow:['apex2','rail','kerb','tyre'],duel:['heli','rail','rear','crane']};
function at(S,k,t){const A=S.rec;let a=0,b=A.length-1;while(b-a>1){const q=(a+b)>>1;A[q][0]<=t?a=q:b=q;}const j=1+k*7,p=A[a],q=A[b],f=clamp((t-p[0])/((q[0]-p[0])||1),0,1);return{prog:p[j+6]+(q[j+6]-p[j+6])*f,v:p[j+5]};}
function near2(S,k,t){const me=at(S,k,t),n=S.T.n;let b=99;S.k.forEach((_,i)=>{if(i!=k){let d=mod(at(S,i,t).prog-me.prog+n/2,n)-n/2;b=Math.min(b,Math.abs(d));}});return b;}
function chased(S,k,t){const me=at(S,k,t).prog,n=S.T.n;return S.k.some((_,i)=>{if(i==k)return false;const d=mod(me-at(S,i,t).prog,n);return d>1.5&&d<16;});}
function direct(S,cl){const T=S.T,n=T.n,use={};const pick=(bank,last,no)=>{const L=BANK[bank].filter(x=>x!=last&&x!=no);L.sort((a,b)=>(use[a]||0)-(use[b]||0)||BANK[bank].indexOf(a)-BANK[bank].indexOf(b));use[L[0]]=(use[L[0]]||0)+1;return L[0];};let last='';
  for(const c of cl){c.shots=[];let t=c.a;while(t<c.b-.05){let len=c.slow?9:3.4,type,s0=at(S,c.k,t).prog,corner=null;
      if(c.txt=='Lights out'&&t<c.a+.1){type='grid';len=Math.max(3,(S.events.find(e=>e.type=='start')?.t||4)-c.a+1.1);}
      else{for(const q of T.corners){const v=Math.max(6,at(S,c.k,t).v),d=mod(q.s-s0,n);if(d>6&&d<v*3.1&&(!corner||d<mod(corner.s-s0,n)))corner=q;}
        const duel=near2(S,c.k,t+1)<5,nb=chased(S,c.k,t+1)?'':'rear';type=c.slow?pick('slow',last):corner?pick('corner',last):duel&&Math.random()<.5?pick('duel',last,nb):pick('straight',last,nb);
        if(corner&&!c.slow){const v=Math.max(6,at(S,c.k,t).v);len=clamp(mod(corner.s-s0,n)/v+1.5,2.2,4.6);}else if(!c.slow)len=2.3+((c.shots.length*7)%5)*.25;}
      const e=Math.min(c.b,t+len);if(c.b-e<1.1&&!c.slow){c.shots.push({a:t,b:c.b,type,corner,s:s0});t=c.b;}else{c.shots.push({a:t,b:e,type,corner,s:s0,se:at(S,c.k,e).prog});t=e;}last=type;}}
  return cl;}
const mt={nose:[[1.5,.62,.12],[-.3,.62,0],58],rear:[[-.80,1.02,.0],[-6,.25,0],70],low:[[-.55,.24,1.02],[2.6,.22,.40],66]};
function shoot(R,q,k,dt){const T=G.S.T,snap=camS.snap,ty=q.type,sd=q.corner?(q.corner.dir=='R'?1:-1):(q.s|0)%2?1:-1,u=clamp((R.t-q.a)/Math.max(.1,q.b-q.a),0,1);camS.snap=false;cut=snap;view='tv';cam.near=.12;cam.up.set(0,1,0);
  if(mt[ty]){const[p,l,f]=mt[ty],M=k.mesh.userData.B.matrixWorld;cam.near=.04;view=ty=='low'?'tyre':'nose';hd.b+=(shk(k,{surf:1})-hd.b)*Math.min(1,dt*40);cam.position.set(p[0],p[1]+hd.b,p[2]).applyMatrix4(M);look.set(...l).applyMatrix4(M);cam.lookAt(look);cam.fov=cam.aspect<1?f*1.2:f;cam.updateProjectionMatrix();return;}
  if(ty=='onboard'||ty=='tyre'||ty=='heli'){camS.snap=snap;place(ty,k,dt,{t:R.ct*1.6});return;}
  if(ty=='rail'){const o=(sd>0?1:-1)*4.6,c=Math.cos(k.th),s=Math.sin(k.th),f=3.4-u*5.4,x=k.x+c*f-s*o,z=k.z+s*f+c*o;tmp.set(x,Math.max(k.y,world.height(x,z))+.62+u*.4,z);if(snap)cam.position.copy(tmp);else cam.position.lerp(tmp,Math.min(1,dt*9));look.set(k.x,k.y+.42,k.z);cam.lookAt(look);cam.fov=cam.aspect<1?58:44;cam.updateProjectionMatrix();return;}
  // cameras standing at the trackside
  let s,d,h,lens=3.2,mn=10,mx=58;const C=q.corner?.s??q.s+34,W=T.w[mod(C|0,T.n)|0];
  if(ty=='apex'){s=C+4;d=sd*(W+1.25);h=.42;lens=3.4;}else if(ty=='apex2'){s=(q.corner?C:q.s+10)+9;d=-sd*(W+1.4);h=.9;lens=2.8;}else if(ty=='kerb'){s=(q.corner?C:q.s+14)+15;d=-sd*(W+.85);h=.2;lens=5.2;mx=72;}else if(ty=='exit'){s=C+27;d=-sd*(W+1.6);h=1.25;lens=2.5;}else if(ty=='crane'){s=C+7;d=sd*(W+3.4);h=1.1+7.2*(1-u)*(1-u);lens=5.4;}else if(ty=='head'){s=q.s+(at(G.S,R.k,q.b).v||15)*(q.b-q.a)+22;d=-sd*(W+.9);h=.75;lens=2.3;mn=6;}else{s=-3+u*-16;d=-W-1.2;h=1.5+u*1.8;lens=7;}
  const o=pos(T,s,d,q0);tmp.set(o.x,Math.max(o.y-.02,T.y[mod(s|0,T.n)|0]<-.1?o.y:world.height(o.x,o.z)>o.y+1.5?o.y:world.height(o.x,o.z))+h,o.z);cam.position.copy(tmp);
  if(ty=='grid')look.set(...(e=>[e.x,e.y+.5,e.z])(pos(T,s+11,.2,{})));else look.set(k.x+Math.cos(k.th)*.5,k.y+.38,k.z+Math.sin(k.th)*.5);if(!camS.look2||snap)camS.look2=look.clone();else camS.look2.lerp(look,Math.min(1,dt*14));cam.lookAt(camS.look2);
  const ds=tmp.distanceTo(look);const fz=2*Math.atan((cam.aspect<1?1.7:1)*lens/2/Math.max(1.5,ds))*57.3;cam.fov=clamp(ty=='grid'?52:fz,mn,mx);cam.updateProjectionMatrix();}
G.replay=(full,cam0)=>{const S=G.lastS;if(!S||S.rec.length<10)return;const end=S.rec.at(-1)[0];rep={S,cl:full?[{a:0,b:end,txt:'Full replay',k:0}]:direct(S,clips(S)),i:0,t:0,cam:cam0||'auto',sp:1,play:true,k:0,ct:0,full};rep.t=rep.cl[0].a;rep.k=rep.cl[0].k;rep.o=S.k.map(()=>({ax:0,ay:0}));if(full&&rep.cam=='auto')direct(S,rep.cl);G.S=S;snd.start();camS.snap=true;aids();fx.clear();G.state='replay';ui.replay(true,rep);};
G.endReplay=()=>{rep=null;G.state='done';snd.update(null);ui.replay(false);ui.ask(G.last,G.lastS,true);};
G.rep=()=>rep;
function replayStep(dt){const R=rep,S=R.S,A=S.rec,end=A.at(-1)[0];if(R.play){R.t+=dt*R.sp*(R.cl[R.i].slow||1);R.ct+=dt;const c=R.cl[R.i];if(R.t>=c.b){if(R.i<R.cl.length-1){R.i++;R.t=R.cl[R.i].a;R.k=R.cl[R.i].k;R.ct=0;camS.snap=true;ui.clip(R);}else{R.play=false;R.t=c.b;if(!R.over){R.over=1;G.endReplay();return;}ui.clip(R);}}}
  let a=0,b=A.length-1;while(b-a>1){const m=(a+b)>>1;A[m][0]<=R.t?a=m:b=m;}const p=A[a],q=A[b],f=clamp((R.t-p[0])/((q[0]-p[0])||1),0,1);
  S.k.forEach((k,i)=>{const o=R.o[i],j=1+i*7,g=x=>p[j+x]+(q[j+x]-p[j+x])*f;o.x=g(0);o.y=g(1);o.z=g(2);const pv=o.v||0;o.th=p[j+3]+wrapA(q[j+3]-p[j+3])*f;o.steer=g(4);o.v=g(5);o.prog=g(6);if(Math.hypot(q[j]-p[j],q[j+2]-p[j+2])>4){o.x=p[j];o.z=p[j+2];o.th=p[j+3];}o.ay=wrapA(q[j+3]-p[j+3])/.05*o.v;});
  const c0=R.cl[R.i];if(R.cam=='auto'&&!c0.shots)direct(S,[c0]);let q0s=null;if(R.cam=='auto'){q0s=c0.shots.find(z=>R.t>=z.a&&R.t<z.b)||c0.shots.at(-1);}const md=q0s?q0s.type:R.cam,key=q0s?R.i+':'+q0s.a:md;if(key!=R.md){R.md=key;camS.snap=true;}
  const rs=R.play?R.sp*(c0.slow||1):0;R.o.forEach((o,i)=>pose(karts[i],o,dt*rs,md=='cockpit'&&i==R.k));fx.step(dt);const k=R.o[R.k];k.rpm=rpmOf(k.v,.8);if(q0s)shoot(R,q0s,k,dt*Math.max(.3,rs)+.0001);else place(md,k,dt*(R.play?Math.max(.3,R.sp):0)+.0001,{t:R.ct});
  if(world.hot)world.hot.visible=false;world.follow(k.x,k.y,k.z);draw(k);ui.repTick(R,k);
  if(R.play&&R.sp==1)snd.update({rpm:rpmOf(k.v,.8),thr:.7,v:k.v,slip:0,surf:1},[],false);else snd.update(null);}
G.debug={post:()=>post,r:()=>renderer,get cam(){return cam;},get scene(){return scene;},get world(){return world;},step,setCam:m=>{camMode=m;camS.snap=true;},get renderer(){return renderer;},draw,get karts(){return karts;},set manual(v){G.manual=v;},inp};
if(typeof __PROD__=='undefined')window.TR=G;if(/[#&]manual/.test(location.hash)||window.__manual)G.manual=true;
boot().catch(e=>{console.error(e);const l=$('loadt');if(l)l.textContent='Something went wrong while loading. Reload the page to try again.';window.FILM?.done.then(()=>window.FILM.shown());});
