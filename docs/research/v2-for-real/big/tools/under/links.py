"""Short ways on foot between streets of different builders: footbridges, flights and steps over the gaps that the walker finds (join/islands.py). Called at the end of stairs.build(), when the streets of every half are there; a way whose streets are not in this build is left out.
A FOOTBRIDGE is a steel deck, with a flight of steps in it where the two streets lie at different heights. It is laid on: a plate at each end lies half a metre deep on the edge of the street. Nothing is bolted, so two houses that sway apart only slide under it.
STEPS stand on the lower street, against the edge of the higher one. Where a way comes in, the rail of the street is opened."""
import math
import numpy as np
from kit import *
from stairs import Fr, flight, rail, wrail, risers, SKIN, RAIL, CUT
import stairs
LAP=.55; TH=.12; DECK=.3; GAP=.04                         # how deep the end plates lie on a street, their thickness, the deck's thickness, the joint beside the street
DONE=[]; MISSING=[]
def side(p,d): return (p[0]+d[0],p[1]+d[1])
def gate(x,z,n,w,y,deep=.7):
    """open every rail and take out every painted thing in a passage w wide at (x,z), n across the edge"""
    f=Fr(x,z,math.degrees(math.atan2(-n[0],-n[1]))+0.,n); f.t=(n[1],-n[0]); new=[]; h=w/2+.05
    def cut(a,b):                                         # what is left of a line a-b (in u,d) outside the passage: list of (from,to) as shares of its length
        (u0,d0),(u1,d1)=a,b; t0,t1=0.,1.
        for p,q,l in ((u0,u1,h),(d0,d1,deep)):
            if abs(q-p)<1e-9:
                if abs(p)>=l: return None
                continue
            s0,s1=sorted(((-l-p)/(q-p),(l-p)/(q-p))); t0,t1=max(t0,s0),min(t1,s1)
        return None if t0>=t1 else [(v0,v1) for v0,v1 in ((0.,t0),(t1,1.)) if v1-v0>1e-3]
    for o in DR:
        t,c,s_=o[0],o[1],o[2]
        if t==2:
            if not (y-.1<max(c[1],s_[1])<y+1.6 and math.hypot((c[0]+s_[0])/2-x,(c[2]+s_[2])/2-z)<40): new.append(o); continue
            k=cut(f.loc(c[0],c[2]),f.loc(s_[0],s_[2]))
            if k is None: new.append(o)
            elif math.hypot(c[0]-s_[0],c[2]-s_[2])>.3: [new.append((2,tuple(a+(b-a)*v0 for a,b in zip(c,s_)),tuple(a+(b-a)*v1 for a,b in zip(c,s_)),*o[3:])) for v0,v1 in k]
            continue
        if t not in (0,3,4) or not (y-.3<c[1]<y+2.3) or math.hypot(c[0]-x,c[2]-z)>40 or t==0 and s_[1]<.14 and c[1]<y+.1: new.append(o); continue
        if t==4 or max(s_[0],s_[2])<1.6 and s_[1]>.14: u,d=f.loc(c[0],c[2]); (abs(u)<h+.15 and abs(d)<deep+.5) or new.append(o); continue
        if t==3 or min(s_[0],s_[2])<.35 and s_[1]<1.4:
            e=math.radians(o[3]); lx=s_[0]>=s_[2]; L=max(s_[0],s_[2]); ax=(math.cos(e),-math.sin(e)) if lx else (math.sin(e),math.cos(e)); A,B_=((c[0]+ax[0]*L*v,c[2]+ax[1]*L*v) for v in (-.5,.5)); k=cut(f.loc(*A),f.loc(*B_))
            if k is None: new.append(o); continue
            CUT.append('link')
            for v0,v1 in k:
                m=(v0+v1)/2-.5; l=L*(v1-v0)
                if l>.15: new.append((t,(c[0]+ax[0]*L*m,c[1],c[2]+ax[1]*L*m),(l,s_[1],s_[2]) if lx else (s_[0],s_[1],l),*o[3:]))
            continue
        new.append(o)
    DR[:]=new
    gone=[q['id'] for q in P if q['id'].endswith('.rail') and q.get('ends3') and y-.3<q['ends3'][0][1]-RAIL<y+.6 and cut(*(f.loc(e[0],e[2]) for e in q['ends3'])) is not None]
    if gone: stairs.drop(lambda i:i in gone)
def top_of(id): q=P[IX[id]]; return q['c'][1]+q['size'][1]/2
def bridge(id,a,b,w=1.8,skin='iron',lap=(LAP,LAP),at=.5,on=(),dist=5):
    """a footbridge from a=(x,y,z) on the edge of one street to b on the edge of another. at: where along the gap the steps come, 0 at a, 1 at b"""
    sk=SKIN[skin]; L=math.hypot(b[0]-a[0],b[2]-a[2]); n=((b[0]-a[0])/L,(b[2]-a[2])/L); up=b[1]-a[1]; g=f'way.{id}'; f=Fr(a[0],a[2],math.degrees(math.atan2(-n[1],n[0])),(-n[1],n[0])); ya,yb=a[1]+TH,b[1]+TH; kw=dict(g=g,dist=dist); lo=[o for o in on if o in IX]
    def deck(k,u0,u1,y,th,o=()): i=f'way.{id}.{k}'; f.box('slab',i,(u0,u1),(-w/2,w/2),(y-th,y),on=list(o),mat=3,col=(.17,.17,.16),strong='steel',rho=8.,**kw); return i
    def walk(u0,u1,y,i): x,z=f.at((u0+u1)/2,0); WALK.append((x,y,z,(u1-u0)/2,w/2,f.yaw,dist,i))
    P0=deck('end0',-lap[0],GAP+.02,ya,TH,lo[:1]); P1=deck('end1',L-GAP-.02,L+lap[1],yb,TH,lo[1:2] or lo[:1]); ids=[]
    if abs(up)<.02: i=deck('deck',GAP,L-GAP,ya,DECK,[P0,P1]); walk(-lap[0],L+lap[1],ya,i); ends=[(-lap[0]+.1,L+lap[1]-.1,ya)]
    else:
        m=risers(abs(up)); t=min(.28,abs(up)/m/math.tan(math.radians(30.2))); run=(m-1)*t; assert run<=L-.2 or m==1,f'{id}: {up:+.2f} m needs {run:.1f} m of run and the gap is {L:.1f}'; u0=GAP+max(0,(L-2*GAP-run))*at; u1=u0+run
        i0=deck('deck0',GAP,u0+.02,ya,DECK,[P0]) if u0>GAP+.15 else P0; i1=deck('deck1',u1-.02,L-GAP,yb,DECK,[P1]) if L-GAP-u1>.15 else P1; walk(-lap[0],u0,ya,i0); walk(u1,L+lap[1],yb,i1)
        if m>1: lo_,hi_=((u0,0.),(u1,0.)) if up>0 else ((u1,0.),(u0,0.)); flight(f,f'way.{id}.f',lo_,hi_,min(ya,yb),max(ya,yb),w,m,g,dist,[i0,i1],sk,rails=(-1,1),waist=.24,strong='steel',rho=12.)
        ends=[(-lap[0]+.1,u0-.1,ya),(u1+.1,L+lap[1]-.1,yb)]
    for k,(u0,u1,y) in enumerate(ends):
        u0,u1=max(u0,GAP),min(u1,L-GAP)
        if u1-u0>.4: [wrail(f'way.{id}.r{k}{v}',f.at(u0,v*(w/2-.05)),f.at(u1,v*(w/2-.05)),y,([i for i in (f'way.{id}.deck',f'way.{id}.deck{k}') if i in IX] or [P0])[0],g,dist,sk) for v in (-1,1)]
    x,z=f.at(L/2,0); lamp(x,max(ya,yb)+2.7,z,(1.,.62,.3),1.6,dist,9.); gate(a[0],a[2],n,w,a[1]); gate(b[0],b[2],n,w,b[1]); DONE.append((id,round(L,1),round(up,2)))
def steps(id,a,n,up,w=2.4,on=(),skin='stone',dist=5,t=.29):
    """solid steps on the lower street that climb by `up` against the edge at a=(x,y of the lower street,z); n points from the steps to the higher street"""
    m=risers(up); r=up/m; sk=SKIN[skin]; f=Fr(a[0],a[2],math.degrees(math.atan2(-n[0],-n[1])),n); f.t=(math.cos(math.radians(f.yaw)),-math.sin(math.radians(f.yaw))); run=(m-1)*t; lo=[o for o in on if o in IX]
    if m>1:
        for q in range(1,m): f.dress((-w/2,w/2),(-(m-q)*t-.02,-(m-1-q)*t-.02),(a[1],a[1]+r*q),2,sk['step'],dist=dist)
        f.box('beam',f'way.{id}.steps',(-w/2,w/2),(-run-.02,-.02),(a[1],a[1]+r),on=lo,col=sk['step'],mat=2,g=f'way.{id}',dist=dist,rho=24.5*m/2)
    gate(a[0],a[2],n,w,a[1]); gate(a[0],a[2],n,w,a[1]+up); DONE.append((id,0.,round(up,2)))
WAYS=[]                                                   # (function, id, arguments, streets it needs)
def build():
    for fn,id,kw,need in WAYS:
        if all(q in IX for q in need): fn(id,on=need,**kw)
        else: MISSING.append(id)
    print('ways between streets of different builders (id, gap, rise):',DONE,'| not in this build:',MISSING)
