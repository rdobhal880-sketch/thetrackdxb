// The camera: HDR frame, glow, motion blur, film-like tone curve and the view through a helmet.
import * as THREE from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r,mob,scr){this.r=r;this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const H=THREE.HalfFloatType,rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:H,depthBuffer:false,...o});this.m=rt({depthBuffer:true,samples:4});this.m.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);this.b=[rt(),rt(),rt(),rt()];
    const M=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
    // ok(): one broken pixel must not spread. Anything that is not a sensible number becomes black in that one pixel only.
    const OK='vec3 ok(vec3 c){return vec3(c.r>=0.&&c.r<6e4?c.r:0.,c.g>=0.&&c.g<6e4?c.g:0.,c.b>=0.&&c.b<6e4?c.b:0.);}';
    this.dn=M(OK+`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=min(ok(texture2D(t,u+vec2(float(i),float(j))*px*1.4).rgb),vec3(60.));float k=1./(1.+max(s.r,max(s.g,s.b))*.25);c+=s*k;w+=k;}c/=w;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th*2.4+.001,l+(th<=0.?1.:0.)),1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},th:{value:1}});
    this.bl=M(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u)*.1964;c+=(texture2D(t,u+d*1.41)+texture2D(t,u-d*1.41))*.2969;c+=(texture2D(t,u+d*3.29)+texture2D(t,u-d*3.29))*.0944;c+=(texture2D(t,u+d*5.18)+texture2D(t,u-d*5.18))*.0104;gl_FragColor=c;}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    // ambient occlusion at two scales (creases, and under karts and walls) plus short contact shadows towards the sun
    this.ao=M(`varying vec2 u;uniform highp sampler2D dp;uniform mat4 ip,pj;uniform vec2 px;uniform vec3 sv;uniform float sk;
vec3 P(vec2 q){vec4 p=ip*vec4(q*2.-1.,texture2D(dp,q).r*2.-1.,1.);return p.xyz/p.w;}
vec4 ao(vec2 u){float z=texture2D(dp,u).r;if(z>.99995)return vec4(1.,0.,1e4,1.);vec3 p=P(u),l=p-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-p,d=p-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
 float D=-p.z,ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,s2=0.,sc=pj[1][1]*.5/D,as=pj[0][0]/pj[1][1];float bias=.0015+.0022*D;
 for(int i=0;i<NS;i++){float big=mod(float(i),2.),R=big>.5?min(1.7,D*.5):min(.38,D*.22),k=(float(i)+ign)/float(NS),a=float(i)*2.39996+ign*6.2832;vec2 o=vec2(cos(a)*as,sin(a))*min(R*sc,.3)*(k*.92+.08);vec2 uo=u+o;if(uo.x<0.||uo.y<0.||uo.x>1.||uo.y>1.)continue;uo=(floor(uo/px)+.5)*px;vec3 v=P(uo)-p;float vv=dot(v,v),h=max(0.,dot(v,n)-bias-.03*sqrt(vv))*max(0.,1.-vv/(R*R))/(vv+.0004)*R;if(big>.5)s2+=h;else s+=h;}
 float a=max(0.,1.-s*3.4/float(NS))*max(0.,1.-s2*2.6/float(NS));a=mix(1.,a,smoothstep(130.,60.,D));
 float c=0.;if(sk>0.&&D<26.&&dot(n,sv)>0.){float L=min(.34,.05+D*.05);for(int i=0;i<8;i++){vec3 q=p+n*(.004+.0025*D)+sv*L*(float(i)+ign)/8.;vec4 e=pj*vec4(q,1.);vec2 w=e.xy/e.w*.5+.5;float dz=q.z-P(w).z;if(dz<-.004-.002*D&&dz>-.16)c=1.;}c*=smoothstep(26.,14.,D);}
 return vec4(a,c,D,1.);}
void main(){gl_FragColor=ao((floor(u/px+.25)+.5)*px);}`.replaceAll('NS',mob?'8':'16'),{dp:{value:null},ip:{value:new THREE.Matrix4()},pj:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},sv:{value:new THREE.Vector3()},sk:{value:0}});
    this.ab=M(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u);vec2 s=c.rg;float w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(t,u+d*float(i));float k=exp(-float(i*i)*.13)*step(abs(q.b-c.b),.03*c.b+.01);s+=q.rg*k;w+=k;}gl_FragColor=vec4(s/w,c.b,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
    // eye adaptation: average brightness of the frame, eased quickly when it gets brighter and slowly when it gets darker
    this.ad=M(OK+`uniform sampler2D t,p;uniform float dt,rs;void main(){float s=0.,w=0.;for(int i=0;i<9;i++)for(int j=0;j<7;j++){vec2 q=vec2((float(i)+.5)/9.,.22+.76*(float(j)+.5)/7.);vec3 c=min(ok(texture2D(t,q).rgb),vec3(6.));float k=1.-.5*abs(q.x-.5)*2.;s+=log2(max(.004,dot(c,vec3(.3,.6,.1))))*k;w+=k;}s/=w;float o=texture2D(p,vec2(.5)).r;if(!(s>-12.&&s<6.))s=-2.5;if(!(o>-12.&&o<6.))o=s;float r=s>o?.25:.6;gl_FragColor=vec4(rs>.5?s:mix(o,s,1.-exp(-dt/r)),0.,0.,1.);}`,{t:{value:null},p:{value:null},dt:{value:0},rs:{value:1}});
    this.a2=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:H,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}));this.ai=0;
    this.o=[rt(),rt()];this.useAO=true;
    this.f=M(OK+`varying vec2 u;uniform sampler2D t,b1,b2,scr,aot;uniform vec2 px,apx;uniform float ak;uniform highp sampler2D dp;uniform mat4 inv,prev;uniform vec3 me,eye;uniform vec4 sun;uniform float mb,first,vis,ex,asp,T,bs,heat,punch;uniform vec2 head;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}
// film response per channel: deep blacks, clean saturated reds, highlights that roll off
vec3 agx(vec3 c){float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.18*smoothstep(1.2,9.,m));c+=.006*smoothstep(0.,.02,c);c=(c*(2.51*c+.10))/(c*(2.43*c+.62)+.15);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));return clamp(l+(c-l)*(1.06*punch),0.,1.);}
uniform sampler2D adt;uniform vec2 adk;uniform vec2 nf;float dist(vec2 q){float z=texture2D(dp,q).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
void main(){vec2 uv=u;float z=texture2D(dp,uv).r;
 if(heat>0.&&z>.9985)uv+=vec2(sin(uv.y*420.+T*7.)*.5+sin(uv.y*190.-T*4.),0.)*heat*smoothstep(.9985,.9997,z);
 vec4 w=inv*vec4(uv*2.-1.,z*2.-1.,1.);w/=w.w;vec4 p=prev*vec4(w.xyz,1.);vec2 v=(uv-(p.xy/p.w*.5+.5))*mb;float near=distance(w.xyz,eye);
 bool own=first>.5?near<1.75:distance(w.xyz,me)<1.35;if(own)v=vec2(0.);float L=length(v*vec2(asp,1.));if(L>.05)v*=.05/L;
 vec3 c=ok(texture2D(t,uv).rgb);if(L<.004){vec3 e=min(texture2D(t,uv+vec2(px.x,0.)).rgb,8.)+min(texture2D(t,uv-vec2(px.x,0.)).rgb,8.)+min(texture2D(t,uv+vec2(0.,px.y)).rgb,8.)+min(texture2D(t,uv-vec2(0.,px.y)).rgb,8.);vec3 k=min(c,8.);e=ok(e);c=max(c+(k-e*.25)*.42*(1.-L/.004),min(k,e*.25)*.7);}
 if(L>.0012){float n=1.,j=h(gl_FragCoord.xy+fract(T)*61.);for(int i=0;i<TAPS;i++){vec2 q=uv+v*((float(i)+j)/float(TAPS)-.5);float zz=texture2D(dp,q).r;if(zz>=z-.004*(1.-z)-.0006*(1.-first)){c+=min(ok(texture2D(t,q).rgb),vec3(30.));n+=1.;}}c/=n;}
 if(ak>0.){vec2 g=uv/apx-.5,f=fract(g);g=(floor(g)+.5)*apx;float dd=dist(uv),W=1e-4;vec2 A=vec2(W,0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1));vec4 q=texture2D(aot,g+o*apx);float k=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)*(step(abs(q.b-dd),.05*dd+.015)+.002);A+=q.rg*k;W+=k;}A/=W;float lum=dot(c,vec3(.3,.6,.1))*ex;c*=mix(1.,A.r,ak*(1.-.35*smoothstep(.5,2.,lum)));c*=1.-.42*A.g*smoothstep(.10,.4,lum);}
 vec3 bm=texture2D(b1,uv).rgb*.6+texture2D(b2,uv).rgb*.4;c+=ok(bm)*bs;
 if(vis>0.){float g=sun.z;if(g>0.){vec2 q=(u-sun.xy)*vec2(asp,1.);float f=g/(1.+dot(q,q)*7.);float s=texture2D(scr,u*vec2(asp,1.)*1.1).r,sm=texture2D(scr,u*vec2(asp,1.)*.35+.3).g;c+=vec3(1.,.82,.62)*f*(s*.03+sm*.02)*vis;}}
 float av=texture2D(adt,vec2(.5)).r;float ax=adk.y>0.&&av>-12.&&av<6.?exp2(clamp((adk.x-av)*adk.y,-1.3,1.3)):1.;c=agx(c*ex*ax);
 vec2 k=(u-.5)*2.;float vg=dot(k*vec2(.62,.7),k*vec2(.62,.7));c*=1.-vg*.26;
 if(vis>0.){vec2 a=k+head;float e=pow(pow(abs(a.x*.93),4.6)+pow(abs(a.y*(a.y>0.?.90:.86)),4.6),1./4.6);float mk=smoothstep(.96,1.2,e);c=mix(c,vec3(.018,.018,.02)*(1.+a.y),mk*vis);}
 c+=(h(gl_FragCoord.xy+fract(T*1.7)*91.)-.5)*.016;gl_FragColor=vec4(c,1.);}`.replaceAll('TAPS',mob?'6':'9'),
      {t:{value:null},b1:{value:null},b2:{value:null},scr:{value:scr},dp:{value:null},inv:{value:new THREE.Matrix4()},prev:{value:new THREE.Matrix4()},me:{value:new THREE.Vector3()},eye:{value:new THREE.Vector3()},sun:{value:new THREE.Vector4()},mb:{value:0},first:{value:0},vis:{value:0},ex:{value:1},asp:{value:1},T:{value:0},bs:{value:.06},heat:{value:0},punch:{value:1},head:{value:new THREE.Vector2()},aot:{value:null},px:{value:new THREE.Vector2()},apx:{value:new THREE.Vector2()},ak:{value:0},nf:{value:new THREE.Vector2()},adt:{value:null},adk:{value:new THREE.Vector2()}});
    this.vp=new THREE.Matrix4();this.has=false;}
  size(w,h,pr){const W=Math.max(8,Math.round(w*pr)),H=Math.max(8,Math.round(h*pr));this.m.setSize(W,H);const q=[4,4,12,12];this.b.forEach((b,i)=>b.setSize(Math.max(4,W/q[i]|0),Math.max(4,H/q[i]|0)));this.o.forEach(b=>b.setSize(Math.max(4,W>>1),Math.max(4,H>>1)));this.f.uniforms.px.value.set(1/W,1/H);this.f.uniforms.asp.value=w/h;this.has=false;}
  // every pass as a small scene, for compiling ahead of time
  passes(){const one=m=>{const s=new THREE.Scene(),q=new THREE.Mesh(this.q.geometry,m);q.frustumCulled=false;s.add(q);return s;};return[[one(this.dn),this.b[0]],[one(this.bl),this.b[1]],[one(this.ao),this.o[0]],[one(this.ab),this.o[1]],[one(this.ad),this.a2[0]],[one(this.f),null]];}
  pass(mat,to){this.q.material=mat;this.r.setRenderTarget(to);this.r.render(this.s,this.c);}
  // o: exposure, blur (shutter), first, visor, me, sunDir, sunStrength, bloom, threshold, heat, cut, head
  render(scene,cam,o){const r=this.r,b=this.b,F=this.f.uniforms;r.setRenderTarget(this.m);r.clear();r.render(scene,cam);
    if(this.useAO){const A=this.ao.uniforms,Q=this.ab.uniforms,o0=this.o[0];A.dp.value=this.m.depthTexture;A.pj.value.copy(cam.projectionMatrix);A.ip.value.copy(cam.projectionMatrixInverse);A.px.value.set(1/this.m.width,1/this.m.height);A.sv.value.copy(o.sunDir).transformDirection(cam.matrixWorldInverse);A.sk.value=o.contact??1;this.pass(this.ao,o0);Q.t.value=o0.texture;Q.d.value.set(1/o0.width,0);this.pass(this.ab,this.o[1]);Q.t.value=this.o[1].texture;Q.d.value.set(0,1/o0.height);this.pass(this.ab,o0);F.aot.value=o0.texture;F.apx.value.set(1/o0.width,1/o0.height);}
    F.ak.value=this.useAO?.92:0;F.nf.value.set(cam.near,cam.far);
    if(o.adapt){const A=this.ad.uniforms,n=1-this.ai;A.t.value=this.m.texture;A.p.value=this.a2[this.ai].texture;A.dt.value=o.dt||.016;A.rs.value=o.cut||!this.has?1:0;this.pass(this.ad,this.a2[n]);this.ai=n;F.adt.value=this.a2[n].texture;}F.adk.value.set(o.key??0,o.adapt||0);
    const D=this.dn.uniforms,B=this.bl.uniforms,px=(t)=>D.px.value.set(1/t.width,1/t.height);
    D.t.value=this.m.texture;px(this.m);D.px.value.multiplyScalar(1.5);D.th.value=o.th;this.pass(this.dn,b[0]);
    B.t.value=b[0].texture;B.d.value.set(1/b[0].width,0);this.pass(this.bl,b[1]);B.t.value=b[1].texture;B.d.value.set(0,1/b[0].height);this.pass(this.bl,b[0]);
    D.t.value=b[0].texture;px(b[0]);D.th.value=0;this.pass(this.dn,b[2]);B.t.value=b[2].texture;B.d.value.set(1.5/b[2].width,0);this.pass(this.bl,b[3]);B.t.value=b[3].texture;B.d.value.set(0,1.5/b[2].height);this.pass(this.bl,b[2]);
    const vp=this.tm??=new THREE.Matrix4();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);F.inv.value.copy(vp).invert();if(!this.has||o.cut)this.vp.copy(vp);F.prev.value.copy(this.vp);this.vp.copy(vp);this.has=true;
    F.t.value=this.m.texture;F.b1.value=b[0].texture;F.b2.value=b[2].texture;F.dp.value=this.m.depthTexture;F.me.value.copy(o.me);F.eye.value.setFromMatrixPosition(cam.matrixWorld);F.first.value=o.first?1:0;F.vis.value=o.first&&o.visor?1:0;F.mb.value=o.blur;F.ex.value=o.exposure;F.bs.value=o.bloom;F.heat.value=o.heat||0;F.punch.value=o.punch||1;F.T.value=(performance.now()/1000)%100;F.head.value.copy(o.head);
    const S=this.sv??=new THREE.Vector3();S.copy(o.sunDir).multiplyScalar(500).add(F.eye.value).project(cam);const vis=S.z<1&&Math.abs(S.x)<1.6&&Math.abs(S.y)<1.6?o.sunStrength:0;F.sun.value.set(S.x*.5+.5,S.y*.5+.5,vis,0);this.pass(this.f,null);}
}
