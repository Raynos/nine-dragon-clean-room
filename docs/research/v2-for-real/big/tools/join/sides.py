"""What a street's sides are where no house stands, and the streets that are no row of floors: stairs, and ground along a wall.   python sides.py      (tests itself; plans.py uses it)
at(x, z): heights one can stand at. solid(x, y, z): 'rock', 'built' or None. Heights as the game has them.
edges     walks along a way and looks to both sides every metre, out to where the ground ends, 12 m at most: rock standing there gives a front of kind rock, a drop a front of kind rail. A house front that is already there, a wall that is built, ground that goes on a step higher or lower: nothing
flights   every flight with three steps or more is a way with `steps`; flights of one stair that meet on a landing become one way
strip     the way along a wall whose ground is no floor piece: as wide as the ground before it is, 8 m at most"""
import collections, math
import numpy as np
def march(at,x,z,y,d,far=12.):
    """from (x, z) along d: how far the ground goes on at this height, and its height there"""
    o=0.; last=None
    while o<=far:
        l=[h for h in at(x+d[0]*o,z+d[1]*o) if abs(h-y)<.5]
        if not l: break
        y=min(l,key=lambda h:abs(h-y)); last=(o,y); o+=.25
    return last if last and o<=far else None
def edges(way,at,solid,house,step=1.,least=1.):
    """[front]: kind, left, right, foot, top, deep. house(x, y, z): is there a house front within reach of this point"""
    out=[]
    for a,b in zip(way,way[1:]):
        dx,dz=b['at'][0]-a['at'][0],b['at'][2]-a['at'][2]; L=math.hypot(dx,dz)
        if L<least: continue
        r=(dx/L,dz/L); cut=.05*L if L<4 else .2
        for s in (1,-1):
            n=(-r[1]*s,r[0]*s); run=[]; S=[]
            for t in np.linspace(cut,L-cut,max(2,int(round(L/step))+1)):
                x,z=a['at'][0]+r[0]*t,a['at'][2]+r[1]*t; y=a['at'][1]+(b['at'][1]-a['at'][1])*t/L; e=march(at,x,z,y,n); k=None
                if e:
                    o,h=e; p=lambda q:(x+n[0]*(o+q),z+n[1]*(o+q)); hit=next(((q,w) for q in (.25,.5,.75,1.,1.3) if (w:=solid(p(q)[0],h+1.2,p(q)[1]))),None)
                    if house(p(.5)[0],h+1.2,p(.5)[1]): k=None
                    elif hit: k=('rock',o+hit[0]) if hit[1]=='rock' else None
                    elif sum(any(abs(g-h)<.65 for g in at(*p(q))) for q in (.5,.9,1.4,1.9,2.4))<3: k=('rail',o+.25)      # a strip of a metre behind a kerb is no street
                    if k: f=k[1]; k=(k[0],(x+n[0]*f,h,z+n[1]*f),f)
                S.append(k)
            for k in S+[None]:      # one front as long as the kind stays and the edge runs straight
                if run and (k is None or k[0]!=run[-1][0] or abs(k[2]-run[-1][2])>.8):
                    p,q=run[0][1],run[-1][1]
                    if math.hypot(q[0]-p[0],q[2]-p[2])>=least:
                        kind=run[0][0]; c=run[len(run)//2][1]; g=max(p[1],q[1]); h=g; deep=0.
                        while kind=='rock' and h<g+40 and solid(c[0]+n[0]*.4,h+1.,c[2]+n[1]*.4)=='rock': h+=1.
                        while kind=='rock' and deep<8 and solid(c[0]+n[0]*(deep+.5),g+1.2,c[2]+n[1]*(deep+.5))=='rock': deep+=1.
                        le,ri=(p,q) if (q[0]-p[0])*n[1]-(q[2]-p[2])*n[0]<0 else (q,p)      # left to right for somebody in the street who looks out
                        out.append(dict(kind=kind,left=[round(le[0],2),round(le[2],2)],right=[round(ri[0],2),round(ri[2],2)],foot=[round(le[1],2),round(ri[1],2)],top=round(h if kind=='rock' else g,2),deep=round(deep,2),doors=[]))
                    run=[]
                if k: run.append(k)
    return [f for f in out if f['kind']=='rail' or f['top']>=max(f['foot'])+1.]
def flights(P,meet=3.5):
    """[(way, width, ids)] from pieces with steps"""
    F=[]
    for q in P:
        s=q.get('steps')
        if not s or s.get('n',0)<3: continue
        a,b=s['first'],s['last']; run=math.hypot(b[0]-a[0],b[2]-a[2]); n=s['n']-1; up=b[1]-a[1]
        if run<.4 or not .08<=abs(up)/n<=.3 or run/n<.2 or s['wide']<1.05: continue
        if up<0: a,b=b,a
        F.append(dict(id=q['id'],g=q['g'],a=a,b=b,n=n,wide=s['wide']))
    by=collections.defaultdict(list); [by[f['g']].append(f) for f in F]; out=[]
    for l in by.values():
        l.sort(key=lambda f:f['a'][1]); left=list(l)
        while left:
            c=[left.pop(0)]
            while True:
                e=c[-1]['b']; n=[f for f in left if abs(f['a'][1]-e[1])<.35 and math.hypot(f['a'][0]-e[0],f['a'][2]-e[2])<meet]
                if not n: break
                f=min(n,key=lambda f:math.dist(f['a'],e)); left.remove(f); c.append(f)
            w=[]
            for f in c:
                if w and math.hypot(f['a'][0]-w[-1]['at'][0],f['a'][2]-w[-1]['at'][2])<.25: w[-1]['steps']=f['n']
                else: w.append(dict(at=f['a'],steps=f['n']))
                w.append(dict(at=f['b']))
            out.append((w,max(1.,min(f['wide'] for f in c)-.3),[f['id'] for f in c]))
    return out
def strip(f,at):
    """the way along one front, or None: two points before it, and how wide the ground is"""
    (x0,z0),(x1,z1)=f['left'],f['right']; L=math.hypot(x1-x0,z1-z0)
    if L<1: return None
    r=((x1-x0)/L,(z1-z0)/L); n=(-r[1],r[0]); W=[]
    for t in np.linspace(.3,L-.3,max(2,int(L)+1)):
        y=f['foot'][0]+(f['foot'][1]-f['foot'][0])*t/L; x,z=x0+r[0]*t,z0+r[1]*t; o=next((o for o in (.5,.8,1.1,1.4,1.8) if any(abs(h-y)<.5 for h in at(x+n[0]*o,z+n[1]*o))),None)
        if o is None: continue
        e=march(at,x+n[0]*o,z+n[1]*o,y,n,8.); W.append((o,o+(e[0] if e else 8.)))
    if len(W)<2: return None
    w=float(np.median([w[1] for w in W]))+.3; rise=f['foot'][1]-f['foot'][0]
    if w<1.3: return None
    m=w/2; p=[dict(at=[x0+n[0]*m,f['foot'][0],z0+n[1]*m]),dict(at=[x1+n[0]*m,f['foot'][1],z1+n[1]*m])]
    if abs(rise)>.17*L:
        s=max(1,round(abs(rise)/.18))
        if L/s<.2: return None
        p[0]['steps']=s
    return p,w-.4
if __name__=='__main__':
    # a street 6 m wide along x, 20 m long: rock on the north side, a drop on the south, a house in the middle of the north side
    at=lambda x,z:[0.] if abs(z)<2.75 and 0<=x<=20 else []; solid=lambda x,y,z:'rock' if z<-3 and y<7 else None; way=[dict(at=[0.,0.,0.]),dict(at=[20.,0.,0.])]
    e=edges(way,at,solid,lambda x,y,z:z<0 and 8<x<12); k=sorted((f['kind'],sorted(round(v[0]) for v in (f['left'],f['right'])),f['top']) for f in e); print(k)
    left=all((f['right'][0]-f['left'][0])*(1 if f['kind']=='rock' else -1)>0 for f in e)      # looking north the left end is west, looking south it is east
    st=lambda i,a,b:dict(id=i,g='s',steps=dict(n=11,first=a,last=b,wide=2.,deep=.3)); w=flights([st('1',[0,0,0],[3.,1.8,0]),st('2',[4.,1.8,2.],[1.,3.6,2.]),dict(id='x',g='s')]); print(w)
    s=strip(dict(left=[0,-3],right=[20,-3],foot=[0.,0.]),at); print(s)
    ok=[(a,b[1]-b[0]>=(18 if a=='rail' else 6),c==0 if a=='rail' else 6<=c<=7) for a,b,c in k]==[('rail',True,True),('rock',True,True),('rock',True,True)] and left and len(w)==1 and [p.get('steps') for p in w[0][0]]==[10,None,10,None] and s is not None and 5<s[1]<6.2 and abs(s[0][0]['at'][2])<.4
    print('as it should' if ok else 'WRONG'); raise SystemExit(not ok)
