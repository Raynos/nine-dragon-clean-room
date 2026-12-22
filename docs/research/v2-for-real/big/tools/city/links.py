"""Short ways on foot between streets of different builders: footbridges, flights and steps over the gaps that the walker finds (join/islands.py). Called at the end of stairs.build(), when the streets of every half are there; a way whose streets are not in this build is left out.
A FOOTBRIDGE is a steel deck, with a flight of steps in it where the two streets lie at different heights. It is laid on: a plate at each end lies 0.6 m deep on the edge of the street. Nothing is bolted, so two houses that sway apart only slide under it. Its stop is the deck itself, which hangs between the two edges with 4 cm of air on each side: it can move that far and no further, and the plates still lie on by more than half a metre.
STEPS stand on the lower street, against the edge of the higher one. Where a way comes in, the rail of the street is opened."""
import collections, copy, math, os, random, re, zlib
import numpy as np
from kit import *
from stairs import Fr, flight, rail, wrail, risers, SKIN, RAIL, CUT
import stairs
LAP=.62; TH=.12; DECK=.3; GAP=.04                         # how deep the end plates lie on a street, their thickness, the deck's thickness, the joint beside the street
DONE=[]; MISSING=[]
def side(p,d): return (p[0]+d[0],p[1]+d[1])
GATES=[]; ROOMS_=[]                                       # what has to be opened and cleared, done in one go at the end by open_all()
def gate(x,z,n,w,y,deep=.7):
    """open every rail and take out every painted thing in a passage w wide at (x,z), n across the edge"""
    f=Fr(x,z,math.degrees(math.atan2(-n[0],-n[1]))+0.,n); f.t=(n[1],-n[0]); GATES.append((f,w/2+.05,deep,y))
def clear(f,u,d,y): ROOMS_.append((f,u,d,y))              # small painted things in this room go: crates, plants, lamps on the way
SMALL=3.                                                  # what counts as small (m)
def cut_(f,h,deep,a,b):
    """what is left of a line a-b (in u,d) outside the passage: list of (from,to) as shares of its length. None: it does not touch it"""
    (u0,d0),(u1,d1)=a,b; t0,t1=0.,1.
    for p,q,l in ((u0,u1,h),(d0,d1,deep)):
        if abs(q-p)<1e-9:
            if abs(p)>=l: return None
            continue
        s0,s1=sorted(((-l-p)/(q-p),(l-p)/(q-p))); t0,t1=max(t0,s0),min(t1,s1)
    return None if t0>=t1 else [(v0,v1) for v0,v1 in ((0.,t0),(t1,1.)) if v1-v0>1e-3]
def through(o,g):
    """one painted thing o after passage g: a list of what is left of it"""
    f,h,deep,y=g; t,c,s_=o[0],o[1],o[2]
    if t==2:
        if not y-.1<max(c[1],s_[1])<y+1.6: return [o]
        k=cut_(f,h,deep,f.loc(c[0],c[2]),f.loc(s_[0],s_[2]))
        if k is None: return [o]
        return [(2,tuple(a+(b-a)*v0 for a,b in zip(c,s_)),tuple(a+(b-a)*v1 for a,b in zip(c,s_)),*o[3:]) for v0,v1 in k] if math.hypot(c[0]-s_[0],c[2]-s_[2])>.3 else []
    if t not in (0,3,4) or not (y-.3<c[1]<y+2.3) or t==0 and s_[1]<.14 and c[1]<y+.1: return [o]
    if t==4 or max(s_[0],s_[2])<1.6 and s_[1]>.14: u,d=f.loc(c[0],c[2]); return [o] if abs(u)>=h+.15 or abs(d)>=deep+.5 else []
    if t==3 or min(s_[0],s_[2])<.35 and s_[1]<1.4:
        e=math.radians(o[3]); lx=s_[0]>=s_[2]; L=max(s_[0],s_[2]); ax=(math.cos(e),-math.sin(e)) if lx else (math.sin(e),math.cos(e)); A,B_=((c[0]+ax[0]*L*v,c[2]+ax[1]*L*v) for v in (-.5,.5)); k=cut_(f,h,deep,f.loc(*A),f.loc(*B_))
        if k is None: return [o]
        CUT.append('link'); return [(t,(c[0]+ax[0]*L*((v0+v1)/2-.5),c[1],c[2]+ax[1]*L*((v0+v1)/2-.5)),(L*(v1-v0),s_[1],s_[2]) if lx else (s_[0],s_[1],L*(v1-v0)),*o[3:]) for v0,v1 in k if L*(v1-v0)>.15]
    return [o]
OWN=[10**9]                                              # the first painted thing that is ours, in DR: our own steps and lamps stay
def treads_near():
    """says of a painted box whether it is the tread of a flight, anybody's: it lies in the flight's own strip, along its slope. Such a box is never litter"""
    G=collections.defaultdict(list); C=4.
    for q in P:
        if q['kind']!='flight' or q['id'].endswith('.rail') or not q.get('ends3'): continue
        (x0,y0,z0),(x1,y1,z1)=q['ends3'][:2]; L=math.hypot(x1-x0,z1-z0)
        if L<.05: continue
        f=(x0,y0,z0,(x1-x0)/L,(z1-z0)/L,L,(y1-y0)/L,q['size'][2]); [G[(a,b)].append(f) for a in range(int((min(x0,x1)-2)//C),int((max(x0,x1)+2)//C)+1) for b in range(int((min(z0,z1)-2)//C),int((max(z0,z1)+2)//C)+1)]
    def tread(o):
        if o[0]!=0: return False
        (x,y,z),s_=o[1],o[2]
        for x0,y0,z0,ux,uz,L,k,w in G.get((int(x//C),int(z//C)),()):
            u=(x-x0)*ux+(z-z0)*uz; v=(z-z0)*ux-(x-x0)*uz
            if -.3<u<L+.3 and abs(v)<w*.2+.05 and abs(y-(y0+k*u))<.6 and s_[1]<.8 and max(s_[0],s_[2])>.55*w and min(s_[0],s_[2])>.12: return True
        return False
    return tread
def open_all():
    """every gate and every cleared room at once: one walk through all painted things, with a grid of 4 m that says which gates are near"""
    if not GATES and not ROOMS_: return
    N=collections.defaultdict(list); C=4.
    for k,g in enumerate(GATES): [N[(a,b)].append((0,k)) for a in range(int((g[0].x-3)//C),int((g[0].x+3)//C)+1) for b in range(int((g[0].z-3)//C),int((g[0].z+3)//C)+1)]
    for k,(f,u,d,y) in enumerate(ROOMS_): Q=[f.at(a,b) for a in u for b in d]; [N[(a,b)].append((1,k)) for a in range(int((min(q[0] for q in Q)-1)//C),int((max(q[0] for q in Q)+1)//C)+1) for b in range(int((min(q[1] for q in Q)-1)//C),int((max(q[1] for q in Q)+1)//C)+1)]
    new=[]; tread=treads_near()
    for n_,o in enumerate(DR):
        t,c,s_=o[0],o[1],o[2]; x,z=c[0],c[2]; own=n_>=OWN[0]
        if own and t!=2 and not (t==0 and min(s_[0],s_[2])<.2 and max(s_[0],s_[2])>.3 and (abs(s_[1]-RAIL-.02)<.02 or abs(s_[1]-.07)<.005)): new.append(o); continue      # of our own things only the rails open: the bars, and the solid panels with their caps
        if t==2: l=math.hypot(s_[0]-x,s_[2]-z); m=int(l/3)+1; ks={k for i in range(m+1) for k in N.get((int((x+(s_[0]-x)*i/m)//C),int((z+(s_[2]-z)*i/m)//C)),())}
        elif max(s_[0],s_[2])>4: e=math.radians(o[3]); l,ax=(s_[0],(math.cos(e),-math.sin(e))) if s_[0]>=s_[2] else (s_[2],(math.sin(e),math.cos(e))); m=int(l/3)+1; ks={k for i in range(m+1) for k in N.get((int((x+ax[0]*l*(i/m-.5))//C),int((z+ax[1]*l*(i/m-.5))//C)),())}
        else: ks=N.get((int(x//C),int(z//C)),())
        if not ks or tread(o): new.append(o); continue
        L_=[o]
        for w_,k in ks:
            if w_==0: L_=[v for q in L_ for v in through(q,GATES[k])]
            elif not own:
                f,u,d,y=ROOMS_[k]; keep=[]
                for q in L_:
                    a,b=(q[1],q[2]) if q[0]==2 else (q[1],q[1]); m=((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); big=math.dist(a,b)>SMALL if q[0]==2 else max(q[2][:3])>SMALL; e=f.loc(m[0],m[2]); hy=abs(a[1]-b[1])/2 if q[0]==2 else q[2][1]/2
                    if big or not (u[0]<e[0]<u[1] and d[0]<e[1]<d[1] and m[1]+hy>y[0]+.05 and m[1]-hy<y[1]): keep.append(q)
                L_=keep
        new+=L_
    DR[:]=new; gone=set()
    for q in P:
        if not (q['id'].endswith('.rail') and q.get('ends3')): continue
        A,B_=q['ends3']; m=((A[0]+B_[0])/2,(A[2]+B_[2])/2)
        for w_,k in N.get((int(m[0]//C),int(m[1]//C)),()):
            if w_==0 and (g:=GATES[k])[3]-.3<A[1]-RAIL<g[3]+.6 and not q['g']==f'way' and cut_(g[0],g[1],g[2],g[0].loc(A[0],A[2]),g[0].loc(B_[0],B_[2])) is not None: gone.add(q['id'])
    if gone: stairs.drop(lambda i:i in gone)
def top_of(id): q=P[IX[id]]; return q['c'][1]+q['size'][1]/2
SORT=dict(                                                # what a bridge is made of: skin of rail and steps, colour and look of the deck, tested as
    grate=('iron',3,(.15,.15,.145),'steel'), planks=('plain',8,WOOD,'steel'), roofed=('red',3,(.20,.13,.10),'steel'), washing=('tile',3,(.17,.19,.18),'steel'), slab=('plain',2,PAVE,None), stone=('stone',2,STONE,None), paved=('stone',2,PAVE,'steel'))
def sort_of(a,b,L,i,w=0):
    """the kind follows the place and the length, and stays the same at every build"""
    if w>3: return ('slab','stone')[i%2]
    if L<3.4: return ('slab','slab','stone','planks')[i%4]
    y=P[IX[a]]['c'][1]; deep=y<-60; return (('grate','washing','roofed','grate','slab') if deep and L<6 else ('grate','roofed','washing','grate') if deep else ('planks','roofed','washing','slab') if L<6 else ('planks','roofed','grate','washing'))[i//7%(5 if deep and L<6 else 4)]
def shorten(ids,most=1.3):
    """rails of a bridge in lengths of a metre, each on its own two posts. A long one would be a girder, stiffer than the deck it stands on, and would tear off it. An even number, so that none lies across the middle of a flight, where the tester cuts it"""
    for i in ids:
        q=P[IX[i]]; A,B_=q['ends3']; l=math.dist(A,B_); n=2*math.ceil(l/most/2) if l>most else 1; up=q['c'][1]-(A[1]+B_[1])/2; old=copy.deepcopy(q)
        for k in range(n if n>1 else 0):
            e=[tuple(a+(b-a)*t for a,b in zip(A,B_)) for t in (k/n+(.01/l if k else 0),(k+1)/n-(.01/l if k<n-1 else 0))]; o=copy.deepcopy(old) if k else q
            o['ends3']=tuple(e); o['size']=(math.dist(e[0][::2],e[1][::2]),*o['size'][1:]); o['c']=((e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2+up,(e[0][2]+e[1][2])/2)
            if k: o['id']=f'{i[:-5]}.{k}.rail'; IX[o['id']]=len(P); P.append(o)
def loose_rails(n0):
    """each length of rail stands on its own feet. Joined end to end they'd be a beam a metre high that carries the whole bridge, or stiffens a stair till it tears"""
    shorten([q['id'] for q in P[n0:] if q['id'].endswith('.rail') and q.get('ends3')]); R=[q for q in P[n0:] if q['id'].endswith('.rail')]
    for q in R: q['clear']=[*(q.get('clear') or []),*[r_['id'] for r_ in R if r_ is not q]]
def bridge(id,a,b,w=1.8,sort='grate',lap=(LAP,LAP),at=.5,on=(),dist=5,hold=None,free=False):
    """a footbridge from a=(x,y,z) on the edge of one street to b on the edge of another. at: where along the gap the steps come, 0 at a, 1 at b. hold, for a level one: (k,far) bolts it to street k alone (0 or 1); its far end lies loose on the other street ('loose') or stops GAP short of its edge and touches nothing ('short'). free: its rails hold on to the bridge alone"""
    th=.18 if w>3.5 or abs(b[1]-a[1])<.2 and math.hypot(b[0]-a[0],b[2]-a[2])>5 else TH; skin,mat_,col_,st_=SORT[sort]; sk=SKIN[skin]; L=math.hypot(b[0]-a[0],b[2]-a[2]); n=((b[0]-a[0])/L,(b[2]-a[2])/L); up=b[1]-a[1]; g=f'way.{id}'; f=Fr(a[0],a[2],math.degrees(math.atan2(-n[1],n[0])),(-n[1],n[0])); ya,yb=a[1]+th,b[1]+th; kw=dict(g=g,dist=dist); lo=[o for o in on if o in IX]
    N0=len(P)
    def deck(k,u0,u1,y,h_,o=()): i=f'way.{id}.{k}'; f.box('slab',i,(u0,u1),(-w/2,w/2),(y-h_,y),on=list(o),mat=2 if sort in('planks',) else mat_,col=col_,**(dict(strong='steel',rho=8.) if st_ else {}),**kw); return i
    def walk(u0,u1,y,i): x,z=f.at((u0+u1)/2,0); WALK.append((x,y,z,(u1-u0)/2,w/2,f.yaw,dist,i))
    # How the ends are held. Each lies on its street by its own weight, and the wind on the rails is more than the friction of so light a bridge. So a stepped bridge has dowels at both ends, in long holes that give 2 cm along it (10 m of steel grow 4 mm on a hot day). A level one has its weight above its seats and would roll on two dowels: it is bolted to the thicker of its two streets and has a dowel in a long hole at the other, or, when the gap is under 3 m, lies there loose, so that two houses that sway apart don't pull at it.
    sizes=[P[IX[o]]['size'][1] for o in lo[:2]]; bolt=None if abs(up)>.2 or len(lo)<2 else int(sizes[1]>=sizes[0]); own=[k for k,o in enumerate(lo[:2]) if o.startswith('way.')]
    if len(own)==1 and abs(up)<.02: bolt=own[0]        # from the head of a stair of ours it is bolted to the stair and lies loose on the street: bolted to the street it would swing with it and bend
    if hold and abs(up)<.02:
        bolt=hold[0]
        if hold[1]=='short': lap=tuple(-GAP if k!=bolt else l for k,l in enumerate(lap))
    def held(k,i): q=P[IX[i]]; q['fix' if k==bolt else 'pin']=[(lo[1:2] or lo[:1])[0] if k else lo[0]]; return i
    e0,e1=GAP+.02,L-GAP-.02; short=.45                    # the tester leaves out slabs under 0.4 m, so a bit of deck that short is part of the end plate
    if abs(up)>=.02:
        m=risers(abs(up)); t=min(.28,abs(up)/m/math.tan(math.radians(30.2))); run=(m-1)*t; u0=GAP+max(0,(L-2*GAP-run))*at; e0=u0+.02 if u0<=GAP+short else e0; e1=u0+run-.02 if L-GAP-u0-run<=short else e1
    if abs(up)<.02:                                       # level: one steel deck from seat to seat. For the tester the same thing as a flight, with no steps; between the streets it has three beams under it, which the test leaves out
        u_=(-lap[0],L+lap[1]); (x0,z0),(x1,z1),(x2,z2)=(f.at(u,0) for u in (*u_,sum(u_)/2)); i=f'way.{id}.f'; add('flight',i,(x2,ya-th/2,z2),(u_[1]-u_[0],th,w),f.yaw,on=lo[:2],ends3=((x0,ya,z0),(x1,ya,z1)),truss=True,mat=mat_,col=col_,strong='steel',rho=14.,**kw); P[IX[i]].update(**{'fix':[lo[bolt or 0]],'pin':[lo[1-(bolt or 0)]] if L>3 and not hold else []} if len(lo)>1 else {'fix':lo[:1]}); P[IX[i]]['clear']=[*(P[IX[i]].get('clear') or []),*([lo[1-bolt]] if hold and hold[1]=='short' else []),*[t for k in own for h in [lo[k].rsplit('.',1)[0]] for t in (h+'.*.rail',h+'.f*')]]
        f.dress(u_,(-w/2,w/2),(ya-th,ya),mat_,col_,dist=dist); [f.dress((GAP,L-GAP),(v-.09,v+.09),(ya-DECK,ya-th),mat_,col_,dist=dist) for v in (-w/2+.12,0,w/2-.12) if L>1]; walk(*u_,ya,i); ends=[(u_[0]+.1,u_[1]-.1,ya)]
    else:
        P0=held(0,deck('end0',-lap[0],e0,ya,th,lo[:1])); P1=held(1,deck('end1',e1,L+lap[1],yb,th,lo[1:2] or lo[:1]))
        m=risers(abs(up)); t=min(.28,abs(up)/m/math.tan(math.radians(30.2))); run=(m-1)*t; assert run<=L-.2 or m==1,f'{id}: {up:+.2f} m needs {run:.1f} m of run and the gap is {L:.1f}'; u0=GAP+max(0,(L-2*GAP-run))*at; u1=u0+run
        i0=deck('deck0',GAP,u0+.02,ya,DECK,[P0]) if u0>GAP+short else P0; i1=deck('deck1',u1-.02,L-GAP,yb,DECK,[P1]) if L-GAP-u1>short else P1; walk(-lap[0],u0,ya,i0); walk(u1,L+lap[1],yb,i1)
        if m>1: lo_,hi_=((u0,0.),(u1,0.)) if up>0 else ((u1,0.),(u0,0.)); flight(f,f'way.{id}.f',lo_,hi_,min(ya,yb),max(ya,yb),w,m,g,dist,[i0,i1],sk,rails=(-1,1) if run>.6 else (),**(dict(waist=.34 if w>3.5 else .24,strong='steel',rho=12.) if st_ else {}))
        ends=[(-lap[0]+.1,u0-.1,ya),(u1+.1,L+lap[1]-.1,yb)]
    for k in ('deck0','deck1','f') if abs(up)>=.02 else ():
        if f'way.{id}.{k}' in IX: q=P[IX[f'way.{id}.{k}']]; q['clear']=[*(q.get('clear') or []),*lo]
    if w>3.5: [f.dress((q-.15,q+.15),(-w/2,w/2),(y,y+th/2),2,PAVE,dist=dist) for q,y in ((-lap[0]-.15,a[1]),(L+lap[1]+.15,b[1]))]      # a main street: half a step before the plate
    for k,(r0,r1,y) in enumerate(ends):
        r0,r1=max(r0,GAP),min(r1,L-GAP)
        if r1-r0>.4: [wrail(f'way.{id}.r{k}{v}',f.at(r0,v*(w/2-.05)),f.at(r1,v*(w/2-.05)),y,([i for i in (f'way.{id}.deck{k}',) if i in IX] or [f'way.{id}.f' if abs(up)<.02 else f'way.{id}.end{k}'])[0],g,dist,sk) for v in (-1,1)]
    loose_rails(N0)
    for q in P[N0:] if free else ():                      # where a rail came within a hand of the street's edge it held the bridge there, and tore
        if q['id'].endswith('.rail'): q['clear']=[*(q.get('clear') or []),*lo]
    rn=random.Random(id); yy=lambda u:ya+up*min(1,max(0,(u-(u0 if abs(up)>=.02 else 0))/max(.01,(u1-u0) if abs(up)>=.02 else 1))) if abs(up)>=.02 else ya
    if sort=='planks':                                    # boards across, none quite like the next
        for k in range(int((L-.1)/.24)): u=.1+k*.24; (abs(up)<.02 or not u0-.1<u<u1+.1) and f.dress((u,u+.21),(-w/2-rn.uniform(0,.1),w/2+rn.uniform(0,.1)),(yy(u)-.02,yy(u)+.015),0,tuple(v*rn.uniform(.8,1.25) for v in WOOD),dist=dist)
    if sort=='roofed' and L>=3 and abs(up)<.4:            # tin on four posts, with a red edge
        top=max(ya,yb)+2.5
        for u in (.15,L-.15):
            for v in (-w/2+.04,w/2-.04): p=f.at(u,v); pipe((p[0],yy(u),p[1]),(p[0],top,p[1]),.05,(.36,.07,.05))
        f.dress((-.1,L+.1),(-w/2-.35,w/2+.35),(top,top+.07),3,rn.choice((TIN,(.24,.12,.08),(.14,.18,.17))),dist=dist); [f.dress((-.1,L+.1),(v-.04,v+.04),(top-.14,top),0,(.42,.07,.05),dist=dist) for v in (-w/2-.33,w/2+.33)]
    if sort=='washing' and abs(up)<1.2:                   # washing along one side, on a line between two poles
        v=w/2+.12; A_,B_=f.at(.2,v),f.at(L-.2,v); t_=max(ya,yb)+2.3; [pipe((p[0],yy(u)-.2,p[1]),(p[0],t_,p[1]),.03,(.3,.3,.3)) for p,u in ((A_,.2),(B_,L-.2))]; pipe((A_[0],t_,A_[1]),(B_[0],t_,B_[1]),.012,(.3,.3,.3))
        for k in range(int((L-.8)/.62)): h_=rn.uniform(.6,1.2); u=.5+k*.62; rn.random()<.8 and f.dress((u,u+.48),(v-.025,v+.025),(t_-h_,t_-.02),14,rn.choice(CLOTH),dist=dist)
    x,z=f.at(L/2,0); lamp(x,max(ya,yb)+2.7,z,(1.,.62,.3),1.6,dist,9.); gate(a[0],a[2],n,w,a[1]); gate(b[0],b[2],n,w,b[1]); clear(f,(-.6,L+.6),(-w/2-.05,w/2+.05),(min(ya,yb),max(ya,yb)+2.2)); DONE.append((id,round(L,1),round(up,2)))
def steps(id,a,n,up,w=2.4,on=(),skin='stone',dist=5,t=.29):
    """solid steps on the lower street that climb by `up` against the edge at a=(x,y of the lower street,z); n points from the steps to the higher street"""
    m=risers(up); r=up/m; sk=SKIN[skin]; f=Fr(a[0],a[2],math.degrees(math.atan2(-n[0],-n[1])),n); f.t=(math.cos(math.radians(f.yaw)),-math.sin(math.radians(f.yaw))); run=(m-1)*t; lo=[o for o in on if o in IX]
    if m>1:
        for q in range(1,m): f.dress((-w/2,w/2),(-(m-q)*t-.02,-(m-1-q)*t-.02),(a[1],a[1]+r*q),2,sk['step'],dist=dist)
        f.box('beam',f'way.{id}.steps',(-w/2,w/2),(-run-.02,-.02),(a[1]-(0 if lo else .6),a[1]+r),on=lo or 'rock',col=sk['step'],mat=2,g=f'way.{id}',dist=dist,rho=24.5*m/2)
    gate(a[0],a[2],n,w,a[1]); gate(a[0],a[2],n,w,a[1]+up); DONE.append((id,0.,round(up,2)))
# ------------------------------------------------------------------ the way under the rock
def tunnel(id,pts,y0,y1,w=3.2,high=3.2,skin='stone',dist=6,bay=6.,wall=.4,brick=(.23,.13,.09)):
    """a lined passage through the rock with square turns: pts are the corners (x,z), from y0 up to y1. The climb goes in short flights, one group in every leg by its length; every bay is a box of its own on the rock, every corner a small square room with a light"""
    g0=f'way.{id}'; sk=SKIN[skin]; H=w/2+wall; legs=[(a,b,math.dist(a,b)) for a,b in zip(pts,pts[1:])]; tot=sum(l for *_,l in legs); up=y1-y0; m=risers(up); r=up/m; t=min(.29,r/math.tan(math.radians(30.2))); y=y0; left=m; n_=0
    for k,(a,b,l) in enumerate(legs):
        T=((b[0]-a[0])/l,(b[1]-a[1])/l); yaw=math.degrees(math.atan2(-T[1],T[0])); f=Fr(a[0],a[1],yaw,(-T[1],T[0])); s0=H if k else 0.; s1=l-H if k<len(legs)-1 else l; mine=left if k==len(legs)-1 else round(m*l/tot); left-=mine; parts=max(1,round(mine/9)) if mine else 0; cuts=[mine*q//parts-mine*(q-1)//parts for q in range(1,parts+1)] if parts else []
        spans=[]; u=s0; free=(s1-s0)-sum((c-1)*t for c in cuts); piece=free/(len(cuts)+1)
        for q in range(len(cuts)+1):
            spans.append(('flat',u,u+piece,y,y)); u+=piece
            if q<len(cuts): run=(cuts[q]-1)*t; spans.append(('steps',u,u+run,y,y+cuts[q]*r)); u+=run; y+=cuts[q]*r
        spans=[z for z in spans if z[2]-z[1]>.05]; flats=[]
        for kind,u0,u1,ya,yb in spans:                    # the floors first, then the flights between them
            if kind=='flat':
                c=max(1,round((u1-u0)/bay)); L_=[(u0+(u1-u0)*i/c,u0+(u1-u0)*(i+1)/c) for i in range(c)]
                for v0,v1 in L_:
                    g=f'{g0}.{n_}'; n_+=1; kw=dict(g=g,dist=dist); fl=f.box('foundation',f'{g}.floor',(v0+.01,v1-.01),(-H,H),(ya-.7,ya),on='rock',mat=2,col=PAVE,**kw); flats.append((v0,v1,fl,g)); x,z=f.at((v0+v1)/2,0); WALK.append((x,ya,z,(v1-v0)/2,w/2,yaw,dist,fl)); lining(f,g,v0+.01,v1-.01,ya,ya,w,wall,high,fl,brick,dist)
                    q=f.at((v0+v1)/2,w/2-.25); lamp(q[0],ya+2.3,q[1],(1.,.6,.28),1.6,dist,9.); f.dress(((v0+v1)/2-.12,(v0+v1)/2+.12),(w/2-.2,w/2),(ya+2.15,ya+2.5),13,(1.,.62,.3),em=2.2,dist=dist)
        for kind,u0,u1,ya,yb in spans:
            if kind=='steps':
                g=f'{g0}.{n_}'; n_+=1; c=round((yb-ya)/r); kw=dict(g=g,dist=dist); bed=f.box('foundation',f'{g}.bed',(u0+.01,u1-.01),(-H,H),(ya-1.,ya-.02),on='rock',col=OLD,**kw); lining(f,g,u0+.01,u1-.01,ya-.02,yb,w,wall,high,bed,brick,dist)
                for i in range(1,c): f.box('foundation',f'{g}.s{i}',(u0+(i-1)*t+(.01 if i==1 else 0),min(u1-.01,u0+i*t)),(-w/2+.01,w/2-.01),(ya-.02,ya+i*r),on=[bed],mat=2,col=sk['step'],**kw)
                dug(f,u0-.02,u1+.02,-w/2,w/2,ya-.02,yb+high); stairs.LOG.append((g,(*f.at(u0,0),ya),(*f.at(u1,0),yb),w,c,t)); x,z=f.at((u0+u1)/2,0); WALK.append((x,(ya+yb)/2,z,(u1-u0)/2,w/2,yaw,dist,f'{g}.bed'))
        if k<len(legs)-1:                                 # the corner room
            g=f'{g0}.c{k}'; f2=Fr(b[0],b[1],yaw,(-T[1],T[0])); N=legs[k+1]; side=1 if f2.loc(*N[1])[1]>0 else -1; kw=dict(g=g,dist=dist); fl=f2.box('foundation',f'{g}.floor',(-H+.01,H-.01),(-H+.01,H-.01),(y-.7,y),on='rock',mat=2,col=PAVE,**kw); WALK.append((b[0],y,b[1],H,H,yaw,dist,fl))
            dug(f2,-H-.02,H+.02,-H-.02,H+.02,y-.02,y+high+.66); far_,near_=((-H+.01,-H+wall),(H-wall,H-.01))[::side]; f2.box('wall',f'{g}.w0',(H-wall,H-.01),(-H+.01,H-.01),(y,y+high+.3),on=[fl],col=brick,**kw); f2.box('wall',f'{g}.w1',(-H+.01,H-wall),far_,(y,y+high+.3),on=[fl],col=brick,**kw)
            f2.box('column',f'{g}.w2',(-H+.01,-H+wall),near_,(y,y+high+.3),on=[fl],col=brick,**kw); f2.box('slab',f'{g}.roof',(-H+.01,H-.01),(-H+.01,H-.01),(y+high+.3,y+high+.65),on=[f'{g}.w0',f'{g}.w1',f'{g}.w2'],col=brick,**kw); lamp(b[0],y+high-.2,b[1],(1.,.6,.28),2.6,dist,12.)
    DONE.append((id,'tunnel',round(up,1)))
def dug(f,u0,u1,d0,d1,y0,y1): Q=[f.at(u,d) for u in (u0,u1) for d in (d0,d1)]; VOID.append((min(q[0] for q in Q),max(q[0] for q in Q),y0,y1,min(q[1] for q in Q),max(q[1] for q in Q),.6,.35,.2))      # the room in the rock: along x or z only, as the tunnel runs
def lining(f,g,u0,u1,ya,yb,w,wall,high,on,brick,dist):
    kw=dict(g=g,dist=dist); H=w/2+wall; dug(f,u0-.02,u1+.02,-H,H,ya-.02,yb+high+.36)
    for v,d in ((0,(-H,-w/2)),(1,(w/2,H))): f.box('wall',f'{g}.w{v}',(u0,u1),d,(ya,yb+high),on=[on],col=brick,**kw)
    f.box('slab',f'{g}.roof',(u0,u1),(-H,H),(yb+high,yb+high+.35),on=[f'{g}.w0',f'{g}.w1'],col=brick,**kw); f.dress((u0,u1),(-w/2-.02,-w/2+.18),(yb+high-.5,yb+high-.2),0,(.13,.14,.14),dist=dist)
def quay(id,a,b,y,foot,w=3.2,bay=6.,dist=6,wet=1):
    """a dry way along the water, solid down to the rock at foot, from a to b (x,z). Water on one side only: there stand low bollards and a rail"""
    L=math.dist(a,b); T=((b[0]-a[0])/L,(b[1]-a[1])/L); yaw=math.degrees(math.atan2(-T[1],T[0])); f=Fr(a[0],a[1],yaw,(-T[1],T[0])); n=max(1,round(L/bay)); sk=SKIN['iron']
    for i in range(n):
        u0,u1=L*i/n+.01,L*(i+1)/n-.01; g=f'way.{id}.{i}'; fl=f.box('foundation',f'{g}.floor',(u0,u1),(-w/2,w/2),(foot,y),on='rock',mat=2,col=PAVE,g=g,dist=dist); x,z=f.at((u0+u1)/2,0); WALK.append((x,y,z,(u1-u0)/2,w/2,yaw,dist,fl))
        d=wet*(w/2-.12); wrail(f'{g}.e',f.at(u0+.05,d),f.at(u1-.05,d),y,fl,g,dist,sk); q=f.at(u0+.6,wet*(w/2-.5)); dress((q[0],y+.3,q[1]),(.34,.6,.34),yaw,0,(.12,.12,.12),dist=dist)
        if i%2==0: q=f.at((u0+u1)/2,-wet*(w/2-.3)); lamp(q[0],y+2.6,q[1],(1.,.6,.28),1.8,dist,10.)
    DONE.append((id,'quay',0.))
# ------------------------------------------------------------------ where a bridge fits
class Solid:
    """everything one can knock into, as upright boxes: pieces and painted things, without rails, people and thin sheets on the ground"""
    def __init__(q): q.sub=None; q.code={}; q.names=[]; q.R=np.zeros((0,7)); q.own=np.zeros(0,int); q.take(P,DR)
    def num(q,id):
        if id not in q.code: q.code[id]=len(q.names); q.names.append(id)
        return q.code[id]
    def take(q,pieces,painted=()):
        q.sub=None; R=[]; own=[]
        for p in pieces:
            i=q.num(p['id'])
            if p['id'].endswith('.rail') or p['kind'] in('cable',): continue
            e=p.get('ends3')
            if e or p.get('seg') and p.get('tilt'):
                e=e or p['seg'][:2]; (x0,y0,z0),(x1,y1,z1)=e[0],e[1]; l=math.hypot(x1-x0,z1-z0); n=max(1,int(math.dist(e[0],e[1])/1.)); th_=p['size'][1] if p.get('ends3') else p['seg'][2]; w_=p['size'][2] if p.get('ends3') else p['seg'][3]; yw=math.degrees(math.atan2(-(z1-z0),x1-x0))
                for k in range(n): f=(k+.5)/n; R.append((x0+(x1-x0)*f,y0+(y1-y0)*f-(th_/2 if p['kind']=='flight' else 0),z0+(z1-z0)*f,l/n/2+.05,(abs(y1-y0)/n+th_)/2,w_/2,yw)); own.append(i)
                continue
            c,z=p['c'],p['size']
            if p.get('arch'):                             # an opening: only what stands beside and over it
                hw=p['arch'][0]; op=p['arch'][1]+p['arch'][2]*.6; e_=math.radians(p['yaw'])
                for sg in (-1,1):
                    j=z[0]/2-hw
                    if j>.05: u=sg*(hw+j/2); R.append((c[0]+math.cos(e_)*u,c[1],c[2]-math.sin(e_)*u,j/2,z[1]/2,z[2]/2,p['yaw'])); own.append(i)
                if z[1]>op: R.append((c[0],c[1]+op/2,c[2],z[0]/2,(z[1]-op)/2,z[2]/2,p['yaw'])); own.append(i)
                continue
            R.append((*c,z[0]/2,z[1]/2,z[2]/2,p['yaw'])); own.append(i)
        for t,c,z,yw,*_ in painted:
            if t==0 and z[1]>.12 and (min(z[0],z[2])>=.3 or z[1]>1.4) and max(z)>SMALL: R.append((*c,z[0]/2,z[1]/2,z[2]/2,yw)); own.append(-1)
        if R: q.R=np.vstack([q.R,np.array(R,float)]); q.own=np.concatenate([q.own,np.array(own,int)])
        q.rad=np.hypot(q.R[:,3],q.R[:,5]); a=np.radians(q.R[:,6]); q.cs=np.cos(a); q.sn=np.sin(a)
    def focus(q,x,z,r,y0,y1):
        """look only at what lies round here from now on: near() goes through this short list until the next focus() or take()"""
        q.sub=None; q.sub=q.near(x,z,r,y0,y1)
    def near(q,x,z,r,y0,y1):
        k=q.sub; R,d=(q.R,q.rad) if k is None else (q.R[k],q.rad[k]); m=np.flatnonzero((np.abs(R[:,0]-x)<r+d)&(np.abs(R[:,2]-z)<r+d)&(R[:,1]+R[:,4]>y0)&(R[:,1]-R[:,4]<y1)); return m if k is None else k[m]
    def hit(q,pts,idx):
        """is any of the points inside one of these boxes?"""
        if not len(idx): return False
        R=q.R[idx]; d=pts[:,None,:]-R[None,:,:3]; u=d[:,:,0]*q.cs[idx]-d[:,:,2]*q.sn[idx]; v=d[:,:,0]*q.sn[idx]+d[:,:,2]*q.cs[idx]; return bool(((np.abs(u)<R[:,3])&(np.abs(v)<R[:,5])&(np.abs(d[:,:,1])<R[:,4])).any())
def rim_of(q,step=.6):
    """points along the edge of a street, with the way out: (x, z, nx, nz)"""
    L,_,D=q['size']; a=math.radians(q['yaw']); t=(math.cos(a),-math.sin(a)); n=(math.sin(a),math.cos(a)); c=q['c']; out=[]
    for ax,ay,l,h in ((t,n,L,D/2),(n,t,D,L/2)):
        k=max(1,int((l-.8)/step)); 
        for i in range(k+1):
            u=(i/k-.5)*max(0,l-1.6) if k else 0
            for s_ in (-1,1): out.append((c[0]+ax[0]*u+ay[0]*h*s_,c[2]+ax[1]*u+ay[1]*h*s_,ay[0]*s_,ay[1]*s_))
    return np.array(out)
def room(S,a,b,w,skip,n0,n1):
    """is there air for a bridge from a to b, w wide: 2.2 m over the deck, nothing in the deck, and a place to stand at both ends?"""
    L=math.hypot(b[0]-a[0],b[2]-a[2]); n=((b[0]-a[0])/L,(b[2]-a[2])/L); up=b[1]-a[1]; m=risers(abs(up)) if abs(up)>.02 else 1; run=(m-1)*min(.28,abs(up)/max(m,1)/math.tan(math.radians(30.2))) if m>1 else 0.; u0=(L-run)/2
    U=np.concatenate([np.arange(-1.3,L+1.31,.3)]); V=np.linspace(-w/2,w/2,5); T_=np.clip((U-u0)/run,0,1) if run else (U>L/2)*1.; Y=a[1]+up*T_+TH; pts=[]
    for h in (.35,.9,1.5,2.15): pts.append(np.stack([np.add.outer(a[0]+n[0]*U,-n[1]*V).ravel(),np.repeat(Y+h,5),np.add.outer(a[2]+n[1]*U,n[0]*V).ravel()],1))
    I=(U>.2)&(U<L-.2)
    for h in (-.15,-.3): pts.append(np.stack([np.add.outer(a[0]+n[0]*U[I],-n[1]*V).ravel(),np.repeat(Y[I]+h,5),np.add.outer(a[2]+n[1]*U[I],n[0]*V).ravel()],1))
    pts=np.concatenate(pts); idx=S.near((a[0]+b[0])/2,(a[2]+b[2])/2,L/2+2.5,min(a[1],b[1])-.6,max(a[1],b[1])+2.6); k=S.own[idx]; idx=idx[~np.isin(k,skip)]
    for v in (-.12,.02,.15,.35,.5,.65,.85,.98,1.12):       # no rock in the deck or beside it, also at its two edges
        for q in (-w/2-.1,0,w/2+.1):
            if float(ground(a[0]+n[0]*L*v-n[1]*q,a[2]+n[1]*L*v+n[0]*q))>a[1]+up*min(1,max(0,v))-.4+(1. if not 0<v<1 else 0): return False
    if S.hit(pts,idx): return False
    lo=S.near((a[0]+b[0])/2,(a[2]+b[2])/2,L/2,min(a[1],b[1])-2.7,min(a[1],b[1])-.45); lo=[i for i in lo if S.own[i]>=0 and S.own[i] not in skip and S.names[S.own[i]].endswith(('.street','.deck','.gallery','.walk')) and S.R[i,1]+S.R[i,4]<min(a[1],b[1])-.4]
    if lo: p2=np.stack([a[0]+n[0]*U[I],0*U[I],a[2]+n[1]*U[I]],1); R=S.R[lo]; d=p2[:,None,:]-R[None,:,:3]; u=d[:,:,0]*S.cs[lo]-d[:,:,2]*S.sn[lo]; v=d[:,:,0]*S.sn[lo]+d[:,:,2]*S.cs[lo]; return not ((np.abs(u)<R[:,3])&(np.abs(v)<R[:,5])).any()
    return True
def find(S,A,B_,far=14.,widths=None,arch=None,half=False):
    """the shortest place for a bridge between two streets: (a, b, width) or None. arch: B is a street behind an arcade, and the way goes through the middle of this arch. Solid takes an arch for lower than it is, so here only its jambs count. half: each plate lies on one half of its street, never across the middle, where a long street is cut in two and the halves work against each other: there a plate that is held tears"""
    qa,qb=P[IX[A]],P[IX[B_]]; ya,yb=(q['c'][1]+q['size'][1]/2 for q in (qa,qb)); up=yb-ya; E0,E1=rim_of(qa),rim_of(qb); d=E1[None,:,:2]-E0[:,None,:2]; L=np.hypot(d[:,:,0],d[:,:,1]); m=risers(abs(up)) if abs(up)>.02 else 1; need=max(.25,(m-1)*min(.28,abs(up)/m/math.tan(math.radians(30.2)))+.3 if m>1 else 0)
    c0=(d*E0[:,None,2:]).sum(2)/np.maximum(L,1e-6); c1=-(d*E1[None,:,2:]).sum(2)/np.maximum(L,1e-6); ok=(L>need)&(L<far)&(c0>.62)&(c1>.62)
    if arch: q=P[IX[arch]]; a_=math.radians(q['yaw']); w=min(widths or (1.3,)); widths=(w,); ok&=(c1>.94)&(np.abs((E1[:,0]-q['c'][0])*math.cos(a_)-(E1[:,1]-q['c'][2])*math.sin(a_))<q['arch'][0]*.7-w/2)
    I=np.argwhere(ok)
    if not len(I): return None
    M0,M1=(np.abs((E[:,1]-q_['c'][2])*E[:,2]-(E[:,0]-q_['c'][0])*E[:,3]) for E,q_ in ((E0,qa),(E1,qb)))
    cost=L[ok]*(1.6-.3*c0[ok]-.3*c1[ok]); o=np.argsort(cost); skip=[S.num(A),S.num(B_),*([S.num(arch)] if arch else [])]; tried=set(); u,v=qa['c'],qb['c']; S.focus((u[0]+v[0])/2,(u[2]+v[2])/2,math.hypot(u[0]-v[0],u[2]-v[2])/2+math.hypot(qa['size'][0],qa['size'][2])/2+math.hypot(qb['size'][0],qb['size'][2])/2+4,min(ya,yb)-3.5,max(ya,yb)+3.5)
    for w in widths or ((3.2,2.1,1.7,1.3) if abs(up)<.05 else (2.1,1.7,1.3)):      # a short level gap is closed as wide as a street, so that the street simply goes on
        n=0
        for i in o:
            u,v=I[i]
            if w>3 and L[u,v]>6 and not widths: continue
            if half and min(M0[u],M1[v])<w/2+.05: continue
            key=(round(E0[u,0]),round(E0[u,1]),round(E1[v,0]),round(E1[v,1]),w)
            if key in tried: continue
            tried.add(key); n+=1; a,b=(E0[u,0],ya,E0[u,1]),(E1[v,0],yb,E1[v,1])
            if room(S,a,b,w,skip,None,None): return a,b,w
            if n>160: break
    return None
def from_ground(S,B_,w=2.4,t=.29,most=3.):
    """steps on the bare ground up to the edge of a deck that lies a little above it, where the ground in front is level enough and nothing stands there"""
    q=P[IX[B_]]; yb=top_of(B_); best=None; S.focus(q['c'][0],q['c'][2],math.hypot(q['size'][0],q['size'][2])/2+6,yb-most-1,yb+3)
    for x,z,nx,nz in rim_of(q,.8):
        y0=float(ground(x+nx*.5,z+nz*.5)); up=yb-y0
        if not .12<up<most: continue
        m=risers(up); run=(m-1)*t; V=np.linspace(-w/2,w/2,5); D_=np.arange(.1,run+1.6,.3); G=np.array([[float(ground(x+nx*d-nz*v,z+nz*d+nx*v)) for v in V] for d in D_])
        if G.max()>y0+.2 or G.min()<y0-.35: continue
        H=[(x+nx*d-nz*v,max(y0,yb-(d/t)*up/m)+h,z+nz*d+nx*v) for d in np.arange(-1.2,run+1.6,.3) for v in V for h in (.35,1.,1.6,2.15)]
        if S.hit(np.array(H),np.array([i for i in S.near(x,z,run+3,y0+.2,yb+2.4) if S.own[i]!=S.num(B_)],int)): continue
        c=float(np.ptp(G))+.05*run
        if best is None or c<best[0]: best=(c,x,y0,z,nx,nz,up)
    if not best: return False
    _,x,y0,z,nx,nz,up=best; i=f'{zlib.crc32(B_.encode())%0xffffff:x}'; steps(i,(x,y0,z),(-nx,-nz),up,w); S.take([p for p in P[-4:] if p['g']==f'way.{i}']); return True
# ------------------------------------------------------------------ a stair of its own between two storeys
LW=1.7; SPINE=.3; ENDW=.3
def plan(up,w,lw=LW,even=False):
    """how a stair of its own climbs: flights, risers in each, tread, whole length"""
    n=max(2,math.ceil(up/3.1)); n+=n%2 if even else 0; h=up/n; m=risers(h); t=min(.28,h/m/math.tan(math.radians(30.2))); return n,m,t,2*lw+(m-1)*t
def climb(id,x,z,yaw,y0,y1,w=1.5,on='rock',skin='stone',dist=5,lit=True,pad=(.4,.4),even=False,full=False,thick=0.,heavy=0.):
    """a stair house without a roof: two rows of flights on both sides of a wall, a landing at every turn, a wall across each end that carries the landings. (x,z): the middle of the outer edge of its first end; u runs along the flights, d across. Its lowest landing is .l0, its highest .l<n>. pad: how far the foundation reaches out on both long sides. even: it has to end over the place where it begins. full: both end walls go up to the top. thick: walls thicker than usual, for a stair over 12 m high. heavy: how much deeper the foot is, as a weight against tipping"""
    SPINE_,ENDW_=thick or SPINE,thick or ENDW; N0=len(P); a=math.radians(yaw); f=Fr(x,z,yaw,(math.sin(a),math.cos(a))); n,m,t,L=plan(y1-y0,w,even=even); h=(y1-y0)/n; g=f'way.{id}'; kw=dict(g=g,dist=dist); sk=SKIN[skin]; D=w+SPINE_/2; wall=sk.get('fin',OLD); low=y0-.45
    if on=='rock': gmin=min(float(ground(*f.at(u,d))) for u in np.linspace(-.7,L+.7,8) for d in np.linspace(-D-.3,D+.3,5)); fb=min(low-1.,gmin-.5)-heavy; f.box('foundation',f'{g}.foot',(-ENDW_-.4,L+ENDW_+.4),(-D-pad[0],D+pad[1]),(fb,low),on='rock',**kw); foot=[f'{g}.foot']
    else: low=y0; foot=list(on)                               # on a roof or a wide street: the walls stand on it
    top_end=n%2                                           # the end where the highest landing lies
    for e in (0,1): u=(-ENDW_,0.) if e==0 else (L,L+ENDW_); f.box('wall',f'{g}.end{e}',u,(-D,D),(low,y1 if e==top_end else y1-.1 if full else y1-h),on=foot,col=wall,**kw)
    f.box('wall',f'{g}.spine',(LW,L-LW),(-SPINE_/2,SPINE_/2),(low,y1-.02),on=foot,col=wall,**kw)
    for k in range(n+1):
        e=k%2; u=(0.,LW) if e==0 else (L-LW,L); y=y0+h*k
        if k or on=='rock': f.box('slab',f'{g}.l{k}',u,(-D,D),(y-.3,y),on=foot if not k else [f'{g}.end{e}',f'{g}.spine'],mat=2,col=PAVE,walk=False,**kw); WALK.append((f.at((u[0]+u[1])/2,0)[0],y,f.at((u[0]+u[1])/2,0)[1],(u[1]-u[0])/2,D,yaw,dist,f'{g}.l{k}'))
    for k in range(n):
        s_=1 if k%2==0 else -1; d=s_*(w/2+SPINE_/2); a_,b_=((LW,d),(L-LW,d)) if s_>0 else ((L-LW,d),(LW,d)); flight(f,f'{g}.f{k}',a_,b_,y0+h*k,y0+h*(k+1),w,m,g,dist,[f'{g}.l{k}' if k or on=='rock' else foot[0],f'{g}.l{k+1}'],sk,rails=(1,))
    for k in range(n):                                    # a flight hangs between its two landings and not on the wall beside it, or it would brace the walls and break
        q=P[IX[f'{g}.f{k}']]; q['clear']=[*(q.get('clear') or []),f'{g}.spine',f'{g}.end0',f'{g}.end1']
    for k in range(n+1):                                  # rails: both sides of every landing, and round the highest one
        if k==0 and on!='rock': continue
        e=k%2; u=(0.,LW) if e==0 else (L-LW,L); y=y0+h*k; own=[f'{g}.l{k}']
        for v in (-1,1):
            if k==0 and max(y-float(ground(*f.at(q,v*(D+.5)))) for q in np.linspace(*u,4))<.5: continue      # at the foot one walks on and off on every side where the ground is level with the landing
            dd=(D-.12,D-.02) if v>0 else (-D+.02,-D+.12); rail(f,f'{g}.r{k}{"l" if v<0 else "r"}',(u[0]+.03,u[1]-.03),dd,y,g,dist,own,sk)
        if k==n: q=u[1]-.12 if e else u[0]+.02; rail(f,f'{g}.r{k}e',(q,q+.1),(-D+.15,D-.15),y,g,dist,own,sk); q=u[0]+.02 if e else u[1]-.12; gone=1 if (n-1)%2==0 else -1; rail(f,f'{g}.r{k}w',(q,q+.1),(-D+.15,0.) if gone>0 else (0.,D-.15),y,g,dist,own,sk)
        if k==0: gone=1; q=u[1]-.12; rail(f,f'{g}.r{k}w',(q,q+.1),(-D+.15,0.),y,g,dist,own,sk)
        if lit: p=f.at(u[0]+.2 if e==0 else u[1]-.2,0); lamp(p[0],y+2.4,p[1],(1.,.62,.3),1.8,dist,9.)
    loose_rails(N0); clear(f,(-ENDW_-.3,L+ENDW_+.3),(-D-.2,D+.2),(y0,y1+2.2)); return n,L
def floor_at(S,x,z,y):
    """what one stands on at (x,z) at height y: 'rock', the name of a piece, or None"""
    if abs(float(ground(x,z))-y)<.35: return 'rock'
    for i in S.near(x,z,.1,y-.15,y+.15):
        if S.own[i]<0 or abs(S.R[i,1]+S.R[i,4]-y)>.12: continue
        u=(x-S.R[i,0])*S.cs[i]-(z-S.R[i,2])*S.sn[i]; v=(x-S.R[i,0])*S.sn[i]+(z-S.R[i,2])*S.cs[i]
        if abs(u)<S.R[i,3] and abs(v)<S.R[i,5]: return S.names[S.own[i]]
def fits(S,f,y0,y1,w):
    """is there air for climb() here, one kind of ground under all of it, and room to step on to its lowest landing? What it stands on: 'rock', a list of names, or None"""
    n,m,t,L=plan(y1-y0,w); D=w+SPINE/2; U=np.arange(-ENDW-.2,L+ENDW+.21,.6); V=np.linspace(-D-.15,D+.15,8); X=np.array([f.at(u,v) for u in U for v in V]); H=np.arange(y0+.35,y1+2.2,.45); pts=np.array([(x,y,z) for x,z in X for y in H]); c=f.at(L/2,0)
    if S.hit(pts,S.near(c[0],c[1],L/2+D,H[0]-.3,H[-1]+.3)): return None
    if max(float(ground(x,z)) for x,z in X[::3])>y0+.35: return None
    on={floor_at(S,*f.at(u,v),y0) for u in (-ENDW,L/3,2*L/3,L+ENDW) for v in (-D,0.,D)}
    if None in on or 'rock' in on and len(on)>1: return None
    for v in (-1,1):                                      # one long side of the lowest landing has to be open: floor to stand on, and air
        q=[f.at(u,v*(D+d)) for u in (.3,LW/2,LW-.3) for d in (.4,1.,1.6)]
        if all(floor_at(S,x,z,y0) for x,z in q[3:6]+q[1:2]) and not S.hit(np.array([(x,y0+h,z) for x,z in q for h in (.4,1.,1.7)]),S.near(q[4][0],q[4][1],2.,y0+.3,y0+2.)): return 'rock' if on=={'rock'} else sorted(on)
    return None
def studio():
    """from the deck of the Goodnight Bridge up to the studio over it: a light stair of steel, two flights in one line beside the studio's end, over the arch's own cross frame. Its two pairs of posts stand where the deck lies on that frame, and its head lies on the studio's floor"""
    if not all(i in IX for i in ('arch.deck6','u.studio.floor0')) or os.environ.get('STUDIO')!='1': return      # off: walked, but not yet in the storm with the arch as it is braced now
    N0=len(P); D_,F_=P[IX['arch.deck6']],P[IX['u.studio.floor0']]; y0=D_['c'][1]+D_['size'][1]/2; y1=F_['c'][1]+F_['size'][1]/2; h=(y1+.2-y0)/2; m=risers(h); run=(m-1)*.28; w=1.5; g='way.studio'; kw=dict(g=g,dist=5); st=dict(strong='steel',mat=3,col=(.13,.13,.13)); f=Fr(-35.3,-68.4,-90.,(-1.,0.)); sk=SKIN['iron']; e=F_['c'][0]-F_['size'][0]/2+.6
    u1=run+1.5; u2=u1+run; east=-(e+35.3)
    f.box('slab',f'{g}.l1',(run,u1),(-w/2,w/2),(y0+h-.2,y0+h),on=[f'{g}.p10',f'{g}.p11'],rho=8.,**st,**kw); f.box('slab',f'{g}.l2',(u2,u2+1.5),(east,w/2),(y1-.2,y1),on=[f'{g}.p20',f'{g}.p21'],rho=8.,**st,**kw)
    P[IX[f'{g}.l2']]['c']=(P[IX[f'{g}.l2']]['c'][0],y1+.1,P[IX[f'{g}.l2']]['c'][2])        # its plate lies on the studio's floor
    for k,(u,y) in enumerate(((run+.75,y0+h-.2),(u2+.75,y1)),1):
        for q,d in enumerate((-.6,.6)): f.box('column',f'{g}.p{k}{q}',(u-.12,u+.12),(d-.12,d+.12),(y0,y),on=['arch.deck6'],fix=['arch.deck6'],**st,**kw)
        for q,d in enumerate((-.6,.6)): f.dress((u-.3,u+.3),(d-.22,d+.22),(y0,y0+.04),3,(.2,.2,.19),dist=5)
    flight(f,f'{g}.f0',(0.,0.),(run,0.),y0,y0+h,w,m,g,5,['arch.deck6',f'{g}.l1'],sk,rails=(-1,1),waist=.24,strong='steel',rho=7.); flight(f,f'{g}.f1',(u1,0.),(u2,0.),y0+h,y1+.2,w,m,g,5,[f'{g}.l1',f'{g}.l2'],sk,rails=(-1,1),waist=.24,strong='steel',rho=7.)
    P[IX[f'{g}.f0']]['pin']=['arch.deck6']; P[IX[f'{g}.l2']]['on'].append('u.studio.floor0'); P[IX[f'{g}.l2']]['pin']=['u.studio.floor0']
    for v in (-1,1): dd=(w/2-.12,w/2-.02) if v>0 else (-w/2+.02,-w/2+.12); rail(f,f'{g}.r1{"l" if v<0 else "r"}',(run+.03,u1-.03),dd,y0+h,g,5,[f'{g}.l1'],sk)
    y=y1+.2; rail(f,f'{g}.r2r',(u2+.03,u2+1.47),(w/2-.12,w/2-.02),y,g,5,[f'{g}.l2'],sk); rail(f,f'{g}.r2e',(u2+1.38,u2+1.48),(east+.65,w/2-.15),y,g,5,[f'{g}.l2'],sk); rail(f,f'{g}.r2w',(u2+.02,u2+.12),(east+.65,-w/2-.05),y,g,5,[f'{g}.l2'],sk) if -w/2-.05-east-.65>.4 else None
    for a,b,y_,i in ((run,u1,y0+h,'l1'),(u2,u2+1.5,y,'l2')): x,z=f.at((a+b)/2,0. if i=='l1' else (east+w/2)/2); WALK.append((x,y_,z,(b-a)/2,w/2 if i=='l1' else (w/2-east)/2,f.yaw,5,f'{g}.{i}'))
    loose_rails(N0); clear(f,(-.8,u2+1.7),(-w/2-.1,w/2+.1),(y0,y+2.2)); clear(f,(u2,u2+1.5),(east-.8,-w/2),(y1,y+2.2))
    for u,v in ((run+.75,y0+h),(u2+.75,y)): x,z=f.at(u,w/2-.1); lamp(x,v+2.3,z,(1.,.62,.3),1.6,5,8.)
def porters():
    """the station's porters' stair: from the back door of its hall straight up to the back door of the platform, along the east side of the house. It is 28 m high and stands by itself, on its own foot beside the house's: tied to the house it would hang on it, for the house is stiffer"""
    a,b='station.hall.e','station.upper.e'
    if a not in IX or b not in IX: return False
    q=P[IX[a]]; y0,y1=(P[IX[i]]['c'][1]-P[IX[i]]['size'][1]/2 for i in (a,b)); r_=math.radians(q['yaw']); x=q['c'][0]+abs(q['size'][0]/2*math.cos(r_))+abs(q['size'][2]/2*math.sin(r_)); o=.44; D=1.5+.25; z=q['c'][2]; n,L=climb('porters',x+o+D,z-LW/2,-90,y0,y1,1.5,'rock','stone',3,pad=(3.2,-.02),even=True,full=True,thick=.5,heavy=2.)
    f=Fr(x+o/2+.02,z,-90.,(-1.,0.)); f.box('slab','way.porters.sill',(-LW/2,LW/2),(-o/2+.02,o/2-.02),(y1-.2,y1),on=[f'way.porters.l{n}'],clear=['station.platform','station.upper.e'],mat=2,col=PAVE,g='way.porters',dist=3); WALK.append((x+o/2,y1,z,LW/2,o/2,-90.,3,'way.porters.sill')); f.dress((-LW/2,LW/2),(o/2-.12,o/2+.04),(y1,y1+.01),3,(.2,.2,.19),dist=3)      # the landing reaches to 4 cm from the platform, and a sheet of steel covers the joint
    [gate(x+o/2,z,(1.,0.),LW,y) for y in (y0,y1)]; DONE.append(('porters','stair',round(y1-y0,1))); return True
def rect_gap(q,p): a=math.radians(q['yaw']); x,z=p[0]-q['c'][0],p[1]-q['c'][2]; u,v=abs(x*math.cos(a)-z*math.sin(a))-q['size'][0]/2,abs(x*math.sin(a)+z*math.cos(a))-q['size'][2]/2; return math.hypot(max(u,0),max(v,0)),max(u,v)
def undo(k): n,d,l,w,o,a,b,c=k; [IX.pop(q['id'],None) for q in P[n:]]; del P[n:]; del WALK[w:]; del LAMP[l:]; del DR[d:]; del stairs.LOG[o:]; del GATES[a:]; del ROOMS_[b:]; del DONE[c:]
def mark(): return len(P),len(DR),len(LAMP),len(WALK),len(stairs.LOG),len(GATES),len(ROOMS_),len(DONE)
def link(S,A,B_,far=9.):
    """a footbridge between two named streets where there is room: its pieces are added to S. False: no room"""
    r=find(S,A,B_,far)
    if r is None: return False
    i=zlib.crc32(f'{A}|{B_}'.encode()); g=f'{i%0xffffff:x}'; bridge(g,r[0],r[1],r[2],sort=sort_of(A,B_,math.dist(r[0],r[1]),i,r[2]),on=(A,B_)); S.take([p for p in P[-60:] if p['g']==f'way.{g}']); return True
def stair(S,y0,B_,w=1.5,skin='stone',near=None):
    """a stair of its own from what one walks on at height y0 up to the street B, wherever it finds a place beside B, with a footbridge from its head. near: (x,z), the end of B to prefer"""
    qb=P[IX[B_]]; yb=top_of(B_); n,m,t,L=plan(yb-y0,w); tall=dict(thick=.5,full=True,pad=(1.2,1.2)) if yb-y0>12 else {}; D=w+(.25 if tall else SPINE/2); id=f'{zlib.crc32(f"{y0:.1f}|{B_}".encode())%0xffffff:x}'; C=[]
    for ex,ez,nx,nz in rim_of(qb,1.):
        for turn in range(4):                             # u points along the edge, away from it, towards it
            for off in (.4,1.4,3.,5.,8.):
                yaw=math.degrees(math.atan2(-nz,nx))+90*turn; a=math.radians(yaw); T=(math.cos(a),-math.sin(a)); ut=L-LW/2 if n%2 else LW/2; along=turn%2==1
                if not along and (turn==0)!=(n%2==0): continue                             # end on: the highest landing has to be the end that lies next to the street
                r_=off+(D if along else LW/2+ENDW); cx,cz=ex+nx*r_,ez+nz*r_; C.append((off+(.12*math.hypot(cx-near[0],cz-near[1]) if near else 0)+(.3 if not along else 0),cx-T[0]*ut,cz-T[1]*ut,yaw))
    C.sort(); seen=set(); ff=lambda:S.focus(qb['c'][0],qb['c'][2],math.hypot(qb['size'][0],qb['size'][2])/2+L+14,y0-2,yb+3); ff(); WHY.clear()
    for c,x0,z0,yaw in C:
        key=(round(x0*2),round(z0*2),round(yaw)%360)
        if key in seen: continue
        seen.add(key); a=math.radians(yaw); f=Fr(x0,z0,yaw,(math.sin(a),math.cos(a))); ya=y0; on=fits(S,f,y0,yb,w+(.1 if tall else 0))
        if on is None: WHY['no room']+=1; continue
        was=mark(); R0,o0,n0=S.R,S.own,(S.rad,S.cs,S.sn); climb(id,x0,z0,yaw,y0,yb,w,on,skin,**tall); g=f'way.{id}'; S.take([p for p in P if p['g']==g])
        if link(S,f'{g}.l{n}',B_,10.): DONE.append((id,'stair',round(yb-y0,1))); return True
        WHY['no way from its head']+=1; undo(was); S.R,S.own=R0,o0; S.rad,S.cs,S.sn=n0; ff()
    return False
WHY=collections.Counter()
TUNNEL=True                                               # the First Station's tunnel and the quay
try: from linkpairs import TUNNEL
except ImportError: pass
STAIRS_=[]                                                # (height one starts from, higher street, a point to look near): a stair of its own between storeys
try: from linkpairs import STAIRS as STAIRS_
except ImportError: pass
PAIRS=[]                                                  # streets to be joined, by name: found on foot by the walker, laid here where there is room
try: from linkpairs import WIDTH,LOOSE
except ImportError: WIDTH,LOOSE={},()
try: from linkpairs import ARCH                            # pairs whose way goes through an arch, and that arch
except ImportError: ARCH={}
try: from linkpairs import HALF                            # pairs whose plates keep off the middle of their streets
except ImportError: HALF=()
try: from linkpairs import HOLD                            # pairs that are bolted to one street only
except ImportError: HOLD={}
try: from linkpairs import FREE                            # pairs whose rails hold on to the bridge alone. The older ones were tested with rails that touch
except ImportError: FREE=()
try: from linkpairs import PAIRS
except ImportError: pass
OPEN={'d.legs.way':'rise.Egorge0.0.0.st_l4f'}              # a deck of another builder that comes up to a landing of ours, and the rails that stand in its way. They stay when the deck is not in the build
def opening(deck,rails):
    """the rails of a landing give way to a deck that ends there: those in the way go, one that is half in it is cut short"""
    if deck not in IX: return False
    q=P[IX[deck]]; R=[p for p in P if p['id'].startswith(rails) and p['id'].endswith('.rail')] if isinstance(rails,str) else rails
    if not R: return False
    (x0,y0,z0),(x1,y1,z1)=R[0]['ends3']; l=math.hypot(x1-x0,z1-z0); t=((x1-x0)/l,(z1-z0)/l); n=(-t[1],t[0]); a=math.radians(q['yaw']); ax=((math.cos(a),-math.sin(a)),(math.sin(a),math.cos(a))); half=max(q['size'][2*k]/2*abs(ax[k][0]*t[0]+ax[k][1]*t[1]) for k in (0,1)); m=(q['c'][0]-x0)*t[0]+(q['c'][2]-z0)*t[1]; lo,hi=m-half,m+half; gone=set()
    for p in R:
        A,B_=p['ends3']; u=sorted((e[0]-x0)*t[0]+(e[2]-z0)*t[1] for e in (A,B_)); left=[(v0,v1) for v0,v1 in ((u[0],min(u[1],lo-.08)),(max(u[0],hi+.08),u[1])) if v1-v0>.25]
        if u[1]<=lo or u[0]>=hi: continue
        if not left: gone.add(p['id']); continue
        v0,v1=max(left,key=lambda v:v[1]-v[0]); at=lambda v:(x0+t[0]*v,A[1],z0+t[1]*v); p['ends3']=(at(v0),at(v1)); c=at((v0+v1)/2); p['c']=(c[0],p['c'][1],c[2]); p['size']=(v1-v0,*p['size'][1:])
    f=Fr(x0+t[0]*m,z0+t[1]*m,math.degrees(math.atan2(-t[1],t[0])),n); f.t=t; GATES.append((f,half,.4,y0-RAIL)); stairs.drop(lambda i:i in gone); return True
def cliffways():
    """the under city's paths along the cliff (d.<name>.way<j>.<q>.walk) end at a street or landing of the wall stairs or at a landing in the hall: every rail that stands across such an end, at its height and at most 35 cm from it, gives way"""
    W=[q for q in P if re.match(r'd\.[^.]+\.way\d+\.\d+\.walk$',q['id'])]; R=[p for p in P if W and re.match(r'(rise|land)\.',p['id']) and p['id'].endswith('.rail') and p.get('ends3')]; n=0
    for q in W:
        a=math.radians(q['yaw']); k=int(q['size'][2]>q['size'][0]); ax=((math.cos(a),-math.sin(a)),(math.sin(a),math.cos(a))); l,w=ax[k],ax[1-k]; L,B_=q['size'][2*k]/2,q['size'][2-2*k]/2; top=q['c'][1]+q['size'][1]/2; S={}
        for p in R:
            e=[((v[0]-q['c'][0])*l[0]+(v[2]-q['c'][2])*l[1],(v[0]-q['c'][0])*w[0]+(v[2]-q['c'][2])*w[1]) for v in p['ends3']]; h=math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1]); m=(e[0][0]+e[1][0])/2
            if p['id'] in IX and abs(p['c'][1]-p['size'][1]/2-top)<.25 and h>0 and abs(e[1][1]-e[0][1])>.7*h and abs(abs(m)-L)<.35 and min(e[0][1],e[1][1])<B_ and max(e[0][1],e[1][1])>-B_: S.setdefault(m>0,[]).append(p)
        for v in S.values(): n+=opening(q['id'],v)
    return n
FALL=('drum E-54','drum E-100','drum E-147')               # mission 4: he comes down on these three bridges one after the other, crosses the deck and jumps off its other side
def landings():
    """4 m of the painted rail open on both sides, in the middle of each of these decks. The halls on them give way in kit.py"""
    for n_ in FALL:
        if n_ not in IX: continue
        q=P[IX[n_]]; a=math.radians(q['yaw']); x,y,z=q['c']; w=q['size'][2]/2
        for s_ in (-1,1): gate(x+s_*w*math.sin(a),z+s_*w*math.cos(a),(s_*math.sin(a),s_*math.cos(a)),4.,y+q['size'][1]/2)
        clear(Fr(x,z,q['yaw'],(math.sin(a),math.cos(a))),(-2.6,2.6),(-w,w),(y+q['size'][1]/2,y+q['size'][1]/2+2.6))      # nobody stands where he lands
NOROOM=[]
MAIN=[]                                                   # main streets that end a few metres apart: joined 4 m wide
try: from linkpairs import MAIN
except ImportError: pass
GROUND=[]                                                 # decks a little above the bare ground: steps up to them, one flight for each name (a list of names: the first where there is room)
try: from linkpairs import GROUND
except ImportError: pass
QUAY=-237.3                                               # the dry way along the river under the Black Streets
def build():
    if os.environ.get('LINKS')=='dump': import pickle; pickle.dump((P,DR,IX,WALK),open('linkdump.pkl','wb')); return print('ways between streets of different builders: none, saved for the search')
    OWN[0]=len(DR)
    if TUNNEL and 'd.nave.walk13' in IX:                              # from the First Station's walkway, the lowest street of all, through the rock to the floor of the Black Streets
        q=P[IX['d.nave.walk13']]; z0=q['c'][2]+q['size'][2]/2; x0=q['c'][0]-.4; tunnel('station',[(x0,z0+.02),(x0,-34.),(-73.5,-34.),(-73.5,11.3)],top_of('d.nave.walk13'),QUAY)
        k='d.black.0.-1.0.lane'                           # the under city's own quay begins here; until it is dry, ours has nowhere to go
        if k in IX and abs(top_of(k)-QUAY)<.2:
            b=P[IX[k]]; a=(-73.5,11.33); r_=math.radians(b['yaw']); e=(b['c'][0]-.6*abs(math.sin(r_)),b['c'][2]+.6*abs(math.cos(r_))); L=math.dist(a,e); T=((e[0]-a[0])/L,(e[1]-a[1])/L); l=L      # 0.6 m nearer the river than the lane, which is only 2 m wide: the arch's foot stands behind it
            while l>1 and min(rect_gap(b,(a[0]+T[0]*l+s_*T[1]*1.6,a[1]+T[1]*l-s_*T[0]*1.6))[0] for s_ in (-1,-.5,0,.5,1))<.04: l-=.05
            f_=Fr(-73.5,11.3,-90,(-1,0)); dug(f_,-.02,1.4,-2.,2.,QUAY-.02,QUAY+3.56)      # the cliff leans over the first metre of the quay
            quay('quay',a,(a[0]+T[0]*l,a[1]+T[1]*l),QUAY,-240.2)
        else: print('   the dry quay of the Black Streets is not in this build')
    todo=[(a,b) for a,b in PAIRS if a in IX and b in IX]; MISSING.extend((a,b) for a,b in PAIRS if not (a in IX and b in IX))
    if todo or STAIRS_ or GROUND or MAIN:
        S=Solid(); n=0
        for a,b in MAIN:
            if a not in IX or b not in IX: MISSING.append((a,b)); continue
            r=find(S,a,b,16.,(4.,))
            if r is None: NOROOM.append((a,b)); continue
            g=f'{zlib.crc32(f"{a}|{b}".encode())%0xffffff:x}'; bridge(g,*r,sort='paved',lap=(.7,.7),on=(a,b)); S.take([p for p in P[-60:] if p['g']==f'way.{g}'])
        for names in GROUND:
            l=[b for b in names if b in IX]
            if not l: MISSING.append(names)
            elif not (any(from_ground(S,b,4.) for b in l) or any(from_ground(S,b) for b in l)): NOROOM.append(names)
        for y0,b,at in STAIRS_:
            if b not in IX: MISSING.append((y0,b))
            elif not (stair(S,y0,b,1.5,near=at) or stair(S,y0,b,1.2,near=at)): NOROOM.append((y0,b))
        for a,b in todo:
            r=find(S,a,b,widths=WIDTH.get((a,b)),arch=ARCH.get((a,b)),half=(a,b) in HALF)
            if r is None: NOROOM.append((a,b)); continue
            n+=1; i=zlib.crc32(f'{a}|{b}'.encode()); bridge(f'{i%0xffffff:x}',r[0],r[1],r[2],sort=sort_of(a,b,math.dist(r[0],r[1]),i,r[2]),on=(a,b),hold=HOLD.get((a,b)),free=(a,b) in FREE); S.take([p for p in P[-60:] if p['g']==f'way.{i%0xffffff:x}'])
            if (a,b) in LOOSE: P[IX[f'way.{i%0xffffff:x}.f']].pop('pin',None)
    studio(); porters(); landings()
    for a,r_ in OPEN.items(): opening(a,r_)
    cliffways()
    open_all(); print('ways between streets of different builders:',len(DONE),'laid;',len(NOROOM),'without room;',len(MISSING),'not in this build')
