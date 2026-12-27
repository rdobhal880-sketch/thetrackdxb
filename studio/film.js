// The opening film. render(t) draws the frame at t seconds; everything is a function of time so any frame can be drawn on its own.
import * as THREE from 'three';import {pos,mod,sample,getHot,wrapA} from '../js/track.js';import * as P from './people.js';import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';import {MirrorVisor} from './mirror_visor.js';
const V3=THREE.Vector3,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);},mix=(a,b,k)=>a+(b-a)*k,E3=x=>1-Math.pow(1-cl(x),3);
const nz=(t,s)=>Math.sin(t*1.7+s*5.1)*.5+Math.sin(t*3.1+s*2.3)*.3+Math.sin(t*5.3+s*7.7)*.2;
let h1=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
export async function studio(X,opt={pod:1}){const{scene,world,cam}=X,T=X.G.S.T,H=getHot(),n=T.n,q0={};X.set.blur=true;
  const S=X.G.S;X.setKarts(S.k.map((k,i)=>({...k,number:[7,19,3,24,14][i],helmet:[0,3,2,5,6][i]})));world.setLayout('intl');for(const k in world.lineMesh)world.lineMesh[k].visible=false;for(const k in world.cones)world.cones[k].visible=false;
  scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow){o.shadow.mapSize.set(4096,4096);o.shadow.map?.dispose();o.shadow.map=null;}});
  const K=X.karts(),ph=()=>cam.aspect<1;
  // ---- cast ----
  const hA=P.makeHelmet('a','7',{color:0x11151c,op:.17,strip:'#c4161c',text:'#fff'}),hB=P.makeHelmet('b','19',{color:0x33260a,op:.21,strip:'#e8b11a',text:'#111'});
  const mvB=new MirrorVisor(X.renderer,scene,1024),mvS=new MirrorVisor(X.renderer,scene,160);mvB.fit(hA,'hero');mvB.fit(hB,'rival');
  const heads=[hA,hB].map((h,i)=>{const g=new THREE.Group();g.add(h);const U=K[i].userData;U.H.children.slice().forEach(q=>U.H.remove(q));U.H.add(g);h.traverse(q=>{if(Math.abs(q.position.x-.1745)<1e-6)q.visible=false;});return g;});
  const M4=new THREE.Matrix4(),v1=new V3(),v2=new V3();
  // ---- start lights, chequered flag, words ----
  const LG=new THREE.Group();scene.add(LG);const lamps=[];{const o=pos(T,20.6,0,{});LG.position.set(o.x,o.y+4.02,o.z);LG.rotation.y=-Math.PI/2-o.h;const m=new THREE.MeshPhysicalMaterial({color:0x0d0d0f,roughness:.42,clearcoat:.4});const b=new THREE.Mesh(new THREE.BoxGeometry(2.5,.62,.16),m);LG.add(b);const top=new THREE.Mesh(new THREE.BoxGeometry(9.6,.12,.12),new THREE.MeshStandardMaterial({color:0x9a9c9f,metalness:.9,roughness:.4}));for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.5,16),top.material);c.position.set(s*.9,.45,0);LG.add(c);}
    for(let i=0;i<5;i++){const x=(i-2)*.47;const hood=new THREE.Mesh(new THREE.CylinderGeometry(.185,.185,.14,48,1,true),new THREE.MeshStandardMaterial({color:0x09090a,roughness:.6,side:2}));hood.rotation.x=Math.PI/2;hood.position.set(x,0,.14);LG.add(hood);const l=new THREE.Mesh(new THREE.SphereGeometry(.165,40,20,0,6.284,0,1.571),new THREE.MeshStandardMaterial({color:0x2a0605,roughness:.25,emissive:0xff1a08,emissiveIntensity:0}));l.scale.set(1,.42,1);l.rotation.x=Math.PI/2;l.position.set(x,0,.082);LG.add(l);lamps.push(l);}}
  const FL=(()=>{const c=document.createElement('canvas');c.width=640;c.height=448;const x=c.getContext('2d');for(let i=0;i<10;i++)for(let j=0;j<7;j++){x.fillStyle=(i+j)%2?'#101012':'#f1efe9';x.fillRect(i*64,j*64,64,64);}const e=new THREE.CanvasTexture(c);e.colorSpace=THREE.SRGBColorSpace;const g=new THREE.PlaneGeometry(1.05,.74,48,32),m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({map:e,side:2,roughness:.8,sheen:.4}));m.userData.p=g.attributes.position.array.slice();m.castShadow=true;const G=new THREE.Group();G.add(m);const st=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1.3,12),new THREE.MeshStandardMaterial({color:0x8a6a44,roughness:.7}));st.position.set(-.53,-.26,0);G.add(st);scene.add(G);G.userData.wave=t=>{const p=g.attributes.position.array,o=m.userData.p;for(let i=0;i<p.length;i+=3){const u=(o[i]+.525)/1.05;p[i+2]=Math.sin(u*7-t*13)*.11*u+Math.sin(u*3.1+o[i+1]*4-t*8)*.07*u;p[i+1]=o[i+1]+Math.sin(u*5-t*11)*.035*u;}g.attributes.position.needsUpdate=true;g.computeVertexNormals();};return G;})();
  const word=(w,c,worn)=>{const cv=document.createElement('canvas'),x=cv.getContext('2d'),F='italic 800 300px Kanit, sans-serif',lh=worn?268:246;x.font=F;const m=w.map(q=>x.measureText(q).width),wd=Math.ceil(Math.max(...m)+70);cv.width=wd;cv.height=lh*w.length+50;x.font=F;x.fillStyle=c;w.forEach((q,i)=>{const k=worn?(wd-70)/m[i]:1;x.save();x.translate(28,lh*(i+1)-8);x.scale(worn?Math.min(k,2.1):1,1);x.fillText(q,0,0);x.restore();});if(worn){x.globalCompositeOperation='destination-out';for(let i=0;i<5200;i++){const r=h1(i);x.globalAlpha=.10+.5*r*r;x.fillRect(h1(i+.1)*wd,h1(i+.2)*cv.height,1+r*9,1+h1(i+.5)*3);}}const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;t.userData={ar:wd/cv.height};return t;};
  const paint=(s,side,w)=>{const t=word(w,'#fff',1),hw=2.95,L=11,nx=30,ny=8,g=new THREE.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,uv=g.attributes.uv,q={};for(let i=0;i<p.count;i++){pos(T,s+(uv.getX(i)-.5)*L*side,-side*(uv.getY(i)-.5)*hw*2,q);p.setXYZ(i,q.x,q.y+.016,q.z);}const nn=g.attributes.normal;for(let i=0;i<nn.count;i++)nn.setXYZ(i,0,1,0);const e=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.62,side:2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));e.receiveShadow=true;e.frustumCulled=false;e.visible=false;scene.add(e);return e;};
  const wall=w=>{const t=word(w,'#fff'),m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:2,fog:false,alphaTest:.02});m.color.setScalar(1.9);const e=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);e.frustumCulled=false;e.visible=false;e.ar=t.userData.ar;scene.add(e);return e;};
  const W1=paint(84,1,['13','HORSEPOWER']),W2=paint(554,-1,['17','CORNERS']),W3=paint(940,1,['NO','SPRINGS']),TA=wall(['KARTDROME']),TB=wall(['TRAINER']);
  {const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');for(let i=0;i<24;i++)for(let j=0;j<3;j++){x.fillStyle=(i+j)%2?'#17171a':'#e9e7e1';x.fillRect(i*42.7,j*42.7,43,43);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const g=new THREE.PlaneGeometry(8,.95),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.6,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16}));const o=pos(T,0,0,{});m.position.set(o.x,o.y+.014,o.z);m.rotation.set(-Math.PI/2,0,Math.PI/2-o.h,'YXZ');m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,Math.PI/2-o.h,0);m.receiveShadow=true;scene.add(m);}
  const key=new THREE.PointLight(0xfff0e0,0,4,1.6),rim=new THREE.PointLight(0x9fc4ff,0,4,1.6),redL=new THREE.PointLight(0xff2010,0,14,1.4);scene.add(key,rim,redL);
  scene.traverse(o=>{if(o.isMesh)o.userData.noBake=o.userData.noBake??1;});
  // ---- lens: depth of field, flare, colour ----
  const post=X.post(),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),LU={t:{value:rt.texture},dp:{value:post.m.depthTexture},nf:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()},fo:{value:5},ap:{value:0},sun:{value:new THREE.Vector3()},asp:{value:1},T:{value:0},fade:{value:1},tint:{value:new V3(1,1,1)},sat:{value:1},sc:{value:1},swp:{value:-9}};
  const LM=new THREE.ShaderMaterial({uniforms:LU,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D t;uniform highp sampler2D dp;uniform vec2 nf,px;uniform float fo,ap,asp,T,fade,sat;uniform vec3 sun,tint;uniform float swp;
float ds(vec2 q){float z=texture2D(dp,q).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}uniform float sc;float coc(float d){return clamp(ap*(d-fo)/d,-26.,26.)*sc;}
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}vec3 li(vec3 c){return c*c;}
void main(){vec3 c=li(texture2D(t,u).rgb);float d=ds(u),r0=coc(d);if(ap>0.){vec3 s=c;float w=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.7;float mr=min(26.,max(abs(ap)*1.35,6.))*sc;for(int i=0;i<72;i++){float a=float(i)*2.39996+j,r=sqrt((float(i)+.5)/72.)*mr;vec2 q=u+vec2(cos(a),sin(a))*r*px;float dq=ds(q),rq=coc(dq);float k=dq<d-.02?abs(rq):min(abs(rq),abs(r0)+.5);float g=smoothstep(r-1.2,r+1.2,k);if(g>0.){vec3 e=li(texture2D(t,q).rgb);g*=1.+2.2*smoothstep(.7,1.,max(e.r,e.g));s+=e*g;w+=g;}}c=s/w;}
 // sun: warm veil, a thin horizontal streak, two faint ghosts
 float v=0.;for(int i=0;i<9;i++){vec2 q=sun.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.006;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)v+=step(.9999,texture2D(dp,q).r)/9.;}if(sun.x<0.||sun.x>1.||sun.y<0.||sun.y>1.)v=.25*exp(-2.5*length(max(abs(sun.xy-.5)-.5,0.)*4.));v*=sun.z;
 if(v>0.){vec2 e=(u-sun.xy)*vec2(asp,1.);float l=length(e);c+=v*(vec3(1.,.62,.30)*.34*exp(-l*2.6)+vec3(1.,.8,.55)*.5*exp(-l*l*90.)+vec3(.45,.62,1.)*.20*exp(-abs(e.y)*150.)*exp(-abs(e.x)*1.5));for(int i=0;i<3;i++){vec2 g=(u-.5)*vec2(asp,1.)+(sun.xy-.5)*vec2(asp,1.)*(.45+.55*float(i));float q=length(g);c+=v*.022*vec3(1.-.3*float(i),.6,.35+.25*float(i))*smoothstep(.075+.03*float(i),.068+.03*float(i),q);}}
 vec3 sk=vec3(0.);for(int i=1;i<=12;i++){float o=float(i*i)*1.1+float(i)*4.;sk+=(max(li(texture2D(t,u+vec2(o*px.x,0.)).rgb)-.80,0.)+max(li(texture2D(t,u-vec2(o*px.x,0.)).rgb)-.80,0.))/(1.+float(i)*.55);}c+=sk*vec3(.05,.08,.15)*.55;
 c=sqrt(max(c,0.));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.42);c+=vec3(-.012,.004,.022)*(1.-smoothstep(0.,.45,l))+vec3(.026,.008,-.022)*smoothstep(.45,1.,l);c*=tint;
 vec2 k=(u-.5)*2.;c*=1.-.20*dot(k*vec2(.75,.6),k*vec2(.75,.6));c+=(h(gl_FragCoord.xy+fract(T*3.7)*83.)-.5)*.008;if(swp>-1.){float a=(u.x-swp)*asp;c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.35);c+=vec3(1.)*(.9*smoothstep(.0035,.0015,abs(a))+.10*exp(-abs(a)*26.));}gl_FragColor=vec4(c*fade,1.);}`});
  post.m.samples=0;post.m.dispose();const rt2=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),FX=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(FXAAShader.uniforms),vertexShader:FXAAShader.vertexShader,fragmentShader:FXAAShader.fragmentShader,depthTest:false,depthWrite:false,toneMapped:false});const op=post.pass.bind(post);post.pass=(m,to)=>{if(to===null&&m===post.f){const w=post.m.width,h=post.m.height;if(rt.width!=w||rt.height!=h){rt.setSize(w,h);rt2.setSize(w,h);}op(m,rt2);FX.uniforms.tDiffuse.value=rt2.texture;FX.uniforms.resolution.value.set(1/w,1/h);op(FX,rt);LU.dp.value=post.m.depthTexture;LU.nf.value.set(cam.near,cam.far);LU.px.value.set(1/w,1/h);LU.asp.value=w/h;LU.sc.value=Math.min(h,w*.7)/470;v1.copy(world.dir).multiplyScalar(900).add(cam.position).project(cam);LU.sun.value.set(v1.x*.5+.5,v1.y*.5+.5,v1.z<1?(st.flare??1):0);op(LM,null);}else op(m,to);};
  const or=post.render.bind(post);let st={};post.render=(s,c,o)=>or(s,c,{...o,dt:1/24,blur:st.blur??.42,heat:st.heat??0,visor:false,first:!!st.first,head:new THREE.Vector2(),adapt:st.adapt??.5,exposure:o.exposure*(st.ex??1)});
  post.f.fragmentShader=post.f.fragmentShader.replace('for(int i=0;i<9;i++){vec2 q=uv+v*((float(i)+j)/float(9)-.5)','for(int i=0;i<20;i++){vec2 q=uv+v*((float(i)+j)/float(20)-.5)');post.f.fragmentShader=post.f.fragmentShader.replace('uniform vec3 me,eye;','uniform vec3 me,eye;uniform vec3 mz[5];').replace('distance(w.xyz,me)<1.35','(distance(w.xyz,mz[0])<1.35||distance(w.xyz,mz[1])<1.35||distance(w.xyz,mz[2])<1.35||distance(w.xyz,mz[3])<1.35||distance(w.xyz,mz[4])<1.35)');post.f.uniforms.mz={value:[0,1,2,3,4].map(()=>new V3(0,-99,0))};post.f.needsUpdate=true;
  // ---- helpers for actors and camera ----
  const O=K.map(()=>({thr:1,brk:0,ax:0,ay:0,steer:0,v:0}));
  const car=(i,s,off=0,o={})=>{const k=O[i],D=x=>sample(H,H.d,mod(x,n))*(o.line??1)+off;const d=D(s),q=pos(T,s,d,q0),kp=sample(T,T.lk,mod(s,n)),v=o.v??sample(H,H.v,mod(s,n));k.x=q.x;k.y=q.y;k.z=q.z;k.th=q.h+Math.atan2(D(s+1.5)-D(s-1.5),3)+(o.yaw||0);k.prog=mod(s,n);k.v=v;k.steer=cl(kp*1.5+(o.steer||0),-.33,.33);k.ay=o.ay??kp*v*v;k.ax=o.ax||0;k.brk=o.brk||0;k.thr=o.thr??1;k.rpm=3200;k.bump=o.bump||0;K[i].visible=true;return k;};
  const hide=(...a)=>K.forEach((k,i)=>{k.visible=!a.includes(i);});const only=(...a)=>K.forEach((k,i)=>{k.visible=a.includes(i);});
  const loc=(i,a)=>v2.set(...a).applyMatrix4(K[i].userData.B.matrixWorld).clone(),hd=(i,a)=>new V3(...a).applyMatrix4(K[i].userData.H.matrixWorld);
  let sk=[0,0];const C=(p,l,f,o={})=>{cam.near=o.near??.08;cam.up.set(o.roll||0,1,0);const a=o.shake??.006,b=I.u;cam.position.copy(p);cam.position.x+=nz(b*3,1)*a;cam.position.y+=nz(b*3.4,2)*a;cam.position.z+=nz(b*2.9,3)*a;cam.lookAt(l);const F=ph()?(o.fp??Math.min(96,f*1.7)):f;cam.fov=F;cam.updateProjectionMatrix();cam.updateMatrixWorld();LU.ap.value=o.ap??0;LU.fo.value=o.fo??p.distanceTo(l);};
  // light the faces from where a reflector would stand, following the driver
  const faceLight=(i,a=1,side=1)=>{const g=heads[i],p=hd(i,[.75,.18,side*.55]);key.position.copy(p);key.color.set(0xfff0e0);key.intensity=.62*a;rim.position.copy(hd(i,[.35,.12,-side*.75]));rim.intensity=.26*a;};
  // heads are springs: a turn starts late, passes its mark a little and settles
  const spr=t=>{if(t<=0)return 0;const w=14,z=.55,d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t));};
  const turn=(i,yaw=0,pit=0,roll=0)=>heads[i].rotation.set(roll,-yaw,pit,'YZX');
  const grid=()=>{for(let i=0;i<5;i++)car(i,1201.5-i*3.6,(i%2?1.35:-1.35),{line:0,v:0,ay:0,thr:0});};
  let I={};
  // ---------------- the cut: 51 seconds ----------------
  const D3=(a,b,k)=>new V3(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k));
  // a lens on a head: dir from the helmet centre, distance and field of view, moving in by 2% a second
  const HL=(i,dir,D,f,u,o={})=>{const l=Math.hypot(...dir),q=dir.map(x=>x/l*D*(1-.02*u)),t=o.at||[.02,.004,0];C(hd(i,[q[0]+t[0],q[1]+t[1],q[2]+t[2]]),hd(i,t),f,{near:.05,ap:o.ap??10,fo:D-.13,shake:o.shake??.0012,fp:o.fp??f*1.75});};
  const sunCam=(k,D,h,lh,f,o)=>{const d=world.dir,q=Math.hypot(d.x,d.z);C(new V3(k.x-d.x/q*D,k.y+h,k.z-d.z/q*D),new V3(k.x,k.y+lh,k.z),f,o);};
  const VS={mr:0,ms:0};
  const SH=[
  // 0 last light
  [0,{f(u){grid();const a=O[0],c=Math.cos(a.th),s=Math.sin(a.th),b=mix(21,17.5,sm(0,3,u));C(new V3(a.x-c*b+s*.6,a.y+mix(.34,1.0,sm(0,3,u)),a.z-s*b-c*.6),new V3(a.x+c*8,a.y+1.35,a.z+s*8),34,{fp:58,shake:.003,ap:0});},st:{ex:.86,heat:.0004}}],
  // 3 it wakes: the exhaust, engine ticking over
  [3,{f(u){grid();O.forEach((k,i)=>k.bump=Math.sin(u*150+i)*.0009);const p=D3([-1.62,.56,1.30],[-1.55,.53,1.22],u);C(loc(0,p.toArray()),loc(0,[-.52,.30,.36]),19,{fp:33,near:.05,ap:9,shake:.0016});},st:{...VS,blur:.25,heat:.0011}}],
  // 4 grip: a glove closes on the wheel
  [4,{f(u){grid();O[0].steer=.10*spr(u-.25);C(loc(0,[.95-.02*u,1.07-.01*u,.60]),loc(0,[.19,.585,.13]),20,{fp:27,near:.05,ap:10,shake:.0012});key.position.copy(loc(0,[.7,1.0,.8]));key.intensity=.45;},st:{...VS,blur:.25}}],
  // 5 the stare
  [5,{f(u){grid();turn(0,0,-.10*(1-spr(u-.35)));HL(0,[.95,.03,.10],.95,8.6,u,{fp:21});faceLight(0,.45);},st:{...VS,mv:0}}],
  // 6.5 the rival turns to look, and turns back
  [6.5,{f(u){grid();turn(1,-.42*(spr(u-.32)-spr(u-1.0)));HL(1,[.94,.03,-.12],.95,9.4,u,{fp:22});faceLight(1,.5,-1);},st:{...VS,mv:1}}],
  // 8 ready, 9 ready too: a nod each
  [8,{f(u){grid();turn(0,0,-.17*(spr(u-.22)-spr(u-.48)));HL(0,[1.18,.10,.80],1.45,14,u,{fp:25,at:[0,-.02,0]});faceLight(0,.6);},st:{...VS,mv:0}}],
  [9,{f(u){grid();turn(1,0,-.15*(spr(u-.20)-spr(u-.44)));HL(1,[1.18,.08,-.80],1.45,14,u,{fp:25,at:[0,-.02,0]});faceLight(1,.7,-1);},st:{...VS,mv:1}}],
  // 10 five lamps
  [10,{f(u){grid();LG.visible=true;const L=LG.position,o=pos(T,mod(20.6-10.5+u*.35,n),.5,{});C(new V3(o.x,o.y+1.5+u*.04,o.z),new V3(L.x,L.y+.12,L.z),17,{fp:30,ap:9,shake:.002});}}],
  // 11.5 red in the visor
  [11.5,{f(u){grid();LG.visible=true;turn(0,0,.03);HL(0,[.97,.045,.06],.97,5.4,u,{fp:12.5,at:[.02,.024,.004],ap:7});faceLight(0,.2);redL.position.copy(hd(0,[1.4,.5,.2]));redL.intensity=1.6;},st:{...VS,mv:0,red:16}}],
  // 12.5 the foot
  [12.5,{f(u){grid();const g=spr(u-.42);O[0].brk=1-g;O[0].thr=g;C(loc(0,[.285,.50-.01*u,.03]),loc(0,[.72,.15,ph()?.15:.04]),60,{fp:80,near:.03,ap:5,shake:.0015});key.position.copy(loc(0,[.42,.42,.0]));key.intensity=.14;},st:{...VS,blur:.25}}],
  // 13.5 black and silent
  [13.5,{f(){grid();C(loc(0,[3,1,0]),loc(0,[0,.6,0]),20,{});},st:{black:1,...VS}}],
  // 14 go
  [14,{f(u){for(let i=0;i<5;i++)car(i,1194.5-i*3.3+15.2*u,(i%2?1.25:-1.0),{line:0,v:14,ay:0});const c=pos(T,3.4,2.35,{});C(new V3(c.x,c.y+.17,c.z),new V3(O[0].x,O[0].y+.42,O[0].z).lerp(new V3(O[1].x,O[1].y+.4,O[1].z),.35),44,{fp:76,ap:4,shake:.02,roll:.05});},st:{blur:.5}}],
  [15,{f(u){for(let i=0;i<5;i++)car(i,28+u*19-i*4.2,(i%2?1.2:-.6),{line:.4,v:19,bump:Math.sin(u*70)*.0025});C(loc(0,[.02,.50,.95]),loc(0,[.80,.12,.40]),58,{fp:84,near:.03,ap:6,fo:.75,shake:.009});},st:{blur:.5}}],
  [16,{f(u){for(let i=0;i<5;i++)car(i,108+u*17.5-i*4.6,(i%2?.9:-.7)*(1-.4*u),{});const q=pos(T,108+u*17-20,1.5,{});C(new V3(q.x,q.y+3.6-u*.8,q.z),new V3(O[0].x,O[0].y+.3,O[0].z),44,{fp:64,shake:.02,roll:-.06*u});},st:{blur:.5}}],
  [17,{f(u){for(let i=0;i<5;i++)car(i,206+u*14-i*4.0,(i%2?.9:-.4),{});turn(1,-.16*spr(u-.4));C(loc(1,[1.75,.50,.55]),loc(1,[-.35,.66,-.06]),34,{fp:54,near:.05,ap:5,fo:2.1,shake:.008});faceLight(1,.6,-1);},st:{blur:.5,mv:1}}],
  [18,{f(u){W1.visible=true;for(let i=0;i<5;i++)car(i,74+u*18.5-i*4.4,(i%2?1.5:-1.3),{line:.2});const c=pos(T,84,ph()?10.5:6.6,{}),m=pos(T,84+(u-.6)*.8,.4,{});C(new V3(c.x,m.y+(ph()?6.4:4.4)-u*.5,c.z),new V3(m.x,m.y+.25,m.z),56,{fp:88,shake:.012});},st:{blur:.5}}],
  [19.5,{f(u){for(let i=0;i<5;i++)car(i,232+u*13.6-i*4.1,i?(i%2?.8:-.5):0,{bump:i?0:Math.sin(u*46)*.008*sm(.2,.5,u)*(1-sm(.8,1.05,u))});const c=T.corners[2],sd=c.dir=='R'?1:-1,q=pos(T,c.s+6.5,sd*(T.w[c.s]+.55),{});C(new V3(q.x,q.y+.16,q.z),new V3(O[0].x,O[0].y+.32,O[0].z),36,{fp:58,ap:6,shake:.018});},st:{blur:.5}}],
  [21,{f(u){for(let i=0;i<5;i++)car(i,268+u*17-i*4.8,(i%2?.7:-.7),{});const k=O[0],c=Math.cos(k.th),s=Math.sin(k.th);C(new V3(k.x-c*3.0+s*1.1,k.y+.62+.35*u,k.z-s*3.0-c*1.1),new V3(k.x+c*3,k.y+.75,k.z+s*3),50,{fp:76,shake:.016,ap:3,fo:3});},st:{blur:.5}}],
  [22,{f(u){for(let i=0;i<5;i++)car(i,560+u*18-i*5.,(i%2?.8:-.8),{});const a=-.30+u*.15,R=ph()?128:140;C(new V3(10+Math.cos(a)*R,30-u*4,-14+Math.sin(a)*R),new V3(0,7,-8),36,{fp:60,near:1,shake:.1});},st:{mr:0,blur:.3,flare:1,ex:.95}}],
  [24,{f(u){for(let i=1;i<5;i++)car(i,648+u*19.6-(i-1)*5.2+4,(i%2?.7:-.7),{});const k=car(0,634+u*20.2,0,{});X.place('cockpit',k,1/24,{});if(ph()){cam.fov=92;cam.updateProjectionMatrix();}LU.ap.value=0;},pose0:1,st:{first:1,blur:.5}}],
  [25,{f(u){for(let i=0;i<5;i++)car(i,650+u*17.5-i*4.3,(i%2?.9:-.9),{line:.3});const c=pos(T,688,.6,{});C(new V3(c.x,c.y+2.1,c.z),new V3(O[0].x,O[0].y+.62,O[0].z),9+u*7,{fp:16+u*12,ap:4,shake:.012});},st:{blur:.45,heat:.0006}}],
  [26,{f(u){W2.visible=true;for(let i=0;i<5;i++)car(i,543+u*19-i*4.4,(i%2?1.5:-1.3),{line:.2});const c=pos(T,554,ph()?-10.5:-6.6,{}),m=pos(T,554-(u-.6)*.8,-.4,{});C(new V3(c.x,m.y+(ph()?6.4:4.4)-u*.5,c.z),new V3(m.x,m.y+.25,m.z),56,{fp:88,shake:.012});},st:{blur:.5}}],
  [27.5,{f(u){for(let i=0;i<5;i++)car(i,968+u*13.6-i*3.9,i?(i%2?.9:-.5):0,{});const k=O[0],c=Math.cos(k.th),s=Math.sin(k.th);C(new V3(k.x+c*3.3-s*2.0,k.y+.38,k.z+s*3.3+c*2.0),new V3(k.x-c*.4,k.y+.52,k.z-s*.4),32,{fp:52,ap:6,shake:.012,roll:.06});faceLight(0,.5);},st:{blur:.5}}],
  // 28.5 I know: the rival comes alongside and the hero's head turns 17 degrees
  [28.5,{f(u){for(let i=0;i<5;i++)i==1?car(1,1004+u*16.4-4.1+u*1.8,1.45,{}):car(i,1004+u*16.0-(i?i*4+3:0),0,{});turn(0,.30*spr(u-.62));C(loc(0,[1.75,.93,-.06]),loc(0,[-.34,.80,.10]),16.5,{fp:31,near:.05,ap:9,fo:2.0,shake:.006});faceLight(0,.6);},st:{...VS,blur:.5,mv:0}}],
  // the duel
  [30,{f(u){only(0,1);const s=16+u*18.4;car(0,s+.10*Math.sin(u*2),-.98+.05*Math.sin(u*3),{line:0,v:18.4});car(1,s-.32+.34*u*.5,.62+.05*Math.sin(u*2.3+1),{line:0,v:18.4});const a=pos(T,s+4.6-.3*u,-.2+.35*u,{});C(new V3(a.x,a.y+.46+.05*u,a.z),pos3(T,s-.3,-.18,.62),27,{fp:62,ap:4,fo:4.5,shake:.012});},st:{blur:.5}}],
  [32,{f(u){duel(u,40,.02);turn(0,.52*spr(u-.42));HL(0,[1.45,.05,-.62],1.55,12,u,{fp:22,ap:9,shake:.004});faceLight(0,.7,-1);},st:{...VS,blur:.33,mv:0}}],
  [33,{f(u){duel(u,58,-.10);turn(1,-.52*spr(u-.40));HL(1,[1.45,.05,.62],1.55,12,u,{fp:22,ap:9,shake:.004});faceLight(1,.8,1);},st:{...VS,blur:.33,mv:1}}],
  [34,{f(u){duel(u,78,.05,.06);const s=78+u*18.8,a=pos(T,s+1.25,-.18,{});C(new V3(a.x,a.y+.17,a.z),pos3(T,s-1.2,-.18,.25),62,{fp:98,near:.04,ap:4,fo:1.4,shake:.014});},st:{blur:.5}}],
  // he's in there, and so is he: each driver in the other's visor
  [35,{f(u){duel(u,18,-.22);turn(0,.12);HL(0,[.80,.05,.36],.90,9.6,u,{fp:21,ap:9,shake:.003});faceLight(0,.4);},st:{...VS,blur:.33,mv:0}}],
  [36,{f(u){duel(u,36,.22);turn(1,-.12);HL(1,[.80,.05,-.36],.90,9.6,u,{fp:21,ap:9,shake:.003});faceLight(1,.5,-1);},st:{...VS,blur:.33,mv:1}}],
  [37,{f(u){duel(u,1184,.0,.04);const s=1184+u*18.8,a=pos(T,s+.8,-.2,{});C(new V3(a.x,a.y+6.2-u*1.1,a.z),new V3(a.x+Math.cos(a.h)*.01,a.y,a.z+Math.sin(a.h)*.01),46,{fp:64,shake:.02});cam.up.set(Math.cos(a.h),0,Math.sin(a.h));cam.lookAt(a.x,a.y,a.z);cam.updateMatrixWorld();},st:{blur:.5}}],
  // 38 the line at 24% speed: 18.8 m/s becomes 4.51, and the flag slows by the same amount
  [38,{f(u){only(0,1);const s=n-1.1-9.02+u*4.51;car(0,s+GAP/2,-.98,{line:0,v:4.5});car(1,s-GAP/2,.62,{line:0,v:4.5});const a=pos(T,.55,6.2,{}),b=pos(T,ph()?mix(-7.5,-1.5,sm(0,2.,u)):mix(-2.4,-.6,sm(0,1.9,u)),0,{});C(new V3(a.x,a.y+.62,a.z),new V3(b.x,b.y+.62,b.z),29,{fp:62,ap:6,fo:6.4,shake:.004});FL.visible=true;const f=pos(T,1.15,2.75,{});FL.position.set(f.x,f.y+1.30,f.z);FL.rotation.y=-f.h+Math.PI-.35;FL.rotation.z=.25*Math.sin(u*3.4*.24);FL.userData.wave(3+u*.24);},st:{blur:.125}}],
  // 40 the photo: 0.012 s at 18.8 m/s is 0.226 m between the noses. A white line sweeps across to the winner
  [40,{f(u){only(0,1);car(0,n-.80,-.98,{line:0,v:0,ay:0});car(1,n-.80-GAP,.62,{line:0,v:0,ay:0});const a=pos(T,-.55,-.18,{}),H=ph()?4.6:4.5;C(new V3(a.x,a.y+H,a.z),new V3(a.x+.001,a.y,a.z),40,{shake:0,fp:62,ap:0});if(ph())cam.up.set(Math.cos(a.h),0,Math.sin(a.h));else cam.up.set(-Math.sin(a.h),0,Math.cos(a.h));cam.lookAt(a.x,a.y,a.z);cam.updateMatrixWorld();v1.set(0,0,0);const w=pos3(T,0,-.18,.05).project(cam);LU.swp.value=ph()?-9:mix(-.05,w.x*.5+.5,E3(u/.42));},st:{...VS,blur:0,ex:1.05}}],
  // 41 slow-down lap into the sun
  [41,{f(u){only(0,1);car(0,434+u*6,-.9,{line:0,v:6});car(1,433.6+u*6,.8,{line:0,v:6});turn(0,.35*spr(u-.7));turn(1,-.35*spr(u-.45));const k={x:(O[0].x+O[1].x)/2,y:O[0].y,z:(O[0].z+O[1].z)/2};sunCam(k,5.2,.42,.62,30,{fp:56,ap:4,shake:.004});},st:{blur:.3,ex:.85}}],
  // 42.5 respect: the rival in the winner's visor, a nod
  [42.5,{f(u){only(0,1);car(0,452+u*5,-.85,{line:0,v:5});car(1,452.16+u*5,.62,{line:0,v:5});turn(1,-.30,-.20*(spr(u-.45)-spr(u-.80)));turn(0,.30,-.12*(spr(u-.80)-spr(u-1.1)));HL(0,[.78,.05,.42],.92,10,u,{fp:21,ap:9,shake:.002});faceLight(0,.5);},st:{...VS,blur:.3,mv:0}}],
  // 44 the helmet on the seat
  [44,{f(u){only(0);const k=car(0,1163,.2,{line:0,v:0,ay:0,thr:0});empty(k);C(loc(0,[.98-.03*u,.98-.02*u,.98-.02*u]),loc(0,[-.22,.42,.02]),20,{fp:35,near:.05,ap:10,shake:.001});key.position.copy(loc(0,[.4,1.1,.9]));key.intensity=.7;},st:{...VS,blur:.2,mv:2}}],
  // 46 your turn
  [46,{f(u){only(0);const k=car(0,1163,.2,{line:0,v:0,ay:0,thr:0}),g=sm(0,5,u);const a=k.th+mix(.86,.66,g),D=(ph()?6.0:5.2)-.8*g,pp=new V3(k.x+Math.cos(a)*D,k.y+mix(.62,.80,g),k.z+Math.sin(a)*D);C(pp,new V3(k.x-Math.cos(k.th)*.25,k.y+(ph()?.90:1.28),k.z-Math.sin(k.th)*.25),42,{fp:62,ap:1.6,fo:D+1.4,shake:.0025});
      empty(k);const R=D+2.1,F=cam.fov,vh=2*R*Math.tan(F/114.6),vw=vh*cam.aspect,ww=Math.min(vw*.90,vh*(ph()?.42:.33)*TA.ar),L=-ww/2,q=E3((u-.12)/.7),r=E3((u-.32)/.7),y=ph()?vh*.25:vh*.325,wb=ww/TA.ar*TB.ar;for(const[m,w,e,dy]of[[TA,ww,q,0],[TB,wb,r,-ww/TA.ar*.80]]){m.visible=e>0;m.scale.set(w,w/m.ar,1);m.position.set(L+w/2,y+dy-(1-e)*.18,-R).applyMatrix4(cam.matrixWorld);m.quaternion.copy(cam.quaternion);m.material.opacity=e;}},st:{blur:.2,ex:.95,mv:2}}]];
  const GAP=.012*18.8;
  const empty=k=>{K[0].userData.D.visible=false;K[0].userData.sr.children.forEach(q=>{if(q.material===glove)q.visible=false;});SEAT.visible=true;SEAT.position.copy(loc(0,[-.27,.335,0]));SEAT.rotation.set(0,-k.th,-.10);};
  const pos3=(T,s,d,h)=>{const o=pos(T,mod(s,n),d,{});return new V3(o.x,o.y+h,o.z);};
  const duel=(u,s0,gap,shut=0)=>{only(0,1);const s=s0+u*18.8;car(0,s,-.98+.03*Math.sin(u*5)+shut,{line:0,v:18.8,bump:Math.sin(u*61)*.0016,steer:.03*Math.sin(u*6)});car(1,s-gap,.60+.03*Math.sin(u*4.3+1)-shut,{line:0,v:18.8,bump:Math.sin(u*57+1)*.0016,steer:-.03*Math.sin(u*5+2)});for(let i=0;i<2;i++)X.pose(K[i],O[i],1/24,false);K.forEach((k,i)=>i<2&&k.updateMatrixWorld(true));};
  const glove=(()=>{let g=null;K[0].userData.sr.children.forEach(q=>{if(q.material?.color?.getHex?.()==0xa50b18)g=q.material;});return g;})();
  const SEAT=P.makeHelmet('a','7',{color:0x11151c,op:.55,strip:'#c4161c',text:'#fff'});scene.add(SEAT);mvB.fit(SEAT,'hero');{const l=new THREE.Mesh(new THREE.SphereGeometry(.125,32,20),new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:1}));l.scale.set(.8,.8,.85);SEAT.add(l);}
  const DUR=51,MA=[hA,hB,SEAT];
  function render(t){let i=0;while(SH[i+1]&&SH[i+1][0]<=t+1e-6)i++;const s=SH[i][1],u=t-SH[i][0],nw=I.i!==i;I.i=i;I.t=t;I.u=u;st=s.st||{};window.__T=t+1;
    key.intensity=rim.intensity=redL.intensity=0;for(const m of[W1,W2,W3,TA,TB])m.visible=false;FL.visible=SEAT.visible=false;LU.swp.value=-9;turn(0);turn(1);K[0].userData.D.visible=true;K[0].userData.sr.children.forEach(q=>q.visible=true);LG.visible=t>=10&&t<13.5||t<3;K.forEach(k=>k.visible=true);
    const on=t>=10&&t<12.5?Math.min(5,1+((t-10)/.5|0)):0;lamps.forEach((l,j)=>{l.material.emissiveIntensity=j<on||st.red?(st.red||2.6):0;});
    X.mir(st.mr===0?0:1);{const ms=st.ms||0;if(post.m.samples!=ms){post.m.dispose();post.m.samples=ms;post.has=false;}}
    if(nw)s.enter?.();
    // place the karts first so cameras bolted to them know where they are: run the shot twice, posing in between
    const go=()=>{s.f(u,t);O.forEach((k,j)=>{if(K[j].visible)X.pose(K[j],k,nw?.3:1/24,s.pose0&&!j);K[j].updateMatrixWorld(true);});};I.dry=1;go();if(nw)for(let q=0;q<4;q++)go();I.dry=0;s.f(u,t);
    O.forEach((k,j)=>post.f.uniforms.mz.value[j].set(k.x||0,K[j].visible?(k.y||0)+.45:-99,k.z||0));LU.T.value=t;LU.tint.value.set(...(st.tint||[1.035,1.,.95]));LU.fade.value=(t<.9?sm(0,.9,t):1)*(st.black?0:1);LU.sat.value=st.sat??1.04;post.useAO=!(LU.ap.value>8);X.view(s.pose0?'cockpit':'tv',nw);
    // what the visors see: a big sharp picture for close shots, a small one for the rest
    const mvs=st.mv!=null?mvB:mvS,w=MA[st.mv??0];if(!st.black){for(const m of MA)if(m.userData.mirror)m.userData.mirror.uniforms.e.value=mvs.rt.texture;const sh=X.renderer.shadowMap,au=sh.autoUpdate,hid=[W1,W2,W3,TA,TB].map(m=>[m,m.visible]);hid.forEach(q=>q[0].visible=false);world.follow(O[0].x,O[0].y,O[0].z);if(!nw)sh.autoUpdate=false;const vis=w.visible;mvs.update(w);sh.autoUpdate=au;hid.forEach(q=>q[0].visible=q[1]);}
    X.draw(O[0]);}
  return{render,DUR,SH,O,K};}
