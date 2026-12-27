// The opening film: a finished video, so it plays the same on every phone and laptop, with its captions and the start card on top.
// The game builds itself behind it, from the moment the opening captions are over. "Set my time" goes straight onto the track, "Skip" to the menu.
const $=i=>document.getElementById(i),el=$('intro'),v=$('film'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SAY=[[.9,2.9,'Dubai Kartdrome. Last light.'],[5.1,6.4,'Everyone gets the same kart.'],[6.7,7.9,'Only one gets there first.'],[40.15,41.4,'0.012 seconds.'],[44.25,45.8,'This one is yours.']],CARD=47.9;
// the whole film the first time; after that the last eight and a half seconds, with the full film one tap away
const AGAIN=42.5;let seen=false;try{seen=localStorage.getItem('film51')=='1';}catch(e){}
let done,calmed,over=false,carded=false,want='',pct=0;const F=window.FILM={ready:false,done:new Promise(r=>done=r),quiet:new Promise(r=>calmed=r),progress(p){pct=Math.round(p);if(want)label();},shown(){drop();}};
const label=()=>{const b=$('ient');if(b)b.textContent=pct>=100?'Go':`Getting your kart ready ${pct}%`;};
let dropped=false;function drop(){if(dropped||!el)return;dropped=true;el.classList.add('bye');setTimeout(()=>{v.pause();v.removeAttribute('src');v.load();el.remove();},640);}
function leave(to){if(over)return;over=true;want=to;calmed();removeEventListener('keydown',key);try{F.tap?.();}catch(e){}
  const v0=v.volume,t0=performance.now(),f=setInterval(()=>{const k=1-(performance.now()-t0)/650;if(k<=0){clearInterval(f);v.pause();}else try{v.volume=v0*k;}catch(e){}},40);
  if(to=='drive'){card();el.classList.add('wait');$('ient').disabled=true;$('iful').hidden=true;label();setTimeout(()=>done('drive'),60);}else{drop();setTimeout(()=>done(''),240);}}
const key=e=>{if(e.target.id=='iful')return;if(e.code=='Escape')leave('');else if(carded&&['Enter','Space'].includes(e.code)){e.preventDefault();leave('drive');}else if(e.code=='KeyM')sound();};
function sound(){if(!v.muted)return;v.muted=false;v.volume=1;$('isnd').hidden=true;if(!seen&&v.currentTime<14)v.currentTime=0;v.play().catch(()=>{});}
function card(){if(carded)return;carded=true;try{localStorage.setItem('film51','1');}catch(e){}$('iful').hidden=!seen;el.classList.add('card');$('icap').textContent='';$('isnd').hidden=true;}
let last='';function tick(){if(over)return;const t=v.currentTime,s=SAY.find(q=>t>=q[0]&&t<q[1])?.[2]||'';if(s!=last){last=s;$('icap').innerHTML=s?`<span>${s}</span>`:'';}if(seen||t>8.1)calmed();if(t>=CARD||v.ended)card();requestAnimationFrame(tick);}
if(!el||location.hash.length>1||calm||window.__manual){over=dropped=true;el?.remove();calmed();done('');}
else{const tall=innerHeight>innerWidth*1.05;el.classList.toggle('tall',tall);v.src=(tall?'film/duel-phone.mp4':'film/duel-wide.mp4')+(seen?'#t='+AGAIN:'');v.poster=tall?'film/duel-phone.jpg':'film/duel-wide.jpg';if(seen)v.addEventListener('loadedmetadata',()=>{if(v.currentTime<AGAIN)v.currentTime=AGAIN;},{once:true});addEventListener('keydown',key);
  el.addEventListener('click',e=>{if(over)return;if(e.target.closest('#iskip'))leave('');else if(e.target.closest('#iful')){seen=false;carded=false;last='';el.classList.remove('card');v.currentTime=0;v.muted=false;v.play().catch(()=>{});}else if(e.target.closest('#ient'))leave('drive');else if(v.paused&&!v.ended)v.play().then(()=>el.classList.remove('hold')).catch(()=>{}),sound();else sound();});
  v.addEventListener('error',()=>{if(v.getAttribute('src'))leave('');});v.addEventListener('playing',()=>el.classList.remove('hold'));
  // sound straight away where the browser allows it, otherwise a silent start with a button for the sound
  v.muted=false;v.play().catch(()=>{v.muted=true;$('isnd').hidden=false;return v.play().catch(()=>{el.classList.add('hold');calmed();});});tick();}
