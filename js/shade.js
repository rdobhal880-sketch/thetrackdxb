// Shared surface detail: procedural noise, bump, roughness variation, packed normal/roughness scans and soft sun shadows.
import * as THREE from 'three';
export const NOISE=`float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)*7.13);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 pbump(vec3 N,vec3 sp,float h){vec3 a=dFdx(sp),b=dFdy(sp);float dx=dFdx(h),dy=dFdy(h);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dx*r1+dy*r2);return normalize(abs(d)*N-g);}
`;
// normal in red and green, roughness variation in blue
export const PKN=`#ifdef USE_NORMALMAP_TANGENTSPACE
vec4 pk4=texture2D(normalMap,vNormalMapUv);vec3 mapN;mapN.xy=(pk4.xy*2.-1.)*normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);
#endif`;
export function unpack(im){const w=im.width,h=im.height/3|0,c=document.createElement('canvas');c.width=w;c.height=h*3;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h*3).data,o=new Uint8Array(w*h*4),n=w*h;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=(j*w+i),b=((h-1-j)*w+i)*4;o[b]=d[a*4];o[b+1]=d[(a+n)*4];o[b+2]=d[(a+2*n)*4];o[b+3]=255;}
  const t=new THREE.DataTexture(o,w,h);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.userData={pk:1};t.needsUpdate=true;return t;}
// Sun shadows that are sharp where they touch and soften with distance, like real ones. R is half the width of the shadow map in metres.
export function softShadows(R,range,mob){const C=THREE.ShaderChunk,k='shadowmap_pars_fragment',a=C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=C[k].indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);if(a<0||b<0)return;const B=mob?5:9,N=mob?9:18;
  C[k]=C[k].slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
	{ float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,bz=0.,bn=0.,z0=shadowCoord.z;
	for(int i=0;i<${B};i++){float r=sqrt((float(i)+.5)/${B}.),t=float(i)*2.39996+ign;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*${(.34/(2*R)).toFixed(6)}));if(d<z0-.00012){bz+=d;bn+=1.;}}
	if(bn<.5)shadow=1.;else{float w=clamp((z0-bz/bn)*${(range*.024).toFixed(4)},.014,.55)*${(1/(2*R)).toFixed(6)};shadow=0.;
	for(int i=0;i<${N};i++){float r=sqrt((float(i)+.5)/${N}.),t=float(i)*2.39996+ign;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*w,z0-w*${(2*R/range*.35).toFixed(4)});}shadow*=${(1/N).toFixed(6)};} }
`+C[k].slice(b);}
