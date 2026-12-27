// Smoke, dust, grit and tyre marks. Every puff is a soft ball of noise lit by the sun from its real direction, so it glows on one side and shades itself on the other.
import * as THREE from 'three';
const LIGHT={day:[[3.0,2.85,2.6],[.55,.62,.74]],sunset:[[4.6,2.75,1.25],[.42,.36,.34]],evening:[[.62,.66,.76],[.17,.18,.22]]};
export class FX{
  constructor(scene,world,lo){this.w=world;const N=this.N=lo?700:1400,g=new THREE.BufferGeometry();this.p=new Float32Array(N*12);this.c=new Float32Array(N*16);const ix=[];for(let i=0;i<N;i++){const a=i*4;ix.push(a,a+1,a+2,a+1,a+3,a+2);}
    g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('color',new THREE.BufferAttribute(this.c,4));g.setIndex(ix);
    this.sk=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-14,side:2}));this.sk.frustumCulled=false;this.sk.userData.noBake=1;scene.add(this.sk);this.i=0;this.lastP=[null,null];
    // puffs: a:position and size, b:colour and strength, d:age 0-1, seed, kind (0 smoke, 1 grit), spin
    const M=this.M=lo?70:190,q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));q.setIndex([0,1,2,1,3,2]);this.A=new Float32Array(M*4);this.B=new Float32Array(M*4);this.D=new Float32Array(M*4);this.V=new Float32Array(M*3);this.L=new Float32Array(M*2);this.H=new Float32Array(M);{const t=new THREE.InstancedBufferAttribute(this.H,1);t.setUsage(THREE.DynamicDrawUsage);q.setAttribute('gy',t);}
    for(const[k,a]of[['a',this.A],['b',this.B],['d',this.D]]){const t=new THREE.InstancedBufferAttribute(a,4);t.setUsage(THREE.DynamicDrawUsage);q.setAttribute(k,t);}q.instanceCount=M;
    this.U={S:{value:new THREE.Vector3()},sc:{value:new THREE.Vector3()},am:{value:new THREE.Vector3()}};
    this.m=new THREE.Mesh(q,new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 a,b,d;attribute float gy;varying float hy;varying vec2 u;varying vec4 c;varying vec4 e;varying vec3 R,Up,F;void main(){u=position.xy;c=b;e=d;vec4 v=viewMatrix*vec4(a.xyz,1.);R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);F=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);v.xy+=position.xy*a.w;hy=a.y+Up.y*position.y*a.w+R.y*position.x*a.w-gy;gl_Position=a.w>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
      fragmentShader:`varying float hy;varying vec2 u;varying vec4 c;varying vec4 e;varying vec3 R,Up,F;uniform vec3 S,sc,am;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void main(){float r=length(u);if(r>1.)discard;if(e.z>.5){gl_FragColor=vec4(c.rgb*(sc*.45+am),c.a*smoothstep(1.,.35,r));}
else{float s=sin(e.w),k=cos(e.w);vec2 q=mat2(k,-s,s,k)*u;float f=n(q*1.9+e.y)*.55+n(q*4.1+e.y*1.7)*.28+n(q*8.7+e.y*2.3)*.17,z=sqrt(1.-r*r),de=smoothstep(.0,.75,z*1.15-(1.-f)*.95);
vec3 N=normalize(R*(u.x+(f-.5)*.9)+Up*(u.y+(f-.5)*.9)+F*z);float l=max(0.,dot(N,S)*.62+.38),th=pow(max(0.,dot(-F,S)),6.)*(1.-de)*1.6;gl_FragColor=vec4(c.rgb*(sc*(l*l+th)*.34+am*(.75+.25*N.y)),c.a*de*smoothstep(-.02,.45,hy));}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));this.m.frustumCulled=false;this.m.renderOrder=4;this.m.userData.noBake=1;scene.add(this.m);this.j=0;this.acc=0;}
  put(x,y,z,vx,vy,vz,size,grow,life,col,al,kind){const i=this.j=(this.j+1)%this.M;this.A.set([x,y,z,size],i*4);this.B.set([col[0],col[1],col[2],0],i*4);this.D.set([0,Math.random()*40,kind,Math.random()*6.28],i*4);this.V.set([vx,vy,vz],i*3);this.H[i]=this.gy||0;this.L[i*2]=life;this.L[i*2+1]=grow;(this.al??=new Float32Array(this.M))[i]=al;}
  // one kart's wheels: sand thrown up off the road, rubber smoke when the tyres slide or lock
  wheels(k,surf,slip,lock,dt){const v=k.v||0;if(v<2.5)return;this.gy=k.y;const c=Math.cos(k.th),s=Math.sin(k.th),R=Math.random;let n=surf==0?dt*(10+v*1.5):slip>.13||lock?dt*Math.min(34,(slip-.10)*110+(lock?16:0)):0;n=Math.floor(n+R());
    for(let q=0;q<n;q++){const sd=R()<.5?-1:1,x=k.x-c*.5-s*sd*.5,z=k.z-s*.5+c*sd*.5,vx=(k.wx??c*v)*.30,vz=(k.wz??s*v)*.30;
      if(surf==0){this.put(x,k.y+.14,z,vx+(R()-.5)*1.6,.7+R()*1.1,vz+(R()-.5)*1.6,.22+R()*.16,1.5+R()*1.2,.9+R()*.7,[.62,.50,.35],.55,0);for(let g=0;g<2;g++)this.put(x,k.y+.06,z,vx*.4-c*(1.5+R()*3)+(R()-.5)*2.4,1.6+R()*2.6,vz*.4-s*(1.5+R()*3)+(R()-.5)*2.4,.012+R()*.022,0,.55+R()*.3,[.5,.39,.26],.95,1);}
      else this.put(x,k.y+.10,z,vx+(R()-.5)*.9,.35+R()*.6,vz+(R()-.5)*.9,.16+R()*.12,1.3+R()*1.3,.8+R()*.8,[.80,.80,.82],Math.min(.42,.12+slip*.7),0);}}
  // two karts touching: grit and a few sparks off the bumpers, a puff of dust when it is a big one
  knock(c,v){const R=Math.random,n=Math.min(this.M>100?26:14,4+v*3|0);this.gy=c.y;for(let q=0;q<n;q++)this.put(c.x+(R()-.5)*.3,c.y+.16+R()*.12,c.z+(R()-.5)*.3,(R()-.5)*7+c.nx*2,1+R()*2.6,(R()-.5)*7+c.nz*2,.010+R()*.014,0,.25+R()*.35,R()<.5?[2.6,1.3,.35]:[.06,.06,.07],1,1);if(v>1.5)for(let q=0;q<Math.min(5,v);q++)this.put(c.x,c.y+.15,c.z,(R()-.5)*1.6,.3+R()*.6,(R()-.5)*1.6,.14+R()*.1,1.1+R(),.5+R()*.5,[.62,.60,.57],.3,0);}
  skid(k,a,sand){for(const[w,sd]of[[0,-1],[1,1]]){const c=Math.cos(k.th),s=Math.sin(k.th),x=k.x-c*.45-s*sd*.515,z=k.z-s*.45+c*sd*.515,L=this.lastP[w];if(a>0&&L&&Math.hypot(x-L[0],z-L[1])<2){if(Math.hypot(x-L[0],z-L[1])<.18)continue;const i=this.i=(this.i+1)%this.N,ox=-s*.08,oz=c*.08,y=k.y+.012,q3=sand?[.20,.15,.095]:[.03,.03,.03];this.p.set([L[0]-ox,L[2],L[1]-oz,L[0]+ox,L[2],L[1]+oz,x-ox,y,z-oz,x+ox,y,z+oz],i*12);for(let q=0;q<4;q++)this.c.set([...q3,(q<2?L[3]:a)*(sand?.42:.55)],i*16+q*4);this.sk.geometry.attributes.position.needsUpdate=this.sk.geometry.attributes.color.needsUpdate=true;}this.lastP[w]=a>0?[x,z,k.y+.012,a]:null;}}
  step(dt){const U=this.U,W=this.w,q=LIGHT[W.time]||LIGHT.day;U.S.value.copy(W.dir);U.sc.value.set(...q[0]);U.am.value.set(...q[1]);let on=0;
    for(let i=0;i<this.M;i++){if(!(this.L[i*2]>0))continue;const a=this.D[i*4]+=dt/this.L[i*2],k=this.D[i*4+2]>.5,V=this.V,j=i*3,A=this.A;if(a>=1){this.L[i*2]=0;A[i*4+3]=0;on=1;continue;}on=1;
      if(k)V[j+1]-=9.8*dt;else{const f=Math.exp(-dt*1.7);V[j]*=f;V[j+2]*=f;V[j+1]*=Math.exp(-dt*.9);A[i*4+3]+=this.L[i*2+1]*dt*(1-a*.5);this.D[i*4+3]+=dt*.35;}
      A[i*4]+=V[j]*dt;A[i*4+1]+=V[j+1]*dt;A[i*4+2]+=V[j+2]*dt;this.B[i*4+3]=this.al[i]*(k?1:Math.min(1,a*9)*Math.pow(1-a,1.4));}
    this.m.visible=!!on;if(on)for(const k of['a','b','d','gy'])this.m.geometry.attributes[k].needsUpdate=true;}
  clear(){this.c.fill(0);this.sk.geometry.attributes.color.needsUpdate=true;this.L.fill(0);for(let i=0;i<this.M;i++)this.A[i*4+3]=0;for(const k of['a','b','d','gy'])this.m.geometry.attributes[k].needsUpdate=true;}
}
