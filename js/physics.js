// The kart you drive: a Sodi RT10-class rental (159 kg, 390 cc, 13.5 hp, one gear, about 82 km/h flat out) on the four-wheel model in kart4.js.
import {locate,getWalls,getTips,getEdge,sample,wrapA,mod} from './track.js';import {Kart4} from './kart4.js';import {HOT} from './hotlap.js';
const G=9.81, KR=17.3;                 // KR: gear ratio / wheel radius
export const KART={mass:159,L:1.06,a:.61,b:.45,hcg:.26,mu:HOT.mu,brakeG:.62};
export function engineForce(v){let r=v*KR*9.5493,T;if(r<2100)r=2100;
  if(r<2500)T=26+(r-2100)/400*1.5;else if(r<3600)T=27.5-(r-2500)/1100*2;else if(r<3950)T=25.5*(1-(r-3600)/350);else T=0;return T*KR*.92;}
export const rpmOf=(v,th)=>Math.max(1700+th*500,Math.min(3950,v*KR*9.5493));
const SURF={0:{mu:.42,drag:1.5},1:{mu:1,drag:0},2:{mu:.95,drag:0},3:{mu:.95,drag:.12},4:{mu:.5,drag:1.1},5:{mu:.9,drag:0}};
export const BRAKE=1900,LOCK=.42; // newtons with the pedal on the floor (locks the axle), and full lock of the front wheels in radians
export class Kart{
  // assist 0: nothing. 1: slides are caught and the brakes can't lock, you do the braking. 2: learner, it also brakes for you, early and gently
  constructor(T,o={}){this.T=T;this.driver=o.driver||75;this.m=KART.mass+this.driver;this.assist=o.assist??1;this.surfaceAt=o.surfaceAt||null;this.K=new Kart4(this.m);
    this.walls=buildSegs(T.id);this.edge=getEdge(T.id);this.loc={s:0,d:0,i:0};this.reset(0,0);}
  reset(s,d,v=0){const T=this.T,i=mod(s,T.n)|0,h=T.h[i];this.x=T.x[i]-Math.sin(h)*d;this.z=T.z[i]+Math.cos(h)*d;this.th=h;this.vx=v;this.vy=0;this.r=0;this.steer=0;this.thr=0;this.brk=0;
    this.ax=0;this.ay=0;this.rev=0;this.rt=0;this.help=0;this.catch=0;this.slip=0;this.slipR=0;this.surf=1;this.hit=0;this.lift=0;this.knock=0;this.K.reset(v);locate(T,this.x,this.z,i,this.loc);this.y=T.y[i];}
  at(x,z,d){const w=sample(this.T,this.T.w,this.loc.s),a=Math.abs(d);if(a<w)return 1;if(this.surfaceAt){const c=this.surfaceAt(x,z);if(c>=0)return c==1?1:c;}return a<w+.9?3:0;}
  surface(){return this.at(this.x,this.z,this.loc.d);}
  // Learner: how much brake it takes to make the coming corners from this speed, with plenty in hand
  brakeHelp(){const T=this.T,v=this.vx,al=Math.cos(this.th-T.h[this.loc.i]);if(v<6||al<.5)return 0;let need=0;const s=this.loc.s+v*.12;for(let d=0;d<46;d+=2){const r=sample(T,limit(T),s+d)*.86,a=Math.sqrt(r*r+2*3.6*d);if(v>a)need=Math.max(need,(v-a)*.7);}return Math.min(.75,need);}
  // most the front wheels turn at this speed: a little past the grip limit, so too much steering scrubs and pushes wide like the real one
  dMax(v){return Math.min(LOCK,Math.atan(KART.L*KART.mu*G*.95/Math.max(5,v*v))+(this.assist?.078:.115));}
  // Reverse: hold the brake once stopped. The real rental kart has none, a marshal pushes you back.
  reverse(dt,steer,thr,brk){const K=KART;if(thr>.1){this.rev=0;return false;}
    if(!this.rev){this.rt=brk>.3&&Math.abs(this.vx)<.35?this.rt+dt:0;if(this.rt<.28)return false;this.rev=1;}
    if(brk<.1&&this.vx>-.05){this.rev=0;this.rt=0;this.vx=0;this.K.reset(0);return false;}
    const want=brk>.1?-3.2:0;this.vx+=Math.max(-2.6*dt,Math.min(4*dt,want-this.vx));this.steer+=Math.max(-3*dt,Math.min(3*dt,steer*.46-this.steer));this.r+=(this.vx*Math.tan(this.steer)/K.L-this.r)*Math.min(1,dt*12);this.vy*=1-Math.min(1,dt*10);this.thr=0;this.brk+=(0-this.brk)*Math.min(1,dt*18);this.ax*=.98;this.ay*=.98;this.slip=this.slipR=0;this.locked=false;this.help=this.catch=0;this.move(dt);return true;}
  move(dt){const T=this.T;this.th=wrapA(this.th+this.r*dt);const c=Math.cos(this.th),n=Math.sin(this.th);this.x+=(this.vx*c-this.vy*n)*dt;this.z+=(this.vx*n+this.vy*c)*dt;locate(T,this.x,this.z,this.loc.s,this.loc);this.y=sample(T,T.y,this.loc.s);this.collide();this.bound();}
  // the end of the circuit: past it there is nothing to drive on, so the kart slides along it instead of leaving
  bound(){const T=this.T,L=this.loc,q=L.d<0?-1:1,m=sample(T,q<0?this.edge.L:this.edge.R,L.s),o=Math.abs(L.d)-m;if(o<=0)return;const h=T.h[L.i],nx=q*Math.sin(h),nz=-q*Math.cos(h);const e=Math.min(o,.06);this.x+=nx*e;this.z+=nz*e;this.push(nx,nz,0);locate(T,this.x,this.z,L.s,L);this.y=sample(T,T.y,L.s);}
  // steer -1..1 (right positive), thr 0..1, brk 0..1
  step(dt,steer,thr,brk){if(this.reverse(dt,steer,thr,brk))return;
    const T=this.T,k=this.K,p=k.p,m=this.m,A=this.assist,v=Math.max(0,this.vx),c=Math.cos(this.th),n=Math.sin(this.th),rel=this.th-T.h[this.loc.i],lc=Math.cos(rel),ls=Math.sin(rel);
    this.help=A>1?this.brakeHelp():0;if(this.help>.05){brk=Math.max(brk,this.help);thr=0;}
    // every wheel stands on its own surface: tarmac, kerb, painted run-off or sand
    this.od=(this.od||0)+v*dt;let drag=0,off=0;for(let i=0;i<4;i++){const fx=i>1?-p.b:p.a,fy=(i&1?.5:-.5)*(i>1?p.tr:p.tf),q=this.at(this.x+fx*c-fy*n,this.z+fx*n+fy*c,this.loc.d+fx*ls+fy*lc),S=SURF[q]||SURF[1];k.mu[i]=S.mu;k.kz[i]=q==3?.20*Math.sin(this.od*25.13+i*1.7):0;drag+=S.drag*.035;off+=q==0;}{const deep=Math.abs(this.loc.d)-sample(T,T.w,this.loc.s)-1.8;if(off>2&&deep>0)drag+=Math.min(.42,deep*.13);}this.surf=off>1?0:this.surface();
    const mx=this.dMax(v),want=steer*mx,rate=(Math.abs(want)>Math.abs(this.steer)?3.2:4.4)*dt;this.steer+=Math.max(-rate,Math.min(rate,want-this.steer));
    this.thr+=(thr-this.thr)*Math.min(1,dt*14);this.brk+=(brk-this.brk)*Math.min(1,dt*20);
    const slope=-sample(T,T.grade,this.loc.s)*lc;let bf=this.brk*BRAKE,Mx=0,st=this.steer;const ar=Math.atan2(this.vy-p.b*this.r,Math.max(3,v)),over=Math.max(0,Math.abs(ar)-p.alR*1.15);
    // caster turns the front wheels into a slide by itself; in the real kart you feel it as a tug on the wheel
    if(over>0&&v>4)st+=Math.sign(ar)*Math.min(.20,over*(A?.8:.6));
    if(A){const rear=(k.N[2]*k.mu[2]+k.N[3]*k.mu[3])*p.muR,used=Math.abs(k.f[2][1])+Math.abs(k.f[3][1]);bf=Math.min(bf,Math.sqrt(Math.max((.22*rear)**2,(.86*rear)**2-used*used)));
      const mu=KART.mu*G*Math.min(1,(k.mu[0]+k.mu[1]+k.mu[2]+k.mu[3])/4),top=mu/Math.max(4,v),ref=Math.max(-top,Math.min(top,v*Math.tan(this.steer)/KART.L)),ex=this.r-ref,sl=Math.abs(this.r)>Math.abs(ref)+.08||over>0;this.catch=0;
      if(this.knock>0)this.knock-=dt;if(sl&&v>4){Mx=Math.max(-m*3.4,Math.min(m*3.4,-ex*m*p.ki*(A>1?20:15)))*(this.knock>0?.25:1);this.catch=Math.min(1,over*9);}}
    if(v<2.6){ // walking pace: the kart simply follows its front wheels
      const f=engineForce(v)*this.thr*(this.brk>.3?.1:1)-bf*(v>.05?1:0)-(p.Crr+drag)*m*G*(v>.05?1:0)+m*G*slope*(v>.05||this.brk<.1&&Math.abs(slope)>.05?1:0);const a=f/m;this.vx=Math.max(0,this.vx+a*dt);this.vy*=1-Math.min(1,dt*8);this.r+=(this.vx*Math.tan(this.steer)/KART.L-this.r)*Math.min(1,dt*12);
      this.ax+=(a-this.ax)*Math.min(1,dt*12);this.ay+=(this.vx*this.r-this.ay)*Math.min(1,dt*14);k.u=this.vx;k.v=this.vy;k.r=this.r;k.w=this.vx/p.Rr;k.ax=this.ax;k.ay=this.ay;this.locked=false;}
    else{k.u=this.vx;k.v=this.vy;k.r=this.r;const h=dt/2,F=engineForce(v)*this.thr*(this.brk>.3?.1:1);for(let q=0;q<2;q++)k.step(h,st,F,bf,slope,drag,Mx);this.vx=Math.max(0,k.u);this.vy=k.v;this.r=k.r;this.ax+=(k.ax-this.ax)*Math.min(1,dt*16);this.ay+=(k.ay-this.ay)*Math.min(1,dt*16);this.locked=k.lock;}
    this.lift=k.N[this.steer>0?3:2]<30&&v>4?1:0;const af=Math.atan2(this.vy+p.a*this.r,Math.max(3,v))-st;this.slipR=v>4?Math.abs(ar):0;this.slip=v>4?Math.max(this.slipR,Math.abs(af)):0;this.move(dt);}
  collide(){this.hit*=.9;const lvl=this.y;for(const g of this.walls.near(this.x,this.z)){if(g.l==1&&lvl<1||g.l==-1&&lvl>1)continue;
      const dx=g.bx-g.ax,dz=g.bz-g.az,t=Math.max(0,Math.min(1,((this.x-g.ax)*dx+(this.z-g.az)*dz)/g.q)),ex=this.x-g.ax-dx*t,ez=this.z-g.az-dz*t,q=Math.hypot(ex,ez);
      if(q<g.r&&q>1e-4){const nx=ex/q,nz=ez/q;this.x+=nx*(g.r-q);this.z+=nz*(g.r-q);this.push(nx,nz,.25);}}}
  push(nx,nz,e){const c=Math.cos(this.th),n=Math.sin(this.th);let wx=this.vx*c-this.vy*n,wz=this.vx*n+this.vy*c;const vn=wx*nx+wz*nz;if(vn>=0)return;
    this.hit=Math.max(this.hit,-vn);wx-=(1+e)*vn*nx;wz-=(1+e)*vn*nz;wx*=.985;wz*=.985;this.vx=wx*c+wz*n;this.vy=-wx*n+wz*c;
    const side=-nx*n+nz*c,front=nx*c+nz*n;this.r+=side*Math.min(3,-vn)*.35*(front<0?1:.3);}
}
// The fastest this kart can take the line everywhere, from its grip, power and brakes. Used by the autopilot and by the learner's brakes.
export function limit(T){if(T.vg)return T.vg;const n=T.n,v=new Float32Array(n),A=KART.mu*G*.985,B=5.4,k=new Float32Array(n);for(let i=0;i<n;i++){let q=0,w=0;for(let j=-4;j<=4;j++){const g=Math.exp(-j*j/7);q+=T.lk[mod(i+j,n)]*g;w+=g;}k[i]=Math.abs(q/w);v[i]=k[i]<1e-4?23.4:Math.min(23.4,Math.sqrt(A/k[i]));}
  const L=new Float32Array(n);for(let i=0;i<n;i++){const j=(i+1)%n;L[i]=Math.hypot(T.lx[j]-T.lx[i],T.lz[j]-T.lz[i]);}
  for(let p=0;p<2;p++)for(let i=0;i<n;i++){const j=(i+1)%n,a=(engineForce(v[i])-.33*v[i]*v[i])/245-.018*G-T.grade[i]*G,q=Math.sqrt(Math.max(1,v[i]*v[i]+2*a*L[i]));if(q<v[j])v[j]=q;}
  for(let p=0;p<2;p++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,u=Math.min(1,v[j]*v[j]*k[j]/A),q=Math.sqrt(v[j]*v[j]+2*B*Math.sqrt(Math.max(.12,1-u*u))*L[i]);if(q<v[i])v[i]=q;}return T.vg=v;}
function buildSegs(id){const seg=[],cell=6,grid=new Map(),key=(a,b)=>a*4096+b;
  for(const w of[...getWalls(id),...getTips(id).map(t=>({level:0,r:.86,pts:t.p.length>1?t.p:[t.p[0],[t.p[0][0]+.05,t.p[0][1]]]}))])for(let i=1;i<w.pts.length;i++){const [ax,az]=w.pts[i-1],[bx,bz]=w.pts[i],q=(bx-ax)**2+(bz-az)**2;if(q<1e-6)continue;const g={ax,az,bx,bz,q,l:w.level,r:w.r||.78};seg.push(g);
    const L=Math.ceil(Math.sqrt(q)/2),seen=new Set();for(let j=0;j<=L;j++){const x=ax+(bx-ax)*j/L,z=az+(bz-az)*j/L;for(let p=-1;p<=1;p++)for(let r=-1;r<=1;r++){const k=key((x/cell|0)+p+200,(z/cell|0)+r+200);if(seen.has(k))continue;seen.add(k);(grid.get(k)||grid.set(k,[]).get(k)).push(g);}}}
  const none=[];return{seg,near:(x,z)=>grid.get(key((x/cell|0)+200,(z/cell|0)+200))||none};}
// Follows the fastest line; used for the instructor ghost, the menu demo and calibration.
export function autopilot(k,skill=1,o={}){const T=k.T,s=k.loc.s,v=Math.max(3,k.vx),la=1.9+v*.20,i=mod(s+la,T.n);
  const tx=sample(T,T.lx,i),tz=sample(T,T.lz,i),dir=k.th+Math.atan2(k.vy,v)*.6,a=wrapA(Math.atan2(tz-k.z,tx-k.x)-dir),d=Math.atan(2*KART.L*Math.sin(a)/la),u=Math.max(-1,Math.min(1,k.ay/(KART.mu*G)));
  o.steer=Math.max(-1,Math.min(1,(d*1.04+u*Math.abs(u)*.05-(k.r-v*Math.tan(d)/KART.L)*.03)/k.dMax(v)));
  const V=limit(T);let vt=sample(T,V,s+v*.09)*skill,e=vt-k.vx,dv=sample(T,V,s+v*.09+1)-sample(T,V,s+v*.09-1);
  o.thr=e>-.15&&dv>-.06?1:e>.6?1:0;o.brk=e<-.25||dv<-.25&&e<.3?Math.min(.8,Math.max(0,-e*.45)+Math.max(0,-dv*v*.5*k.m/BRAKE)):0;if(o.brk>.05)o.thr=0;return o;}
