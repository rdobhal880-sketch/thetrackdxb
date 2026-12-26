// Sessions and best laps: kept in this browser and, when signed in, in the page's private per-person store so laptop and phone match.
const K='kart-trainer-v1';
export const store={sessions:[],best:{},real:[],settings:{},synced:false,cb:[],on(f){this.cb.push(f);},emit(){this.cb.forEach(f=>f());},db:null,uid:null,q:{},
  load(){try{const o=JSON.parse(localStorage.getItem(K)||'{}');this.sessions=o.sessions||[];this.best=o.best||{};this.real=o.real||[];this.settings=o.settings||{};this.gone=o.gone||[];}catch(e){}this.gone??=[];},
  local(){try{localStorage.setItem(K,JSON.stringify({sessions:this.sessions.slice(0,60),best:this.best,real:this.real,settings:this.settings,gone:this.gone.slice(-80)}));}catch(e){}},
  put(id,data){if(!this.db)return;const p='data/users/'+this.uid+'/'+id;this.q[id]=(this.q[id]||Promise.resolve()).then(()=>this.db.doc(p).set(data)).catch(()=>{});},
  drop(id){if(this.db)this.q[id]=(this.q[id]||Promise.resolve()).then(()=>this.db.doc('data/users/'+this.uid+'/'+id).delete()).catch(()=>{});},
  async connect(){try{const c=window.claude;if(!c?.use)return;const [db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;this.db=db;this.uid=id;
      db.collection('data/users/'+id).onSnapshot(s=>{const seen=new Set();for(const d of s.docs){const o=d.data();if(!o)continue;seen.add(d.id);
          if(o.kind=='session'&&!this.gone.includes(o.id)){if(!this.sessions.some(q=>q.id==o.id))this.sessions.push(structuredClone(o));}
          else if(o.kind=='real'&&!this.gone.includes(o.id)){const i=this.real.findIndex(q=>q.id==o.id);if(i<0)this.real.push(structuredClone(o));}
          else if(o.kind=='best'){const b=this.best[o.layout];if(!b||o.t<b.t)this.best[o.layout]=structuredClone(o);}}
        this.sort();if(!s.metadata.fromCache&&!this.synced){this.synced=true;for(const q of this.sessions)if(!seen.has('s-'+q.id))this.put('s-'+q.id,q);for(const q of this.real)if(!seen.has('r-'+q.id))this.put('r-'+q.id,q);for(const k in this.best){const r=s.docs.find(d=>d.id=='best-'+k);if(!r||r.data().t>this.best[k].t)this.put('best-'+k,this.best[k]);}}
        this.local();this.emit();},()=>{});}catch(e){}},
  sort(){this.sessions.sort((a,b)=>b.id-a.id);this.real.sort((a,b)=>String(b.date).localeCompare(a.date));},
  addSession(s){this.sessions.unshift(s);this.local();this.put('s-'+s.id,s);this.emit();},
  addReal(r){this.real.unshift(r);this.sort();this.local();this.put('r-'+r.id,r);this.emit();},
  setBest(b){this.best[b.layout]=b;this.local();this.put('best-'+b.layout,b);this.emit();},
  remove(kind,id){this.gone.push(id);if(kind=='s'){this.sessions=this.sessions.filter(q=>q.id!=id);}else this.real=this.real.filter(q=>q.id!=id);this.local();this.drop(kind+'-'+id);this.emit();},
  set(k,v){this.settings[k]=v;this.local();}
};
