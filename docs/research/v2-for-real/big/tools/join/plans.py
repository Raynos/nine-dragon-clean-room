"""The streets of a District as the look helper's street kit takes them (src/look/street/plan.ts: StreetPlan).   JOIN_DIR=... CITY=city-XXXX.json OUTL=folder python plans.py "Hum Street" ["Coffin Row" ...]      or: plans.py all, plans.py try
Writes one file per District: street-<name>.json, with plans, what was left out and why, and all heights as the game has them (the start square is at 250).
A street is a row of floor pieces that follow each other: same name but for the last number, end to end, less than 1.5 m apart and 0.6 m in height. A ring is cut open where its numbers begin. A front is a straight house wall with ground along it (level.py); it belongs to the street whose floor lies before its middle.
  way      the middle of each floor piece and the seams between them; free = the width that nothing drawn stands in, never more than the houses leave; over = metres to the next ceiling, left out under the sky; steps on a stair
  fronts   left, right, foot, top, deep; doors as doors.py finds or proposes them, else empty; ground 'shops' where a street front is cut out of the house
  reached  can one walk there from the start square in this city
Names that last: with OLD=folder of the last join's files a front keeps its id if a wall of the same length looks the same way within 1.5 m of the old one, whatever its house is called now; a street keeps its id and seed if most of its fronts did. New ones get the next free number of their District, and a number is never given twice. The drawing's own names stand in `house` and `floors`.
  same     true: way, walls and doors are where they were, to 0.15 m, so whatever was hung there still fits. A thicker beam doesn't change that. false: look at it again
Left out: walls shorter than 1 m, walls whose street runs behind them, streets without a house, stairs (they come with their steps from togame.py), ground that is only rock or painted.
"try": a street of three pieces with a house on each side and one that stands off, and a gap in the row."""
import collections, json, math, os, re, sys
import numpy as np
ASK=sys.argv[1:]; sys.argv=sys.argv[:1]
from level import UP, fronts, stack, turn
FLOORS=('slab','bridge','truss','foundation','flight')
def grid(floors):
    """which floor lies under a point: cells of a metre"""
    G=collections.defaultdict(list)
    for q in floors:
        r=math.hypot(q['size'][0],q['size'][2])/2+1
        for i in range(math.floor(q['c'][0]-r),math.floor(q['c'][0]+r)+1):
            for k in range(math.floor(q['c'][2]-r),math.floor(q['c'][2]+r)+1): G[i,k].append(q)
    return G
def on(q,x,z,more=.3):
    (ux,uz),(vx,vz)=turn(q); dx,dz=x-q['c'][0],z-q['c'][2]; return abs(dx*ux+dz*uz)<=q['size'][0]/2+more and abs(dx*vx+dz*vz)<=q['size'][2]/2+more
top=lambda q:q['c'][1]+q['size'][1]/2
def under(G,x,y,z):
    l=[q for q in G.get((math.floor(x),math.floor(z)),()) if on(q,x,z) and abs(top(q)-y)<.45]; return min(l,key=lambda q:(abs(top(q)-y)>.1,q['size'][0]*q['size'][2])) if l else None
def stem(i): m=re.match(r'(.*?)(\d+)(\D*)$',i); return (m[1]+'#'+m[3],int(m[2])) if m else (i,0)
def ends(q,d):
    """the two ends of a floor piece along the direction d, whichever of its sides lies closer to it"""
    u,v=turn(q); a,h=(u,q['size'][0]/2) if abs(u[0]*d[0]+u[1]*d[1])>=abs(v[0]*d[0]+v[1]*d[1]) else (v,q['size'][2]/2); s=1 if a[0]*d[0]+a[1]*d[1]>=0 else -1; c=np.array([q['c'][0],q['c'][2]]); a=np.array(a)*s*h; return c-a,c+a
def rows(floors):
    """floor pieces in rows that one can walk along"""
    S=collections.defaultdict(list); [S[stem(q['id'])[0]].append(q) for q in floors]; out=[]
    for n,l in S.items():
        l.sort(key=lambda q:stem(q['id'])[1]); run=[]
        for q in l:
            if run:
                p=run[-1]; d=np.array([q['c'][0]-p['c'][0],q['c'][2]-p['c'][2]]); m=np.linalg.norm(d); a,b=ends(p,d)[1],ends(q,d)[0]
                if m<.5 or np.linalg.norm(b-a)>1.5+.35*max(p['size'][2],q['size'][2]) and (b-a)@d>0 or abs(top(p)-top(q))>.6 or m>(max(p['size'][0],p['size'][2])+max(q['size'][0],q['size'][2]))/2+1.5: out.append(run); run=[]
            run.append(q)
        if run: out.append(run)
    return out
def strip(q,d,at):
    """where on this floor one can walk, seen across the way d: how far the middle of the walkable strip lies from the floor's own middle, and how wide the strip is. A house may stand on half of the floor"""
    u,v=turn(q); (a,h),(b,w)=((u,q['size'][0]/2),(v,q['size'][2]/2)) if abs(u[0]*d[0]+u[1]*d[1])>=abs(v[0]*d[0]+v[1]*d[1]) else ((v,q['size'][2]/2),(u,q['size'][0]/2)); ok=collections.Counter(); t=np.arange(-w+.25,w,.5); n=0
    for e in np.arange(-h+.25,h,.5):
        n+=1
        for k,o in enumerate(t):
            if any(abs(y-top(q))<.45 for y in at(q['c'][0]+a[0]*e+b[0]*o,q['c'][2]+a[1]*e+b[1]*o)): ok[k]+=1
    best=[]; run=[]
    for k in range(len(t)+1):      # the widest strip that is open along at least half of the floor
        if k<len(t) and ok[k]>=.5*n: run.append(k)
        else: best=max(best,run,key=len); run=[]
    return (np.array(b)*(t[best[0]]+t[best[-1]])/2,.5*len(best)) if best else None
def way(run,at):
    """points along the row, in the middle of the strip where one walks: its first end, the seams, its last end; and how wide each floor's strip is. None if one of the floors has no such strip"""
    C=[np.array([q['c'][0],q['c'][2]]) for q in run]; u,v=turn(run[0]); D=[np.array(u if run[0]['size'][0]>=run[0]['size'][2] else v)] if len(run)==1 else [C[min(i+1,len(C)-1)]-C[max(i-1,0)] for i in range(len(C))]; S=[strip(q,d,at) for q,d in zip(run,D)]
    if any(t is None for t in S): return None
    E=[[e+t[0] for e in ends(q,d)] for q,d,t in zip(run,D,S)]; w=[(*E[0][0],top(run[0]))]+[(*((e[1]+f[0])/2),(top(p)+top(q))/2) for e,f,p,q in zip(E,E[1:],run,run[1:])]+[(*E[-1][1],top(run[-1]))]; return [(x,y,z) for x,z,y in w],[t[1] for t in S]
def near(w,x,z):
    """how far a point is from the way, and at which of its stretches"""
    b=(1e9,0)
    for i,(p,q) in enumerate(zip(w,w[1:])): dx,dz=q[0]-p[0],q[2]-p[2]; t=min(1,max(0,((x-p[0])*dx+(z-p[2])*dz)/max(1e-9,dx*dx+dz*dz))); b=min(b,(math.hypot(x-p[0]-dx*t,z-p[2]-dz*t),i))
    return b
def onway(w,free,x,z):
    """plan.ts, onWay: how far from the way, how wide the way is there, and at which stretch"""
    b=(1e9,0,0)
    for i,(p,q) in enumerate(zip(w,w[1:])): dx,dz=q[0]-p[0],q[2]-p[2]; t=min(1,max(0,((x-p[0])*dx+(z-p[2])*dz)/((dx*dx+dz*dz) or 1))); b=min(b,(math.hypot(x-p[0]-dx*t,z-p[2]-dz*t),free[i]+(free[i+1]-free[i])*t,i))
    return b
def fit(P,l):
    """the street kit's own two rules, on the finished way: no wall turns its back to it, none stands in its free width. The way gets narrower until that is so"""
    w=[p['at'] for p in P]; free=[p['free'] for p in P]; keep=[]
    for f in l:
        (x0,z0),(x1,z1)=f['left'],f['right']; L=math.hypot(x1-x0,z1-z0); m=((x0+x1)/2,(z0+z1)/2); n=(-(z1-z0)/L,(x1-x0)/L)
        if onway(w,free,m[0]+n[0]*.5,m[1]+n[1]*.5)[0]<=onway(w,free,*m)[0]: keep.append(f)
    for _ in range(4):
        for f in keep:
            (x0,z0),(x1,z1)=f['left'],f['right']; L=math.hypot(x1-x0,z1-z0)
            for t in [*np.arange(0,L,.5),L]:
                d,v,i=onway(w,free,x0+(x1-x0)*t/L,z0+(z1-z0)*t/L)
                if d<v/2: free[i]=min(free[i],2*d-.02); free[i+1]=min(free[i+1],2*d-.02)
    return [dict(p,free=round(max(0.,v),2)) for p,v in zip(P,free)],keep
def fitting(f):
    """its doors, pushed in from the ends of the front where they stand out over them by little; what doesn't fit goes"""
    l=math.dist(f['left'],f['right']); R=[]
    for d in f['doors']:
        e=d['wide']/2+.22
        if l>=2*e: R.append(dict(d,at=round(min(max(d['at'],e),l-e),2)))
    return R
def plans(floors,shells,at,free=None,ceil=None,name='',doors=None,rest=None,mine=None):
    """[plan], {why: how many fronts were left out}. rest: a list that takes the fronts without a street; mine(floor): rows of these floors are streets even without a house"""
    G=grid(floors); R=[]; WW=[]; indoor={q['id'] for q in shells if q['kind']=='wall'}
    for l in rows(floors):      # where a floor has no strip to walk on, the street ends and goes on behind it
        run=[]
        for q in l+[None]:
            if q is not None and way([q],at): run.append(q); continue
            if run: R.append(run); WW.append(way(run,at))
            run=[]
    good=[i for i,t in enumerate(WW) if t]; R=[R[i] for i in good]; WW=[WW[i] for i in good]; W=[t[0] for t in WW]; of={q['id']:i for i,r in enumerate(R) for q in r}; F=stack(fronts(shells,at,None,None,5,(.4,.9,1.3,1.8)) if rest is not None else fronts(shells,at,None,None),shells); by=collections.defaultdict(list); no=collections.Counter()
    for f in F:
        (x0,z0),(x1,z1)=f['left'],f['right']; l=math.hypot(x1-x0,z1-z0); n=(-(z1-z0)/l,(x1-x0)/l) if l else (0,0); m=((x0+x1)/2,(z0+z1)/2); y=float(np.mean(f['foot'])); q=next((p for o in (.5,1.,1.6) if (p:=under(G,m[0]+n[0]*o,y,m[1]+n[1]*o))),None)      # to the front of a wall seen from the street, left to right, lies the side of +z turned with it
        if l<1.05: no['shorter than 1 m']+=1; continue
        if rest is not None and f['id'].rsplit('/',1)[0] in indoor and ceil and (ceil(m[0]+n[0]*.9,y,m[1]+n[1]*.9) or 9)<3.2: no['inside a house']+=1; continue
        if f['top']<max(f['foot'])+3: no['less than 3 m high']+=1; continue
        if not q: no['no floor piece before it: rock, or a floor that is only painted']+=1; rest is not None and rest.append(f); continue
        if q['id'] not in of: no['nowhere to walk on the floor before it']+=1; rest is not None and rest.append(f); continue
        i=of[q['id']]; here=near(W[i],*m)[0]
        if near(W[i],m[0]+n[0]*.5,m[1]+n[1]*.5)[0]>here: no['its street runs behind it']+=1; rest is not None and rest.append(f); continue
        by[i].append((f,here))
    out=[]
    if mine: [by[i] for i,r_ in enumerate(R) if mine(r_[0])]
    for i,l in sorted(by.items()):
        w,r=W[i],R[i]; P=[]; width=[v+.7 for v in WW[i][1]]      # one stands with one's middle: the strip is a body narrower than the way
        close=collections.defaultdict(lambda:99.)
        for f,_ in l:
            for t in np.linspace(0,1,9): d,k=near(w,f['left'][0]+(f['right'][0]-f['left'][0])*t,f['left'][1]+(f['right'][1]-f['left'][1])*t); close[k]=min(close[k],d); close[k+1]=min(close[k+1],d)
        for k,p in enumerate(w):
            a=min([width[min(k,len(width)-1)],2*close[k]-.06]+([free(*p)] if free else [])); g=dict(at=[round(float(v),2) for v in p],free=round(max(0.,a),2)); c=ceil(*p) if ceil else None; P.append(dict(g,over=c) if c else g)
        P,l_=fit(P,[f for f,_ in l]); no['its street runs behind it']+=len(l)-len(l_); l=[(f,0) for f in l_]
        if not l and not mine: continue
        bad=[k for k,p in enumerate(P) if p['free']<1]
        if bad: no['its street is less than 1 m wide']+=len(l); continue
        fr=[dict(id=f['id'],kind='house',left=f['left'],right=f['right'],foot=f['foot'],top=f['top'],deep=f['deep'],doors=(doors or {}).get(f['id'],[]),**({'ground':'shops'} if f.get('open') else {})) for f,_ in l]
        out.append(dict(id=stem(r[0]['id'])[0]+(f":{stem(r[0]['id'])[1]}" if len(r)>1 else ''),seed=1+sum(map(ord,r[0]['id']))%997,way=P,fronts=fr,bridges=[],floors=[q['id'] for q in r]))
    return out,dict(no)
def close_in(P,F):
    """a finished way with all its fronts: narrower where one stands in it; fronts that would leave less than 1 m are let go, rails and rock first"""
    Q,keep=fit(P,F)
    while keep and any(p['free']<1 for p in Q):
        w=[p['at'] for p in P]; free=[p['free'] for p in P]; d=lambda f:min(onway(w,free,f['left'][0]+(f['right'][0]-f['left'][0])*t,f['left'][1]+(f['right'][1]-f['left'][1])*t)[0] for t in np.linspace(0,1,9)); worst=min(keep,key=lambda f:(d(f)>.6,f['kind']=='house',d(f))); keep=[f for f in keep if f is not worst]; Q,keep=fit(P,keep)
    return Q,keep
def more(rest,stairs,at,free,ceil,doors,have=()):
    """streets that are no row of floors: stairs, with the walls along them, and the ground along the walls that are left. Returns [plan], fronts that found no street"""
    from sides import strip
    out=[]; over=lambda p:(lambda c:dict(p,over=c) if c and c>=2.7 else p)(ceil(*p['at'])); fr=lambda f:dict(id=f['id'],kind='house',left=f['left'],right=f['right'],foot=f['foot'],top=f['top'],deep=f['deep'],doors=(doors or {}).get(f['id'],[]),**({'ground':'shops'} if f.get('open') else {}))
    for f in list(rest):      # a wall a few metres behind the street's edge, over a step or a painted floor, still belongs to it
        m=middle(f); L=math.dist(f['left'],f['right']); n=(-(f['right'][1]-f['left'][1])/L,(f['right'][0]-f['left'][0])/L); best=None
        for q in have:
            w=[p['at'] for p in q['way']]; fr_=[p['free'] for p in q['way']]; d,v,i=onway(w,fr_,m[0],m[2])
            if d<v/2+3.5 and abs(w[i][1]-m[1])<.85 and abs(w[i+1][1]-m[1])<.85 and onway(w,fr_,m[0]+n[0]*.5,m[2]+n[1]*.5)[0]<d-.3 and (best is None or d<best[0]): best=(d,q)
        if best: best[1]['fronts'].append(fr(f)); rest.remove(f)
    for w,wide,ids in stairs:
        if wide<1: continue
        p=[over(dict(at=[round(float(v),2) for v in q['at']],free=round(wide,2),**({'steps':q['steps']} if q.get('steps') else {}))) for q in w]; pts=[q['at'] for q in p]; near_=[]
        for f in rest:
            m=middle(f); d,_=near(pts,m[0],m[2])
            if d<wide/2+2.2 and min(q[1] for q in pts)-1<m[1]<max(q[1] for q in pts)+1: near_.append(f)
        out.append(dict(id='stair '+ids[0],way=p,fronts=[fr(f) for f in near_],bridges=[],floors=ids,stair=True)); t={id(f) for f in near_}; rest=[f for f in rest if id(f) not in t]
    lines=[]
    for f in rest:      # walls in one line, end to end, share their way
        L=math.hypot(f['right'][0]-f['left'][0],f['right'][1]-f['left'][1]); r=np.array([(f['right'][0]-f['left'][0])/L,(f['right'][1]-f['left'][1])/L]); a=np.array(f['left']); hit=None
        for l in lines:
            r2,a2,fs=l; o=(a-a2)@np.array([-r2[1],r2[0]])
            if r@r2>.995 and abs(o)<.5 and any(min(np.hypot(*np.subtract(f['left'],g['right'])),np.hypot(*np.subtract(f['right'],g['left'])))<2.5 and min(abs(f['foot'][0]-g['foot'][1]),abs(f['foot'][1]-g['foot'][0]))<.5 for g in fs): hit=l; break
        if hit: hit[2].append(f)
        else: lines.append((r,a,[f]))
    lost=[]
    for r,a,fs in lines:
        fs.sort(key=lambda f:np.array(f['left'])@r); got=[(f,strip(f,at)) for f in fs]; run=[]
        for f,g in got+[(None,None)]:
            if g and (not run or abs(run[-1][1][1]-g[1])<1.5): run.append((f,g)); continue
            if run:
                p=[]; wide=min(w for _,(_,w) in run)
                for f_,(q,_) in run:
                    if p and math.dist(p[-1]['at'],q[0]['at'])<.8: p.pop()
                    p+=[dict(z,at=[round(float(v),2) for v in z['at']],free=round(min(wide,free(*z['at'])),2)) for z in q]
                if min(z['free'] for z in p)>=1: out.append(dict(id='along '+run[0][0]['id'],way=[over(z) for z in p],fronts=[fr(f_) for f_,_ in run],bridges=[],floors=[]))
                else: lost+=[f_ for f_,_ in run]
            run=[(f,g)] if g else []
            if f is not None and not g: lost.append(f)
    return out,lost
def middle(f): return np.array([(f['left'][0]+f['right'][0])/2,(f['foot'][0]+f['foot'][1])/2,(f['left'][1]+f['right'][1])/2])
def names(new,old,short):
    """ids and seeds from the last join's plans, as far as they are the same walls. old: that file's content, or None. Returns the next free number"""
    n=old['next'] if old else 1; was=[(f,q) for q in (old['plans'] if old else ()) for f in q['fronts']]; M=np.array([middle(f) for f,_ in was]) if was else np.zeros((0,3)); free=set(range(len(was))); L=lambda f:np.subtract(f['right'],f['left']); pairs=[]; every=[(f,q) for q in new for f in q['fronts']]
    for k,(f,_) in enumerate(every):
        d=np.linalg.norm(M-middle(f),axis=1) if was else []; a=L(f)
        for j in np.flatnonzero(np.asarray(d)<1.5): b=L(was[j][0]); la,lb=np.hypot(*a),np.hypot(*b); pairs+=[(float(d[j]),k,int(j))] if a@b>.96*la*lb and abs(la-lb)<1.5 and f.get('kind','house')==was[j][0].get('kind','house') else []
    got={}
    for d,k,j in sorted(pairs):
        if k not in got and j in free: got[k]=j; free.discard(j)
    near_=lambda a,b:np.shape(a)==np.shape(b) and bool(np.all(np.abs(np.subtract(a,b))<.15)); k=0; taken=set(); mid=lambda q:np.mean([p['at'] for p in q['way']],axis=0); olds=[(mid(o),o) for o in (old['plans'] if old else ())]
    for q in new:
        votes=collections.Counter(); ok=True
        for f in q['fronts']:
            j=got.get(k); k+=1; f['house']=f['id']
            if j is None: f['id']=f'{short}.{n}'; n+=1; ok=False
            else: g,o=was[j]; f['id']=g['id']; votes[o['id']]+=1; ok=ok and all(near_(f[t],g[t]) for t in ('left','right','foot','top')) and near_([[d[t] for t in ('at','y','wide','high')] for d in f['doors']],[[d[t] for t in ('at','y','wide','high')] for d in g['doors']])
            f['doors']=fitting(f)
            for i,d in enumerate(f['doors']): d['id']=f"{f['id']}.door{i}"
        best=next((i for i,_ in votes.most_common() if i not in taken),None) or next((o['id'] for m,o in olds if o['id'] not in taken and not votes and len(o['way'])==len(q['way']) and np.linalg.norm(m-mid(q))<1.5),None); o=next((t for t in old['plans'] if t['id']==best),None) if best else None; q['street']=q['id']
        if o: taken.add(best); q.update(id=o['id'],seed=o['seed']); ok=ok and len(o['fronts'])==len(q['fronts']) and near_([p['at'] for p in q['way']],[p['at'] for p in o['way']]) and near_([p['free'] for p in q['way']],[p['free'] for p in o['way']])
        else: q['id']=f'{short}.s{n}'; q['seed']=n*7919%99991+1; n+=1; ok=False
        q['same']=ok
    return n
if ASK==['try']:
    b=lambda id,x,y,z,l,h,w,kind,yaw=0.:dict(id=id,g=id.split('.')[0],own='x',kind=kind,c=[x,y,z],size=[l,h,w],yaw=yaw); S=[b(f's.{k}',10.*k,-.25,0,10,.5,8,'slab') for k in (0,1,2)]+[b('s.4',45,-.25,0,10,.5,8,'slab')]
    H=[b('n.0',0,5,-6,8,10,4,'shell'),b('m.0',20,5,6.2,8,10,4,'shell'),b('far.0',10,5,-20,8,10,4,'shell'),b('gap.0',45,5,-6,8,10,4,'shell')]; at=lambda x,z:[0.] if abs(z)<3.6 and (-5<x<25 or 40<x<50) else []
    p,no=plans(S,H,at); print(json.dumps(p)[:900],no); ok=len(p)==2 and [q['at'] for q in p[0]['way']]==[[-5.,0.,0.],[5.,0.,0.],[15.,0.,0.],[25.,0.,0.]] and [f['id'].split('/')[0] for f in p[0]['fronts']]==['n.0','m.0'] and p[0]['fronts'][0]['left']==[-4.,-4.] and p[0]['way'][0]['free']>7 and [f['id'].split('/')[0] for f in p[1]['fronts']]==['gap.0']
    import copy; one=copy.deepcopy(p); k=names(one,None,'t'); old=copy.deepcopy(dict(plans=one,next=k)); two=copy.deepcopy(p)
    for q in two: q['id']='other'; [f.update(id='other.'+f['id']) for f in q['fronts']]                                  # every name in the drawing changes
    three=copy.deepcopy(p); f=three[0]['fronts'][0]; f['left'][0]-=9; f['right'][0]-=9                                   # one house goes 9 m on
    k2=names(two,old,'t'); k3=names(three,old,'t'); I=lambda P:[(q['id'],q['seed'],[f['id'] for f in q['fronts']]) for q in P]; print(I(one),I(three),[q['same'] for q in two+three])
    ok=ok and I(one)==I(two) and k2==k and [q['same'] for q in two]==[True,True] and k3==k+1 and I(three)[0][2][0] not in str(I(one)) and I(three)[0][2][1]==I(one)[0][2][1] and I(three)[1]==I(one)[1] and [q['same'] for q in three]==[False,True]
    print('as it should' if ok else 'WRONG'); sys.exit(not ok)
if __name__=='__main__':
    from scipy.spatial import cKDTree
    import wide; from floors import stand; from districts import DIST
    D=os.environ['JOIN_DIR'].rstrip('/'); C=json.load(open(os.environ['CITY'])); V=json.load(open(D+'/versions.json'))['id']; assert C['city']==V,'togame.py wrote this file for another join'; P=C['pieces']; OUT=os.environ['OUTL']; os.makedirs(OUT,exist_ok=True)
    raw,n,nc,c,Y,K=wide.places(D); X=np.stack([(c%1000)*.5-249.75,Y+UP,(c//1000)*.5-249.75],1).astype(float); home=K==K[wide.begin(c,Y,K)]; every=stand(c,Y); at=lambda x,z:[float(y)+UP for y in every(x,z)]; T=cKDTree(X); own=np.load(D+'/own.npy')
    free=lambda x,y,z:(lambda l:float(own[l].max()) if len(l) and own[l].max()>0 else 9.)([i for i in T.query_ball_point((x,y,z),1.2) if home[i]])
    doors=json.load(open(D+'/doors.json')) if os.path.exists(D+'/doors.json') else None; doors=doors['fronts'] if doors and doors['version']==V else None
    from sides import edges, flights
    from shapes import height
    LG=np.array(C['land']['heights']); RO=[(r_['c'],r_['half'],math.radians(r_['yaw'])) for r_ in C['land']['rooms']]; WG=grid([q for q in P if q['shape']!='bar' and q['kind'] in('shell','wall','column','arch') and q['size'][1]>1]); fine={}
    def solid(x,y,z):
        for q in WG.get((math.floor(x),math.floor(z)),()):
            if abs(y-q['c'][1])<=q['size'][1]/2 and on(q,x,z,.05): return 'built'
        for c_,h_,a_ in RO:
            dx,dz=x-c_[0],z-c_[2]
            if abs(y-c_[1])<=h_[1] and abs(dx*math.cos(a_)-dz*math.sin(a_))<=h_[0] and abs(dx*math.sin(a_)+dz*math.cos(a_))<=h_[2]: return None
        i,j=int((x+250)//2),int((z+250)//2)
        if not(0<=i<250 and 0<=j<250): return None
        l=LG[max(0,j-1):j+3,max(0,i-1):i+3]
        if l.max()<y: return None
        if l.min()>y: return 'rock'
        t=(round(x*4),round(z*4))
        if t not in fine: fine[t]=float(height([t[0]/4],[t[1]/4])[0][0])+UP
        return 'rock' if fine[t]>y else None
    WL=[q for q in P if q['kind']=='wall' and q['shape']=='box' and q['size'][1]>=2 and max(q['size'][0],q['size'][2])>=1 and not re.search(r'\.hall\.|\.jamb',q['id'])]; total=collections.Counter()
    for name in (DIST if ASK==['all'] else ASK):
        if name in('none','spare','outside'): continue
        k=DIST.index(name); mine=[q for q in P if q['dist']==k]; shells=[q for q in mine if q['kind']=='shell']; HS=shells+[q for q in WL if q['dist']==k]
        if not mine: continue
        M=np.array([[q['c'][0],q['c'][2]] for q in (shells or mine)]); FL=[q for q in P if q['kind'] in FLOORS and q['shape']!='bar' and min(q['size'][0],q['size'][2])>=1. and np.hypot(*(M-[q['c'][0],q['c'][2]]).T).min()<40]; G=[q for q in P if q['shape']!='bar' and (q['kind'] in FLOORS or q['kind']=='shell') and np.hypot(*(M-[q['c'][0],q['c'][2]]).T).min()<40]; B=grid(G)
        ceil=lambda x,y,z:(lambda l:round(min(l)-y,2) if l else None)([q['c'][1]-q['size'][1]/2 for q in B.get((math.floor(x),math.floor(z)),()) if q['c'][1]-q['size'][1]/2>y+1.8 and on(q,x,z,0)])
        rest=[]; p,no=plans(FL,HS,at,free,ceil,name,doors,rest,lambda q:q['dist']==k); q_,lost=more(rest,flights([q for q in P if q['dist']==k]),at,free,ceil,doors,p); p+=q_; no={'less than 3 m high':no.get('less than 3 m high',0),'shorter than 1 m':no.get('shorter than 1 m',0),'inside a house':no.get('inside a house',0),'less than 1.3 m of ground before it':len(lost)}
        E=[(f['left'][0]+(f['right'][0]-f['left'][0])*t,(f['foot'][0]+f['top'])/2,f['left'][1]+(f['right'][1]-f['left'][1])*t,(f['top']-min(f['foot']))/2) for q in p for f in q['fronts'] for t in np.linspace(0,1,max(2,int(math.dist(f['left'],f['right'])/.5)))]; HT=cKDTree([(e[0],e[2]) for e in E]) if E else None; house=lambda x,y,z:HT is not None and any(abs(E[i][1]-y)<E[i][3]+.5 for i in HT.query_ball_point((x,z),.9))
        for q in p:
            q.setdefault('seed',1); F_=edges(q['way'],at,solid,house); [f.update(id=f"{q['id']}/{f['kind']}{i}") for i,f in enumerate(F_)]; q['way'],q['fronts']=close_in(q['way'],q['fronts']+F_)
        p=[q for q in p if q['fronts'] and min(z['free'] for z in q['way'])>=1]; near_=lambda w:any(home[i] for q in w for i in T.query_ball_point(q['at'],1.5))
        for q in p: q['reached']=near_(q['way'])
        fn=f"street-{re.sub('[^a-z]+','-',name.lower())}.json"; f=f"{OUT}/{fn}"; o=os.environ.get('OLD'); o=json.load(open(f'{o}/{fn}')) if o and os.path.exists(f'{o}/{fn}') else None; nxt=names(p,o,f'{k:02d}')
        long=lambda t,only=False:sum(math.dist(f_['left'],f_['right']) for q in p for f_ in q['fronts'] if f_['kind']==t and (q['reached'] or not only))
        with open(f,'w') as h: json.dump(dict(city=V,up=UP,district=name,plans=p,left_out=no,next=nxt),h,separators=(',',':'))
        print(f"{name:20s} {len(p):4d} streets, {sum(bool(q.get('stair')) for q in p):3d} of them stairs; metres of front: {long('house'):6.0f} house {long('rock'):6.0f} rock {long('rail'):6.0f} rail; on foot: {sum(q['reached'] for q in p):4d} streets, {long('house',1):5.0f} {long('rock',1):5.0f} {long('rail',1):5.0f} m; {sum(q['same'] for q in p):4d} as they were, {sum(math.dist(a['at'],b['at']) for q in p for a,b in zip(q['way'],q['way'][1:]))/1000:6.2f} km; {os.path.getsize(f)/1e6:.2f} MB; left out {no}")
