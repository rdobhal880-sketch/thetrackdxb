// Picture quality that follows the machine: down when frames are late, up again when there is room. Changes happen on straights, where a hitch does no harm.
// Levels: 5 everything, 4 a little softer with the wet-look reflection every second frame, 3 no reflection, 2 fewer pixels, 1 no contact shading, 0 plain.
export const LEVELS=[[.75,.85],[.9,1.05],[1.,1.25],[1.25,1.45],[1.5,1.65],[1.75,1.9]]; // pixels per point: laptop, phone
const N=90,V=16.7,DAY=864e5;
export class Quality{
  constructor(save,apply,straight){this.save=save;this.apply=apply;this.straight=straight;this.f=[];this.bad=this.good=this.fails=0;this.hold=0;this.tried=0;this.level=4;this.B=V;this.probe=null;}
  start(m,now=Date.now()){const ok=m&&now-m.date<3*DAY&&m.lv>=0&&m.lv<=5;this.level=ok?m.lv:4;this.B=ok&&m.B>V?m.B:V;return this.level;}
  set(l,why){this.level=l;this.bad=this.good=0;this.want=0;this.f=[];this.skip=24;this.save(l==4&&!why&&this.B==V?null:{lv:l,B:this.B,date:Date.now()});this.apply(l);}
  reset(){this.fails=this.hold=this.tried=0;this.probe=null;this.B=V;this.set(4);}
  // Many phones hold the screen at 30 frames a second (low power mode). Fewer pixels can't change that, so the picture must not be thrown away for it:
  // the first drop is a test, and when it brings no speed the old level comes back and that rate becomes the new normal.
  frame(dt,now){if(this.skip>0){this.skip--;return;}this.f.push(Math.min(dt,.1)*1000);if(this.f.length<N)return;const q=this.f.sort((a,b)=>a-b),med=q[N>>1],p80=q[N*.8|0],p92=q[N*.92|0];this.f=[];this.med=med;this.p80=p80;
    if(this.B>V&&med<this.B*.8)this.B=V;const B=this.B;
    if(this.probe){const P=this.probe;if(!this.straight()&&P.n++<4)return;this.probe=null;if(med>P.med*.92&&med<45){this.B=Math.max(V,med);this.hold=now+12e4;this.set(P.lv,1);return;}}
    if(med>B*1.12||p80>B*1.3){this.bad++;this.good=0;}else if(p92<B*1.12){this.good++;this.bad=0;}else this.good=this.bad=0;
    if(this.bad>=2)this.want=-1;else if(this.good>=(this.tried?12:6)&&this.level<5&&now>this.hold)this.want=1;else this.want=this.want==-1&&this.bad?-1:0;
    if(!this.want||!this.straight())return;
    if(this.want<0){if(this.level<1||this.level<2&&med<42){this.want=0;return;}if(now-this.up<25000){this.fails++;this.tried=1;this.hold=now+9e4*this.fails;this.set(this.level-1,1);return;}const lv=this.level;this.set(Math.max(med>42?0:1,lv-2),1);this.probe={lv,med,n:0};}
    else{this.up=now;this.set(this.level+1,1);}this.want=0;}
}
