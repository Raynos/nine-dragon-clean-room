"""The streets of a District as the look helper's street kit takes them (src/look/street/plan.ts: StreetPlan).   JOIN_DIR=... CITY=city-XXXX.json OUTL=folder python plans.py "Hum Street" ["Coffin Row" ...]      or: plans.py all, plans.py try
Writes one file per District: street-<name>.json, with plans, what was left out and why, and all heights as the game has them (the start square is at 250).
A street is a row of floor pieces that follow each other: same name but for the last number, end to end, less than 1.5 m apart and 0.6 m in height. A ring is cut open where its numbers begin. A front is a straight house wall with ground along it (level.py); it belongs to the street whose floor lies before its middle.
  way      the middle of each floor piece and the seams between them; free = the width that nothing drawn stands in, never more than the houses leave; over = metres to the next ceiling, left out under the sky; steps on a stair
  fronts   left, right, foot, top, deep; doors as doors.py finds or proposes them, else empty; ground 'shops' where a street front is cut out of the house
  reached  can one walk there from the start square in this city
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
def plans(floors,shells,at,free=None,ceil=None,name='',doors=None):
    """[plan], {why: how many fronts were left out}"""
    G=grid(floors); R=[]; WW=[]
    for l in rows(floors):      # where a floor has no strip to walk on, the street ends and goes on behind it
        run=[]
        for q in l+[None]:
            if q is not None and way([q],at): run.append(q); continue
            if run: R.append(run); WW.append(way(run,at))
            run=[]
    good=[i for i,t in enumerate(WW) if t]; R=[R[i] for i in good]; WW=[WW[i] for i in good]; W=[t[0] for t in WW]; of={q['id']:i for i,r in enumerate(R) for q in r}; F=stack(fronts(shells,at,None,None),shells); by=collections.defaultdict(list); no=collections.Counter()
    for f in F:
        (x0,z0),(x1,z1)=f['left'],f['right']; l=math.hypot(x1-x0,z1-z0); n=(-(z1-z0)/l,(x1-x0)/l) if l else (0,0); m=((x0+x1)/2,(z0+z1)/2); y=float(np.mean(f['foot'])); q=next((p for o in (.5,1.,1.6) if (p:=under(G,m[0]+n[0]*o,y,m[1]+n[1]*o))),None)      # to the front of a wall seen from the street, left to right, lies the side of +z turned with it
        if l<1: no['shorter than 1 m']+=1; continue
        if not q: no['no floor piece before it: rock, or a floor that is only painted']+=1; continue
        if q['id'] not in of: no['nowhere to walk on the floor before it']+=1; continue
        i=of[q['id']]; here=near(W[i],*m)[0]
        if near(W[i],m[0]+n[0]*.5,m[1]+n[1]*.5)[0]>here: no['its street runs behind it']+=1; continue
        if f['top']<max(f['foot'])+3: no['less than 3 m high']+=1; continue
        by[i].append((f,here))
    out=[]
    for i,l in sorted(by.items()):
        w,r=W[i],R[i]; P=[]; width=[v+.7 for v in WW[i][1]]      # one stands with one's middle: the strip is a body narrower than the way
        close=collections.defaultdict(lambda:99.)
        for f,_ in l:
            for t in np.linspace(0,1,9): d,k=near(w,f['left'][0]+(f['right'][0]-f['left'][0])*t,f['left'][1]+(f['right'][1]-f['left'][1])*t); close[k]=min(close[k],d); close[k+1]=min(close[k+1],d)
        for k,p in enumerate(w):
            a=min([width[min(k,len(width)-1)],2*close[k]-.06]+([free(*p)] if free else [])); g=dict(at=[round(float(v),2) for v in p],free=round(max(0.,a),2)); c=ceil(*p) if ceil else None; P.append(dict(g,over=c) if c else g)
        P,l_=fit(P,[f for f,_ in l]); no['its street runs behind it']+=len(l)-len(l_); l=[(f,0) for f in l_]
        if not l: continue
        bad=[k for k,p in enumerate(P) if p['free']<1]
        if bad: no['its street is less than 1 m wide']+=len(l); continue
        fr=[dict(id=f['id'],left=f['left'],right=f['right'],foot=f['foot'],top=f['top'],deep=f['deep'],doors=(doors or {}).get(f['id'],[]),**({'ground':'shops'} if f.get('open') else {})) for f,_ in l]
        out.append(dict(id=stem(r[0]['id'])[0]+(f":{stem(r[0]['id'])[1]}" if len(r)>1 else ''),seed=1+sum(map(ord,r[0]['id']))%997,way=P,fronts=fr,bridges=[],floors=[q['id'] for q in r]))
    return out,dict(no)
if ASK==['try']:
    b=lambda id,x,y,z,l,h,w,kind,yaw=0.:dict(id=id,g=id.split('.')[0],own='x',kind=kind,c=[x,y,z],size=[l,h,w],yaw=yaw); S=[b(f's.{k}',10.*k,-.25,0,10,.5,8,'slab') for k in (0,1,2)]+[b('s.4',45,-.25,0,10,.5,8,'slab')]
    H=[b('n.0',0,5,-6,8,10,4,'shell'),b('m.0',20,5,6.2,8,10,4,'shell'),b('far.0',10,5,-20,8,10,4,'shell'),b('gap.0',45,5,-6,8,10,4,'shell')]; at=lambda x,z:[0.] if abs(z)<3.6 and (-5<x<25 or 40<x<50) else []
    p,no=plans(S,H,at); print(json.dumps(p)[:900],no); ok=len(p)==2 and [q['at'] for q in p[0]['way']]==[[-5.,0.,0.],[5.,0.,0.],[15.,0.,0.],[25.,0.,0.]] and [f['id'].split('/')[0] for f in p[0]['fronts']]==['n.0','m.0'] and p[0]['fronts'][0]['left']==[-4.,-4.] and p[0]['way'][0]['free']>7 and [f['id'].split('/')[0] for f in p[1]['fronts']]==['gap.0']
    print('as it should' if ok else 'WRONG'); sys.exit(not ok)
if __name__=='__main__':
    from scipy.spatial import cKDTree
    import wide; from floors import stand; from districts import DIST
    D=os.environ['JOIN_DIR'].rstrip('/'); C=json.load(open(os.environ['CITY'])); V=json.load(open(D+'/versions.json'))['id']; assert C['city']==V,'togame.py wrote this file for another join'; P=C['pieces']; OUT=os.environ['OUTL']; os.makedirs(OUT,exist_ok=True)
    raw,n,nc,c,Y,K=wide.places(D); X=np.stack([(c%1000)*.5-249.75,Y+UP,(c//1000)*.5-249.75],1).astype(float); home=K==K[wide.begin(c,Y,K)]; every=stand(c,Y); at=lambda x,z:[float(y)+UP for y in every(x,z)]; T=cKDTree(X); own=np.load(D+'/own.npy')
    free=lambda x,y,z:(lambda l:float(own[l].max()) if len(l) and own[l].max()>0 else 9.)([i for i in T.query_ball_point((x,y,z),1.2) if home[i]])
    doors=json.load(open(D+'/doors.json')) if os.path.exists(D+'/doors.json') else None; doors=doors['fronts'] if doors and doors['version']==V else None
    for name in (DIST if ASK==['all'] else ASK):
        if name in('none','spare','outside'): continue
        k=DIST.index(name); mine=[q for q in P if q['dist']==k]; shells=[q for q in mine if q['kind']=='shell']
        if not shells: print(f'{name}: no houses'); continue
        M=np.array([[q['c'][0],q['c'][2]] for q in shells]); FL=[q for q in P if q['kind'] in FLOORS and q['shape']!='bar' and min(q['size'][0],q['size'][2])>=1. and np.hypot(*(M-[q['c'][0],q['c'][2]]).T).min()<40]; G=[q for q in P if q['shape']!='bar' and (q['kind'] in FLOORS or q['kind']=='shell') and np.hypot(*(M-[q['c'][0],q['c'][2]]).T).min()<40]; B=grid(G)
        ceil=lambda x,y,z:(lambda l:round(min(l)-y,2) if l else None)([q['c'][1]-q['size'][1]/2 for q in B.get((math.floor(x),math.floor(z)),()) if q['c'][1]-q['size'][1]/2>y+1.8 and on(q,x,z,0)])
        p,no=plans(FL,shells,at,free,ceil,name,doors); near_=lambda w:any(home[i] for q in w for i in T.query_ball_point(q['at'],1.5))
        for q in p: q['reached']=near_(q['way'])
        f=f"{OUT}/street-{re.sub('[^a-z]+','-',name.lower())}.json"
        with open(f,'w') as h: json.dump(dict(city=V,up=UP,district=name,plans=p,left_out=no),h,separators=(',',':'))
        print(f"{name:20s} {len(p):4d} streets, {sum(len(q['fronts']) for q in p):5d} fronts, {sum(q['reached'] for q in p):4d} streets on foot, {sum(math.dist(a['at'],b['at']) for q in p for a,b in zip(q['way'],q['way'][1:]))/1000:6.2f} km; {os.path.getsize(f)/1e6:.2f} MB; left out {no}")
