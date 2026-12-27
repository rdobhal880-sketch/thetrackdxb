// Track model: geometry lookups shared by physics, rivals, world and coaching.
import {TRACKDATA} from './trackdata.js';
import {HOT} from './hotlap.js';
export const SC=0.18400431878, px=(a,b)=>[(a-960)*SC,(b-607)*SC];
const TAU=Math.PI*2, cache={};
export const wrapA=a=>{a=(a+Math.PI)%TAU; return (a<0?a+TAU:a)-Math.PI;};
export function getTrack(id){
  if(cache[id])return cache[id];
  let D=TRACKDATA[id];const n=D.n;
  // International uses the line and speeds of the real 1:12.722 lap, corner cuts included
  if(id=='intl'){const h=D.x.map((_,i)=>{const a=(i+n-1)%n,b=(i+1)%n;return Math.atan2(D.z[b]-D.z[a],D.x[b]-D.x[a]);}),X=D.x.map((x,i)=>x-Math.sin(h[i])*HOT.d[i]),Z=D.z.map((z,i)=>z+Math.cos(h[i])*HOT.d[i]),ds=X.map((x,i)=>Math.hypot(X[(i+1)%n]-x,Z[(i+1)%n]-Z[i]));let q=0;ds.forEach((l,i)=>q+=l*2/(HOT.v[i]+HOT.v[(i+1)%n]));const v=HOT.v.map(a=>a*q/HOT.time),t=[0];for(let i=0;i<n-1;i++)t.push(t[i]+ds[i]*2/(v[i]+v[i+1]));const brk=new Uint8Array(n);{let i=0;for(const[c,l]of HOT.z)for(let m=0;m<l;m++)brk[i++]=c==2;}D={...D,d:HOT.d,v,t,brk,ideal:HOT.time};}
  const T={id,...D,h:new Float32Array(n),k:new Float32Array(n),lk:new Float32Array(n),grade:new Float32Array(n)};
  for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n;T.h[i]=Math.atan2(D.z[b]-D.z[a],D.x[b]-D.x[a]);T.grade[i]=(D.y[b]-D.y[a])/2;}
  T.lx=D.x.map((x,i)=>x-Math.sin(T.h[i])*D.d[i]); T.lz=D.z.map((z,i)=>z+Math.cos(T.h[i])*D.d[i]);
  for(let i=0;i<n;i++){const a=(i+n-3)%n,b=(i+3)%n;T.k[i]=wrapA(T.h[b]-T.h[a])/6;
    const h1=Math.atan2(T.lz[i]-T.lz[a],T.lx[i]-T.lx[a]),h2=Math.atan2(T.lz[b]-T.lz[i],T.lx[b]-T.lx[i]);
    T.lk[i]=wrapA(h2-h1)/(Math.hypot(T.lx[b]-T.lx[a],T.lz[b]-T.lz[a])/2);}
  // corner windows: from the braking zone to halfway to the next corner
  const c=T.corners; c.forEach((q,i)=>{const nx=c[(i+1)%c.length],gap=((nx.s-q.s)%n+n)%n;q.gap=gap;});
  c.forEach((q,i)=>{const pv=c[(i+c.length-1)%c.length];q.a=(q.s-Math.min(45,pv.gap*.55)+n)%n|0;});
  c.forEach((q,i)=>{q.b=c[(i+1)%c.length].a;q.len=((q.b-q.a)%n+n)%n;
    // where a quick driver brakes, and slowest point
    let mi=q.s,mv=99;for(let j=0;j<q.len;j++){const s=(q.a+j)%n;if(D.v[s]<mv&&j<q.len*.86){mv=D.v[s];mi=s;}}
    q.vmin=mv;q.smin=mi;q.vexit=D.v[(q.b+n-1)%n];
    let br=-1;for(let j=0;j<60;j++){const s=(mi-j+n)%n,p=(s+n-1)%n;if((D.v[p]**2-D.v[s]**2)/2>1.5)br=p;else if(br>=0?((br-s+n)%n)>3:j>22)break;}if(br>=0&&D.v[br]-mv<1.4)br=-1;
    if(D.brk){br=-1;for(let j=0;j<q.len;j++){const s=(q.a+j)%n,e=((s-q.s+n/2)%n+n)%n-n/2;if(D.brk[s]&&!D.brk[(s+n-1)%n]&&e<6){br=s;break;}}if(br<0){let s=q.s;for(let j=0;j<60;j++){const u=(q.s-j+n)%n;if(D.brk[u]){s=u;while(D.brk[(s+n-1)%n])s=(s+n-1)%n;br=j<45&&((q.s-s+n)%n)<60?s:-1;break;}}}if(q.t==1||q.t==7||q.t==8||q.t==10||q.t==15)br=-1;}q.brake=br;q.apex=q.s;let bd=-9;for(let j=-12;j<=16;j++){const s=(q.s+j+n)%n,g=D.d[s]*(q.dir=='R'?1:-1);if(g>bd){bd=g;q.apex=s;}}q.apD=D.w[q.s]-bd;
    let da=T.t[q.b]-T.t[q.a];if(da<0)da+=T.ideal;q.tref=da;});
  return cache[id]=T;
}
export const mod=(a,n)=>((a%n)+n)%n;
export function sample(T,arr,s){const n=T.n;s=mod(s,n);const i=s|0,f=s-i,j=(i+1)%n;return arr[i]*(1-f)+arr[j]*f;}
export function pos(T,s,d,o){const n=T.n;s=mod(s,n);const i=s|0,f=s-i,j=(i+1)%n,h=T.h[i]+wrapA(T.h[j]-T.h[i])*f;
  o.x=T.x[i]*(1-f)+T.x[j]*f-Math.sin(h)*d;o.z=T.z[i]*(1-f)+T.z[j]*f+Math.cos(h)*d;o.y=T.y[i]*(1-f)+T.y[j]*f;o.h=h;return o;}
// nearest point on the centreline, searched near the last known one (so bridge and tunnel never swap)
export function locate(T,x,z,last,o){const n=T.n;let bi=0,bd=1e9;
  if(last<0){for(let i=0;i<n;i++){const q=(T.x[i]-x)**2+(T.z[i]-z)**2;if(q<bd){bd=q;bi=i;}}}
  else for(let j=-14;j<=14;j++){const i=mod((last|0)+j,n),q=(T.x[i]-x)**2+(T.z[i]-z)**2;if(q<bd){bd=q;bi=i;}}
  const h=T.h[bi],dx=x-T.x[bi],dz=z-T.z[bi];o.s=mod(bi+dx*Math.cos(h)+dz*Math.sin(h),n);o.d=-dx*Math.sin(h)+dz*Math.cos(h);o.i=bi;return o;}
export const fmt=t=>{if(t==null||!isFinite(t))return '–';const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<9.9995?'0':'')+s.toFixed(3);};
export const fmtS=t=>t==null||!isFinite(t)?'–':t<60?t.toFixed(3):fmt(t);
export const sgn=t=>(t>=0?'+':'−')+Math.abs(t).toFixed(3);

// Raised run-off beside the bridge ramps: [layout, side(+1 right,-1 left), s0, s1, inner offset beyond the edge, max width, type]. Everything flat is painted from tex/ground.webp.
export const RUNOFF=[['intl',1,204,264,0,5.4,'red'],['intl',1,328,376,0,8,'red'],['intl',-1,350,432,0,3,'red'],['intl',1,428,470,0,4.8,'red']];
// Kerbs traced from the aerial photo: [layout, side, from, to (photo pixels, in driving direction), type]
export const KERBS=[['I',1,[612,1052],[562,1000]],['I',-1,[466,942],[430,838]],['I',1,[462,790],[520,787]],['I',-1,[523,722],[572,802]],['I',-1,[640,890],[684,905]],['I',1,[724,912],[750,820]],
 ['I',-1,[781,446],[738,390]],['I',-1,[722,387],[640,385]],['I',1,[718,332],[612,326]],['I',-1,[562,300],[622,256]],['I',-1,[786,118],[748,68]],['I',1,[705,28],[618,42]],['I',-1,[566,118],[506,192]],['I',1,[470,152],[442,300]],['I',-1,[474,436],[612,546]],['I',1,[640,612],[704,626]],
 ['I',-1,[1040,646],[1062,602]],['I',1,[1097,566],[1092,518]],['I',-1,[1120,440],[1168,290]],['I',1,[1038,197],[1016,142]],['I',-1,[1100,72],[1172,79]],['I',1,[1592,160],[1644,208]],['I',-1,[1657,268],[1552,302],'tile'],['I',-1,[1450,342],[1456,378]],['I',1,[1440,420],[1494,476]],['I',-1,[1516,552],[1508,598]],['I',1,[1538,704],[1553,752]],['I',-1,[1600,768],[1452,822],'tile'],
 ['D',-1,[1212,700],[1246,694]],['D',-1,[1345,772],[1376,790]],['D',-1,[1048,846],[1054,886]],['D',1,[975,742],[1010,784]]];
// Barriers: [layouts, kind, side, s0, s1, [[s,dist]...], level]  or polylines in photo pixels
export const WALLS=[
 ['B','banner','p',[[1385,880],[1300,912],[1185,950],[1068,985],[950,1022],[880,1052],[815,1080]]],
 ['B','blocks','p',[[815,1080],[752,1108],[700,1128],[650,1142],[600,1150]]],
 ['B','tyres','p',[[600,1150],[540,1140],[485,1105],[448,1060],[424,1010],[408,950],[401,880],[396,800],[394,722]],0,'bwr'],
 ['B','tyres','p',[[394,722],[404,698],[430,678],[476,668],[522,684],[566,714],[620,752],[676,796]],0,'bwr'],
 ['B','blocks','p',[[491,806],[512,828],[536,858]]],
 ['B','tyres','p',[[536,858],[566,900],[596,941],[636,971],[680,984],[720,979],[748,954],[765,922],[771,880],[771,832],[768,800]],0,'rw'],
 ['B','ramp',1,270,334,[[270,4.4],[284,3.75],[322,3.75],[334,5.2]],1],['B','ramp',-1,268,334,[[268,4.6],[284,3.75],[322,3.75],[334,4.7]],1],
 ['B','tyres','p',[[846,492],[852,450],[854,400],[840,352],[810,322],[766,307],[716,311]],0,'bwr'],
 ['B','tyres','p',[[680,416],[620,411],[566,391],[540,352],[536,306],[560,266],[600,234],[660,194]],0,'rw'],
 ['I','blocks','p',[[660,194],[700,158],[740,122],[768,94]]],
 ['I','blocks','p',[[792,200],[832,166],[860,122],[866,74],[844,30],[802,-6],[742,-16],[680,-8],[610,14],[545,34],[500,58]]],
 ['B','rail','p',[[500,58],[466,104],[436,170],[424,240],[414,300],[400,352],[391,410]]],
 ['B','tyres','p',[[391,410],[396,506],[414,552],[438,588],[470,620],[504,646],[563,665],[621,652],[676,636]],-1,'bwr'],
 ['B','conc',1,638,662,[[638,5],[662,5]],-1],['B','conc',-1,638,662,[[638,5],[662,5]],-1],
 ['I','blocks',1,664,704,[[664,5.2],[704,5.5]],-1],
 ['I','board','p',[[1120,690],[1148,640]]],
 ['I','blocks','p',[[978,258],[950,214],[935,160],[942,104],[976,58],[1030,36],[1092,40]]],
 ['B','blocks','p',[[1092,40],[1180,50],[1300,62],[1420,73],[1540,84],[1640,92]]],
 ['B','wall','p',[[1640,92],[1732,97],[1733,150],[1742,210],[1726,260],[1684,306],[1630,334],[1552,346],[1546,420],[1546,560],[1572,592],[1600,628],[1640,680],[1672,722],[1688,768],[1684,816],[1656,850],[1610,872],[1540,890],[1480,898],[1430,906]]],
 ['B','tyres','p',[[1716,112],[1722,160],[1730,212],[1716,254]],0,'bwr'],
 ['B','blocks','p',[[1050,150],[1100,158],[1200,174],[1300,184],[1400,191],[1500,199],[1608,206]]],
 ['B','board','p',[[1313,186],[1321,360],[1340,540]]],
 ['B','blocks','p',[[1464,366],[1500,369],[1540,372]]],
 ['B','tyres','p',[[1522,580],[1550,606],[1600,658],[1628,700],[1634,716]],0,'rw'],
 ['B','tyres','p',[[1482,727],[1510,729],[1536,727]],0,'rw'],
 ['B','rail','p',[[1112,532],[1140,572],[1150,626]]],
 ['I','tyres','p',[[1140,882],[1180,866]],0,'rw'],['I','blocks','p',[[1180,864],[1250,839],[1310,818],[1362,796]]],['I','blocks','p',[[1050,900],[1094,888]]],
 ['D','blocks',-1,362,436,[[362,6],[436,6.4]]],['D','blocks',1,382,440,[[382,6.4],[440,5.4]]],
 ['D','blocks',-1,726,752,[[726,5.6],[752,5.6]]],['D','blocks',1,736,760,[[736,5.4],[760,5.4]]],['D','blocks',1,764,776,[[764,6],[776,6]]],
 ['D','blocks',-1,770,794,[[770,5.4],[794,5.4]]],['D','blocks',1,788,838,[[788,5.6],[838,6.6]]],['D','blocks',1,846,866,[[846,7.8],[866,6.2]]],['D','blocks',-1,870,904,[[870,6.4],[888,5.6],[904,6]]]
];
let wallCache={};
export function getWalls(id){ if(wallCache[id])return wallCache[id];
  const key=id=='intl'?'I':'D',out=[],o={};
  for(const w of WALLS){ if(w[0]!='B'&&w[0]!=key)continue; const pts=[];let level=0;
    if(w[2]=='p'){level=w[4]||0;for(const p of w[3])pts.push(px(...p));}
    else{const T=getTrack(w[0]=='D'?'drop':'intl');level=w[6]||0;const L=w[5];
      for(let s=w[3];s<=w[4]+.01;s+=2){let j=0;while(j<L.length-2&&L[j+1][0]<s)j++;const f=Math.min(1,Math.max(0,(s-L[j][0])/(L[j+1][0]-L[j][0]||1)));
        pos(T,s,w[2]*(L[j][1]*(1-f)+L[j+1][1]*f),o);pts.push([o.x,o.z,o.y]);}}
    out.push({kind:w[1]=='blocks'?'tyres':w[1],pts,level,col:w[1]=='blocks'?'wbwr':w[2]=='p'?w[5]=='bwr'?'wbwr':w[5]:null});}
  return wallCache[id]=out;}

// Tyre rows on the inside of the corners, one list for drawing and for hitting. The first is black with a yellow top, painted ones lead away from it
// to the end of the drivable ground, so there is no way round the back. Eleven stand where the onboard lap shows them, the rest close the open corners.
const B1='#20448e',R1='#a81f27',W1='#d6d3cb',O1='#c4561f',SEEN=[[244,-1,[B1,W1,R1],1.6],[391,1,[R1,O1],1.5],[459,-1,[B1,B1],1.7],[712,-1,[O1,O1],1.6],[731,1,[B1,W1,R1],1.6],[858,1,[O1,B1,W1],1.7],[985,1,[O1,B1,R1],1.6],[1038,-1,[B1,B1,W1],1.6],[1063,1,[B1,W1,R1],1.7],[1090,-1,[O1,B1],1.7],[1124,1,[B1,W1],1.7]];
const tipCache={};
export function getTips(id){if(tipCache[id])return tipCache[id];const T=getTrack(id),n=T.n,I=getTrack('intl'),E=getEdge(id),L=[],o={},gap=(a,b)=>Math.abs(mod(a-b+n/2,n)-n/2),at=(s,q)=>L.some(t=>t.q==q&&gap(t.s,s)<9);
  for(const[s0,q0,c,off]of SEEN){let s=s0,q=q0;if(id!='intl'){pos(I,s0,q0*(I.w[s0]+off),o);let b=9;s=-1;for(let i=0;i<n;i++){const dx=o.x-T.x[i],dz=o.z-T.z[i],r=Math.hypot(dx,dz)-T.w[i];if(r<b){b=r;s=i;q=-dx*Math.sin(T.h[i])+dz*Math.cos(T.h[i])<0?-1:1;}}if(b>3)continue;}if(!at(s,q))L.push({s,q,c,off,seen:1+c.length*3});}
  T.corners.forEach((c,i)=>{const q=c.dir=='R'?1:-1;for(const s of[c.s,mod(c.apex??c.s,n)])if(!at(s,q)&&!at(mod(s+5,n),q)&&!at(mod(s-5,n),q))L.push({s,q,c:[[R1,W1],[B1,W1],[R1,B1]][i%3],off:1.7});});
  const out=[];for(const t of L){const w=T.w[t.s],m=sample(T,t.q<0?E.L:E.R,t.s);if(!t.seen&&(m<w+1.35||T.y[t.s]<-.1||(id=='intl'?t.s>262&&t.s<336:t.s>205&&t.s<276)))continue;const P=[];for(let k=0;k<14;k++){const d=w+t.off+k*.62;if(d>m+.5&&k>=(t.seen||2))break;pos(T,t.s,t.q*d,o);if(!t.seen&&Math.abs(ground(o.x,o.z)-T.y[t.s])>.3)break;let near=false;for(let i=0;i<n;i+=2)if(gap(i,t.s)>16&&Math.hypot(T.x[i]-o.x,T.z[i]-o.z)<T.w[i]+1.2){near=true;break;}if(near)break;P.push([o.x,o.z]);}
    if(P.length)out.push({...t,p:P});}
  return tipCache[id]=out;}
// Height of the ground, everywhere on the site. Looks only at the road nearby, through a grid, because it is asked thousands of times while building.
let gridH=null;
export function ground(x,z){if(!gridH){const I=getTrack('intl'),D=getTrack('drop'),P=[];for(let i=0;i<I.n;i+=2)if(i<283||i>323)P.push([I.x[i],I.z[i],I.y[i],I.y[i]>.05&&i>330?12.6:I.y[i]>.05?4.6:I.y[i]<-.02?8.4:7]);
    for(let i=0;i<D.n;i+=2)if(i>350&&i<440||i>712&&i<925)P.push([D.x[i],D.z[i],D.y[i],6]);gridH=new Map();for(const p of P){const R=p[2]>.03?p[3]+p[2]*2.4+2:Math.max(p[3],8.4);for(let a=Math.floor((p[0]-R)/5);a<=Math.floor((p[0]+R)/5);a++)for(let b=Math.floor((p[1]-R)/5);b<=Math.floor((p[1]+R)/5);b++){const k=(a+500)*1024+b+500;(gridH.get(k)||gridH.set(k,[]).get(k)).push(p);}}}
  const C=gridH.get((Math.floor(x/5)+500)*1024+Math.floor(z/5)+500);if(!C)return 0;let bq=9,by=0,up=0,tun=0;
  for(const p of C){const q=Math.hypot(x-p[0],z-p[1]);if(p[2]<-.02&&q<8.4){if(!tun||p[2]<tun)tun=p[2];}const r=q/p[3];if(r<1&&r<bq){bq=r;by=p[2];}else if(p[2]>.03){const t=Math.max(0,Math.min(1,(q-p[3])/(p[2]*2.4+2)));up=Math.max(up,p[2]*(1-t*t*(3-2*t)));}}
  return tun||(bq<1?by:up);}
// How far the middle of a kart may get from the centreline, to the left and right of every metre. Real walls set it where there are walls;
// where the circuit is open it is the deep sand, and on the bridge ramps and in the tunnel cutting it is the edge of the road.
const edgeCache={};
export function getEdge(id){if(edgeCache[id])return edgeCache[id];const T=getTrack(id),n=T.n,W=getWalls(id),out={L:new Float32Array(n),R:new Float32Array(n)},a={},b={};
  for(const[key,q]of[['L',-1],['R',1]]){const raw=new Float32Array(n);
    for(let s=0;s<n;s++){const y=T.y[s],w=T.w[s];let m=w+6.4;for(const r of RUNOFF)if(r[0]==id&&r[1]==q&&s>=r[2]&&s<=r[3])m=Math.max(m,w+r[5]+.6);
      if(id=='intl'&&q<0&&s>536&&s<568)m=w+1.6; // planted bed
      if(y<-.08)m=w+2.6;else if(y>.08){const wide=id=='intl'?s>334:s>276;m=wide?w+Math.min(6.4,m-w):w+.7;}
      pos(T,s,0,a);pos(T,s,q*14,b);const rx=b.x-a.x,rz=b.z-a.z;
      for(const g of W){if(g.level==1&&y<1||g.level==-1&&y>1)continue;for(let i=1;i<g.pts.length;i++){const c=g.pts[i-1],d=g.pts[i],sx=d[0]-c[0],sz=d[1]-c[1],den=rx*sz-rz*sx;if(Math.abs(den)<1e-9)continue;const t=((c[0]-a.x)*sz-(c[1]-a.z)*sx)/den,u=((c[0]-a.x)*rz-(c[1]-a.z)*rx)/den;if(t>0&&t<=1&&u>=0&&u<=1)m=Math.min(m,t*14-.35);}}
      if(!(id=='intl'?s>=279&&s<=327:s>=222&&s<=272))for(let d=w;d<m;d+=.5){pos(T,s,q*d,b);if(Math.abs(ground(b.x,b.z)-y)>.24){m=d-.3;break;}}
      const kq=T.k[s]*q;if(kq>.02)m=Math.min(m,.86/kq); // inside a hairpin, not past the middle of the turn
      raw[s]=Math.max(w+.45,m);}
    // carry the walls across the gaps between them, then round the corners off
    const lo=raw.map((_,s)=>{let m=99;for(let j=-6;j<=6;j++)m=Math.min(m,raw[mod(s+j,n)]);return m;});for(let s=0;s<n;s++){let m=0;for(let j=-6;j<=6;j++)m+=lo[mod(s+j,n)];out[key][s]=m/13;}}
  return edgeCache[id]=out;}

// The measured lap laid on the International circuit: position, time, acceleration and what his feet were most likely doing.
let hot=null;export function getHot(){if(hot)return hot;const T=getTrack('intl'),n=T.n,A=()=>new Float32Array(n),x=A(),z=A(),t=A(),a=A(),th=A(),zone=new Uint8Array(n),d=HOT.d,v=A();
  for(let i=0;i<n;i++){x[i]=T.x[i]-Math.sin(T.h[i])*d[i];z[i]=T.z[i]+Math.cos(T.h[i])*d[i];}
  let L=0,q=0;const ds=A();for(let i=0;i<n;i++){const j=(i+1)%n;ds[i]=Math.hypot(x[j]-x[i],z[j]-z[i]);L+=ds[i];q+=ds[i]*2/(HOT.v[i]+HOT.v[j]);}
  const k=q/HOT.time;for(let i=0;i<n;i++)v[i]=HOT.v[i]*k;for(let i=0;i<n-1;i++)t[i+1]=t[i]+ds[i]*2/(v[i]+v[i+1]);
  for(let i=0;i<n;i++){const p=(i+n-3)%n,j=(i+3)%n;let l=0;for(let m=-3;m<3;m++)l+=ds[(i+m+n)%n];a[i]=(v[j]*v[j]-v[p]*v[p])/(2*l);th[i]=Math.atan2(z[j]-z[p],x[j]-x[p]);}
  {let i=0;for(const[c,l]of HOT.z)for(let m=0;m<l;m++)zone[i++]=c;}
  const rows=T.corners.map((c,i)=>{const nx=T.corners[(i+1)%T.corners.length],pv=T.corners[(i+T.corners.length-1)%T.corners.length],back=Math.min(60,mod(c.s-pv.s,n)*.62)|0,fw=Math.min(34,mod(nx.s-c.s,n)*.5)|0;let mi=c.s,mv=99,en=0,ex=0,cut=-9,cs=c.s,bs=-1;const sg=c.dir=='R'?1:-1;
    for(let j=-Math.min(back,18);j<=Math.min(fw,18);j++){const s=mod(c.s+j,n);if(v[s]<mv){mv=v[s];mi=s;}}
    for(let j=1;j<=back;j++){const s=mod(mi-j,n);if(v[s]>en){en=v[s];}if(zone[s]==2)bs=s;}
    for(let j=0;j<=fw;j++)ex=Math.max(ex,v[mod(mi+j,n)]);for(let j=-14;j<=18;j++){const s=mod(c.s+j,n),o=d[s]*sg;if(o>cut){cut=o;cs=s;}}
    return{t:c.t,s:c.s,dir:c.dir,name:c.name,en,ex,min:mv,mi,brake:bs>=0?mod(mi-bs,n):0,over:cut+.62-T.w[cs],cs};});
  return hot={T,n,x,z,t,a,v,d,th,zone,ds,len:L,time:HOT.time,rows};}
export const ZC=[[.05,.80,.26],[1,.74,.05],[.94,.10,.07]];
