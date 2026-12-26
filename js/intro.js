// Opening film, cut to the title music (snd/theme.mp3, 128 bpm). Everything on screen is the live circuit: words are painted on the
// tarmac or stand behind the karts, and the last act runs the measured 1:12.722 lap past in twelve beats.
import * as THREE from 'three';import {pos,mod,getHot,fmt} from './track.js';
const B=60/128,$=i=>document.getElementById(i),cl=(x,a,b)=>x<a?a:x>b?b:x,ease=x=>1-Math.pow(1-cl(x,0,1),4),W='#fff',RD='#ff2f2a',YL='#ffc21a',GN='#22d46a';
// beat, kind, options
const SH=[[0,'dark'],[3.5,'mac',{s:1146,p:[1.5,.74,.62],q:[1.02,.80,.30],l:[-.15,.83,0],f:27}],[5.75,'mac',{s:1168,p:[.92,1.0,.42],q:[.74,.94,.16],l:[.10,.60,.0],f:40}],
 [8,'paint',{s:84,side:1,w:['1,203','METRES']}],[10.5,'nose',{s:40}],
 [12,'paint',{s:554,side:-1,w:['17','CORNERS']}],[14.5,'apex',{c:8}],
 [16,'paint',{s:303,side:1,w:['ONE','BRIDGE'],h:6.4,o:7}],[18.5,'cockpit',{s:612}],
 [20,'paint',{s:940,side:1,w:['NO','SPRINGS']}],[22.5,'kerb',{c:3}],
 [24,'wall',{s:148,w:['BRAKE'],c:RD}],[26,'wall',{s:470,w:['TURN'],c:YL}],[28,'wall',{s:556,w:['THROTTLE'],c:GN}],[30,'wall',{s:925,w:['AGAIN'],c:W}],
 [32,'grid',{s:1192}],[35.5,'black'],
 [36,'launch',{s:4}],[37.5,'rail'],[39,'crane'],[40,'heli2'],[41.5,'onboard'],[43,'apex'],[44,'cockpit'],[45.5,'kerb'],[46.5,'rail'],[48,'hero',{s:1160}]];
const SAY=[[.6,3.4,'Everyone gets the same kart.'],[4,7.7,'The clock finds the difference.'],[32.2,35.4,'One lap.']];
export function makeIntro(X){const{G,scene,world,cam,set,snd,ui}=X;let I=null;const H=getHot(),T=H.T,el=$('intro'),aud=new Audio();aud.preload='auto';aud.src='snd/theme.mp3';
  // ---- words that live in the scene ----
  const word=(w,c,worn)=>{const cv=document.createElement('canvas'),x=cv.getContext('2d'),F='italic 800 300px Kanit, sans-serif',lh=worn?268:246;x.font=F;const m=w.map(q=>x.measureText(q).width),wd=Math.ceil(Math.max(...m)+70);cv.width=wd;cv.height=lh*w.length+50;x.font=F;x.fillStyle=c;x.textBaseline='alphabetic';w.forEach((q,i)=>{const k=worn?(wd-70)/m[i]:1;x.save();x.translate(28,lh*(i+1)-8);x.scale(worn?Math.min(k,2.1):1,1);x.fillText(q,0,0);x.restore();});
    if(worn){x.globalCompositeOperation='destination-out';for(let i=0;i<5200;i++){const r=Math.random();x.globalAlpha=.10+.5*r*r;x.fillRect(Math.random()*wd,Math.random()*cv.height,1+r*9,1+Math.random()*3);}}
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.userData={ar:wd/cv.height};return t;};
  const paint=o=>{const t=word(o.w,'#fff',1),hw=2.95,L=Math.min(o.L||11,hw*2*1.75*Math.max(.8,Math.min(1.25,cam.aspect))),nx=30,ny=8,g=new THREE.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,uv=g.attributes.uv,q={};
    for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);pos(T,o.s+(u-.5)*L*o.side,-o.side*(v-.5)*hw*2,q);p.setXYZ(i,q.x,q.y+.016,q.z);}g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);
    const m=new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.62,metalness:0,side:2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});const e=new THREE.Mesh(g,m);e.receiveShadow=true;e.frustumCulled=false;e.userData.noBake=1;e.L=L;return e;};
  const wall=(w,c)=>{const t=word(w,c),m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:2,fog:false,alphaTest:.02});m.color.setScalar(world.time=='evening'?.45:world.time=='day'?2.6:1.9);const e=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);e.frustumCulled=false;e.userData.noBake=1;e.ar=t.userData.ar;return e;};
  const drop=()=>{for(const m of I.obj){scene.remove(m);m.geometry.dispose();m.material.map.dispose();m.material.dispose();}I.obj=[];};
  const add=m=>{scene.add(m);I.obj.push(m);return m;};
  // ---- where a lap time falls on the circuit ----
  const sAt=f=>{const t=f*H.time;let a=0,b=H.n-1;while(b-a>1){const m=(a+b)>>1;H.t[m]<=t?a=m:b=m;}return a;};
  const near=s=>T.corners.reduce((a,c)=>Math.abs(mod(c.s-s+T.n/2,T.n)-T.n/2)<Math.abs(mod(a.s-s+T.n/2,T.n)-T.n/2)?c:a);
  const pack=(s,gap=4.4,vk=1,still)=>{const S=G.S,n=T.n;S.k.forEach((k,j)=>{const q=mod(s-j*gap,n),i=q|0,v=still?0:T.v[i]*.96*vk,d=still?(j%2?1.35:-1.35):k.me?T.d[i]:cl(T.d[i]*.6+(j%2?1.35:-1.1),-T.w[i]+.8,T.w[i]-.8);if(k.me){S.p.reset(q,d,v);k.prog=q;}else{k.place(q,d,v);k.prog=k.s;}});S.sync();};
  // ---- the circuit as one line, green yellow red, that the film keeps drawing ----
  {let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,s='',seg='';for(let i=0;i<=H.n;i+=2){const j=i%H.n;x0=Math.min(x0,H.x[j]);x1=Math.max(x1,H.x[j]);z0=Math.min(z0,H.z[j]);z1=Math.max(z1,H.z[j]);s+=(s?'L':'M')+H.x[j].toFixed(1)+' '+H.z[j].toFixed(1);}
    for(let i=0;i<H.n;){const c=H.zone[i];let p=`M${H.x[i].toFixed(1)} ${H.z[i].toFixed(1)}`,j=i;while(j<H.n&&H.zone[j]==c){j++;p+=`L${H.x[j%H.n].toFixed(1)} ${H.z[j%H.n].toFixed(1)}`;}seg+=`<path d="${p}" stroke="${[GN,YL,RD][c]}"/>`;i=j;}
    $('itr').innerHTML=`<svg viewBox="${x0-8} ${z0-8} ${x1-x0+16} ${z1-z0+16}" aria-hidden="true"><mask id="imk" maskUnits="userSpaceOnUse" x="${x0-20}" y="${z0-20}" width="${x1-x0+40}" height="${z1-z0+40}"><path id="imp" d="${s}Z" pathLength="1" fill="none" stroke="#fff" stroke-width="12" stroke-dasharray="0 2"/></mask><path class="bs" d="${s}Z"/><g mask="url(#imk)">${seg}</g><circle id="idt" r="4.4"/></svg>`;}
  const trace=f=>{f=cl(f,0,1);const i=Math.min(H.n-1,f*H.n|0);$('imp').setAttribute('stroke-dasharray',f+' 2');$('idt').setAttribute('cx',H.x[i]);$('idt').setAttribute('cy',H.z[i]);};
  const txt=(id,s)=>{const e=$(id);if(e.dataset.s===s)return;e.dataset.s=s;e.innerHTML=s?`<span>${s}</span>`:'';};
  const local=(k,a)=>new THREE.Vector3(...a).applyMatrix4(k.mesh.userData.B.matrixWorld);
  const aim=(p,l,f,nr=.08)=>{cam.near=nr;cam.up.set(0,1,0);cam.position.copy(p);cam.lookAt(l);cam.fov=f;cam.updateProjectionMatrix();};
  const tall=()=>cam.aspect<1;
  function enter(i){const h=SH[i],b=h[0],e=(SH[i+1]||[1e6])[0],k=h[1],o={...h[2]};I.i=i;drop();const lap=b>=36&&b<48;if(lap&&o.s==null)o.s=sAt((b-36+.15)/12);let q=null;
    if(k=='apex'||k=='crane'||k=='kerb'){q=o.c?T.corners.find(z=>z.t==o.c):near(o.s+10);o.s=q.s-(k=='apex'?13:k=='kerb'?6:15);}
    if(k=='paint'){o.m=add(paint(o));pack(o.s-9.5,4.6);}else if(k=='wall'){o.m=add(wall(o.w,o.c));pack(o.s,5.2);}else if(k=='grid')pack(o.s,3.4,1,1);else if(k=='launch')pack(o.s+1,3.6,.95);else if(k=='hero'){o.a=add(wall(['KARTDROME'],W));o.b=add(wall(['TRAINER'],W));pack(o.s,5.4);}else if(o.s!=null)pack(o.s,k=='mac'?9:4.4);
    I.o=o;I.k=k;I.at=b*B;I.end=e*B;I.first=1;I.sh={type:k,corner:q,s:o.s||0,a:0,b:Math.min((e-b)*B,6)};X.snap();el.dataset.k=k;el.classList.toggle('lap',lap);el.classList.toggle('fin',k=='hero');el.classList.toggle('blk',k=='black');el.classList.toggle('ink',k=='dark');}
  function frame(dt){const S=G.S;if(aud&&!aud.paused&&I.mus){I.t+=dt;const a=aud.currentTime;if(Math.abs(a-I.t)>.07)I.t=a;}else I.t+=dt;const bt=I.t/B;let i=I.i<0?0:I.i;while(SH[i+1]&&SH[i+1][0]<=bt+.02)i++;if(i!=I.i)enter(i);
    const u=I.t-I.at,o=I.o,k=I.k,f=cl(u/(I.end-I.at),0,1),ph=tall();
    // ---- captions, lamps, clock, circuit line ----
    const s=SAY.find(q=>bt>=q[0]&&bt<q[1]);txt('icap',s?s[2]:'');const n=bt>=32&&bt<35.5?Math.min(5,1+((bt-32)/.75|0)):0;if(n!=I.n){I.n=n;el.dataset.n=n;}
    if(bt<8)trace(bt/7.6);else if(bt>=36){const l=cl((bt-36)/12,0,1);trace(l);$('iclk').textContent=fmt(l*H.time);if(l<1)$('ikm').textContent=Math.round(H.v[sAt(l)]*3.6)+' km/h';}
    if(k=='dark'||k=='black'){X.idle();return;}
    // ---- karts ----
    const slow=k=='paint'?.86:k=='mac'?.35:k=='apex'||k=='kerb'?.8:1;if(k!='grid'){X.drive(dt*slow);}const me=S.k[0];X.pose(dt*slow,k=='cockpit');
    // ---- cameras ----
    if(k=='paint'){const c=pos(T,o.s,o.side*(T.w[o.s]+(o.o||2.4)),{}),m=pos(T,o.s+(f-.5)*1.2*o.side,o.side*.5,{}),h=o.h||4.7,p=new THREE.Vector3(c.x,m.y+h-f*.5,c.z),D=Math.hypot(c.x-m.x,h,c.z-m.z),wd=2*Math.atan(o.m.L*(ph?.70:.62)/D);aim(p,new THREE.Vector3(m.x,m.y+.25,m.z),cl(2*Math.atan(Math.tan(wd/2)/cam.aspect)*57.3,24,ph?96:62));X.view('tv',I.first);}
    else if(k=='mac'){const g=f*f*(3-2*f),p=local(me,o.p.map((v,i)=>v+(o.q[i]-v)*g)),l=local(me,o.l);aim(p,l,o.f*(ph?1.5:1),.03);X.view('nose',I.first);}
    else if(k=='wall'){const sd=me.x!=null&&S.p.loc?.d>0?-1:1,c=Math.cos(me.th),z=Math.sin(me.th),D=ph?5.6:4.7,fw=1.1-f*1.5,px=me.x+c*fw-z*D*sd,pz=me.z+z*fw+c*D*sd,F=ph?66:44;aim(new THREE.Vector3(px,Math.max(me.y,world.height(px,pz))+.62,pz),new THREE.Vector3(me.x+c*.1,me.y+(ph?.95:.78),me.z+z*.1),F);
      const R=D+1.25,vh=2*R*Math.tan(F/114.6),vw=vh*cam.aspect,ww=Math.min(vw*(ph?.92:.86),vh*.60*o.m.ar),wh=ww/o.m.ar,sl=(1-ease(u/.3))*vw*1.1*(I.i%2?1:-1)-sd*(f-.5)*.5;o.m.scale.set(ww,wh,1);o.m.position.set(me.x+z*1.25*sd+c*sl,me.y+(ph?1.75:.98),me.z-c*1.25*sd+z*sl);o.m.rotation.set(0,Math.atan2(-z*sd,c*sd),0);X.view('wall',I.first);}
    else if(k=='grid'){const c=Math.cos(me.th),z=Math.sin(me.th),D=(ph?6.2:5.2)-f*1.5,p=new THREE.Vector3(me.x+c*D+z*.9,me.y+.34+f*.1,me.z+z*D-c*.9);aim(p,new THREE.Vector3(me.x-c*2-z*1.0,me.y+.62,me.z-z*2+c*1.0),ph?58:36);X.view('tv',I.first);}
    else if(k=='launch'){const c=pos(T,o.s+7,T.w[0]-.4,{}),p=new THREE.Vector3(c.x,c.y+.30,c.z);aim(p,new THREE.Vector3(me.x,me.y+.42,me.z),ph?66:44);X.view('tv',I.first);}
    else if(k=='heli2'){const c=pos(T,o.s+14,3,{});aim(new THREE.Vector3(c.x,c.y+15-f*2,c.z),new THREE.Vector3(me.x,me.y,me.z),ph?62:44);X.view('tv',I.first);}
    else if(k=='hero'){const a=me.th+.50+.26*Math.sin(u*.2),D=(ph?5.9:4.7)-ease(u/1.4)*.7,p=new THREE.Vector3(me.x+Math.cos(a)*D,me.y+.66+.08*Math.sin(u*.4),me.z+Math.sin(a)*D),F=ph?62:42;aim(p,new THREE.Vector3(me.x-Math.cos(me.th)*.35,me.y+(ph?.55:.86),me.z-Math.sin(me.th)*.35),F);cam.updateMatrixWorld();
      const R=D+2.1,vh=2*R*Math.tan(F/114.6),vw=vh*cam.aspect,ww=Math.min(vw*.92,vh*.42*o.a.ar),L=-ww/2,q=ease((u-.02)/.34),r=ease((u-.14)/.34),y=ph?vh*.17:vh*.20,wb=ww/o.a.ar*o.b.ar;for(const[m,w,e,dy,sg]of[[o.a,ww,q,0,-1],[o.b,wb,r,-ww/o.a.ar*.80,1]]){m.scale.set(w,w/m.ar,1);m.position.set(L+w/2+sg*(1-e)*vw*1.4,y+dy,-R).applyMatrix4(cam.matrixWorld);m.quaternion.copy(cam.quaternion);}X.view('wall',I.first);}
    else if(k=='cockpit'){X.place('cockpit',me,dt);if(ph)cam.updateProjectionMatrix();}
    else X.shoot({t:u,ct:u,k:0},I.sh,me,dt);
    I.first=0;X.draw(me);}
  function start(){el.classList.add('play');document.body.className='intro';G.state='intro';world.setLayout('intl');I={t:0,i:-1,n:0,obj:[],mus:false};if(matchMedia('(prefers-reduced-motion:reduce)').matches){I.t=48*B;}else if(set.sound!==false&&I_ok){I.mus=true;try{aud.currentTime=0;}catch(e){}aud.volume=.9;aud.play().catch(()=>{I.mus=false;});}
    el.onclick=e=>{if(e.target.closest('#iskip')||I&&I.k=='hero')leave();};addEventListener('keydown',key);}
  let I_ok=true;const key=e=>{if(!I)return;if(e.code=='Escape'||I.k=='hero'&&['Enter','Space'].includes(e.code)){e.preventDefault();leave();}};
  function leave(){if(!I||I.out)return;I.out=1;removeEventListener('keydown',key);const v0=aud.volume,t0=performance.now(),fd=setInterval(()=>{const f=1-(performance.now()-t0)/700;if(f<=0){clearInterval(fd);aud.pause();aud.removeAttribute('src');aud.load();}else try{aud.volume=v0*f;}catch(e){}},40);el.classList.add('bye');setTimeout(()=>{drop();I=null;el.remove();if(G.state=='intro'){X.done();}},560);}
  // Browsers only allow sound after a tap, so ask for one tap when sound is blocked.
  async function open(){const L=$('load');if(matchMedia('(prefers-reduced-motion:reduce)').matches){L.remove();start();return;}let ok=false;try{aud.volume=0;await Promise.race([aud.play().then(()=>ok=true),new Promise(r=>setTimeout(r,900))]);aud.pause();}catch(e){}
    const go=()=>{L.classList.add('gone');setTimeout(()=>L.remove(),500);start();};if(ok||set.sound===false){go();return;}
    G.state='gate';L.classList.add('ready');$('loadt').textContent='Turn your sound up.';$('lgo').onclick=go;$('lsk').onclick=()=>{L.classList.add('gone');setTimeout(()=>L.remove(),500);el.remove();X.done();};$('lgo').focus({preventScroll:true});}
  return{open,start,frame,leave,seek:t=>{I.t=t;},get I(){return I;}};}
