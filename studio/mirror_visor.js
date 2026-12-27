// Option A: mirrored visor with a live reflection of the track. Tested inside studio/film.js.
import * as THREE from 'three';
const TINT={hero:[[.62,.50,.40],[.50,.30,.42],[.20,.30,.62]],rival:[[.36,.46,.72],[.30,.52,.62],[.60,.44,.20]]}; // facing, halfway, edge (linear)
export class MirrorVisor{
  constructor(renderer,scene,size=1024){this.r=renderer;this.s=scene;
    this.rt=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
    this.cam=new THREE.CubeCamera(.17,2600,this.rt);scene.add(this.cam);} // far must reach the sky dome (1900)
  material(kind='hero'){const c=v=>({value:new THREE.Color(...v)}),[A,B,C]=TINT[kind];
    return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{e:{value:this.rt.texture},A:c(A),B:c(B),C:c(C),g:{value:.95},ct:{value:new THREE.Vector3()}},
      vertexShader:'varying vec3 P;varying vec2 u;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 P;varying vec2 u;uniform samplerCube e;uniform vec3 A,B,C,ct;uniform float g;
void main(){vec3 v=normalize(P-cameraPosition),n=normalize(P-ct); // direction from the helmet centre, not the mesh normal: the mesh dips and would show things twice
 if(dot(n,v)>0.)n=-n;float k=dot(n,-v),f=pow(1.-max(k,0.),4.);vec3 c=min(textureCube(e,reflect(v,n)).rgb,vec3(9.));
 vec3 t=mix(mix(C,B,smoothstep(.15,.6,k)),A,smoothstep(.6,1.,k));c*=mix(t,vec3(1.),f*.75)*g;
 float ed=smoothstep(0.,.035,u.x)*smoothstep(1.,.965,u.x)*smoothstep(0.,.05,u.y);gl_FragColor=vec4(c*mix(.35,1.,ed)+vec3(.004,.004,.006),1.);}`});}
  // put it on a helmet from makeHelmet(): the visor glass is the first transparent mesh
  fit(helmet,kind){let done=false;helmet.traverse(o=>{if(!done&&o.isMesh&&o.material.transparent){o.material=this.material(kind);helmet.userData.mirror=o.material;done=true;}});}
  // call after the karts are placed and before the frame is drawn. One helmet per shot; the cube is shared.
  update(helmet){helmet.getWorldPosition(this.cam.position);helmet.userData.mirror.uniforms.ct.value.copy(this.cam.position);const v=helmet.visible;helmet.visible=false;this.cam.update(this.r,this.s);helmet.visible=v;}
}
