// The opening film: a finished video, so it plays the same on every phone and laptop, with its captions and the start card on top.
const $=i=>document.getElementById(i),el=$('intro'),v=$('film'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SAY=[[.9,2.9,'Dubai Kartdrome. Last light.'],[5.1,6.4,'Everyone gets the same kart.'],[6.7,7.9,'Only one gets there first.'],[40.15,41.4,'0.012 seconds.'],[44.25,45.8,'This one is yours.']],CARD=47.9;
// the whole film the first time; after that the last eight and a half seconds, with the full film one tap away
const AGAIN=42.5;let seen=false;try{seen=localStorage.getItem('film51')=='1';}catch(e){}
let build,done,over=false,carded=false;window.FILM={build:new Promise(r=>build=r),done:new Promise(r=>done=r)};
function leave(){if(over)return;over=true;build();const v0=v.volume,t0=performance.now(),f=setInterval(()=>{const k=1-(performance.now()-t0)/650;if(k<=0){clearInterval(f);v.pause();el.remove();}else try{v.volume=v0*k;}catch(e){}},40);el.classList.add('bye');removeEventListener('keydown',key);setTimeout(done,240);}
const key=e=>{if(e.target.id=='iful')return;if(e.code=='Escape'||carded&&['Enter','Space'].includes(e.code)){e.preventDefault();leave();}else if(e.code=='KeyM')sound();};
function sound(){if(!v.muted)return;v.muted=false;v.volume=1;$('isnd').hidden=true;if(!seen&&v.currentTime<14)v.currentTime=0;v.play().catch(()=>{});}
function card(){if(carded)return;carded=true;try{localStorage.setItem('film51','1');}catch(e){}$('iful').hidden=!seen;build();el.classList.add('card');$('icap').textContent='';$('isnd').hidden=true;}
let last='';function tick(){if(over)return;const t=v.currentTime,s=SAY.find(q=>t>=q[0]&&t<q[1])?.[2]||'';if(s!=last){last=s;$('icap').innerHTML=s?`<span>${s}</span>`:'';}if(t>=CARD||v.ended)card();requestAnimationFrame(tick);}
if(!el||location.hash.length>1||calm||window.__manual){over=true;el?.remove();build();done();}
else{const tall=innerHeight>innerWidth*1.05;el.classList.toggle('tall',tall);v.src=(tall?'film/duel-phone.mp4':'film/duel-wide.mp4')+(seen?'#t='+AGAIN:'');v.poster=tall?'film/duel-phone.jpg':'film/duel-wide.jpg';if(seen)v.addEventListener('loadedmetadata',()=>{if(v.currentTime<AGAIN)v.currentTime=AGAIN;},{once:true});addEventListener('keydown',key);
  el.addEventListener('click',e=>{if(e.target.closest('#iskip'))leave();else if(e.target.closest('#iful')){seen=false;carded=false;last='';el.classList.remove('card');v.currentTime=0;v.muted=false;v.play().catch(()=>{});}else if(e.target.closest('#ient'))leave();else if(v.paused&&!v.ended)v.play().then(()=>el.classList.remove('hold')).catch(()=>{}),sound();else sound();});
  v.addEventListener('error',leave);v.addEventListener('playing',()=>el.classList.remove('hold'));
  // sound straight away where the browser allows it, otherwise a silent start with a button for the sound
  v.muted=false;v.play().catch(()=>{v.muted=true;$('isnd').hidden=false;return v.play().catch(()=>el.classList.add('hold'));});tick();}
