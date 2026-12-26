// Turns lap telemetry into corner-by-corner advice, and holds the tip library.
import {mod,sample} from './track.js';
const m=(a,b,n)=>{let q=mod(a-b,n);if(q>n/2)q-=n;return q;}; // signed distance a-b along the lap
export function analyseCorner(T,c,L){ // L: {t,v,d,th,br,sl} per metre
  const n=T.n,at=(a,j)=>a[(c.a+j)%n];let mi=0,mv=99,bs=-1,bmax=0,on=-1,slide=0,ap=0,ad=-9;const sg=c.dir=='R'?1:-1;
  if(!(at(L.v,0)>0))return null;
  for(let j=0;j<c.len;j++){const v=at(L.v,j);if(!(v>0))return null;if(v<mv&&j<c.len*.9){mv=v;mi=j;}if(at(L.br,j)>.15&&bs<0)bs=j;bmax=Math.max(bmax,at(L.br,j));if(at(L.sl,j)>.115)slide++;const s=(c.a+j)%n;if(Math.abs(m(s,c.s,n))<14){const g=at(L.d,j)*sg;if(g>ad){ad=g;ap=j;}}}
  for(let j=mi;j<c.len;j++)if(at(L.th,j)>.7){on=j;break;}
  let t=at(L.t,c.len)-at(L.t,0);if(t<0)t+=L.lap;const e=(c.a+c.len-1)%n;
  const r={c:c.t,t,loss:t-c.tref,vmin:mv,vexit:L.v[e],brake:bs>=0?(c.a+bs)%n:-1,slide,apD:T.w[c.s]-ad,apS:(c.a+ap)%n,on:on>=0?(c.a+on)%n:e,wide:0};
  const dv=(mv-c.vmin)*3.6,dx=(r.vexit-c.vexit)*3.6,db=r.brake>=0&&c.brake>=0?m(r.brake,c.brake,n):null,da=m(r.apS,c.apex,n);
  let off=0;for(let j=0;j<c.len;j++){const s=(c.a+j)%n;if(Math.abs(L.d[s])>T.w[s]+.9)off++;}
  const N='T'+c.t;let k='good',txt=`${N} was tidy. Keep that rhythm.`;
  if(off>5){k='off';txt=`${N}: you ran off the tarmac for ${off} m. Turn in at a lower speed and keep it on the grey stuff first.`;}
  else if(r.loss<.1){k='good';txt=`${N} is within a tenth of the reference. Nothing to fix here.`;}
  else if(slide>9&&dv>-4){k='slide';txt=`${N}: the tyres were past their limit for ${slide} m. Use less steering and release the brake sooner; a sliding kart is a slowing kart.`;}
  else if(db!=null&&db<-7){k='early';txt=`${N}: you braked ${Math.round(-db)} m before the reference point. Move your marker about ${Math.min(5,Math.round(-db/2))} m closer each lap.`;}
  else if(c.brake<0&&bmax>.5&&dv<-1.5){k='nobrake';txt=`${N} barely needs the brake. Lift, turn once, and roll through it.`;}
  else if(da<-6&&dx<-2){k='apex';txt=`${N}: you clipped the inside ${Math.round(-da)} m too early and ran out of road. Wait longer before you turn.`;}
  else if(dv<-5){k='slow';txt=`${N}: slowest point was ${Math.round(-dv)} km/h under the reference. You had the braking point; let off the pedal sooner and roll in.`;}
  else if(r.apD>c.apD+1){k='miss';txt=`${N}: you were ${(r.apD-c.apD).toFixed(1)} m further from the inside than the fast line. Aim your inside front tyre at the kerb.`;}
  else if(dv>3&&dx<-3){k='hot';txt=`${N}: you went in ${Math.round(dv)} km/h too fast and paid for it on exit. Slow in, fast out matters more in a 13 hp kart.`;}
  else if(m(r.on,c.smin,n)>9){k='gas';txt=`${N}: full throttle came ${Math.round(m(r.on,c.smin,n))} m after the slowest point. Squeeze it as soon as the kart is turned.`;}
  else {k='exit';txt=`${N}: exit speed is ${Math.max(1,Math.round(-dx))} km/h down. Unwind the wheel and use all the exit kerb.`;}
  r.k=k;r.txt=txt;r.db=db;r.dv=dv;r.dx=dx;return r;}
export function analyseLap(T,L){return T.corners.map(c=>analyseCorner(T,c,L));}
export const LABEL={good:'On pace',off:'Off the track',slide:'Sliding',early:'Braking early',nobrake:'Needless braking',apex:'Early apex',slow:'Over-slowed',miss:'Missed apex',hot:'Too fast in',gas:'Late on throttle',exit:'Weak exit'};
export const GUIDE={
 T1:'Flat, or a tiny lift, once you trust it. Start left, turn once, and let the kart run. If you need to brake here, your line is too tight.',
 T2:'The slowest corner of the opening part of the lap. Brake in a straight line while the kart is still upright, then wait. A late apex sets up the short run to T3.',
 T3:'Everything here is about the climb that follows. Give up entry speed, get the kart straight and be flat before the ramp.',
 T4:'You arrive over the bridge crest so the kart is light. Use the wide exit; the run to T5 is short, so don’t throw it out too far right.',
 T5:'Tight right on top of the mound. Brake short and firm, rotate early, then get straight because the exit runs downhill.',
 T6i:'Long hairpin at the top of the circuit. Two-part corner: be patient in the middle and use the whole exit.',
 T7i:'A fast kink. If T6 was tidy this is flat. Keep the steering small.',
 T8i:'One long arc feeding the fastest part of the lap. Pick one steering angle and hold it. Each extra correction costs speed all the way through the tunnel.',
 T9i:'You pop out of the tunnel at close to 80 km/h. Brake while straight; your eyes need a moment for the light, so pick the marker before you go under.',
 T10i:'Links straight to T9. Leave T9 one kart-width early so T10 is a straight-ish line, not a second corner.',
 T11i:'A long left bowl. Don’t rush to the inside: stay mid-track, clip late, and carry the speed.',
 T12i:'The most valuable corner on this layout because the back straight follows. Late apex, full throttle early, use every bit of the exit.',
 T13i:'Heaviest braking of the lap. Brake straight, hard, then ease off as you turn. Stay right on exit for T14.',
 T14i:'Sacrifice corner. A tight entry here is fine if it lets you be straight for the esses.',
 T15i:'Esses, part one. Slow hands. Look at T16 before you reach T15.',
 T16i:'Esses, part two. Clip it and stay left; the last corner needs the full width.',
 T17i:'Last corner, first corner of the next lap. The exit speed is with you until T1, so be patient and flat early.',
 T6d:'Not really a corner: hold it flat and stay relaxed across the apron.',
 T7d:'Fastest approach and heaviest braking of The Drop. Straight-line brake, late apex.',
 T8d:'Tight left after T7. Get it over with and be straight for the esses.',
 T9d:'Esses, part one. Slow hands, look ahead to T10.',T10d:'Esses, part two. Clip and stay left for T11.',
 T11d:'Tight right. Don’t use the full exit: you need the left half of the road for T12.',
 T12d:'Turn into the infield. Slow, tight, and mostly about being placed for T13.',
 T13d:'Quick left. Use a bit of kerb and keep the kart flat.',T14d:'Quick right. One smooth weight change, no brake if T13 was tidy.',
 T15d:'Open it up. This is a straight if you connect T14 and T16 well.',T16d:'Infield hairpin. Late apex; T17 is the second half of the same corner.',
 T17d:'Keep turning, wait, then get on the power for T18.',T18d:'Last corner on to the main straight. Exit speed counts all the way to T2.'};
export const guideFor=(T,c)=>GUIDE['T'+c.t+(c.t>5?T.id=='intl'?'i':'d':'')];
export const TIPS=[
 ['Brakes','Brake with the wheel straight. The brake works through the rear axle, so braking while turned asks the rear tyres to do two jobs and they slide.'],
 ['Brakes','Press hard first, then ease off. Most of the slowing should be finished in the first half of the braking zone.'],
 ['Brakes','Choose a fixed object for each braking point: a barrier joint, the start of a kerb, a paint patch. “When it feels right” moves every lap.'],
 ['Brakes','Move one braking point at a time, and by about a kart length. Two changes at once and you won’t know which one worked.'],
 ['Brakes','If you hear the rear tyres howl under braking, you’ve locked them. Ease the pedal a touch and the kart will slow better.'],
 ['Brakes','Never rest your left foot on the pedal. A dragging brake can cost you km/h on every straight without you noticing.'],
 ['Line','Start wide, clip the inside late, finish wide. In a 13 hp kart the exit is worth more than the entry.'],
 ['Line','If you have to lift on the exit, you turned in too early. Wait one more kart length next lap.'],
 ['Line','Your outside tyres should touch the exit kerb without you steering there. If you’re aiming for it, you could have gone faster.'],
 ['Line','In linked corners, give up the first to win the last. The one before a straight matters most.'],
 ['Line','Drive one lap at 80% placing the kart perfectly. Then keep the line and add speed.'],
 ['Hands','Turn the wheel once per corner. Every extra correction scrubs speed that this engine takes seconds to win back.'],
 ['Hands','Hold the wheel at quarter to three, elbows relaxed. A tight grip makes jerky steering and tired arms by lap six.'],
 ['Hands','Tyre squeal from the front means too much steering, not too little. Open the wheel slightly and the kart will turn more.'],
 ['Hands','Slow the hands down on entry. Turning in smoothly lets the inside rear wheel lift, which is what makes a kart rotate.'],
 ['Hands','On exit, think “unwind”. The straighter the wheel, the more the engine can pull.'],
 ['Eyes','Look where you want to be in two seconds: at the apex while braking, at the exit while turning.'],
 ['Eyes','On the bridge ramp you can’t see the road beyond the crest. Decide where you’re going before you reach the top.'],
 ['Eyes','Coming out of the tunnel, look for the corner exit straight away, not at the barrier in front of you.'],
 ['Eyes','If another kart fills your view, look past it. You’ll drive to where you look.'],
 ['Throttle','Throttle is on or off as little as possible. Half-pressing it through a corner usually means you came in too fast.'],
 ['Throttle','Full throttle one metre earlier beats braking one metre later. The gain lasts the whole straight.'],
 ['Throttle','Don’t press the brake and throttle together. The engine cuts or bogs and you lose the exit.'],
 ['Throttle','A single-speed kart hates low revs. Keep the slowest point of the corner as fast as you can hold cleanly.'],
 ['Body','Sit still and upright. Leaning in feels fast but takes load off the outside tyres you need.'],
 ['Body','Get the seat right before you leave the pits: knees slightly bent at full pedal, elbows slightly bent at the wheel.'],
 ['Body','Brace with your legs, not your arms. Your hands should only steer.'],
 ['Body','Breathe on the straights. Many drivers hold their breath for half a lap and fade after four laps.'],
 ['Session','The first three minutes are paced. Use them to pick your 17 markers, not to rest.'],
 ['Session','The tyres and brakes need about two laps. Build up; don’t attack T2 on lap one.'],
 ['Session','Drive in blocks: two laps to learn, five to push, one to reset. Pushing for twelve laps usually makes the last ones slower.'],
 ['Session','A steady 1:20 beats one lucky 1:16. Consistency comes first, speed grows out of it.'],
 ['Session','If a kart ahead is slower, drop back three seconds and get a clear lap rather than following for five.'],
 ['Session','A blue flag means a faster kart is behind. Hold your line and lift on a straight; it costs you less than fighting in a corner.'],
 ['Session','Read your sheet afterwards. Find the lap that was 3 seconds slower and remember what happened. That’s your quickest gain.'],
 ['Session','Every rental kart is different. In the first two laps find out if yours pushes wide or slides, and brake a little earlier until you know.'],
 ['Session','Lighter drivers accelerate better. If you’re carrying ballast, take more care of your exits.'],
 ['Racing','To pass, be alongside before the turn-in point. Diving from behind costs both of you a second.'],
 ['Racing','Best passing places here: braking after the back straight, and the first hairpin at T2.'],
 ['Racing','Defend by placing the kart mid-track on the straight, once. Weaving slows you and marshals don’t like it.'],
 ['Racing','Set up a pass one corner earlier: a slower entry and better exit gives you the run.'],
 ['Racing','After being passed, follow closely and watch where they brake. It’s a free lesson.'],
 ['Racing','Bumping is not allowed on track. A clean switchback, late in and early out, does the same job.'],
 ['Slides','If the rear steps out, look and steer towards the exit and keep a little throttle on. Don’t stamp on the brake.'],
 ['Slides','If the front washes wide, ease off a little and open the wheel. Adding lock only makes it worse.'],
 ['Slides','A drift looks great and costs around half a second per hairpin. Save it for the last lap.'],
 ['Slides','Sand off the racing line is slippery. If you’ve been off, take the next corner gently to clean the tyres.'],
 ['Kerbs','The flat painted kerbs are fine to use. If your teeth rattle, you’ve taken too much.'],
 ['Kerbs','Keep the rear tyres off the inside kerb on hairpins. It lifts the kart and spins the wheel you’re driving with.'],
 ['Tunnel','The run to the tunnel is the quickest part of the lap. A small lift in T8 is felt all the way to T9.'],
 ['Night','Under floodlights, shadows of the barriers can look like kerbs. Trust your markers from the paced laps.'],
 ['Heat','In warm weather drink before the session, not after. Concentration goes first and lap times go with it.']];
export const DRILLS=[
 {id:'clean',name:'Clean hands',goal:'3 laps in a row without leaving the track',why:'The fastest way out of the 1:30s is simply not losing five seconds to an excursion.',test:s=>run(s.laps,l=>!l.off)>=3},
 {id:'steady',name:'Metronome',goal:'5 laps in a row within 1.0 second of each other',why:'If your laps match, you can feel what a change does.',test:s=>{const l=s.laps.map(q=>q.t);for(let i=0;i+5<=l.length;i++){const w=l.slice(i,i+5);if(Math.max(...w)-Math.min(...w)<=1)return true;}return false;}},
 {id:'exit',name:'Exit hunter',goal:'8 corners within 0.1 s of the reference on one lap',why:'Exits decide the lap in a 13 hp kart.',test:s=>(s.corners||[]).filter(c=>c&&c.best<.1).length>=8},
 {id:'noaid',name:'Lights off',goal:'A lap within 5% of the reference with the driving line off',why:'There’s no painted line at the real track. You need your own markers.',test:s=>!s.line&&s.best<=s.ideal*1.05},
 {id:'pass',name:'Race craft',goal:'Win against at least three Medium drivers',why:'Traffic is normal in a rental session. Practise clean, planned passes.',test:s=>s.mode=='race'&&s.pos==1&&s.drivers.filter(d=>d.level=='medium').length>=3},
 {id:'hard',name:'Front runner',goal:'Podium against at least three Hard drivers',why:'The Hard drivers lap as quickly as the front of your real session.',test:s=>s.mode=='race'&&s.pos<=3&&s.drivers.filter(d=>d.level=='hard').length>=3}];
function run(a,f){let b=0,c=0;for(const x of a){c=f(x)?c+1:0;b=Math.max(b,c);}return b;}
