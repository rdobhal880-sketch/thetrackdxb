// Planar reflection: the scene drawn again from under the tarmac, then smeared the way rough asphalt smears it.
import * as THREE from 'three';
const V=THREE.Vector3;
export class Mirror{
  constructor(r,W,hide){this.r=r;this.W=W;this.hide=hide;const o={type:THREE.HalfFloatType};this.a=new THREE.WebGLRenderTarget(8,8,{...o,depthBuffer:true});this.b=new THREE.WebGLRenderTarget(8,8,{...o,depthBuffer:false});this.c=new THREE.PerspectiveCamera();this.tm=new THREE.Matrix4();this.pl=new THREE.Plane();this.cp=new THREE.Vector4();this.q=new THREE.Vector4();}
  size(w,h){this.a.setSize(Math.max(8,w/3|0),Math.max(8,h/3|0));this.b.setSize(this.a.width,this.a.height);}
  render(scene,cam,y,post){const U=this.W.U,r=this.r,c=this.c,n=new V(0,1,0),P=new V().setFromMatrixPosition(cam.matrixWorld),O=new V(P.x,y,P.z);if(P.y<y+.05){U.uRk.value=0;return;}
    const rot=new THREE.Matrix4().extractRotation(cam.matrixWorld),view=O.clone().sub(P).reflect(n).negate().add(O),look=new V(0,0,-1).applyMatrix4(rot).add(P),tg=O.clone().sub(look).reflect(n).negate().add(O);
    c.position.copy(view);c.up.set(0,1,0).applyMatrix4(rot).reflect(n);c.lookAt(tg);c.near=cam.near;c.far=cam.far;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    this.tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);U.uRM.value.copy(this.tm);
    // clip everything below the road
    this.pl.setFromNormalAndCoplanarPoint(n,new V(0,y+.015,0)).applyMatrix4(c.matrixWorldInverse);const cp=this.cp.set(this.pl.normal.x,this.pl.normal.y,this.pl.normal.z,this.pl.constant),p=c.projectionMatrix.elements,q=this.q;q.x=(Math.sign(cp.x)+p[8])/p[0];q.y=(Math.sign(cp.y)+p[9])/p[5];q.z=-1;q.w=(1+p[10])/p[14];cp.multiplyScalar(2/cp.dot(q));p[2]=cp.x;p[6]=cp.y;p[10]=cp.z+1;p[14]=cp.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const off=[];for(const m of this.hide)if(m.visible){m.visible=false;off.push(m);}const au=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const cc=new THREE.Color(),ca=r.getClearAlpha();r.getClearColor(cc);r.setClearColor(0,0);
    r.setRenderTarget(this.a);r.clear();r.render(scene,c);r.setRenderTarget(null);r.setClearColor(cc,ca);r.shadowMap.autoUpdate=au;for(const m of off)m.visible=true;
    const B=post.bl.uniforms;B.t.value=this.a.texture;B.d.value.set(0,2.2/this.a.height);post.pass(post.bl,this.b);B.t.value=this.b.texture;B.d.value.set(1/this.a.width,.6/this.a.height);post.pass(post.bl,this.a);r.setRenderTarget(null);
    U.uRef.value=this.a.texture;U.uRy.value=y;U.uRk.value=this.W.refl??1;}
}
