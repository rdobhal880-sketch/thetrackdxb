// Picture quality that follows the machine: down when frames are late, up again when there is room. Changes happen on straights, where a hitch does no harm.
// Levels: 5 everything, 4 a little softer with the wet-look reflection every second frame, 3 no reflection, 2 fewer pixels, 1 no contact shading, 0 plain.
export const LEVELS=[[.70,.70],[.85,.85],[1.,1.],[1.25,1.2],[1.5,1.35],[1.75,1.5]]; // pixels per point: laptop, phone
const N=120,B=16.7,DAY=864e5;
export class Quality{
  constructor(save,apply,straight){this.save=save;this.apply=apply;this.straight=straight;this.f=[];this.bad=this.good=this.fails=0;this.wait=0;this.hold=0;this.tried=0;this.level=4;}
  start(m,now=Date.now()){this.level=m&&now-m.date<3*DAY&&m.lv>=0&&m.lv<=5?m.lv:4;return this.level;}
  set(l,why){this.level=l;this.bad=this.good=0;this.f=[];this.skip=30;this.save(l==4&&!why?null:{lv:l,date:Date.now()});this.apply(l);}
  reset(){this.fails=this.hold=this.tried=0;this.set(4);}
  frame(dt,now){if(this.skip>0){this.skip--;return;}if(dt>.09)return;this.f.push(dt*1000);if(this.f.length<N)return;const q=this.f.sort((a,b)=>a-b),med=q[N>>1],p95=q[N*.95|0];this.f=[];this.med=med;this.p95=p95;
    if(p95>B*1.25||med>B*1.12){this.bad++;this.good=0;}else if(p95<B*1.10){this.good++;this.bad=0;}else this.good=this.bad=0;
    if(this.bad>=2)this.want=-1;else if(this.good>=(this.tried?10:6)&&this.level<5&&now>this.hold)this.want=1;else this.want=this.want==-1&&this.bad?-1:0;
    if(!this.want||!this.straight())return;
    if(this.want<0){if(this.level<1){this.want=0;return;}if(now-this.up<20000){this.fails++;this.tried=1;if(this.fails>=2){this.hold=now+3e5;this.fails=0;}}this.set(this.level-(med>B*2?2:1)<0?0:this.level-(med>B*2?2:1),1);}
    else{this.up=now;this.set(this.level+1,1);}this.want=0;}
}
