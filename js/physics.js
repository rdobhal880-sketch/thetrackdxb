// Rental-kart dynamics: Sodi RT10-class kart (159 kg, 390 cc, 13.5 hp, single gear, about 84 km/h flat out).
import {locate,getWalls,sample,wrapA,mod} from './track.js';
const G=9.81, KR=17.3;                 // KR: gear ratio / wheel radius
export const KART={mass:159,L:1.06,a:.61,b:.45,hcg:.26,mu:1.49,brakeG:.62};
export function engineForce(v){let r=v*KR*9.5493,T;if(r<2100)r=2100;
  if(r<2500)T=26+(r-2100)/400*1.5;else if(r<3600)T=27.5-(r-2500)/1100*2;else if(r<3950)T=25.5*(1-(r-3600)/350);else T=0;return T*KR*.92;}
export const rpmOf=(v,th)=>Math.max(1700+th*500,Math.min(3950,v*KR*9.5493));
const SURF={0:{mu:.42,drag:1.5},1:{mu:1,drag:0},2:{mu:.95,drag:0},3:{mu:.95,drag:.12},4:{mu:.5,drag:1.1},5:{mu:.9,drag:0}};
export class Kart{
  constructor(T,o={}){this.T=T;this.driver=o.driver||75;this.m=KART.mass+this.driver;this.Iz=this.m*.27;this.assist=o.assist??1;this.surfaceAt=o.surfaceAt||null;
    this.walls=buildSegs(T.id);this.loc={s:0,d:0,i:0};this.reset(0,0);}
  reset(s,d,v=0){const T=this.T,i=mod(s,T.n)|0,h=T.h[i];this.x=T.x[i]-Math.sin(h)*d;this.z=T.z[i]+Math.cos(h)*d;this.th=h;this.vx=v;this.vy=0;this.r=0;this.steer=0;this.thr=0;this.brk=0;
    this.ax=0;this.ay=0;this.rev=0;this.rt=0;this.help=0;this.slip=0;this.surf=1;this.hit=0;locate(T,this.x,this.z,i,this.loc);this.y=T.y[i];}
  surface(){const l=this.loc,w=sample(this.T,this.T.w,l.s),a=Math.abs(l.d);if(a<w)return 1;
    if(this.surfaceAt){const c=this.surfaceAt(this.x,this.z);if(c>=0)return c==1?1:c;}
    return a<w+.9?3:0;}
  // steer -1..1 (right positive), thr 0..1, brk 0..1
  // Full help: how much brake it takes to make the coming corners from this speed (0 when the driver has it covered)
  brakeHelp(){const T=this.T,v=this.vx,al=Math.cos(this.th-T.h[this.loc.i]);if(v<6||al<.6)return 0;let need=0;const s=this.loc.s+v*.05;for(let d=0;d<34;d+=2){const r=sample(T,limit(T),s+d),q=r*(this.own>0||r>v*.97?1.05:.87),a=Math.sqrt(q*q+2*(this.own>0?5.4:4.6)*d);if(v>a)need=Math.max(need,(v-a)*1.1);}return Math.min(1,need);}
  // Reverse: hold the brake once stopped. The real rental kart has none, a marshal pushes you back.
  reverse(dt,steer,thr,brk){const K=KART;if(thr>.1){this.rev=0;return false;}
    if(!this.rev){this.rt=brk>.3&&Math.abs(this.vx)<.35?this.rt+dt:0;if(this.rt<.28)return false;this.rev=1;}
    if(brk<.1&&this.vx>-.05){this.rev=0;this.rt=0;this.vx=0;return false;}
    const want=brk>.1?-3.2:0;this.vx+=Math.max(-2.6*dt,Math.min(4*dt,want-this.vx));this.steer+=Math.max(-3*dt,Math.min(3*dt,steer*.46-this.steer));this.r+=(this.vx*Math.tan(this.steer)/K.L-this.r)*Math.min(1,dt*12);this.vy*=1-Math.min(1,dt*10);this.thr=0;this.brk+=(0-this.brk)*Math.min(1,dt*18);this.ax*=.98;this.ay*=.98;this.slip=this.slipR=0;this.locked=false;this.help=0;this.move(dt);return true;}
  // Full help: the kart goes where the front wheels point. Grip still limits how tight it can turn at speed, so lines, braking points and lap times stay true.
  planted(dt,steer,thr,brk){const T=this.T,K=KART,m=this.m,v=Math.max(0,this.vx),sf=this.surf=this.surface(),s=SURF[sf],lim=K.mu*s.mu*G*.985,vv=Math.max(3,v);
    this.own=brk>.1||thr<.5&&v>5?1.6:Math.max(0,(this.own||0)-dt);this.help=this.brakeHelp();{const w=sample(T,T.w,this.loc.s),d=this.loc.d;if(v>8&&Math.abs(steer)>.92&&steer*d<0&&Math.abs(d)>w-1.5)this.help=Math.max(this.help,.45);}brk=Math.max(brk,this.help);if(this.help>.12)thr=0;
    const dMax=Math.min(.46,Math.atan(K.L*lim/(vv*vv))*1.05),want=steer*dMax,rate=(Math.abs(want)>Math.abs(this.steer)?3.2:4.6)*dt;this.steer+=Math.max(-rate,Math.min(rate,want-this.steer));
    this.thr+=(thr-this.thr)*Math.min(1,dt*14);this.brk+=(brk-this.brk)*Math.min(1,dt*18);
    const bf=this.brk*K.brakeG*1.12*G*(v>.3?1:0)*s.mu,lat=Math.sqrt(Math.max(.3,1-(bf/lim)**2*.55))*lim,ayW=v*v*Math.tan(this.steer)/K.L,ay=Math.max(-lat,Math.min(lat,ayW)),u=Math.abs(ay)/lim;
    const gr=sample(T,T.grade,this.loc.s)*Math.cos(this.th-T.h[this.loc.i]);
    const ax=(engineForce(v)*this.thr*(this.brk>.3?.2:1)-.33*v*v-(.016+s.drag*.14)*m*G*(v>.2?1:v*5)-m*G*gr-m*Math.abs(ay)*.42*.62*Math.sin(Math.abs(this.steer)+.05*u*u))/(m*1.04)-bf/1.04;
    this.vx=Math.max(0,v+ax*dt);this.r+=((v>.4?ay/vv:0)*(v<3?v/3*(3/Math.max(v,.4)):1)-this.r)*Math.min(1,dt*(v<3?12:16));if(v<3)this.r=this.vx*Math.tan(this.steer)/K.L;
    const ar=.03*u*u*Math.sign(ay);this.vy+=((v>3?K.b*this.r-v*Math.tan(ar):0)-this.vy)*Math.min(1,dt*14);
    this.ax+=(ax-this.ax)*Math.min(1,dt*12);this.ay+=(ay-this.ay)*Math.min(1,dt*14);this.slipR=v>4?Math.abs(ar):0;this.slip=v>4?Math.max(this.slipR,.05*u*u*(Math.abs(ayW)>lat?1.25:1)):0;this.locked=false;this.move(dt);}
  move(dt){const T=this.T;this.th=wrapA(this.th+this.r*dt);const c=Math.cos(this.th),n=Math.sin(this.th);this.x+=(this.vx*c-this.vy*n)*dt;this.z+=(this.vx*n+this.vy*c)*dt;locate(T,this.x,this.z,this.loc.s,this.loc);this.y=sample(T,T.y,this.loc.s);this.collide();}
  step(dt,steer,thr,brk){if(this.reverse(dt,steer,thr,brk))return;if(this.assist>1)return this.planted(dt,steer,thr,brk);
    const T=this.T,m=this.m,K=KART,v=Math.max(0,this.vx),s=SURF[this.surface()];this.surf=this.surface();
    const mu=K.mu*s.mu, aPk=this.assist?.074:.09;
    // full lock is always a little past the grip limit, so over-steering scrubs speed like the real kart
    const need=Math.atan(K.L*mu*G*.9/Math.max(6,v*v)),dMax=Math.min(.46,need+(this.assist?aPk*1.2:.1));
    const want=steer*dMax,rate=(Math.abs(want)>Math.abs(this.steer)?3.0:4.2)*dt;this.steer+=Math.max(-rate,Math.min(rate,want-this.steer));
    this.thr+=(thr-this.thr)*Math.min(1,dt*14);this.brk+=(brk-this.brk)*Math.min(1,dt*18);
    const Fz=m*G,tr=Math.max(-.16,Math.min(.16,this.ax*K.hcg/(G*K.L))),Fzr=Fz*(K.a/K.L+tr),Fzf=Fz-Fzr;
    const af=Math.atan2(this.vy+K.a*this.r,Math.max(2,v))-this.steer,ar=Math.atan2(this.vy-K.b*this.r,Math.max(2,v));
    const tyre=a=>Math.sin(1.42*Math.atan(22*a));                       // stiff rental slick: peaks near 4 degrees
    const muR=mu*(this.assist?1.13:1.12);                // the rear always has grip in hand, so the kart pushes before it slides
    let drive=engineForce(v)*this.thr*(this.brk>.3?.2:1);
    let brake=this.brk*K.brakeG*(this.assist?1.12:.92)*m*G*(v>.3?1:0);
    const cap=muR*Fzr;const used=Math.abs(cap*tyre(ar));
    const over=Math.max(0,Math.abs(ar)-.07);
    if(this.assist)brake*=Math.max(.12,1-over*(this.assist>1?9:4));
    if(this.assist)brake=Math.min(brake,Math.max(.25*cap,Math.sqrt(Math.max(0,(cap*(.97+.0*this.assist))**2-used*used*.8))));
    let frontB=0;                                                          // light front bias from engine braking / drag only
    let Fxr=drive-Math.min(brake,cap*1.05);const locked=brake>cap;
    const share=this.assist>1?.3:this.assist?.6:.85;let Fyr=-Math.sqrt(Math.max((.45*cap)**2,cap*cap-Fxr*Fxr*share))*tyre(ar);if(locked)Fyr*=.6;
    let Fyf=-mu*Fzf*tyre(af);
    const drag=(.33*v*v+(.016+s.drag*.14)*m*G*(v>.2?1:v*5));
    // live axle: resists yaw until the inside rear wheel lifts
    const lift=Math.min(1,Math.abs(this.ay)/(.55*G)+Math.abs(this.steer)/.3);
    const Mz=K.a*Fyf*Math.cos(this.steer)-K.b*Fyr-Math.tanh(this.r*2)*Fzr*.075*(1-lift)-this.r*18+Math.sign(ar)*Math.min(.3,over)*Fzr*2.1;
    const gr=sample(T,T.grade,this.loc.s)*Math.cos(this.th-T.h[this.loc.i]);
    const Fx=Fxr-Fyf*Math.sin(this.steer)*.62-drag-m*G*gr,Fy=Fyr+Fyf*Math.cos(this.steer);
    let ax=Fx/(m*1.04),ay=Fy/m;
    this.ax+=(ax-this.ax)*Math.min(1,dt*12);this.ay+=(ay-this.ay)*Math.min(1,dt*14);
    if(v<3){                                                               // kinematic at walking pace
      this.vx=Math.max(0,this.vx+ax*dt);this.vy*=1-Math.min(1,dt*8);this.r+=(this.vx*Math.tan(this.steer)/K.L-this.r)*Math.min(1,dt*10);
    }else{this.vx+=(ax+this.vy*this.r)*dt;this.vy+=(ay-this.vx*this.r)*dt;this.r+=Mz/this.Iz*dt;}
    if(this.vx<0&&this.thr<.05)this.vx*=.98;
    this.vy-=this.vy*Math.min(1,dt*(this.assist?2:1.4));                   // some help: slides are damped
    this.th=wrapA(this.th+this.r*dt);
    const c=Math.cos(this.th),n=Math.sin(this.th);this.x+=(this.vx*c-this.vy*n)*dt;this.z+=(this.vx*n+this.vy*c)*dt;
    locate(T,this.x,this.z,this.loc.s,this.loc);this.y=sample(T,T.y,this.loc.s);
    this.slip=v>4?Math.max(Math.abs(af),Math.abs(ar)):0;this.slipR=v>4?Math.abs(ar):0;this.locked=locked&&v>4;
    this.collide();
  }
  collide(){this.hit*=.9;const lvl=this.y;for(const g of this.walls.near(this.x,this.z)){if(g.l==1&&lvl<1||g.l==-1&&lvl>1)continue;
      const dx=g.bx-g.ax,dz=g.bz-g.az,t=Math.max(0,Math.min(1,((this.x-g.ax)*dx+(this.z-g.az)*dz)/g.q)),ex=this.x-g.ax-dx*t,ez=this.z-g.az-dz*t,q=Math.hypot(ex,ez);
      if(q<.78&&q>1e-4){const nx=ex/q,nz=ez/q;this.x+=nx*(.78-q);this.z+=nz*(.78-q);this.push(nx,nz,.25);}}}
  push(nx,nz,e){const c=Math.cos(this.th),n=Math.sin(this.th);let wx=this.vx*c-this.vy*n,wz=this.vx*n+this.vy*c;const vn=wx*nx+wz*nz;if(vn>=0)return;
    this.hit=Math.max(this.hit,-vn);wx-=(1+e)*vn*nx;wz-=(1+e)*vn*nz;wx*=.985;wz*=.985;this.vx=wx*c+wz*n;this.vy=-wx*n+wz*c;
    const side=-nx*n+nz*c,front=nx*c+nz*n;this.r+=side*Math.min(3,-vn)*.35*(front<0?1:.3);}
}
// The fastest this kart can take the line everywhere, from its grip, power and brakes. Used by the autopilot and by Full help.
export function limit(T){if(T.vg)return T.vg;if(T.id!='intl')return T.vg=T.v;const n=T.n,v=new Float32Array(n),A=KART.mu*.955*G,B=KART.brakeG*G*.86,k=new Float32Array(n);for(let i=0;i<n;i++){let q=0,w=0;for(let j=-4;j<=4;j++){const g=Math.exp(-j*j/7);q+=T.lk[mod(i+j,n)]*g;w+=g;}k[i]=Math.abs(q/w);v[i]=k[i]<1e-4?23.4:Math.min(23.4,Math.sqrt(A/k[i]));}
  for(let p=0;p<2;p++)for(let i=0;i<n;i++){const j=(i+1)%n,l=Math.hypot(T.lx[j]-T.lx[i],T.lz[j]-T.lz[i]),a=(engineForce(v[i])-.33*v[i]*v[i])/245-.016*G-T.grade[i]*G,q=Math.sqrt(Math.max(1,v[i]*v[i]+2*a*l));if(q<v[j])v[j]=q;}
  for(let p=0;p<2;p++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,l=Math.hypot(T.lx[j]-T.lx[i],T.lz[j]-T.lz[i]),q=Math.sqrt(v[j]*v[j]+2*B*l);if(q<v[i])v[i]=q;}return T.vg=v;}
function buildSegs(id){const seg=[],cell=6,grid=new Map(),key=(a,b)=>a*4096+b;
  for(const w of getWalls(id))for(let i=1;i<w.pts.length;i++){const [ax,az]=w.pts[i-1],[bx,bz]=w.pts[i],q=(bx-ax)**2+(bz-az)**2;if(q<1e-6)continue;const g={ax,az,bx,bz,q,l:w.level};seg.push(g);
    const L=Math.ceil(Math.sqrt(q)/2),seen=new Set();for(let j=0;j<=L;j++){const x=ax+(bx-ax)*j/L,z=az+(bz-az)*j/L;for(let p=-1;p<=1;p++)for(let r=-1;r<=1;r++){const k=key((x/cell|0)+p+200,(z/cell|0)+r+200);if(seen.has(k))continue;seen.add(k);(grid.get(k)||grid.set(k,[]).get(k)).push(g);}}}
  const none=[];return{seg,near:(x,z)=>grid.get(key((x/cell|0)+200,(z/cell|0)+200))||none};}
// Follows the fastest line; used for the instructor ghost, the menu demo and calibration.
export function autopilot(k,skill=1,o={}){const T=k.T,s=k.loc.s,v=Math.max(3,k.vx),la=2.2+v*.2,i=mod(s+la,T.n);
  const tx=sample(T,T.lx,i),tz=sample(T,T.lz,i),a=wrapA(Math.atan2(tz-k.z,tx-k.x)-k.th),d=Math.atan(2*KART.L*Math.sin(a)/la);
  const need=Math.atan(KART.L*KART.mu*G*.9/Math.max(6,v*v)),dMax=k.assist>1?Math.min(.46,Math.atan(KART.L*KART.mu*G*.985/Math.max(9,v*v))*1.05):Math.min(.46,need+(k.assist?.074*1.2:.1));
  const slipFF=.045*Math.max(-1,Math.min(1,sample(T,T.lk,mod(s+v*.06,T.n))*v*v/(KART.mu*G)));
  o.steer=Math.max(-1,Math.min(1,(d*1.05+(k.assist>1?0:slipFF))/dMax));
  const V=limit(T);let vt=sample(T,V,s+v*.1)*skill,e=vt-k.vx,dv=sample(T,V,s+v*.1+1)-sample(T,V,s+v*.1-1);
  o.thr=e>-.15&&dv>-.06?1:e>.6?1:0;o.brk=e<-.25||dv<-.25&&e<.3?Math.min(1,Math.max(0,-e*.5)+Math.max(0,-dv*v*.5/(KART.brakeG*G))):0;if(o.brk>.05)o.thr=0;return o;}
