# MakeHuman base mesh and targets (CC0) -> smooth meshes with expression offsets and skin weights, for the film renderer only
import numpy as np,json,collections,re,os
import scipy.sparse as sp
D='/home/claude/ext/makehuman/makehuman/data/';O='/home/claude/film/data/';os.makedirs(O,exist_ok=True)
V=[];G=collections.OrderedDict();g=''
for l in open(D+'3dobjs/base.obj'):
    t=l.split()
    if not t:continue
    if t[0]=='v':V.append([float(q) for q in t[1:4]])
    elif t[0]=='g':g=t[1]
    elif t[0]=='f':G.setdefault(g,[]).append([int(q.split('/')[0])-1 for q in t[1:]])
V=np.array(V);NV=len(V)
def tgt(p):
    d=np.zeros((NV,3))
    for l in open(D+'targets/'+p+'.target'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]=[float(q) for q in a[1:4]]
    return d
def subdiv(F,n):
    # Catmull-Clark as a matrix, so shapes, offsets and weights all go through the same smoothing
    F=[f if len(f)==4 else f for f in F];E={};ef=collections.defaultdict(list);vf=collections.defaultdict(list);ve=collections.defaultdict(set)
    for i,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]):
            k=(min(a,b),max(a,b));E.setdefault(k,len(E));ef[k].append(i);ve[a].add(k);ve[b].add(k)
        for a in f:vf[a].append(i)
    nf=len(F);r=[];c=[];w=[];N=n+nf+len(E)
    def add(i,j,x):r.append(i);c.append(j);w.append(x)
    fc=lambda i:n+i;ec=lambda k:n+nf+E[k]
    for i,f in enumerate(F):
        for a in f:add(fc(i),a,1/len(f))
    for k in E:
        L=ef[k]
        if len(L)==2:
            for a in k:add(ec(k),a,.25)
            for i in L:
                for a in F[i]:add(ec(k),a,.25/len(F[i]))
        else:
            for a in k:add(ec(k),a,.5)
    for v in range(n):
        if v not in vf:add(v,v,1);continue
        bd=[k for k in ve[v] if len(ef[k])==1]
        if bd:
            add(v,v,.75)
            for k in bd:add(v,k[0]if k[1]==v else k[1],.125) if len(bd)==2 else add(v,v,.25/len(bd))
        else:
            m=len(vf[v]);add(v,v,(m-3)/m+ 2/m*.5)
            for k in ve[v]:add(v,k[0]if k[1]==v else k[1],2/m*.5/len(ve[v]))
            for i in vf[v]:
                for a in F[i]:add(v,a,1/m/m/len(F[i]))
    Q=[]
    for i,f in enumerate(F):
        for j,a in enumerate(f):
            p=f[j-1];q=f[(j+1)%len(f)];Q.append([a,ec((min(a,q),max(a,q))),fc(i),ec((min(a,p),max(a,p)))])
    return sp.csr_matrix((w,(r,c)),shape=(N,n)),Q
def pack(name,F,levels,mats,attrs):
    ix=np.unique([a for f in F for a in f]);m={a:i for i,a in enumerate(ix)};f=[[m[a] for a in q] for q in F];S=sp.identity(len(ix),format='csr')
    for _ in range(levels):A,f=subdiv(f,S.shape[0]);S=A@S
    tri=np.array([t for q in f for t in([q[0],q[1],q[2]],[q[0],q[2],q[3]])] if len(f[0])==4 else [t for q in f for t in([q[0],q[1],q[2]],)],np.uint32)
    o={'n':S.shape[0],'t':len(tri),'a':{}};buf=[tri.ravel().astype(np.uint32).tobytes()];off=tri.size*4
    for k,a in {**mats,**attrs}.items():
        b=(S@a[ix]).astype(np.float32);o['a'][k]=[off,b.shape[1]];buf.append(b.tobytes());off+=b.nbytes
    open(O+name+'.bin','wb').write(b''.join(buf));json.dump(o,open(O+name+'.json','w'));print(name,o['n'],o['t'],off//1024,'KB');return o
U='expression/units/'
EX=['eye-left-closure','eye-right-closure','eye-left-slit','eye-right-slit','eye-left-opened-up','eye-right-opened-up','eyebrows-left-down','eyebrows-right-down','eyebrows-left-inner-up','eyebrows-right-inner-up','eyebrows-left-extern-up','eyebrows-right-extern-up','mouth-corner-puller','mouth-open','mouth-parling','mouth-compression','mouth-retraction','mouth-upward-retraction','mouth-elevation','nose-compression','nose-left-elevation','nose-right-elevation','neck-platysma']
who=dict(a=dict(race=dict(caucasian=.55,asian=.45),sex='male',extra=[('nose/nose-hump-incr',.35),('chin/chin-width-incr',.4),('head/head-rectangular',.35)]),
 b=dict(race=dict(african=1.),sex='female',extra=[('head/head-oval',.5)]),
 c=dict(race=dict(caucasian=1.),sex='male',extra=[('head/head-square',.4),('chin/chin-prominent-incr',.4)]))
sk=json.load(open(D+'rigs/default.mhskel'));wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
# bones kept for posing; everything finer is folded into its nearest kept parent
KEEP=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head','jaw','clavicle.L','shoulder01.L','upperarm01.L','upperarm02.L','lowerarm01.L','lowerarm02.L','wrist.L','clavicle.R','shoulder01.R','upperarm01.R','upperarm02.R','lowerarm01.R','lowerarm02.R','wrist.R','upperleg01.L','upperleg02.L','lowerleg01.L','lowerleg02.L','foot.L','upperleg01.R','upperleg02.R','lowerleg01.R','lowerleg02.R','foot.R']+[f'finger{i}-{j}.{s}' for s in 'LR' for i in range(1,6) for j in range(1,4)]
def par(b):
    p=sk['bones'][b]['parent']
    while p and p not in KEEP:p=sk['bones'][p]['parent']
    return p
Wm=np.zeros((NV,len(KEEP)))
for b,L in wt.items():
    k=b if b in KEEP else par(b)
    if k is None:k='root'
    for i,x in L:Wm[int(i),KEEP.index(k)]+=x
s=Wm.sum(1);Wm[s==0,0]=1;Wm/=Wm.sum(1,keepdims=True)
for n,o in who.items():
    d=np.zeros_like(V)
    for r,x in o['race'].items():d+=x*tgt(f'macrodetails/{r}-{o["sex"]}-young')
    d+=tgt(f'macrodetails/universal-{o["sex"]}-young-averagemuscle-averageweight')
    for p,x in o['extra']:
        if os.path.exists(D+'targets/'+p+'.target'):d+=x*tgt(p)
        else:print('no',p)
    B=V+d;r0=max(o['race'],key=o['race'].get);M={e:tgt(U+r0+'/'+e) for e in EX}
    J={k:B[v].mean(0) for k,v in sk['joints'].items()}
    json.dump({'bones':KEEP,'parent':[par(b) for b in KEEP],'head':[J[sk['bones'][b]['head']].tolist() for b in KEEP],'tail':[J[sk['bones'][b]['tail']].tolist() for b in KEEP],'eyeL':B[np.unique(G['helper-l-eye'])].mean(0).tolist(),'eyeR':B[np.unique(G['helper-r-eye'])].mean(0).tolist(),'eyeSize':float(np.ptp(B[np.unique(G['helper-l-eye'])][:,1])/2),'ex':EX,'ankle':float(B[:,1].min())},open(O+n+'.rig.json','w'))
    neck=J[sk['bones']['neck01']['head']][1]
    ex={'x'+str(i):M[e] for i,e in enumerate(EX)}
    # head: body faces above the collar
    hf=[f for f in G['body'] if min(B[a][1] for a in f)>neck-.35 and max(abs(B[a][0]) for a in f)<1.35]
    pack(n+'.head',hf,2 if n!='c' else 1,{'p':B,**ex},{})
    pack(n+'.lash',[f for k in G if 'eyelashes' in k for f in G[k]],1,{'p':B,**ex},{})
    pack(n+'.teeth',[f for k in('helper-upper-teeth','helper-lower-teeth') for f in G[k]],1,{'p':B,**ex},{})
    # whole body for the podium: tights helper becomes the race suit, hands become gloves, feet become boots
    Wd={'w'+str(i):Wm[:,i*4:i*4+4] if Wm[:,i*4:i*4+4].shape[1]==4 else np.pad(Wm[:,i*4:],((0,0),(0,4-Wm[:,i*4:].shape[1]))) for i in range((len(KEEP)+3)//4)}
    hand=[f for f in G['body'] if min(abs(B[a][0]) for a in f)>abs(J[sk['bones']['wrist.L']['head']][0])-.25 and B[f[0]][1]>-3]
    foot=[f for f in G['body'] if max(B[a][1] for a in f)<J[sk['bones']['foot.L']['head']][1]+.6]
    pack(n+'.suit',G['helper-tights'],2,{'p':B},Wd);pack(n+'.hand',hand,1,{'p':B},Wd);pack(n+'.foot',foot,1,{'p':B},Wd);pack(n+'.face',hf,1,{'p':B,**ex},Wd)
