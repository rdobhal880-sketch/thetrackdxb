// Four-wheel rental kart. x forward, y right, a right turn is positive. SI units.
// M = measured or published, F = fitted to the filmed 1:12.722 lap, E = estimated until there is real data.
export const P4={L:1.06/*M*/,a:.61/*M centre of mass to front axle*/,b:.45/*M*/,h:.29/*E*/,tf:.98/*M*/,tr:1.03/*M*/,ki:.155/*E yaw inertia per kg*/,Rf:.13,Rr:.14/*M*/,
 IR:.42/*E axle, wheels, engine*/,muF:1.60/*F*/,muR:1.86/*F*/,kN:.07/*E grip lost as load rises*/,alF:.105/*E*/,alR:.076/*E*/,ka:.10/*E*/,C:1.40,B:1.96,
 rs:.55/*E rear share of side load transfer*/,KJ:620/*E load moved by the steering geometry, N per rad*/,sig:.16/*E metres to build grip*/,CdA:.56/*F*/,rho:1.18,Crr:.018/*F*/,slide:.16/*E grip lost when fully sliding*/,scrub:.5/*E*/};
const G=9.81,cl=(x,a,b)=>x<a?a:x>b?b:x;
export class Kart4{
  constructor(m=235,p){this.p=p?{...P4,...p}:P4;this.m=m;this.N=[0,0,0,0];this.f=[[0,0],[0,0],[0,0],[0,0]];this.q=[0,0,0,0];this.mu=[1,1,1,1];this.kz=[0,0,0,0];this.reset(0);}
  reset(u){this.u=u;this.v=0;this.r=0;this.w=u/this.p.Rr;this.ax=0;this.ay=0;this.lock=false;for(const f of this.f)f[0]=f[1]=0;this.loads(0);}
  // weight on each wheel, FL FR RL RR: standing, plus braking and cornering transfer, plus the front geometry that lifts the inside rear
  loads(st){const p=this.p,m=this.m,W=m*G,T=m*this.ay*p.h/((p.tf+p.tr)/2),Q=m*this.ax*p.h/p.L,f=(W*p.b/p.L-Q)/2,r=(W*p.a/p.L+Q)/2,J=p.KJ*st*Math.min(1,Math.abs(this.u)/2),N=this.N;
    N[0]=f+(1-p.rs)*T-J;N[1]=f-(1-p.rs)*T+J;N[2]=r+p.rs*T+J;N[3]=r-p.rs*T-J;
    for(let k=0;k<4;k++){const i=k==0?3:k==1?2:k==2?1:0,o=i^1;if(N[i]<0){const x=-N[i];N[i]=0;N[o]-=x;}}
    for(let i=0;i<4;i++)N[i]=N[i]<0?0:N[i]*(1+this.kz[i]);return N;}
  // drive and brake in newtons at the tyre; Mx: extra turning moment from the driving aids
  step(dt,st,drive,brake,slope=0,drag=0,Mx=0){const p=this.p,m=this.m,N=this.loads(st),N0=m*G/4,t=Math.tan(st),dl=Math.atan(p.L*t/(p.L+p.tf/2*t)),dr=Math.atan(p.L*t/(p.L-p.tf/2*t));let Fx=0,Fy=0,Mz=Mx,rx=0;
    for(let i=0;i<4;i++){const rear=i>1,x=rear?-p.b:p.a,y=(i&1?.5:-.5)*(rear?p.tr:p.tf),D=i==0?dl:i==1?dr:0,vx=this.u-this.r*y,vy=this.v+this.r*x,c=D?Math.cos(D):1,s=D?Math.sin(D):0,lx=vx*c+vy*s,ly=-vx*s+vy*c,V=Math.max(1.2,Math.abs(lx));
      const ka=rear?(this.w*p.Rr-lx)/V:0,al=Math.atan2(ly,V),aP=rear?p.alR:p.alF,q=Math.hypot(ka/p.ka,al/aP)||1e-9,mu=(rear?p.muR:p.muF)*this.mu[i]*(1-p.kN*(N[i]/N0-1))*(1-p.slide*cl((q-1.6)/4,0,1)),F=mu*N[i]*Math.sin(p.C*Math.atan(p.B*q)),k=1-Math.exp(-Math.abs(lx)*dt/p.sig-dt*8),f=this.f[i];
      f[0]+=(F*(ka/p.ka)/q-f[0])*k;f[1]+=(-F*(al/aP)/q-f[1])*k;const lim=mu*N[i],h=Math.hypot(f[0],f[1]);if(h>lim){f[0]*=lim/h;f[1]*=lim/h;}
      const gx=f[0]*c-f[1]*s*(rear?1:p.scrub),gy=f[0]*s+f[1]*c;Fx+=gx;Fy+=gy;Mz+=x*gy-y*gx;if(rear)rx+=f[0];this.q[i]=q;}
    const go=Math.min(1,Math.abs(this.u)*4)*Math.sign(this.u);Fx-=.5*p.rho*p.CdA*this.u*Math.abs(this.u)+(p.Crr+drag)*m*G*go+m*G*slope;
    let w=this.w+dt/p.IR*(drive-rx)*p.Rr;const db=dt/p.IR*brake*p.Rr;w=Math.abs(w)<=db?0:w-Math.sign(w)*db;this.w=w;this.lock=brake>0&&w*p.Rr<.15*this.u&&this.u>3;
    const ax=Fx/m,ay=Fy/m;this.u+=(ax+this.r*this.v)*dt;this.v+=(ay-this.r*this.u)*dt;this.r+=Mz/(m*p.ki)*dt;const g=dt/.05;this.ax+=(ax-this.ax)*g;this.ay+=(ay-this.ay)*g;}
}
