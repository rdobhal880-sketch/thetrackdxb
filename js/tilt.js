// Steering by turning the phone like a wheel. Reads gravity, so it works however far back the phone is leaned.
const D=Math.PI/180;
export const tilt={hold:90,flip:0,
  // how the phone is held (90: top edge to the left, 270: to the right), and how far the page must turn to stay upright for that
  os(){return((screen.orientation?.angle??window.orientation??0)%360+360)%360;},view(){return(this.hold-this.os()+360)%360;},
  state:'unknown',why:'',raw:0,zero:0,seen:0,P:null,_l:null,
  // roll of the screen's horizontal axis, right side down = positive, in degrees
  angle(b,g,scr){b*=D;g*=D;const x=Math.cos(b)*Math.sin(g),y=-Math.sin(b),a=scr*D;return Math.asin(Math.max(-1,Math.min(1,x*Math.cos(a)-y*Math.sin(a))))/D;},
  async init(on){this.on=on;if(!('DeviceOrientationEvent'in window)){this.set('off','none');return;}
    try{this.P=await window.claude?.use?.('permissions');const s=await this.P?.state?.('motion');if(s=='unavailable')this.set('off','app');else if(s=='denied')this.set('off','denied');else if(s=='granted')this.set('ready');else if(this.P)this.set('ask');}catch(e){}},
  set(s,w=''){if(this.state==s&&this.why==w)return;this.state=s;this.why=w;this.on?.(s);},
  listen(){if(this._l)return;this._l=e=>{if(e.gamma==null||e.beta==null)return;const s=this.os();if(s==90||s==270)this.hold=s;const b=e.beta*D,g=e.gamma*D,gx=Math.cos(b)*Math.sin(g);if(!this.seen&&s!=90&&s!=270)this.hold=gx>.25?270:90;const up=this.hold==90?-gx:gx;if(up<-.55){if(++this.flip>25){this.hold=360-this.hold;this.flip=0;this.seen=0;}}else this.flip=0;const a=this.angle(e.beta,e.gamma,this.hold);this.raw=this.seen?this.raw+(a-this.raw)*.45:a;this.seen=performance.now();if(this.state=='off'&&this.why=='quiet'){this.centre(true);this.set('on');}};addEventListener('deviceorientation',this._l);},
  // call from a tap: browsers only show their question then
  enable(){if(this.state=='on'&&performance.now()-this.seen<1500)return Promise.resolve(true);if(this.state=='off'&&this.why!='quiet')return Promise.resolve(false);
    const E=[window.DeviceOrientationEvent,window.DeviceMotionEvent].find(q=>typeof q?.requestPermission=='function');
    const ask=this.state=='ask'?Promise.resolve(this.P.request(['motion'])).catch(()=>{}):Promise.resolve();
    const os=this.state!='ask'&&E?E.requestPermission().catch(()=>'no'):Promise.resolve('granted');
    return Promise.all([ask,os]).then(async([,o])=>{if(this.P){const s=await Promise.resolve(this.P.state?.('motion')).catch(()=>null);if(s=='unavailable'||s=='denied'){this.set('off',s=='denied'?'denied':'app');return false;}}
      if(o!='granted'){this.set('off','denied');return false;}this.listen();for(let i=0;i<15;i++){await new Promise(r=>setTimeout(r,100));if(this.seen){this.centre(true);this.set('on');return true;}}this.set('off','quiet');return false;});},
  centre(auto){const a=this.raw;this.zero=auto&&Math.abs(a)>18?0:a;},
  steer(sens){let a=this.raw-this.zero;const s=Math.sign(a);a=Math.max(0,Math.abs(a)-1);return s*Math.min(1,Math.pow(a/(25/(sens||1)),1.18));},
  msg(){return{app:'Tilt can’t work on this page. Open the game in Safari or Chrome.',denied:'Your phone said no to motion. Close this tab, open the game again and tap Allow.',quiet:'No motion readings are coming through. Open the game in Safari or Chrome.',none:'This device has no tilt sensor.'}[this.why]||'';}};
