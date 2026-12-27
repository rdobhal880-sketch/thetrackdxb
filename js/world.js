// The circuit and its surroundings, built in metres from the traced data.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {getHot,ZC,getTrack,RUNOFF,KERBS,getWalls,px,SC,mod,wrapA,pos} from './track.js';
import {makeSurfaces,rnd,tex} from './textures.js';
import {SKY} from './skydata.js';
import {NOISE,PKN,softShadows} from './shade.js';
import {buildVenue} from './venue.js';
const V=THREE.Vector3;
export const BOUNDS={x0:-190,z0:-125,w:380,h:250};
export function buildWorld(scene,renderer,lo,photos){
  const S=Object.assign(makeSurfaces(lo),photos),I=getTrack('intl'),D=getTrack('drop'),W={S,group:new THREE.Group(),layouts:{},night:{value:0}},g=W.group;scene.add(g);
  // ---- materials ----
  // Shared surface shader: photo textures sampled twice so they never visibly repeat, long-range sun shadows,
  // floodlight pools, contact darkening along walls, and on the road rubber, dust and seams in track coordinates.
  const U={uFl:{value:null},uN:W.night,uAO:{value:null},uFS:{value:null},uFM:{value:new THREE.Matrix4()},uFC:{value:new V()},uFR:{value:lo?20:26},uFT:{value:1/2048},uFon:{value:0},uG:{value:S.ground},uOld:{value:S.old_c},uON:{value:S.old_n},uRef:{value:null},uRM:{value:new THREE.Matrix4()},uRk:{value:0},uRy:{value:0},uSt:{value:1},uBp:{value:1},uHz:{value:new THREE.Color()}};W.U=U;softShadows(U.uFR.value,189,lo);
  const fx=(m,o={})=>{const {rep=0,road,line,gnd,k=.4,ns=1,sss,skin,clean}=o,pk=m.normalMap?.userData?.pk,wet=(road||gnd)&&!lo;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;'+(road?'attribute vec4 sd;varying vec4 vSd;':'')).replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp4=instanceMatrix*wp4;\n#endif\nvWp=(modelMatrix*wp4).xyz;'+(road?'vSd=sd;':''));
      let f=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWp;${road?'varying vec4 vSd;':''}uniform sampler2D uFl,uAO;uniform highp sampler2D uFS;${gnd?'uniform sampler2D uG,uOld,uON;float gA=0.;':''}uniform float uN,uFR,uFT,uFon;uniform mat4 uFM;uniform vec3 uFC;
${NOISE}
vec2 wuv(){return (vWp.xz-vec2(${BOUNDS.x0.toFixed(1)},${BOUNDS.z0.toFixed(1)}))/vec2(${BOUNDS.w.toFixed(1)},${BOUNDS.h.toFixed(1)});}
float farSh(){float w=smoothstep(uFR*.8,uFR*.97,distance(vWp.xz,uFC.xz))*uFon;if(w<=0.)return 1.;vec3 q=(uFM*vec4(vWp,1.)).xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;float z=q.z-.0016,s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4*uFT;s+=step(z,texture2D(uFS,q.xy+o).r);}return mix(1.,s*.25,w);}
uniform float uSt,uBp;float gMix=0.;float gRgh=1.;${wet?'uniform sampler2D uRef;uniform mat4 uRM;uniform float uRk,uRy;uniform vec3 uHz;':''}`);
      if(rep)f=f.replace('#include <map_fragment>',`vec2 u1=vWp.xz*${(1/rep).toFixed(4)},u2=mat2(.8,.6,-.6,.8)*vWp.xz*${(.73/rep).toFixed(4)}+vec2(.37,.71);gMix=smoothstep(.32,.68,vn(vWp.xz*.55)*.65+vn(vWp.xz*2.3)*.35);
vec3 tc=mix(texture2D(map,u1).rgb,texture2D(map,u2).rgb,gMix);float mac=vn(vWp.xz*.05)*.45+vn(vWp.xz*.21)*.33+vn(vWp.xz*1.1)*.22;tc*=.78+.44*mac;diffuseColor.rgb*=tc;
${road?`{float d=vSd.x,s=vSd.y,L=vSd.z,W=vSd.w,q=abs(d-L);float st=vn(vec2(d*7.,s*.09))*.6+vn(vec2(d*19.,s*.21+7.))*.4;float g1=exp(-q*q*.85),g2=exp(-q*q*.16);
float rb=clamp(g1*(.32+.62*st)+g2*.26*st,0.,.72);diffuseColor.rgb*=1.-rb;gRgh=1.-.34*rb;
float e=smoothstep(W*.6,W,abs(d))*(.35+.85*vn(vec2(d*1.9,s*.35)))*(1.-g1)+.16*smoothstep(.55,.85,vn(vWp.xz*.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.315,.225),clamp(e*.5,0.,.42));
float sm=smoothstep(.035,.0,abs(d+.35+.05*vn(vec2(s*.4,1.))))*smoothstep(.25,.6,vn(vec2(s*.11,3.)));diffuseColor.rgb*=1.-.4*sm;
float sk=smoothstep(.80,.92,vn(vec2(d*3.3+s*.02,s*.035+11.)))*smoothstep(.3,.7,vn(vec2(d*31.,s*.6)));diffuseColor.rgb*=1.-.42*sk;
float pt=step(.955,hh(floor(vec2(s*.11,d*.45+9.))));diffuseColor.rgb*=1.-.12*pt;}`:''}
${gnd?`{vec3 G=texture2D(uG,wuv()).rgb;float n1=vn(vWp.xz*.9)-.5,n2=vn(vWp.xz*4.)-.5,n3=vn(vWp.xz*17.)-.5,px=max(.012,length(fwidth(vWp.xz))*.6);
float red=(G.r-.5)*4.+n3*.03,asp=(G.g-.5)*4.+n2*.22+n3*.12,bed=(G.b-.5)*6.+n2*.5;gA=smoothstep(-px-.05,px+.05,asp);
vec2 u3=vWp.xz*.41,u4=mat2(.8,.6,-.6,.8)*vWp.xz*.3+vec2(.2,.6);vec3 ol=mix(texture2D(uOld,u3).rgb,texture2D(uOld,u4).rgb,gMix)*(.60+.36*mac);float lm=dot(ol,vec3(.33));
float dust=smoothstep(1.5,.1,asp)*smoothstep(-.12,.3,n1+n2*.5)*.62+.10*smoothstep(.1,.4,n1);vec3 sd=diffuseColor.rgb;
float R=smoothstep(-px,px,red)*(1.-.8*smoothstep(.12,.42,n1*.45+n2*.55+n3*.35));vec3 rd=mix(vec3(.245,.098,.100),vec3(.33,.225,.22),smoothstep(-.25,.4,n1*.6+n2*.4))*(.55+2.6*lm);ol=mix(ol,rd,R);
diffuseColor.rgb=mix(sd,mix(ol,sd,dust),gA);gRgh=mix(1.,.9,gA);
float bd=smoothstep(-px,px,bed);vec3 gs=mix(vec3(.085,.115,.030),vec3(.16,.17,.055),n2+.5)*(.7+.6*(n3+.5)),so=vec3(.145,.095,.058)*(.6+.8*(n2+.5));diffuseColor.rgb=mix(diffuseColor.rgb,mix(gs,so,smoothstep(1.,1.5,bed)),bd);}`:''}
${road||gnd?`{float nd=smoothstep(11.,1.2,length(vViewPosition));if(nd>0.){vec2 g=vWp.xz*95.;mat2 g37=mat2(.7986,-.6018,.6018,.7986);float a=vn(g)*.55+vn(g37*g*2.7+3.)*.45;float st=smoothstep(.70,.86,a),ho=smoothstep(.36,.18,a);diffuseColor.rgb*=1.+nd*((st*.75-ho*.62)*uSt);gRgh*=1.-.18*st*nd;}}`:''}
${line?'{float w=vn(vWp.xz*6.)*.55+vn(vWp.xz*23.)*.45;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.10,.10),smoothstep(.62,.8,w)*.8);diffuseColor.rgb*=.8+.2*vn(vWp.xz*1.3);}':''}`)
        .replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP_TANGENTSPACE
vec4 pk4=mix(texture2D(normalMap,u1),texture2D(normalMap,u2),gMix);${gnd?'pk4=mix(pk4,texture2D(uON,vWp.xz*.41),gA);':''}vec3 mapN=vec3(pk4.xy*2.-1.,1.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));float nf=1./(1.+length(vViewPosition)*.035);
${road||gnd?`{float nd=smoothstep(8.,1.,length(vViewPosition));if(nd>0.){mat2 g37=mat2(.7986,-.6018,.6018,.7986);vec2 g=mat2(.9239,-.3827,.3827,.9239)*vWp.xz*95.;float e=.35,a0=vn(g)+.6*vn(g37*g*2.7+3.);mapN.xy+=nd*uSt*vec2(a0-vn(g+vec2(e,0.))-.6*vn(g37*(g+vec2(e,0.))*2.7+3.),-(a0-vn(g+vec2(0.,e))-.6*vn(g37*(g+vec2(0.,e))*2.7+3.)))*.55;}}mapN.xy*=uBp;`:''}normal=normalize(normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz)*mapN.x*${ns.toFixed(2)}*nf-normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz)*mapN.y*${ns.toFixed(2)}*nf+normal*mapN.z);
#endif`).replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*gRgh;').replace('#include <lights_physical_fragment>','#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor=clamp(roughnessFactor*(.45+1.1*pk4.z),.08,1.);\n#endif\n#include <lights_physical_fragment>');
      else{if(pk)f=f.replace('#include <normal_fragment_maps>',PKN).replace('#include <lights_physical_fragment>','#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor=clamp(roughnessFactor*(.5+1.*pk4.z),.06,1.);\n#endif\n#include <lights_physical_fragment>');
        if(!clean)f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{float g1=n3(vWp*.7)*.5+n3(vWp*2.9)*.3+n3(vWp*11.)*.2,sk=vn(vec2((vWp.x+vWp.z)*6.,vWp.y*.5))*vn(vec2((vWp.x-vWp.z)*1.3,vWp.y*.3+4.));diffuseColor.rgb*=.80+.36*g1;diffuseColor.rgb*=1.-.30*smoothstep(.34,.62,sk);
float du=smoothstep(.55,.0,vWp.y)*smoothstep(.25,.7,g1)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.285,.20),du);roughnessFactor=clamp(roughnessFactor*(.72+.56*n3(vWp*5.))+du*.3,.05,1.);}`);}
      f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float fs=farSh();vec2 wu=wuv();float ga=mix(1.,texture2D(uAO,wu).r,smoothstep(1.4,.05,vWp.y));reflectedLight.directDiffuse*=fs*mix(1.,ga,.25);reflectedLight.directSpecular*=fs;reflectedLight.indirectDiffuse*=ga;reflectedLight.indirectSpecular*=ga;
vec2 od=abs(wu-.5);float fl=mix(1.,texture2D(uFl,wu).r*3.7*smoothstep(.56,.47,max(od.x,od.y))+.05,uN);${sss?`
#if NUM_DIR_LIGHTS>0
{float bk=max(0.,dot(-normal,directionalLights[0].direction));reflectedLight.directDiffuse+=directionalLights[0].color*fs*bk*diffuseColor.rgb*vec3(${sss.join(',')})*.3183;}
#endif
`:''}${skin?`
#if NUM_DIR_LIGHTS>0
{float nl=dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=directionalLights[0].color*fs*(max(0.,(nl+.45)/1.45)-max(0.,nl))*diffuseColor.rgb*vec3(1.,.34,.2)*.3183;}
#endif
`:''}reflectedLight.directDiffuse*=fl;reflectedLight.indirectDiffuse*=mix(1.,.12+.88*min(fl,1.3),uN);reflectedLight.indirectSpecular*=mix(1.,.25+.75*min(fl,1.),uN);reflectedLight.directSpecular*=fl;}`);
      if(wet)f=f.replace('#include <opaque_fragment>',`if(uRk>0.){float hy=smoothstep(.30,.08,abs(vWp.y-uRy));if(hy>0.){vec3 vv=normalize(cameraPosition-vWp);float F=.03+.97*pow(1.-clamp(vv.y,0.,1.),5.);vec4 rp=uRM*vec4(vWp,1.);vec3 wn=inverseTransformDirection(normal,viewMatrix);vec4 rf=texture2D(uRef,rp.xy/rp.w+vec2(wn.x*.018,wn.z*.05));float gl=(1.25-.85*roughnessFactor)${gnd?'*gA':''};float rk=F*gl*hy*uRk*.50;outgoingLight=max(outgoingLight*(1.-.55*rf.a*min(1.,rk*1.6)),outgoingLight+min(rf.rgb-rf.a*uHz*.75,vec3(1.1))*rk);}}
#include <opaque_fragment>`);
      s.fragmentShader=f;};m.customProgramCacheKey=()=>'fx'+(pk?'p':'')+(sss?'s'+sss.join():'')+(skin?'k':'')+(clean?'c':'')+rep+(gnd?'g':'')+(road?'r':'')+(line?'l':'')+ns;return m;};
  const Mt=THREE.MeshStandardMaterial,ns=a=>new THREE.Vector2(a,a),po=(f,u)=>({polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:u}),gd=(o,q)=>fx(new Mt(o),q);
  const M={road:gd({map:S.road_c,color:new THREE.Color(.98,.86,.82),normalMap:S.road_n,roughness:.9,...po(-2,-4)},{rep:2.1,road:1,ns:.8}),
    old:gd({map:S.old_c,normalMap:S.old_n,roughness:.95,...po(0,0)},{rep:2.4,ns:1.2}),
    red:gd({map:S.red_c,normalMap:S.road_n,roughness:.78,side:2,...po(-1,-2)},{rep:3.4,ns:1.1}),green:gd({map:S.green_c,roughness:.88,side:2,...po(-1,-2)},{rep:3.4}),
    sand:gd({map:S.sand_c,normalMap:S.sand_n,roughness:1,...po(4,40)},{rep:3.1,ns:1.5}),gnd:gd({map:S.sand_c,normalMap:S.sand_n,roughness:1,...po(4,40)},{rep:3.1,ns:1.5,gnd:1}),gndR:gd({map:S.sand_c,normalMap:S.sand_n,roughness:1,side:2,...po(-1,-2)},{rep:3.1,ns:1.5,gnd:1}),
    hatch:gd({map:S.conc_c,color:new THREE.Color(1.15,1.02,.62),roughness:.8,...po(-3,-6)},{rep:1.5,line:1}),tile:fx(new Mt({map:S.tile,normalMap:S.conc_n,normalScale:ns(.6),roughness:.7,side:2,...po(-4,-8)})),paver:gd({map:S.paver,roughness:1,...po(1,4)},{rep:5}),
    line:gd({map:S.conc_c,color:new THREE.Color(1.5,1.48,1.42),roughness:.72,...po(-4,-8)},{rep:1.5,line:1}),
    kerb:fx(new Mt({map:S.kerb_c,normalMap:S.conc_n,normalScale:ns(.8),roughness:.66,side:2,...po(-4,-8)})),
    conc:fx(new Mt({map:S.conc_c,normalMap:S.conc_n,color:0xd8d2c6,roughness:.93,side:2})),white:fx(new Mt({map:S.conc_c,color:new THREE.Color(1.45,1.42,1.38),roughness:.62})),
    steel:fx(new Mt({color:0x85888b,roughness:.5,metalness:.8,side:2})),dark:fx(new Mt({color:0x1a1b1d,roughness:.7})),canopy:fx(new Mt({color:0xd8c29a,normalMap:S.cloth_n,normalScale:ns(.5),roughness:.92,side:2}),{sss:['.62','.50','.30'],clean:1}),
    block:fx(new Mt({map:S.block,normalMap:S.blockN,normalScale:ns(1),roughness:.5,side:2})),tyres:fx(new Mt({map:S.tyres,normalMap:S.tyresN,normalScale:ns(1.2),roughness:.85,side:2})),
    banner:fx(new Mt({map:S.banner,normalMap:S.cloth_n,normalScale:ns(.3),roughness:.66,side:2}),{sss:['.30','.24','.18']}),roof:fx(new Mt({color:0x93a3b0,roughness:.5,metalness:.4})),glass:fx(new Mt({color:0x14212a,roughness:.07,metalness:.75})),lamp:new Mt({color:0x24262a,roughness:.6,emissive:0xf3f6ff,emissiveIntensity:0})};
  W.M=M;
  // ---- height field ----
  const br=(s)=>s>=283&&s<=323;               // the bridge deck is its own structure
  const pts=[];for(let i=0;i<I.n;i+=2)if(!br(i))pts.push([I.x[i],I.z[i],I.y[i],I.y[i]>.05&&i>330?12.6:I.y[i]>.05?4.6:I.y[i]<-.02?8.4:7]);
  for(let i=0;i<D.n;i+=2)if(i>350&&i<440||i>712&&i<925)pts.push([D.x[i],D.z[i],D.y[i],6]);
  const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const height=(x,z)=>{let bq=9,by=0,up=0,tun=0;for(const p of pts){const q=Math.hypot(x-p[0],z-p[1]);
      if(p[2]<-.02&&q<8.4){if(!tun||p[2]<tun)tun=p[2];}
      const r=q/p[3];if(r<1&&r<bq){bq=r;by=p[2];}else if(p[2]>.03)up=Math.max(up,p[2]*(1-sm((q-p[3])/(p[2]*2.4+2))));}
    return tun||(bq<1?by:up);};
  W.height=height;
  {const cell=lo?1.7:1.2,nx=Math.round(BOUNDS.w/cell),nz=Math.round(BOUNDS.h/cell),geo=new THREE.PlaneGeometry(BOUNDS.w,BOUNDS.h,nx,nz);geo.rotateX(-Math.PI/2);geo.translate(BOUNDS.x0+BOUNDS.w/2,0,BOUNDS.z0+BOUNDS.h/2);
    const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h-.03);uv.setXY(i,x,z);}geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,M.gnd);m.receiveShadow=true;g.add(m);
    const far=new THREE.Mesh(new THREE.RingGeometry(120,1500,48,3),fx(new THREE.MeshStandardMaterial({map:S.sand_c,color:0xe9dfd0,roughness:1}),{rep:9}));far.rotation.x=-Math.PI/2;far.position.y=-.35;g.add(far);W.far=far;}
  // ---- ribbons ----
  const add=(geo,mat,rs=true,cs=false,par=g)=>{const m=new THREE.Mesh(geo,mat);m.receiveShadow=rs;m.castShadow=cs;par.add(m);return m;};
  function strip(T,s0,s1,prof,o={}){ // prof(s) -> [[d,dy],...]
    const P=[],U=[],C=[],X=[];let rows=0,cols=0;const st=o.step||1;
    for(let s=s0;s<=s1+1e-6;s+=st){const i=mod(Math.round(s),T.n),h=T.h[i],f=prof(s,i);cols=f.length;
      for(const q of f){const x=T.x[i]-Math.sin(h)*q[0],z=T.z[i]+Math.cos(h)*q[0];P.push(x,T.y[i]+q[1],z);if(o.uvS)U.push(q[2],s/o.uvS);else if(o.keep)U.push((q[1]+Math.abs(q[0])*.4)*.4,s*.4);else U.push(x,z);if(o.col)C.push(q[0],s,T.d[i],T.w[i]);}rows++;}
    for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){const a=r*cols+c,b=a+1,d=a+cols,e=d+1;X.push(a,d,b,b,d,e);}
    // winding: columns run left to right, rows forward
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(o.col)G.setAttribute('sd',new THREE.Float32BufferAttribute(C,4));
    const idx=[];for(let k=0;k<X.length;k+=3)idx.push(X[k],X[k+2],X[k+1]);G.setIndex(idx);G.computeVertexNormals();
    if(G.attributes.normal.getY(0)<0&&!o.keep){for(let k=0;k<idx.length;k+=3){const t=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=t;}G.setIndex(idx);G.computeVertexNormals();}
    return G;}
  const lat=T=>(s,i)=>{const w=T.w[i],r=[];for(let k=0;k<=14;k++)r.push([(-1+k/7)*w,0]);return r;};
  const roadB=[strip(I,0,I.n,lat(I),{col:1})];
  const DR=[[352,440],[716,930]];
  const dl=new THREE.Group();g.add(dl);
  const drG=DR.map(([a,b])=>strip(D,a,b,(s,i)=>lat(D)(s,i).map(q=>[q[0],-.006]),{col:1}));
  add(mergeGeometries([...roadB,...drG]),M.road);
  // tarmac apron at the top and the paved infield areas
  const poly=(pp,mat,y)=>{const sh=new THREE.Shape(pp.map(p=>{const q=px(...p);return new THREE.Vector2(q[0],-q[1]);})),G=new THREE.ShapeGeometry(sh);G.rotateX(-Math.PI/2);G.translate(0,y,0);const p=G.attributes.position,u=G.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i),p.getZ(i));return add(G,mat);};
  // yellow hatching painted on the infield tarmac
  {const Q=[[[949,692],[1029,714],[1084,783],[1074,810],[1046,794],[996,788],[965,761],[952,736]],[[1065,714],[1106,704],[1130,689],[1247,832],[1171,856],[1099,767]],[[1078,818],[1112,822],[1146,862],[1101,894],[1096,855],[1087,830]],[[1213,753],[1240,749],[1271,730],[1293,709],[1305,714],[1318,745],[1340,789],[1262,816]]],G=[],an=68*Math.PI/180,dx=Math.cos(an),dy=-Math.sin(an),nx=-dy,ny=dx;
    for(const q of Q){const D=q.map(p=>p[0]*nx+p[1]*ny),lo2=Math.min(...D),hi2=Math.max(...D);for(let o=lo2+2;o<hi2;o+=6.3){const X=[];for(let i=0;i<q.length;i++){const j=(i+1)%q.length,u=(o-D[i])/(D[j]-D[i]);if(u>=0&&u<1){const p=[q[i][0]+(q[j][0]-q[i][0])*u,q[i][1]+(q[j][1]-q[i][1])*u];X.push(p[0]*dx+p[1]*dy);}}X.sort((a,b)=>a-b);for(let k=0;k+1<X.length;k+=2){const c=(t,s)=>px(o*nx+t*dx+s*nx,o*ny+t*dy+s*ny),e=.62,A=c(X[k],-e),B=c(X[k],e),C=c(X[k+1],-e),E=c(X[k+1],e);G.push(A[0],-.012,A[1],B[0],-.012,B[1],C[0],-.012,C[1],B[0],-.012,B[1],E[0],-.012,E[1],C[0],-.012,C[1]);}}
      for(let i=0;i<q.length;i++){const a=px(...q[i]),b=px(...q[(i+1)%q.length]),l=Math.hypot(b[0]-a[0],b[1]-a[1]),ox=-(b[1]-a[1])/l*.05,oz=(b[0]-a[0])/l*.05;G.push(a[0]-ox,-.011,a[1]-oz,a[0]+ox,-.011,a[1]+oz,b[0]-ox,-.011,b[1]-oz,a[0]+ox,-.011,a[1]+oz,b[0]+ox,-.011,b[1]+oz,b[0]-ox,-.011,b[1]-oz);}}
    const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(G,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(G.map((_,i)=>i%3==1?1:0),3));g2.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(G.length/3*2),2));M.hatch.side=2;add(g2,M.hatch);}
  // run-off
  const tap=(s,a,b,w)=>{const t=Math.min((s-a)/12,(b-s)/12,1);return w*sm(Math.max(0,t));};
  const byT={red:[],grey:[],green:[],skirt:[]},surfPolys=[];
  for(const [l,sd,a,b,inn,wd,ty] of RUNOFF){const T=l=='intl'?I:D;
    const f=(s,i)=>{const w=T.w[i]+inn*(inn?sm(Math.min((s-a+14)/14,(b-s+14)/14,1)):1),q=tap(s,a,b,wd),A=[sd*(w-.02),ty=='red'?-.012:-.02],B=[sd*(w+q),ty=='red'?-.012:-.02];return sd>0?[A,B]:[B,A];};
    byT[ty].push(strip(T,a,b,f));surfPolys.push([T,a,b,f,ty]);
    if(T.y[mod(a+4,T.n)]>.1||T.y[mod(b-4,T.n)]>.1)byT.skirt.push(strip(T,a,b,(s,i)=>{const q=f(s,i),e=sd>0?q[1]:q[0];return[[e[0],e[1]],[e[0]+sd*.05,-T.y[i]-.4]];},{keep:1}));}
  for(const k of['red','grey','green'])if(byT[k].length)add(mergeGeometries(byT[k]),M.gndR);if(byT.skirt.length)add(mergeGeometries(byT.skirt),M.conc);
  // edge lines and kerbs
  const lines=[],edge=(T,a,b)=>{for(const q of[-1,1])lines.push(strip(T,a,b,(s,i)=>[[q*(T.w[i]-.02)-.06,.004],[q*(T.w[i]-.02)+.06,.004]]));};edge(I,0,I.n);edge(D,756,925);
  for(const d of[-2.75,-.2,2.35])lines.push(strip(I,1160,1240,()=>[[d-.05,.0045],[d+.05,.0045]]));
  // start line and grid boxes
  lines.push(strip(I,-.2,.2,(s,i)=>[[-I.w[i],.005],[I.w[i],.005]],{step:.4}));
  const box=(s,d,open)=>{const G=[],i=mod(Math.round(s),I.n),h=I.h[i],o=pos(I,s,0,{}),bar=(a,b,c1,d1)=>{const q=new THREE.PlaneGeometry(c1-a,d1-b);q.rotateX(-Math.PI/2);q.translate((a+c1)/2,0,(b+d1)/2);q.rotateY(-h);q.translate(o.x,o.y+.005,o.z);G.push(q);};
    bar(-.05,d-1.05,.05,d+1.05);if(open){bar(-.9,d-1.05,0,d-.97);bar(-.9,d+.97,0,d+1.05);}else{bar(-3.95,d-1.05,0,d-.97);bar(-3.95,d+.97,0,d+1.05);bar(-4,d-1.05,-3.9,d+1.05);}return G;};
  for(let k=0;k<22;k++)for(const r of[0,1])lines.push(...box(-1.2-k*3.95-r*1.97,r?1.75:-1.75,k>11).map(q=>{q.deleteAttribute('normal');q.computeVertexNormals();return q;}));
  add(mergeGeometries(lines.map(q=>{const n=q.index?q.toNonIndexed():q;return n;})),M.line);
  const kerbs=[],tiles=[];const near=(T,p)=>{const q=px(...p);let b=0,m=1e9;for(let i=0;i<T.n;i++){const e=(T.x[i]-q[0])**2+(T.z[i]-q[1])**2+(T.id=='intl'&&i>640&&i<680?0:0);if(e<m){m=e;b=i;}}return b;};
  const kerb=(T,a,b,sd,tl)=>{const W2=tl?1.3:.9,f=(s,i)=>{const w=T.w[i],t=sm(Math.min((s-a)/2,(b-s)/2,1)),q=tl?[[sd*(w-.02),.004,0],[sd*(w+.3),.022*t+.002,.23],[sd*(w+1),.028*t+.002,.77],[sd*(w+W2),.002,1]]:[[sd*(w-.02),.004,0],[sd*(w+.22),.03*t+.002,.25],[sd*(w+.55),.05*t+.002,.6],[sd*(w+.9),.012*t,1]];return sd>0?q:q.reverse();};(tl?tiles:kerbs).push(strip(T,a,b,f,{uvS:tl?2.4:2}));surfPolys.push([T,a,b,(s,i)=>{const q=f(s,i);return[q[0],q[3]];},'kerb']);};
  for(const [l,sd,p,q,ty] of KERBS){const T=l=='I'?I:D;let a=near(T,p),b=near(T,q);if(T==I&&p[0]==640&&p[1]==612){a=616;b=630;}if(b<a)b+=T.n;if(b-a>70)continue;kerb(T,a-1,b+1,sd,ty=='tile');}
  if(tiles.length)add(mergeGeometries(tiles),M.tile);
  const km=add(mergeGeometries(kerbs),M.kerb);
  // ---- bridge and tunnel ----
  const st=[];const deck=strip(I,282,324,(s,i)=>[[-3.95,-.05],[-3.95,-.62],[3.95,-.62],[3.95,-.05]],{keep:1});st.push(deck);
  for(const q of[-1,1])st.push(strip(I,264,338,(s,i)=>{const w=I.w[i]+.5+(s<272?(272-s)*.06:s>330?(s-330)*.06:0),h=.62*sm(Math.min((s-262)/8,(340-s)/8,1));return[[q*w,-.75],[q*w,h],[q*(w+.24),h],[q*(w+.24),-.75]];},{keep:1}));
  const top=(s,q)=>{let h=0;for(const k of[9.6,10.6,11.8]){const p=pos(I,s,q*k,{});h=Math.max(h,height(p.x,p.z));}return h;};const caps=[];
  for(const q of[-1,1])caps.push(strip(I,606,q>0?664:676,(s,i)=>{const e=pos(I,s,q*11.4,{}),h=height(e.x,e.z),w=top(s,q);const a=[q*5.45,Math.max(w,.02)+.02-I.y[i]],b=[q*8.6,(w+h)/2-I.y[i]],c=[q*11.6,h-.12-I.y[i]];return q>0?[a,b,c]:[c,b,a];}));add(mergeGeometries(caps),M.gndR);
  for(const q of[-1,1])st.push(strip(I,612,q>0?664:676,(s,i)=>{const under=Math.abs(s-647.5)<5.4,h=under?1.94-I.y[i]:Math.max(top(s,q)-I.y[i]+.35,Math.abs(I.y[i])>.03?.45-I.y[i]:.02);return[[q*5.12,-.1],[q*5.12,h],[q*5.5,h],[q*5.5,-.1]];},{keep:1}));
  st.push(strip(I,641,654,(s,i)=>[[-5.6,3.24],[5.6,3.24]],{keep:1}));
  // abutments fill the ground between ramp and tunnel wall
  for(const [a,b] of [[270,296.5],[308,334]])for(const q of[-1,1])st.push(strip(I,a,b,(s,i)=>[[q*(I.w[i]+.7),-.06],[q*(I.w[i]+.75),-I.y[i]-1.4]],{keep:1}));
  const bm=add(mergeGeometries(st),M.conc,true,true);
  // one drum: three tyres bolted together and painted
  const mkDrum=q=>{const p=[[.15,.03]];for(let t=0;t<3;t++){const y=t*.166;if(q==2)p.push([.235,y+.004],[.283,y+.022],[.3,y+.058],[.3,y+.108],[.283,y+.144],[.235,y+.162]);else if(q)p.push([.24,y+.004],[.297,y+.05],[.297,y+.116],[.24,y+.162]);else p.push([.262,y+.003],[.298,y+.083],[.262,y+.163]);}p.push([.15,.47]);const n=[7,10,18][q],g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),n),c=[],P=g.attributes.position,u=g.attributes.uv;for(let i=0;i<P.count;i++){const r=Math.hypot(P.getX(i),P.getZ(i)),y=P.getY(i),k=(r<.2?.12:r<.27?.36:r<.29?.8:1)*(.8+.2*Math.min(1,y/.2));c.push(k,k,k);u.setXY(i,u.getX(i)*1.3,y*1.4);}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;},drum=mkDrum(lo?1:2),drumF=mkDrum(0);W.lod=[];
  M.drum=fx(new Mt({map:S.conc_c,color:new THREE.Color(1.75,1.72,1.72),normalMap:S.conc_n,normalScale:ns(.5),vertexColors:true,roughness:.62,side:2}));M.wwall=fx(new Mt({map:S.wwall,normalMap:S.conc_n,normalScale:ns(.4),roughness:.7,side:2}));M.board=fx(new Mt({map:S.board,normalMap:S.cloth_n,normalScale:ns(.2),roughness:.6,side:2}));
  // ---- barriers per layout ----
  const wallMesh=(w)=>{const P=[],U=[],X=[],H={blocks:.62,tyres:0,banner:1.12,rail:.85,ramp:.80,conc:0,wall:.92,board:1.02}[w.kind];if(!H)return null;const T=w.kind=='banner'||w.kind=='ramp'||w.kind=='board'?.08:w.kind=='rail'?.12:w.kind=='wall'?.2:.42,rep={blocks:2,banner:14,ramp:10,rail:4,wall:4,board:10}[w.kind];let L=0;const n=w.pts.length;
    const N=[];for(let i=0;i<n;i++){const a=w.pts[Math.max(0,i-1)],b=w.pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],q=Math.hypot(dx,dz)||1;N.push([-dz/q,dx/q]);}
    const ex=[];w.pts.forEach((p,i)=>{if(i)L+=Math.hypot(p[0]-w.pts[i-1][0],p[1]-w.pts[i-1][1]);const y=w.level==1?p[2]:Math.max(height(p[0],p[1]),w.pts[0].length>2?(p[2]>0?0:p[2]):0)-.05,u=L/rep;
      const f=T/2,q=N[i];for(const [o,h,v] of [[-f,0,0],[-f*.9,H,.95],[f*.9,H,1],[f,0,0]]){P.push(p[0]+q[0]*o,y+h,p[1]+q[1]*o);U.push(u,v);}});
    for(let i=0;i<n-1;i++)for(let c=0;c<3;c++){const a=i*4+c,b=a+1,d=a+4,e=d+1;X.push(a,b,d,b,e,d);}const s=P.length/3;for(const i of[0,n-1]){const b=i*4;X.push(b,b+1,b+2,b,b+2,b+3);}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(X);const nn=G.toNonIndexed();if(['banner','board','ramp'].includes(w.kind)){const u=nn.attributes.uv;for(let i=0;i<(n-1)*18;i++)if(i%18<6)u.setX(i,-u.getX(i));}nn.computeVertexNormals();return nn;};
  for(const k in M)if(['block','tyres','banner','steel'].includes(k))M[k].side=2;
  const dense=w=>{const o=[];for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],b=w.pts[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/2));for(let j=0;j<n;j++)o.push(a.map((v,k)=>v+(b[k]-v)*j/n));}o.push(w.pts.at(-1));return{...w,pts:o};};
  for(const id of['intl','drop']){const G=new THREE.Group();g.add(G);W.layouts[id]=G;const by={};for(const w of getWalls(id)){const q=wallMesh(dense(w));if(q)(by[w.kind]??=[]).push(q);}
    // painted tyre stacks, each one real geometry, in the circuit's blue, white and red blocks
    {const P=[];for(const w of getWalls(id))if(w.kind=='tyres'){let c=0,n=0;const pat={bwr:['#21478f','#d9d6ce','#a81f28'],rw:['#a81f28','#d9d6ce'],wbwr:['#dcd9d2','#243f86','#dcd9d2','#a81f28']}[w.col||'rw'];for(let i=1;i<w.pts.length;i++){const a=w.pts[i-1],b=w.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(;c<L;c+=.605){const x=a[0]+(b[0]-a[0])*c/L,z=a[1]+(b[1]-a[1])*c/L,co=pat[(n++/6|0)%pat.length];P.push([x,z,height(x,z)-.03,co]);}c-=L;}}
      const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e4=new THREE.Euler(),c4=new THREE.Color();for(let o=0;o<P.length;o+=24){const Q=P.slice(o,o+24),im=new THREE.InstancedMesh(drum,M.drum,Q.length*2);Q.forEach((p,i)=>{for(const j of[0,1]){const k=i*2+j;q4.setFromEuler(e4.set((rnd()-.5)*.035,rnd()*6.28,(rnd()-.5)*.035));const s=.975+rnd()*.04;m4.compose(new V(p[0]+(rnd()-.5)*.035,p[2]+j*.5,p[1]+(rnd()-.5)*.035),q4,new V(s,1,s));im.setMatrixAt(k,m4);im.setColorAt(k,c4.set(p[3]).multiplyScalar(.72+rnd()*.32));}});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();G.add(im);const fr=new THREE.InstancedMesh(drumF,M.drum,Q.length*2);fr.instanceMatrix=im.instanceMatrix;fr.instanceColor=im.instanceColor;fr.castShadow=fr.receiveShadow=true;fr.boundingSphere=im.boundingSphere.clone();fr.visible=false;G.add(fr);W.lod.push([im,fr,im.boundingSphere]);}}
    for(const k in by)add(mergeGeometries(by[k]),{blocks:M.block,banner:M.banner,ramp:M.banner,rail:M.steel,wall:M.wwall,board:M.board}[k],true,true,G);}
  // ---- buildings ----
  const bx=[];const B=(cx,cz,w,h,d,rot,mat,y=0)=>{const q=new THREE.BoxGeometry(w,h,d),u=q.attributes.uv;q.rotateY(-rot);q.translate(cx,y+h/2,cz);(bx[mat]??=[]).push(q);return q;};
  const A=px(745,1172),E=px(1318,962),rot=Math.atan2(E[1]-A[1],E[0]-A[0]),len=Math.hypot(E[0]-A[0],E[1]-A[1]),ux=Math.cos(rot),uz=Math.sin(rot),vx=-uz,vz=ux; // v points away from the track
  const at=(u,v)=>[A[0]+ux*u+vx*v,A[1]+uz*u+vz*v];
  {let c=at(len/2,6.5);const q=B(c[0],c[1],len,3.7,8,rot,'garage');const u=q.attributes.uv,p=q.attributes.position;for(let i=0;i<u.count;i++){const f=Math.floor(i/4);if(f==4||f==5)u.setXY(i,u.getX(i)*Math.round(len/9),u.getY(i));else u.setXY(i,.02,.98);}
    c=at(len/2,5.6);B(c[0],c[1],len+1,.35,10.4,rot,'white',3.7);
    for(let k=0;k<=26;k++){const e=at(len*k/26,.75);B(e[0],e[1],.05,1.05,.05,rot,'dark',4.05);}for(const h of[4.55,5.05]){c=at(len/2,.75);B(c[0],c[1],len,.05,.05,rot,'dark',h);}
    // shade sails over the viewing terrace
    const sails=[];for(let k=0;k<7;k++){const u0=len*k/7+.6,u1=len*(k+1)/7-.6,n=8,P=[],X=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=i/n,b=j/n,e=at(u0+(u1-u0)*a,1.6+8.6*b);P.push(e[0],7.1+1.5*Math.sin(b*Math.PI)*(.55+.45*Math.abs(2*a-1))+b*.9,e[1]);}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;X.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(X);G.computeVertexNormals();sails.push(G);
      for(const q of[1.7,10]){const e=at(u0,q);B(e[0],e[1],.12,3.4+(q>5?.7:0),.12,rot,'white',4.05);}}add(mergeGeometries(sails),M.canopy,true,true);
    c=at(len/2,18);}
  const bb=(a,b,c,d,h,mat,r=0,y=0)=>{const p=px(a,b),q=px(c,d);return B((p[0]+q[0])/2,(p[1]+q[1])/2,Math.abs(q[0]-p[0]),h,Math.abs(q[1]-p[1]),r,mat,y);};
  // start gantry
  {const h=I.h[21],c=pos(I,21,0,{});for(const q of[-1,1]){const p=pos(I,21,q*(q>0?6.6:7.6),{});B(p.x,p.z,.35,5.4,.35,h,'white');}const q=new THREE.BoxGeometry(.5,1.25,14.6);q.rotateY(-h);q.translate(c.x,5.2,c.z);(bx.gantry??=[]).push(q);W.gantry={x:c.x,z:c.z,h};
    const cc=document.createElement('canvas');cc.width=1024;cc.height=100;const x=cc.getContext('2d');x.fillStyle='#f3f1ec';x.fillRect(0,0,1024,100);x.fillStyle='#22262e';x.font='italic 800 58px Kanit, Verdana, sans-serif';x.textBaseline='middle';x.fillText('KARTDROME TRAINER',60,54);[['#c8262d',800],['#1f2a5a',870],['#c8262d',940]].forEach(([k,a])=>{x.fillStyle=k;x.beginPath();x.moveTo(a+24,0);x.lineTo(a+64,0);x.lineTo(a+40,100);x.lineTo(a,100);x.fill();});M.gantry=fx(new Mt({map:tex(cc),roughness:.55}));}
  // hooped steel light arches along the pit side, and floodlight masts
  const lampsP=[];const mast=(a,b,h=17)=>{const p=px(a,b);const c=new THREE.CylinderGeometry(.11,.2,h,8);c.translate(p[0],h/2,p[1]);(bx.steel??=[]).push(c);const hd=new THREE.BoxGeometry(2.6,.7,.35);const an=Math.atan2(-p[1],-p[0]);hd.rotateY(-an+Math.PI/2);hd.translate(p[0],h,p[1]);(bx.lamp??=[]).push(hd);lampsP.push([p[0],h-.1,p[1]]);};
  for(const [a,b] of [[95,-72],[42,-45],[77,-16],[90,21],[20,50],[-54,73],[-3,31],[48,-117],[-113,-62],[-113,-20],[-89,-104],[143,-93],[-114,40],[-100,92],[-36,94],[-66,-56],[60,-20],[-18,30],[136,-40]].map(p=>[p[0]/SC+960,p[1]/SC+607]))mast(a,b);
  for(const s of[1186,28,66]){const c=pos(I,s,-9.4,{}),h=I.h[mod(s,I.n)],pth=new THREE.CatmullRomCurve3([[0,0],[0,4.6],[.35,5.5],[1.3,5.9],[7.5,6]].map(([d,y])=>new V(c.x-Math.sin(h)*d,y,c.z+Math.cos(h)*d)));const G=new THREE.TubeGeometry(pth,24,.13,8);(bx.steel??=[]).push(G);}
  M.redp=fx(new Mt({color:0x9d1f25,roughness:.6}));M.garage=fx(new Mt({map:S.garage,normalMap:S.conc_n,normalScale:ns(.3),roughness:.78}));
  for(const k in bx)if(M[k])add(mergeGeometries(bx[k].map(q=>q.index?q.toNonIndexed():q)),M[k],true,true);
  const VM=buildVenue({g,S,fx,add,I,height,lo,lampsP,banner:M.banner});
  {
    // boulevard: lamp posts and parked cars behind the terrace
    const cars=[],cg=[];const car=(x,z,r)=>{const p=[];const b=(w,h,d,ox,oy)=>{const q=new THREE.BoxGeometry(w,h,d,6,3,4),v=q.attributes.position;for(let i=0;i<v.count;i++){const X=v.getX(i)/w*2,Y=v.getY(i)/h*2,Z=v.getZ(i)/d*2,k=Y>0?(oy>.8?.72:.96):1;v.setXYZ(i,v.getX(i)*(1-.06*Z*Z)*(Y>0&&oy>.8?.74:1),v.getY(i)*(1-.12*X*X),v.getZ(i)*(1-.1*X*X)*k);}q.computeVertexNormals();q.translate(ox,oy,0);q.rotateY(r);q.translate(x,0,z);return q;};cars.push(b(4.5,.72,1.8,0,.62));cg.push(b(2.5,.62,1.55,-.15,1.2));for(const X of[-1.4,1.4])for(const Z of[-.8,.8]){const w=new THREE.CylinderGeometry(.33,.33,.22,14);w.rotateX(1.5708);w.translate(X,.33,Z);w.rotateY(r);w.translate(x,0,z);cg.push(w);}};
    for(let i=0;i<13;i++)if(i%4!=3){const p=px(1842,120+i*62);car(p[0],p[1],0);}for(let i=0;i<7;i++){const p=px(70+i*0,880+i*22);car(p[0]-6,p[1],.12);}
    const cm=(c)=>fx(new Mt({color:c,roughness:.22,metalness:.35}));[0xd9d8d4,0x22262c,0x8b1f23].forEach((c,j)=>{const L=cars.filter((_,i)=>i%3==j);if(L.length)add(mergeGeometries(L),cm(c),true,true);});add(mergeGeometries(cg),M.glass,true,true);}
  // ---- planting ----
  {const c=new THREE.PlaneGeometry(1.5,1.35),c2=c.clone();c2.rotateY(1.05);const c3=c.clone();c3.rotateY(2.1);const cg=mergeGeometries([c,c2,c3]);const N=cg.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,1,0);M.leaf=fx(new Mt({map:S.leaf,alphaTest:.5,side:2,roughness:.6,color:0xffffff}),{sss:['.55','.80','.18'],clean:1});
    const P=[];const bed=(cx,cy,rx,ry,n,ex=0)=>{for(let k=0;k<n;k++){const a=rnd()*6.28,r=Math.sqrt(rnd());const p=px(cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r);P.push([p[0],height(p[0],p[1])+.45,p[1],.7+rnd()*.7]);}};
    const k=lo?.8:1.5;const inP=(q,x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!=(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c;};
    for(const [q,n,m] of[[[[672,300],[780,222],[850,280],[845,320],[800,295],[720,295]],80,.7],[[[880,372],[905,356],[936,372],[955,430],[950,480],[926,520],[880,538],[850,540],[878,480],[890,425]],150,1],[[[804,738],[828,754],[846,768],[853,810],[851,880],[831,936],[786,984],[712,1008],[752,990],[776,945],[776,800]],170,1]]){const X=q.map(p=>p[0]),Y=q.map(p=>p[1]);for(let i=0,c=0;c<n*k&&i<4000;i++){const a=Math.min(...X)+rnd()*(Math.max(...X)-Math.min(...X)),b=Math.min(...Y)+rnd()*(Math.max(...Y)-Math.min(...Y));if(!inP(q,a,b))continue;c++;const p=px(a,b);P.push([p[0],height(p[0],p[1])+.28,p[1],.42+rnd()*.5*m]);}}for(let i=0;i<150*k;i++){const t=rnd(),p=px(330+70*t+rnd()*22-(t*t*20),1120-1050*t);P.push([p[0],.4,p[1],.7+rnd()*.9]);}
    const im=new THREE.InstancedMesh(cg,M.leaf,P.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),col=new THREE.Color();P.forEach((p,i)=>{q.setFromAxisAngle(new V(0,1,0),rnd()*6.3);m.compose(new V(p[0],p[1],p[2]),q,new V(p[3],p[3],p[3]));im.setMatrixAt(i,m);im.setColorAt(i,col.setHSL(.17+rnd()*.06,.18,.55+rnd()*.35));});im.castShadow=true;im.receiveShadow=true;g.add(im);
    // date palms
    const tr=[],fr=[];const palm=(x,z,h)=>{const t=new THREE.CylinderGeometry(.17,.25,h,12);{const u=t.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.5,u.getY(i)*h/1.4);}t.translate(x,h/2,z);tr.push(t);for(let i=0;i<26;i++){const a=i/13*6.28+rnd()*.35,dr=i<13?.05+rnd()*.5:.7+rnd()*.75,L=2.5+rnd()*.8,seg=7,Pp=[],Uv=[],X=[];for(let j=0;j<=seg;j++){const u=j/seg,r=L*u*(1-.12*u*dr),y=h+.25+Math.sin(u*1.7)*.7*(1.2-dr)-u*u*dr*1.7;for(const s of[-1,1]){Pp.push(x+Math.cos(a)*r-Math.sin(a)*s*.5,y-Math.abs(s)*.1,z+Math.sin(a)*r+Math.cos(a)*s*.5);Uv.push(s*.5+.5,1-u);}}for(let j=0;j<seg;j++){const b=j*2;X.push(b,b+1,b+2,b+1,b+3,b+2);}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));G.setIndex(X);G.computeVertexNormals();fr.push(G);}};
    for(const [a,b] of [[330,1060],[322,960],[318,820],[330,700],[345,560],[352,430],[372,300],[420,130],[1800,140],[1806,260],[1800,480],[1790,620],[1786,740],[1800,900],[1700,900],[1705,960],[770,250],[905,430],[815,860]]){const p=px(a,b);palm(p[0],p[1],4.5+rnd()*2.6);}
    add(mergeGeometries(tr),fx(new Mt({map:S.bark,roughness:1})),true,true);add(mergeGeometries(fr),fx(new Mt({map:S.frond,alphaTest:.4,side:2,roughness:.5}),{sss:['.60','.85','.18'],clean:1}),true,true);}
  // spectators and marshals
  {const cap=(r,l,x,y,z,rx=0,rz=0)=>{const g=new THREE.CapsuleGeometry(r,l,lo?1:4,lo?6:10);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);return g;};const topG=mergeGeometries([(()=>{const g=new THREE.CapsuleGeometry(.155,.34,lo?2:5,lo?8:12);g.scale(1.18,1,.72);g.translate(0,1.2,0);return g;})(),cap(.052,.24,-.225,1.24,.02,.1,-.14),cap(.052,.24,.225,1.24,.02,.1,.14)]),legG=mergeGeometries([cap(.078,.7,-.09,.46,0),cap(.078,.7,.09,.46,0),cap(.05,.12,-.09,.05,.05,1.57),cap(.05,.12,.09,.05,.05,1.57)]),skin=mergeGeometries([(()=>{const g=new THREE.SphereGeometry(.105,lo?8:14,lo?6:12);g.scale(.88,1.15,1);g.translate(0,1.62,0);return g;})(),cap(.05,.06,0,1.47,0),cap(.04,.2,-.245,1.02,.1,.9),cap(.04,.2,.245,1.02,.1,.9)]),hair=(()=>{const g=new THREE.SphereGeometry(.112,lo?8:14,lo?5:10,0,6.3,0,1.75);g.scale(.92,1.12,1.04);g.translate(0,1.645,-.012);return g;})();
    const n=lo?46:76,N=n+6,mk=(g2,r,q)=>{const m=new THREE.InstancedMesh(g2,fx(new Mt({roughness:r,...(q?{}:{normalMap:S.cloth_n,normalScale:ns(.6)})}),q||{clean:1}),N);m.castShadow=false;m.userData.noBake=1;(W.crowd??=[]).push(m);g.add(m);return m;},A1=mk(topG,.9),A2=mk(legG,.9),A3=mk(skin,.5,{skin:1,clean:1}),A4=mk(hair,.7,{clean:1}),m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),cs=['#a4242a','#dfdcd4','#262d46','#c39f38','#4c555f','#1c1d20','#8fa3b4','#d8cfc0','#5b6f52'],sk=['#b98867','#7d5136','#d0a582','#56372a'],lg=['#20242e','#3a4150','#6d6455','#17181a'];
    for(let i=0;i<N;i++){let p,y=4.05,r=rnd()*.9-.45+rot+Math.PI;if(i<n)p=at(2+rnd()*(len-4),1.15+rnd()*1.5);else{const o=pos(I,[118,250,392,470,860,1000][i-n],[-17.5,12.6,-9,10.5,-11,-16.5][i-n],{});p=[o.x,o.z];y=Math.max(0,height(o.x,o.z));}q.setFromAxisAngle(new V(0,1,0),-r);const k=.94+rnd()*.12;m.compose(new V(p[0],y,p[1]),q,new V(k,k,k));for(const a of[A1,A2,A3,A4])a.setMatrixAt(i,m);A1.setColorAt(i,c.set(i<n?cs[rnd()*cs.length|0]:'#ff7a10'));A2.setColorAt(i,c.set(lg[rnd()*4|0]));A3.setColorAt(i,c.set(sk[rnd()*4|0]));A4.setColorAt(i,c.set(rnd()<.8?'#17120f':'#4a3424'));}}
  // ---- surface map for the physics, and the outline for the minimap ----
  {const k=4,c=document.createElement('canvas');c.width=BOUNDS.w*k;c.height=BOUNDS.h*k;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);const code=v=>`rgb(${v*40},0,0)`;
    const rib=(T,a,b,f,v)=>{x.fillStyle=code(v);const L=[],R=[];for(let s=a;s<=b;s++){const i=mod(s,T.n),h=T.h[i],q=f(s,i);const P=d=>[(T.x[i]-Math.sin(h)*d-BOUNDS.x0)*k,(T.z[i]+Math.cos(h)*d-BOUNDS.z0)*k];L.push(P(q[0][0]));R.push(P(q.at(-1)[0]));}for(let j=0;j<L.length-1;j++){x.beginPath();x.moveTo(...L[j]);x.lineTo(...L[j+1]);x.lineTo(...R[j+1]);x.lineTo(...R[j]);x.fill();x.strokeStyle=x.fillStyle;x.lineWidth=.8;x.stroke();}};
    {const G=S.ground?.image;if(G){const c2=document.createElement('canvas');c2.width=c.width;c2.height=c.height;const y=c2.getContext('2d',{willReadFrequently:true});y.drawImage(G,0,0,c.width,c.height);const e=y.getImageData(0,0,c.width,c.height),q=e.data;for(let i=0;i<q.length;i+=4){const v=q[i]>127?2:q[i+1]>127?1:0;q[i]=v*40;q[i+1]=q[i+2]=0;q[i+3]=255;}x.putImageData(e,0,0);}}
    for(const [T,a,b,f,t] of surfPolys)if(t=='kerb')rib(T,a,b,f,3);
    rib(I,0,I.n,lat(I),1);for(const [a,b] of DR)rib(D,a,b,lat(D),1);
    const d=x.getImageData(0,0,c.width,c.height).data,sf=new Uint8Array(c.width*c.height);for(let i=0;i<sf.length;i++)sf[i]=Math.round(d[i*4]/40);
    W.surfaceAt=(X,Z)=>{const a=(X-BOUNDS.x0)*k|0,b=(Z-BOUNDS.z0)*k|0;return a<0||b<0||a>=c.width||b>=c.height?0:sf[b*c.width+a];};}
  // ---- floodlight map ----
  {const w=190,h=125,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=BOUNDS.x0+(i+.5)*2,Z=BOUNDS.z0+(j+.5)*2;let l=.1;for(const p of lampsP){const r2=(X-p[0])**2+(Z-p[2])**2;l+=.42*Math.pow(1/(1+r2/420),1.5);}const v=Math.min(255,l*150);d.data.set([v,v,v,255],(j*w+i)*4);}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.minFilter=t.magFilter=THREE.LinearFilter;U.uFl.value=t;}
  const gl=new THREE.BufferGeometry();gl.setAttribute('position',new THREE.Float32BufferAttribute(lampsP.flat(),3));if(!lo){ // floodlight beams: the lit air in front of each lamp, seen only at night
    const n=lampsP.length,cg=new THREE.CylinderGeometry(.55,6.2,1,20,1,true);cg.translate(0,-.5,0);const bm=W.beams=new THREE.InstancedMesh(cg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{},vertexShader:'varying vec3 N,E;varying float t;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);t=-position.y;N=normalize(mat3(m)*vec3(normal.x,0.,normal.z));E=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 N,E;varying float t;void main(){float f=abs(dot(normalize(N),normalize(E)));float d=length(E);gl_FragColor=vec4(vec3(.86,.92,1.)*(f*f*f*pow(max(0.,1.-t),1.7)*.115*smoothstep(3.,16.,d)),1.);}'}),n);
    const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),dn=new V(0,-1,0),to=new V(),sc4=new V();lampsP.forEach((p,i)=>{const r=Math.hypot(p[0],p[2])||1;to.set(-p[0]/r*9,-p[1],-p[2]/r*9);sc4.set(1,to.length()*.96,1);q4.setFromUnitVectors(dn,to.clone().normalize());m4.compose(new V(...p),q4,sc4);bm.setMatrixAt(i,m4);});bm.frustumCulled=false;bm.visible=false;bm.renderOrder=3;bm.userData.noBake=1;g.add(bm);}
  W.glow=new THREE.Points(gl,new THREE.PointsMaterial({map:S.glow,size:9,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xf4f6ff,fog:false}));g.add(W.glow);
  // ---- sky and light: photographic skies; the sun is a real light at the sun's place in the photo ----
  const R=U.uFR.value,sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;const ms=lo?2048:4096;sun.shadow.mapSize.set(ms,ms);Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:190});sun.shadow.bias=-.00035;sun.shadow.normalBias=.022;sun.shadow.radius=2.2;scene.add(sun,sun.target);W.sun=sun;
  const skyM=new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,toneMapped:true,uniforms:{wm:{value:0},hz:{value:new THREE.Color()},hk:{value:0},hm:{value:.8},gain:{value:1},m:{value:null},rot:{value:0},sd:{value:new V(0,1,0)},sc:{value:new THREE.Color()},n:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform sampler2D m;uniform float rot,n,hk,gain,hm,wm;
// clear desert dusk: blue overhead, pale lilac band, peach where the sun went down
vec3 dusk(vec3 d,vec3 s){float a=pow(dot(normalize(d.xz+1e-5),normalize(s.xz+1e-5))*.5+.5,2.2),y=max(d.y,0.);vec3 h=mix(vec3(.46,.36,.42),vec3(1.75,.86,.34),a),m=mix(vec3(.33,.38,.58),vec3(.92,.62,.50),a);vec3 c=mix(h,m,smoothstep(0.,.24+.12*a,y));return mix(c,vec3(.14,.26,.50),smoothstep(.16,.95,y));}
uniform vec3 sd,sc,hz;float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 d=normalize(p);float u=atan(d.z,d.x)/6.2831853+.5-rot,el=asin(clamp(d.y,-1.,1.))*57.29578;float v=1.-(90.-el)/94.2;vec2 q=vec2(fract(u),max(v,.02));vec3 c=pow(textureGrad(m,q,dFdx(vec2(d.x,d.y))*.16,dFdy(vec2(d.x,d.y))*.16).rgb,vec3(2.2))*2.4*gain;if(wm<.5&&n<.5){float yl=dot(c,vec3(.3,.6,.1));vec3 pw=vec3(.62,.80,1.50)*mix(1.2,.78,clamp(d.y*1.6,0.,1.));c=mix(c,pw,.68)+max(vec3(yl)-1.2,0.)*.22;}float az=dot(normalize(d.xz+1e-5),normalize(sd.xz+1e-5))*.5+.5;vec3 hz2=mix(hz,mix(vec3(.62,.47,.52),vec3(1.9,.86,.34),pow(az,3.)),wm);c=mix(c,c*mix(vec3(1.02,.98,1.12),vec3(1.35,1.02,.86),az)+vec3(.10,.045,.03)*exp(-d.y*3.),wm);c=mix(c,hz2,exp(-max(d.y,0.)*hk)*hm);
float a=max(dot(d,sd),0.);c+=sc*(smoothstep(.99992,.99998,a)*26.+pow(a,2600.)*2.6+pow(a,240.)*.22);
if(wm>0.)c=dusk(d,sd)+sc*(pow(a,60.)*.10+pow(a,9.)*.05);
if(n>0.){c*=vec3(.62,.92,1.25);vec3 g=floor(d*300.);c+=vec3(.75,.85,1.)*step(.9988,h(g))*smoothstep(.12,.5,d.y)*h(g+3.)*.5;}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const sky=new THREE.Mesh(new THREE.SphereGeometry(1900,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const pm=new THREE.PMREMGenerator(renderer),envs={};
  // look of each time of day: sun azimuth, strength and colour, exposure, haze
  const T3={day:{key:-1.75,az:215,el:27,sun:[1,.89,.74],si:8.6,exp:.78,fog:[1.42,1.40,1.56],fd:.0017,env:1.35,gain:3.0,hk:4.2,hm:.9},sunset:{key:-3.0,az:262,sun:[1,.60,.27],si:5.4,exp:1.22,fog:[.92,.58,.34],fd:.0022,env:.62,gain:1,hk:8,hm:0},evening:{key:-4.85,az:140,sun:[.94,.98,1.06],si:5.4,exp:1.12,fog:[.050,.058,.10],fd:.0019,env:1.1,gain:2.6,hk:9,hm:.7}};
  const envTex=(t,sh)=>{if(t=='sunset'){const f=new Float32Array(128*64*4),sx=W.dir.x,sz=W.dir.z,l=Math.hypot(sx,sz),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);},mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);for(let j=0;j<64;j++)for(let i=0;i<128;i++){const el=((j+.5)/64-.5)*Math.PI,az=((i+.5)/128-.5)*2*Math.PI,x=Math.cos(az),z=Math.sin(az),y=Math.sin(el),a=Math.pow((x*sx+z*sz)/l*.5+.5,2.2);let c=mx(mx([.40,.375,.42],[1.02,.70,.40],a),mx([.33,.42,.56],[.60,.60,.62],a),sm(0,.24+.12*a,Math.max(y,0)));c=mx(c,[.14,.26,.50],sm(.16,.95,y));{const l=c[0]*.3+c[1]*.6+c[2]*.1;c=mx(c,[l*1.03,l,l*.98],.5);}if(y<0)c=mx(c,[.085,.072,.062],sm(0,.10,-y));f.set([...c,1],(j*128+i)*4);}const q=new THREE.DataTexture(f,128,64,THREE.RGBAFormat,THREE.FloatType);q.mapping=THREE.EquirectangularReflectionMapping;q.minFilter=q.magFilter=THREE.LinearFilter;q.needsUpdate=true;const r=pm.fromEquirectangular(q).texture;q.dispose();return r;}const im=S[t+'_env'].image,c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,256,128).data,f=new Float32Array(256*128*4),L=Math.log2(1+64*16),o=Math.round(sh*256);for(let j=0;j<128;j++)for(let i=0;i<256;i++){const a=(j*256+i)*4,b=((127-j)*256+((i+o)%256+256)%256)*4;for(let k=0;k<3;k++)f[b+k]=(Math.pow(2,d[a+k]/255*L)-1)/16;f[b+3]=1;}const q=new THREE.DataTexture(f,256,128,THREE.RGBAFormat,THREE.FloatType);q.mapping=THREE.EquirectangularReflectionMapping;q.minFilter=q.magFilter=THREE.LinearFilter;q.needsUpdate=true;const r=pm.fromEquirectangular(q).texture;q.dispose();return r;};
  let farRT=null;const fsz=lo?2048:4096;
  W.bake=()=>{if(!farRT){farRT=new THREE.WebGLRenderTarget(fsz,fsz,{depthBuffer:true,generateMipmaps:false});farRT.depthTexture=new THREE.DepthTexture(fsz,fsz,THREE.UnsignedIntType);U.uFT.value=1/fsz;}
    const c=new THREE.OrthographicCamera(-205,205,150,-150,1,620);c.position.copy(W.dir).multiplyScalar(300);c.lookAt(0,0,0);c.updateMatrixWorld();U.uFon.value=0;U.uFS.value=null;const hid=[];scene.traverse(o=>{if(o.userData.noBake&&o.visible){o.visible=false;hid.push(o);}});const sv=[sky.visible,W.glow.visible,W.far.visible];sky.visible=W.glow.visible=W.far.visible=false;const as=sun.castShadow;sun.castShadow=false;const fg=scene.fog;
    renderer.setRenderTarget(farRT);renderer.clear();renderer.render(scene,c);renderer.setRenderTarget(null);sun.castShadow=as;for(const o of hid)o.visible=true;[sky.visible,W.glow.visible,W.far.visible]=sv;scene.fog=fg;
    U.uFM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);U.uFS.value=farRT.depthTexture;U.uFon.value=1;};
  W.setTime=t=>{const c=T3[t],k=SKY[t],n=t=='evening';W.time=t;W.night.value=n?1:0;const el=n?58:c.el||Math.max(k.el,8.5),e=THREE.MathUtils.degToRad(el),a=THREE.MathUtils.degToRad(c.az);W.dir=new V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
    const want=(n?THREE.MathUtils.degToRad(250):a),ang=Math.atan2(Math.cos(want),Math.sin(want))/6.2831853+.5,sh=ang-k.az/360;skyM.uniforms.m.value=S[t+'_sky'];skyM.uniforms.rot.value=sh;skyM.uniforms.sd.value.copy(W.dir);skyM.uniforms.sc.value.setRGB(...(n?[0,0,0]:c.sun));skyM.uniforms.n.value=n?1:0;
    skyM.uniforms.hz.value.setRGB(...c.fog);U.uHz.value.setRGB(...c.fog);skyM.uniforms.hk.value=c.hk;skyM.uniforms.gain.value=c.gain;skyM.uniforms.hm.value=c.hm;skyM.uniforms.wm.value=t=='sunset'?1:0;W.exposure=c.exp;for(const id in W.lineMesh||{})W.lineMesh[id].material.color.setScalar(t=='sunset'?1.35:n?1.5:.95);for(const m of(W.hot?.children||[]))if(m?.material&&!m.isSprite)m.material.color.setScalar(.62/c.exp);for(const s of W.hotLabels||[])s.material.color.setScalar(.72/c.exp);renderer.toneMappingExposure=c.exp;envs[t]??=envTex(t,sh);scene.environment=envs[t];scene.environmentIntensity=c.env;
    sun.color.setRGB(...c.sun);sun.intensity=c.si;scene.fog=new THREE.FogExp2(0,c.fd);W.fd=c.fd;W.key=c.key??0;scene.fog.color.setRGB(...c.fog);
    const su=t=='sunset';U.uSt.value=su?.8:n?.7:1;U.uBp.value=su?.55:1;W.refl=su?.45:n?1:.5;W.glow.visible=t!='day';if(W.beams)W.beams.visible=n;W.glow.material.size=n?13:7;W.glow.material.color.setRGB(...(n?[1.5,1.6,1.85]:[1.1,1.0,.86]));M.lamp.emissiveIntensity=n?26:su?16:0;VM.cream.emissiveIntensity=n?1.6:su?.55:0;VM.gold.emissiveIntensity=n?1.2:su?.28:0;VM.warm.emissiveIntensity=n?9:su?5:1.6;W.bake();};
  W.setLayout=id=>{for(const k in W.layouts)W.layouts[k].visible=k==id;floorAO(id);if(W.time)W.bake();};
  const aoC={};function floorAO(id){if(!aoC[id]){const k=1024/BOUNDS.w,c=document.createElement('canvas');c.width=1024;c.height=Math.round(BOUNDS.h*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.lineCap=x.lineJoin='round';const P=p=>[(p[0]-BOUNDS.x0)*k,(p[1]-BOUNDS.z0)*k];
      for(const w of getWalls(id)){if(w.level==1)continue;x.beginPath();w.pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...P(p)));for(const [wd,a] of[[4.2,.07],[3,.09],[2,.12],[1.3,.16],[.8,.2]]){x.strokeStyle=`rgba(0,0,0,${a})`;x.lineWidth=wd*k;x.stroke();}}
      const q=[at(-1,-.5),at(len+1,-.5),at(len+1,11),at(-1,11)].map(P);for(const [wd,a] of[[7,.1],[4,.14],[2,.18]]){x.beginPath();q.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();x.strokeStyle=`rgba(0,0,0,${a})`;x.lineWidth=wd*k;x.stroke();}
      // under the bridge
      const b0=P([I.x[302],I.z[302]]);{const g=x.createRadialGradient(b0[0],b0[1],0,b0[0],b0[1],9*k);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.45,'rgba(0,0,0,.36)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(b0[0],b0[1],9*k,0,7);x.fill();}
      const t=new THREE.CanvasTexture(c);t.flipY=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;aoC[id]=t;}U.uAO.value=aoC[id];}
  W.mirrorHide=[sky,W.far,W.glow,...(W.beams?[W.beams]:[])];g.traverse(o=>{if(o.isMesh&&((W.crowd||[]).includes(o)||[M.lamp,M.leaf,M.steel,M.road,M.gnd,M.gndR,M.hatch,M.line,M.tile,M.kerb].includes(o.material)))W.mirrorHide.push(o);});
  W.follow=(x,y,z)=>{for(const m of W.crowd||[]){if(!m.boundingSphere)m.computeBoundingSphere();const b=m.boundingSphere;m.visible=Math.hypot(b.center.x-x,b.center.z-z)-b.radius<45;}for(const [a,b,s] of W.lod){const n=Math.hypot(s.center.x-x,s.center.z-z)-s.radius<(lo?5:9);if(a.visible!=n){a.visible=n;b.visible=!n;}}const s=2*R/ms*4;sun.target.position.set(Math.round(x/s)*s,y,Math.round(z/s)*s);sun.position.copy(sun.target.position).addScaledVector(W.dir,95);U.uFC.value.copy(sun.target.position);};
  // coloured driving-line aid
  W.lineMesh={};for(const T of[I,D]){const C=[],col=(s)=>{const i=mod(s,T.n),a=(T.v[mod(i+2,T.n)]**2-T.v[mod(i-2,T.n)]**2)/8;return a<-1.3?[.95,.09,.07]:a<.12?[1,.72,.06]:[.06,.85,.24];};
    const P=[],K=[],X=[];let r=0;for(let s=0;s<T.n;s+=2.5){const o=pos(T,s,sample2(T,s)-.16,{}),q=pos(T,s,sample2(T,s)+.16,{}),e=pos(T,s+1.5,sample2(T,s+1.5)-.16,{}),f=pos(T,s+1.5,sample2(T,s+1.5)+.16,{}),c=col(Math.round(s));for(const v of[o,q,e,f]){P.push(v.x,v.y+.02,v.z);K.push(...c);}X.push(r,r+2,r+1,r+1,r+2,r+3);r+=4;}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(X);const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,side:2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));m.visible=false;m.userData.noBake=1;g.add(m);W.lineMesh[T.id]=m;}
  // the measured lap: a ribbon on the tarmac and a see-through wall whose height is his speed
  {const H=getHot(),n=H.n,R=[],Rc=[],F=[],Fc=[],X=[],Y=[],hx=[];const nm=(i)=>[-Math.sin(H.th[i]),Math.cos(H.th[i])];for(let k=0;k<=n;k++){const i=k%n,c=ZC[H.zone[i]],q=nm(i),y=I.y[i]+.03;for(const o of[-.17,.17]){R.push(H.x[i]+q[0]*o,y,H.z[i]+q[1]*o);Rc.push(...c);}const h=H.v[i]*.34-1.6;F.push(H.x[i],y,H.z[i],H.x[i],y+h,H.z[i]);Fc.push(...c,.10,...c,.62);for(const o of[-.13,.13]){hx.push(H.x[i]+q[0]*o,y+h,H.z[i]+q[1]*o);}if(k<n){const a=k*2;X.push(a,a+2,a+1,a+1,a+2,a+3);Y.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const mk=(p,c,w,x,o)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('color',new THREE.Float32BufferAttribute(c,w));G.setIndex(x);const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({vertexColors:true,side:2,toneMapped:false,fog:false,...o}));m.userData.noBake=1;m.frustumCulled=false;return m;};
    W.lineMesh.video=mk(R,Rc,3,X,{transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});for(const id in W.lineMesh){const m=W.lineMesh[id],N=new Float32Array(m.geometry.attributes.position.count*3);for(let i=1;i<N.length;i+=3)N[i]=1;m.geometry.setAttribute('normal',new THREE.BufferAttribute(N,3));m.material=fx(new Mt({vertexColors:true,roughness:.95,transparent:true,opacity:.8,side:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}),{clean:1});m.material.side=2;m.receiveShadow=true;}W.lineMesh.video.visible=false;g.add(W.lineMesh.video);
    const G=W.hot=new THREE.Group();G.visible=false;g.add(G);G.add(mk(R,Rc,3,X,{polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}),mk(F,Fc,4,Y,{transparent:true,depthWrite:false}),mk(hx,Rc,3,X,{}));
    for(const c of H.rows){const q=document.createElement('canvas');q.width=192;q.height=96;const x=q.getContext('2d');x.fillStyle='rgba(16,16,17,.88)';x.beginPath();x.roundRect(2,2,188,92,10);x.fill();x.fillStyle='#fff';x.font='800 38px Kanit, Verdana, sans-serif';x.textAlign='center';x.fillText('T'+c.t,96,42);x.fillStyle='#ffd23c';x.font='700 32px Verdana, sans-serif';x.fillText(Math.round(c.min*3.6)+' km/h',96,80);const t=new THREE.CanvasTexture(q);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,toneMapped:false,fog:false,depthTest:false}));s.scale.set(11,5.5,1);s.position.set(H.x[c.mi],I.y[c.mi]+H.v[c.mi]*.34+4.2,H.z[c.mi]);s.renderOrder=9;s.userData.noBake=1;G.add(s);}W.hotLabels=G.children.slice(3);}
  // brake cones at the reference braking points
  W.cones={};for(const T of[I,D]){const G=new THREE.Group();G.visible=false;const cg=new THREE.ConeGeometry(.13,.42,12);cg.translate(0,.23,0);const bg=new THREE.BoxGeometry(.34,.03,.34);bg.translate(0,.02,0);const mg=mergeGeometries([cg,bg]),mt=new Mt({color:0xe8480c,roughness:.6});for(const c of T.corners)if(c.brake>=0){const sd=c.dir=='R'?-1:1,o=pos(T,c.brake,sd*(sample2(T,c.brake,T.w)+1.15),{});const m=new THREE.Mesh(mg,mt);m.position.set(o.x,o.y+.01,o.z);m.castShadow=true;G.add(m);}g.add(G);W.cones[T.id]=G;}
  g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){o.matrixAutoUpdate=false;o.updateMatrix();}});
  return W;
}
const sample2=(T,s,a=T.d)=>{s=mod(s,T.n);const i=s|0,f=s-i;return a[i]*(1-f)+a[(i+1)%T.n]*f;};
