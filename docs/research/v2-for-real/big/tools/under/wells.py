"""wells.py: stairs from storey to storey inside the under city's houses and streets. under.py calls build(globals()) at its very end, when every house stands.
It reads the pieces that are there and draws on to them. No list of positions: a house that moves takes its stair along.
MEASURES: steps up to 17.9 cm, 25.5 cm deep or more, 1.2 m clear between the rails, at least 2.1 m of air, a landing at every storey, rails on open sides.
BLACK STREETS. Every stair hangs outside, in front of the lanes, so it takes no floor and no home. u runs along the row, one foot of the lid's arches (d.lid.foot*) every 8 m; d runs from the face of those feet out over the river: the lane is d 0 to 2.
What carries: a storey's landing is cast to the edge of the lane. A half landing is cast to the foot and stands on two steel posts on the lane below, or on the outer legs of a tower. A flight lies on both its landings: bolted to a ledge at the top, loose at the foot.
  zig    out along two feet and back along two, storey over storey, on four feet
  climb  one long line up the street, two feet a storey; you walk on along the lane to find the next
  tower  there and back between two feet, on four legs of its own down to the rock"""
import math, os, random
from kit import *
import kit
from stairs import Fr, SKIN, flight, rail
FACE=2.; W=1.4; EDGE=1.9; STEP=.176                               # depth of a lane, width of a flight with its rails, how far a landing reaches from the middle of a foot at most
GAPL=.24; DC=FACE+GAPL+W/2; D1=FACE+GAPL+W; DC2=D1+.05+W/2; D2=D1+.1+W          # the middle and the outer edge of the first line of flights, and of the second
LOOK=dict(iron=dict(SKIN['iron'],mat=3),plain=SKIN['plain'],red=dict(SKIN['red'],mat=3),stone=SKIN['stone'],tile=SKIN['tile'],cage=dict(step=(.21,.24,.23),wall=(.2,.2,.2),hand=(.13,.24,.20),rail='bars',mat=3))
STEEL=('iron','red','cage')
PLAN=[(-1,1,7,'zig','iron',4),(-1,8,10,'tower','stone',8),(-1,11,14,'tower','tile',12),(-1,15,25,'climb','red',15),(1,5,14,'zig','plain',11),(1,15,20,'tower','cage',18),(1,21,25,'tower','cage',22)]      # side, first and last foot it may use, shape, look, the foot it would like to begin at
LIT=os.environ.get('WELLS_LIT')=='1'                                                          # the Black Streets start dark: he carries the only light (UNDER-CITY 11). True lights every landing, for the ending
IRONB=(.16,.13,.11)
LOADS={}                                                          # kN on the edge of each lane and on each foot, for the owner of the lanes
def told(i,dead,live): a=LOADS.setdefault(i,[0.,0.]); a[0]+=dead; a[1]+=live
class Foot:
    """one foot of an arch with the lanes that hang on it: u along the lane, d from the face of the foot out over the river"""
    def __init__(q,n,e):
        A=P[IX[f'd.lid.foot{n}.{e}']]; l=P[IX[f'd.black.{n}.{e}.1.lane']]; o=(l['c'][0]-A['c'][0],l['c'][2]-A['c'][2]); m=math.hypot(*o); o=(o[0]/m,o[1]/m); t=(-o[1],o[0]); nb=IX.get(f'd.lid.foot{n+1}.{e}',IX.get(f'd.lid.foot{n-1}.{e}')); w=P[nb]['c']; k=1 if f'd.lid.foot{n+1}.{e}' in IX else -1
        if ((w[0]-A['c'][0])*t[0]+(w[2]-A['c'][2])*t[1])*k<0: t=(-t[0],-t[1])
        q.n,q.e,q.id=n,e,A['id']; q.f=Fr(A['c'][0]+o[0]*A['size'][0]/2,A['c'][2]+o[1]*A['size'][0]/2,math.degrees(math.atan2(-t[1],t[0])),o); q.kw=dict(g=A['g'],dist=26); q.land={}; q.mids={}; q.y=[(lambda c:c['c'][1]+c['size'][1]/2)(P[IX[f'd.black.{n}.{e}.{j}.lane']]) for j in range(7)]
    def lane(q,j): return f'd.black.{q.n}.{q.e}.{j}.lane'
FEET={}; WORLD=Fr(0.,0.,0.,(0.,1.))
def foot(n,e):
    if (n,e) not in FEET: FEET[n,e]=Foot(n,e) if f'd.lid.foot{n}.{e}' in IX and f'd.black.{n}.{e}.1.lane' in IX else None
    return FEET[n,e]
def half(A,B,s,h,edge=EDGE,d=DC):
    """half a storey from A to B: risers, how far the landing at A and the half landing at B reach towards each other. None where the two feet stand too near each other"""
    n=max(2,math.ceil(h/2/STEP-1e-6)); far=math.dist(A.f.at(0,d),B.f.at(0,d)); run=min(.30*(n-1),far-1.75)
    if run<.255*(n-1): return None
    e=min(edge,far-.95-run); return n,e,far-e-run
def place(q,j,u0,u1,d1,ends):
    """a landing at a lane, drawn once however many flights meet there"""
    v=q.land.setdefault(j,dict(u=[u0,u1],d=d1,open=set())); v['u']=[min(v['u'][0],u0),max(v['u'][1],u1)]; v['open']|=ends
def fly(r,id,a,b,y0,y1,n,on,look):
    """one flight between two feet that move apart in the wind, held as real ones are: both ends lie on flat bearings. The upper end lies on a ledge under the edge of its landing and is bolted there in two places; the lower end, a shoe of 0.35 m, lies loose on its landing between two lips and may slide along"""
    sk=LOOK[look]; st=look in STEEL; own=lambda i:i if not i.startswith('d.black.') else (lambda w:f'd.well.{"w" if w[3]=="-1" else "e"}{w[2]}.{w[4]}.land')(i.split('.')); lo_,hi_=(own(i if isinstance(i,str) else i['id']) for i in on); k=dict(strong='steel',rho=14.) if st else {}; wa=.2 if st else .24
    L=math.dist(a,b); e=((b[0]-a[0])/L,(b[1]-a[1])/L); h=(y1-y0)/n; t=L/(n-1); c=(t-.35)/2; yw=math.degrees(math.atan2(-e[1],e[0])); ys=y1-h-wa*math.hypot(1,h/t)-.37*h/t-.03; at=lambda u,v,y:(b[0]+e[0]*u-e[1]*v,y,b[1]+e[1]*u+e[0]*v); sill,hang=id+'.sill',id+'.hang'; q=dict(mat=2,col=sk['step'],dist=26)
    flight(WORLD,id,a,b,y0,y1,W,n,id,26,on,sk,rails=(-1,1),waist=wa,clear=[lo_,hi_,sill,hang],**k)
    add('wall',sill,at(-.035,0,ys-.13),(.67,.26,W),yw,on=[on[1]],g=r.kw['g'],clear=[lo_],**q); add('wall',hang,at(.15,0,(ys+y1-.3)/2),(.3,y1-.3-ys,W),yw,on=[on[1]],g=r.kw['g'],clear=[lo_],**q)
    for i_,v in enumerate((-1,1)):
        add('wall',f'{id}.head{i_}',at(-.21,v*(W/2-.16),(ys+y1-h-wa*.6)/2),(.3,y1-h-wa*.6-ys,.3),yw,on=[sill],pin=[sill],clear=[lo_,hi_,hang],mat=3,col=sk['hand'],g=id,dist=26,strong='steel'); dress((*(lambda p:p)(at(-.21,v*(W/2-.16),ys-.27)),),(.2,.03,.2),yw,3,IRONB,dist=20)
        dress((a[0]+e[0]*c-e[1]*v*(W/2+.03),y0+.05,a[1]+e[1]*c+e[0]*v*(W/2+.03)),(t+.4,.1,.04),yw,3,IRONB,dist=20)      # the lips
    add('slab',id+'.shoe',(a[0]+e[0]*c,y0+h/2,a[1]+e[1]*c),(t+.35,h,W),yw,on=[on[0]],mat=sk.get('mat',0),col=sk['step'],g=id,dist=26,**({'strong':'steel','rho':14.} if st else {})); return L*W*(3.4 if st else 9.),L*W*5.
O=lambda a,b:(min(a,b),max(a,b))
def post(B,j,i,y0,y1,sk,half=0,on=None):
    u=(-.82,.82)[i]; return B.f.box('column',f'd.well.{"w" if B.e<0 else "e"}{B.n}.{j}.post{half}{i}',(u-.11,u+.11),(FACE-.28,FACE-.06),(y0,y1),on=on or [B.lane(j)],mat=3,col=sk['hand'],strong='steel',**B.kw)
def postlines():
    """under every half landing two steel posts, storey under storey down to the quay, so that no lane has to carry a stair on its edge"""
    n=0
    for B in FEET.values():
        if not B or not B.mids: continue
        for j in range(max(B.mids)):
            y0,y1=B.y[j],B.y[j+1]-.6; m=B.mids.get(j); sk=B.mids[max(B.mids)][2]
            for i in (0,1): post(B,j,i,m[1] if m else y0,y1,m[2] if m else sk,1,[m[0]+'.half'] if m else None); n+=1
    return n
def storey(tag,j,Q,s,look):
    """one storey in one line: from lane j at the first foot, past the next at half height, to lane j+1 at the third"""
    A,B,C=Q; y0,y1=A.y[j],A.y[j+1]; ym=(y0+y1)/2; n,e,m=half(A,B,s,y1-y0); _,e2,m2=half(C,B,-s,y1-y0); id=f'd.well.{tag}.{j}'; sk=LOOK[look]; k=(B.kw['g'],26)
    place(A,j,*O(-s*.75,s*e),D1,{s}); place(C,j+1,*O(-s*e2,s*.75),D1,{-s}); u0,u1=O(-s*m,s*m2)
    ps=[post(B,j,i,y0,ym-.4,sk) for i in (0,1)]; B.mids[j]=(id,ym,sk)
    mid=B.f.box('slab',f'{id}.half',(u0,u1),(-.01,D1),(ym-.4,ym),on=[B.id]+ps,mat=2,col=sk['step'],walk=True,**B.kw); g=lambda q,u:q.f.at(u,DC)
    a=fly(B,f'{id}.flight0',g(A,s*e),g(B,-s*m),y0,ym,n,[A.lane(j),mid],look); b=fly(B,f'{id}.flight1',g(B,s*m2),g(C,-s*e2),ym,y1,n,[mid,C.lane(j+1)],look)
    light(B.f,(u0+u1)/2,D1-.3,ym,sk['hand'])
    for i,u in enumerate((u0+.05,u1-.05)): rail(B.f,f'{id}.h{i}',(u-.05,u+.05),(.1,FACE),ym,*k,[mid],sk)
    rail(B.f,f'{id}.o',(u0,u1),(D1-.2,D1-.1),ym,*k,[mid],sk); w=(u1-u0)*D1*.4*24.5; c=(u1-u0)*D1*5; told(A.lane(j),a[0]/2,a[1]/2); told(C.lane(j+1),b[0]/2,b[1]/2); told(f'{B.id}.posts',(a[0]+b[0])/2+w/2,(a[1]+b[1])/2+c/2); told(B.id,w/2,c/2)
def tower(tag,A,B,s,low,look):
    """there and back between foot A, where the lanes are, and foot B, where the half landings are. Four legs of its own on the rock carry the river side"""
    st=look in STEEL; q=.22 if st else .36; qu=.36 if st else .60; th=.35 if st else .42; sk=LOOK[look]; col=sk['hand'] if st else sk.get('fin',OLD); G=[]; hs=[A.y[j+1]-A.y[j] for j in range(low,6)]; e=min(half(A,B,s,h)[1] for h in hs); mm=min(half(A,B,s,h,e)[2] for h in hs)      # one length for all its landings, or the longer would cut the flight that comes up to it
    ya=[A.y[j] for j in range(low,7)]; yb=[(A.y[j]+A.y[j+1])/2 for j in range(low,6)]
    for i,(F,u,ys) in enumerate(((A,-s*.5,ya),(A,s*(e-.45),ya),(B,-s*(mm-.45),yb),(B,s*(mm-.45),yb))):      # storey on storey: every landing lies on its two legs, and the next two stand on it
        id=f'd.well.{tag}.leg{i}'; quay=F is A and low==0; G.append([]); k=dict(mat=3 if st else 0,col=col,**({'strong':'steel'} if st else {}),**F.kw); name=lambda j:f'd.well.{"w" if A.e<0 else "e"}{A.n}.{low+j}.land' if F is A else f'd.well.{tag}.{low+j}.half'
        if not quay: pad=F.f.box('foundation',id+'.pad',(u-.6,u+.6),(D2-.35,D2+.85),(-240.9,-240.),on='rock',col=STONE,**F.kw)
        lo=[(ys[0],name(0))] if quay else [(-240.,pad)]
        for j,y in enumerate(ys[1:] if quay else ys): G[i].append(F.f.box('column',f'{id}{j}',(u-qu/2,u+qu/2),(D2,D2+q),(lo[-1][0],y-(th-.05 if F is A else th)),on=[lo[-1][1]],**k)); lo.append((y,name(j+(1 if quay else 0))))
        dress((*(lambda p:(p[0],ys[-1]+.55,p[1]))(F.f.at(u,D2+q/2)),),(qu,1.1,q),F.f.yaw,k['mat'],col,dist=26)
    for j in range(low,6):
        y0,y1=A.y[j],A.y[j+1]; ym=(y0+y1)/2; n,_,m=half(A,B,s,y1-y0,e); id=f'd.well.{tag}.{j}'; k=(B.kw['g'],26)
        for l,w in ((j,'in'),(j+1,'out')): place(A,l,*O(-s*.75,s*e),D2,{(w,s)}); A.land[l]['legs']=[g[l-low-(1 if low==0 else 0)] for g in G[:2]] if l>0 else []; A.land[l]['th']=th-.05; A.land[l]['out']=q
        mid=B.f.box('slab',f'{id}.half',O(-s*m,s*m),(-.01,D2+q),(ym-th,ym),on=[B.id]+[g[j-low] for g in G[2:]],mat=2,col=sk['step'],walk=True,**B.kw)
        a=fly(B,f'{id}.flight0',A.f.at(s*e,DC),B.f.at(-s*m,DC),y0,ym,n,[A.lane(j),mid],look); b=fly(B,f'{id}.flight1',B.f.at(-s*m,DC2),A.f.at(s*e,DC2),ym,y1,n,[mid,A.lane(j+1)],look)
        light(B.f,s*(m-.3),D2-.35,ym,sk['hand'])
        rail(B.f,f'{id}.o',(-m,m),(D2-.2,D2-.1),ym,*k,[mid],sk); v=s*(m-.05); rail(B.f,f'{id}.e',(v-.05,v+.05),(.1,D2-.25),ym,*k,[mid],sk); rail(B.f,f'{id}.i',(-v-.05,-v+.05),(.1,FACE),ym,*k,[mid],sk)
        told(A.lane(j),a[0]/4,a[1]/4); told(A.lane(j+1),b[0]/4,b[1]/4); told(B.id,(a[0]+b[0])/4+2*m*D2*.35*24.5/2,(a[1]+b[1])/4+2*m*D2*5/2)
        if look=='cage': p,r=A.f.at(-s*.75,D2+.12),B.f.at(s*m,D2+.12); dress(((p[0]+r[0])/2,(y0+y1)/2-.4,(p[1]+r[1])/2),(math.dist(p,r),y1-y0-1.6,.04),math.degrees(math.atan2(-(r[1]-p[1]),r[0]-p[0])),3,(.16,.17,.16),t=3,p=(.16,1),dist=26)      # wire mesh on the river side
def light(f,u,d,y,col):
    """a lamp on a pole at a half landing, or nobody finds the next step down here"""
    x,z=f.at(u,d); pipe((x,y,z),(x,y+2.35,z),.03,col,3); dress((x,y+2.4,z),(.5,.1,.16),f.yaw,13 if LIT else 3,(1.,.72,.42) if LIT else (.30,.27,.22),em=1.4 if LIT else 0,dist=26); LIT and lamp(x,y+2.2,z,(1.,.70,.40),2.2,26,9.)
def landings(q,look):
    f=q.f; sk=LOOK[look]
    for j,v in sorted(q.land.items()):
        (u0,u1),d1=v['u'],v['d']; y=q.y[j]; id=f'd.well.{"w" if q.e<0 else "e"}{q.n}.{j}.land'; lane=q.lane(j); k=(q.kw['g'],26,[id],sk)
        if j==0: f.box('foundation',id,(u0,u1),(FACE,d1+(.6 if d1>=D2 else 0)),(-240.2,y),on='rock',mat=2,col=STONE,walk=True,**q.kw)      # a step of the quay, out into the river
        else: f.box('slab',id,(u0,u1),(FACE-.005,d1+v.get('out',0)),(y-v.get('th',.3),y),on=[lane]+v.get('legs',[]),mat=2,col=sk['step'],walk=True,**q.kw); w=(u1-u0)*(d1-FACE)*(.5 if 'legs' in v else 1); told(lane,w*.3*24.5,w*5)
        rail(f,id+'.o',(u0,u1),(d1-.2,d1-.1),y,*k)                    # the river side, then whatever end has no flight at it
        for s,u in ((-1,u0+.05),(1,u1-.05)):
            if d1<D2: ways=[] if s in v['open'] else [('s',(FACE+.1,d1-.25))]
            else: ways=[w for w in (('in',(FACE+.1,D1)),('out',(D1+.1,d1-.25))) if (w[0],s) not in v['open']]
            for w,d in ways: rail(f,f'{id}.{w}{s}',(u-.05,u+.05),d,y,*k)
        x,z=f.at((u0+u1)/2,d1-.35); pipe((x,y,z),(x,y+2.35,z),.03,sk['hand'],3); dress((x,y+2.4,z),(.5,.1,.16),f.yaw,13 if LIT else 3,(1.,.72,.42) if LIT else (.30,.27,.22),em=1.4 if LIT else 0,dist=26); LIT and lamp(x,y+2.2,z,(1.,.70,.40),2.2,26,9.)
def open_rails():
    """the drawn rail along the lanes stops where a landing begins. In a bend one rail may pass two landings"""
    n=0; L=[(q,j,v) for q in FEET.values() if q for j,v in q.land.items()]
    for i in range(len(DR)-1,-1,-1):
        q=DR[i]
        if q[0]!=3 or q[2][1:]!=(1.,.08) or q[1][1]>-198: continue
        a=math.radians(q[3]); t=(math.cos(a),-math.sin(a)); l=q[2][0]/2; gaps=[]
        for F,j,v in L:
            if abs(F.y[j]+.5-q[1][1])>.05: continue
            u=[(x-q[1][0])*t[0]+(z-q[1][2])*t[1] for x,z in (F.f.at(w,FACE-.05) for w in v['u'])]; o=(lambda x,z:abs(-(x-q[1][0])*t[1]+(z-q[1][2])*t[0]))(*F.f.at(0,FACE-.05))
            if o<.6 and max(u)>-l and min(u)<l: gaps.append((min(u),max(u)))
        if not gaps: continue
        a=-l; new=[]
        for g0,g1 in sorted(gaps)+[(l,l)]:
            if g0-a>.15: c=(a+g0)/2; new.append((q[0],(q[1][0]+t[0]*c,q[1][1],q[1][2]+t[1]*c),(g0-a,1.,.08),*q[3:]))
            a=max(a,g1)
        DR[i:i+1]=new; n+=1
    return n
def planks():
    """where the river bends, two neighbouring lanes stop short of each other: a steel plate goes across the gap, held on one side only"""
    n=0
    for e in (-1,1):
        for m in range(26):
            A,B=foot(m,e),foot(m+1,e)
            if not A or not B: continue
            for j in range(7):
                q=P[IX[A.lane(j)[:-5]]] if A.lane(j)[:-5] in IX else P[IX[A.lane(j)]]; z=P[IX[B.lane(j)]]
                def end(o,F,s):                               # the middle of the end that looks along the row, 1 m behind the lane's edge
                    u,_=F.f.loc(o['c'][0],o['c'][2]); a=math.radians(o['yaw']-F.f.yaw); u+=s*o['size'][0]/2*abs(math.cos(a)); return F.f.at(u,FACE-1.15)
                p,w=end(q,A,1),end(z,B,-1); d=(w[0]-p[0],w[1]-p[1]); gap=d[0]*A.f.t[0]+d[1]*A.f.t[1]; L=math.hypot(*d)
                if gap<.1: continue
                id=f'd.well.{"w" if e<0 else "e"}{m}.{j}.plank'; u=(d[0]/L,d[1]/L); yw=math.degrees(math.atan2(-d[1],d[0])); kw=dict(mat=3,col=(.27,.26,.24),g=f'd.well.plank{m}.{e}.{j}',dist=26,strong='steel',rho=20.); far=['d.lid.foot*','rock.*',f'd.black.{m+1}.*']      # a chequered steel plate, welded to a plate that is bolted to the slab; 3 cm of air under its far end, because two feet move apart in the wind
                add('slab',id+'0',(p[0]-u[0]*.225,A.y[j]+.07,p[1]-u[1]*.225),(.45,.14,1.4),yw,on=[q['id']],fix=[q['id']],clear=far,walk=True,**kw)
                add('slab',id,(p[0]+u[0]*(L+.45)/2,A.y[j]+.09,p[1]+u[1]*(L+.45)/2),(L+.45,.12,1.4),yw,on=[id+'0'],fix=[id+'0'],clear=far+[f'd.black.{m}.*'],walk=True,**kw); n+=1
    return n
def quay():
    """the dry way in: the quay goes on from foot 4 to the end of the stair behind the gate, and a low bridge of stone slabs on two piers crosses the river between the two feet 6"""
    A=foot(4,1); y=A.y[0]; k=dict(mat=2,col=STONE,dist=26,on='rock',walk=True)
    if y<-238.2: return
    A.f.box('foundation','d.well.quay0',(-8.4,-2.02),(-2.6,FACE),(-240.2,y),g='d.well.quay0',**k); x0,x1,z0,z1=-94.4,-85.2,73.4,77.6; add('foundation','d.well.quay1',((x0+x1)/2,(y-240.2)/2,(z0+z1)/2),(x1-x0,y+240.2,z1-z0),0,g='d.well.quay1',clear=['d.well.quay0'],**k)
    sk=dict(LOOK['stone'],rail='bars'); rail(A.f,'d.well.quay0.o',(-6.2,-2.1),(FACE-.2,FACE-.1),y,'d.well.quay0',26,['d.well.quay0'],sk)
    a,b=foot(6,-1),foot(6,1); p,q=a.f.at(0,FACE),b.f.at(0,FACE); L=math.dist(p,q); t=((q[0]-p[0])/L,(q[1]-p[1])/L); f=Fr(p[0],p[1],math.degrees(math.atan2(-t[1],t[0])),(-t[1],t[0])); g='d.well.ford'; kw=dict(g=g,dist=26); P_=[f.box('wall',f'{g}.pier{i}',(L*c-.35,L*c+.35),(-1.1,1.1),(-240.2,y-.55),on='rock',col=STONE,**kw) for i,c in enumerate((.45/L,1/3,2/3,1-.45/L))]      # over the middle of the river the arches stand 50 m high: nothing is in its way
    f.box('slab',f'{g}.deck',(.03,L-.03),(-1.1,1.1),(y-.55,y),on=P_,mat=2,col=STONE,walk=True,clear=[a.lane(0),b.lane(0),a.lane(0)[:-5],b.lane(0)[:-5]],**kw)
    for i in (-1,1): rail(f,f'{g}.r{i}',(.3,L-.3),(i*1.05-.05,i*1.05+.05),y,g,26,[f'{g}.deck'],sk)
def gate_stair():
    """the stair behind the gate, down beside the fall (M11): 51 m from the riverside to the quay, in the ramp that ground.py cuts for it in the west wall of the slot. First four straight iron flights past the bars, then short stone flights to and fro. It cuts no rock: the banks under the arches of the lid stay whole"""
    id='d.well.gate'; g=id; f=WORLD; Y0,Y1=-186.,foot(4,1).y[0]; X,Z,ZE=-97.3,16.7,76.6; iron,stone=LOOK['iron'],dict(LOOK['stone'],rail='bars'); lo=lambda x0,x1,z0,z1:min(float(ground(x,z)) for x in np.linspace(x0+.1,x1-.1,4) for z in np.linspace(z0+.1,z1-.1,5)); kw=dict(on='rock',col=STONE,mat=2,g=g,dist=20,walk=True); n=22; r=.176; run=5.6; LA,LI=1.2,1.5; y=Y0; z=Z
    def bolts(x0,x1,z0,z1,b,y,nx=2,nz=2):
        """rods of 32 mm down through the block and 3 m into the rock, a plate on each, round the rim: nx along x, nz along z. Summed by hand from the storm's forces, turning both ways at once and the weight taken off (see the commit)"""
        at=[(x,z) for i,x in enumerate(np.linspace(x0+.15,x1-.15,nx)) for j,z in enumerate(np.linspace(z0+.15,z1-.15,nz)) if i in (0,nx-1) or j in (0,nz-1)]
        for x,z in at: pipe((x,b-3.,z),(x,y+.02,z),.016,IRONB,3); f.dress((x-.07,x+.07),(z-.07,z+.07),(y,y+.02),3,IRONB,dist=20)
        return dict(anchor=True,bars=len(at),deep=3.)
    def land(k,x0,x1,z0,z1,y): b=lo(x0,x1,z0,z1)-.4; return f.box('foundation',f'{id}.land{k}',(x0,x1),(z0,z1),(b,y),**bolts(x0,x1,z0,z1,b,y),**kw)
    N,m,V=25,8,1.2; ze=Z+4*run+3*LI; y4=Y0-4*n*r; dy=(y4-Y1)/N; p=(ZE-ze-V)/N; ys=[y4-k*dy for k in range(N+1)]; span=2*LA+.285*(m-1); sides=[]; free_=lambda x,z0,z1,y:all(float(ground(x,zz))<y-.25 for zz in np.linspace(z0,z1,7))
    for k in range(N+1):                                          # landing k lies on side (-1)**k and takes the end of flight k-1 and the start of flight k. The rock wall on the left says where the row begins
        z0,z1=ze+max(0,k-1)*p,ze+k*p+V; a=next(x for x in np.arange(-99.,-88.,.05) if free_(x,z0,z1,ys[k]) and (k==N or free_(x,ze+k*p,z1,ys[k+1]))); sides.append([a+.1,z0,z1])
    for k in range(N-1,-1,-1): sides[k][0]=max(sides[k][0],sides[k+1][0]-.2)      # it goes over to the right by no more than 0.2 m a landing, so that all steps stay alike
    for k in range(1,N+1): sides[k][0]=max(sides[k][0],sides[k-1][0]-.2)
    for k in range(N+1): a=sides[k][0]; sides[k].append((a,a+LA) if k%2==0 else (a+span-LA,a+span))
    S_=[q[3] for q in sides]; S_[0]=(min(S_[0][0],X-W/2),max(S_[0][1],X+W/2)); L=[]
    for k in range(N+1):                                          # blocks taller than 4 m would tilt in a gust: bolted like the iron landings
        z0,z1=sides[k][1:3]; b=lo(*S_[k],z0,z1)-.4; h=ys[k]-b; L.append(f.box('foundation',f'{id}.turn{k}',S_[k],(z0,z1),(b,ys[k]),**(bolts(*S_[k],z0,z1,b,ys[k],*((4,4) if k==0 else (4,3) if k%2==0 and h>5.5 else (3,2))) if h>4 else {}),**kw))
    q=P[IX['d.well.quay1']]; xq=q['c'][0]+q['size'][0]/2; q['c']=((S_[N][1]+xq)/2,*q['c'][1:]); q['size']=(xq-S_[N][1],*q['size'][1:])      # the quay begins where the last landing ends
    prev=land(0,X-W/2,X+W/2,z-LI,z,y)
    for k in range(4):
        z1=z+run; y1=y-n*r; nx=land(k+1,X-W/2,X+W/2,z1,z1+LI,y1) if k<3 else L[0]; flight(f,f'{id}.f{k}',(X,z1),(X,z),y1,y,W,n,g,20,[nx,prev],iron,rails=(-1,1),waist=.24,strong='steel',rho=14.)
        if k<3: [rail(f,f'{id}.a{k}{"lr"[e>0]}',(X+e*(W/2-.05)-.05,X+e*(W/2-.05)+.05),(z1+.05,z1+LI-.05),y1,g,20,[nx],iron) for e in (-1,1)]
        prev,y,z=nx,y1,z1+LI
    for k in range(N+1):
        x0,x1=S_[k]; z0,z1=sides[k][1:3]; s=-1 if k%2==0 else 1; o=x0+.05 if s<0 else x1-.05; rail(f,f'{id}.t{k}o',(o-.05,o+.05),(z0+.1,z1-.1),ys[k],g,20,[L[k]],stone)
        if k: rail(f,f'{id}.t{k}n',(x0+.12,x1-.12),(z0,z0+.1),ys[k],g,20,[L[k]],stone)
        if k<N: rail(f,f'{id}.t{k}s',(x0+.12,x1-.12),(z1-.1,z1),ys[k],g,20,[L[k]],stone)
    for k in range(N):
        s=-1 if k%2==0 else 1; zc=ze+k*p+V/2; xa=S_[k][1] if s<0 else S_[k][0]; xb=S_[k+1][0] if s<0 else S_[k+1][1]; t=abs(xa-xb)/(m-1); flight(f,f'{id}.g{k}',(xb,zc),(xa,zc),ys[k+1],ys[k],V,m,g,20,[L[k+1],L[k]],stone,rails=(-1,1),waist=.26)
        if not .245<=t<=.36: print('gate stair: flight',k,'has steps',round(t,3),'deep')
    print('wells: the stair behind the gate:',4*n+N*m,'steps of',round(r,3),'and',round(dy/m,4),'m,',N+5,'landings, from',Y0,'to',round(Y1,2)); G_=[round(S_[k][0]*0+ys[k]-max(float(ground(x,zz)) for x in np.linspace(*S_[k],4) for zz in (sides[k][1],sides[k][2])),1) for k in range(N+1)]; print('   least height of each landing over the rock',G_)
def free():
    """a rail holds on to its own landing or flight and to nothing else, and a flight to its two landings, not to a leg, a post or the end of a slab beside it: whatever touches carries, and a rail is no beam"""
    M=[q for q in P if q['id'].startswith(('d.well.','d.black.','d.lid.foot'))]; r=[math.hypot(*q['size'])/2 for q in M]; X=np.array([q['c'] for q in M]); R=np.array(r)
    for k,q in enumerate(M):
        i=q['id']
        plate='.plank' in i
        if not i.startswith('d.well.') or not (plate or q['kind']=='flight'): continue
        near=[M[z]['id'] for z in np.flatnonzero(np.linalg.norm(X-X[k],axis=1)<R+R[k]+.1) if z!=k]; own=q['on']; q['clear']=list(q.get('clear') or [])+[b for b in near if (b not in own and not (plate and b.startswith(i[:i.index('.plank')+6])) if plate else b not in own and not (b.endswith('.rail') and b.startswith(i)) if i.endswith('.rail') else not b.endswith(('.rail','.half','.land')) and '.land' not in b and '.turn' not in b and not b.startswith(i))]
def line_fits(e,a,b,n,s,h):
    """can one storey of height h run from foot n in direction s?"""
    if not (a<=n<=b and a<=n+2*s<=b): return None
    Q=[foot(n+s*i,e) for i in range(3)]; return Q if all(Q) and half(Q[0],Q[1],s,h) and half(Q[2],Q[1],-s,h) else None
def black():
    if 'd.black.4.-1.1.lane' not in IX: return
    steps=0; said=[]
    for e,a,b,shape,look,want in PLAN:
        tag=f'{"w" if e<0 else "e"}{a}'; one=next(foot(n,e) for n in range(a,b+1) if foot(n,e)); low=next(j for j in range(7) if one.y[j]>-238.2); hs=[one.y[j+1]-one.y[j] for j in range(low,6)]; near=sorted(range(a,b+1),key=lambda n:abs(n-want))      # the river stands at -238.3: no stair starts under water
        if shape=='tower':
            at=next(((n,s) for n in near for s in (1,-1) if a<=n+s<=b and foot(n,e) and foot(n+s,e) and all(half(foot(n,e),foot(n+s,e),s,h) for h in hs)),None)
            if at: tower(tag,foot(at[0],e),foot(sum(at),e),at[1],low,look); steps+=len(hs); said.append(f'{tag} tower {at[0]}-{sum(at)}')
        elif shape=='zig':
            at=next((n for n in near if all(line_fits(e,a,b,*((n,1) if i%2==0 else (n+3,-1)),h) for i,h in enumerate(hs))),None)
            if at is not None: [storey(tag,low+i,line_fits(e,a,b,*((at,1) if i%2==0 else (at+3,-1)),h),1 if i%2==0 else -1,look) for i,h in enumerate(hs)]; steps+=len(hs); said.append(f'{tag} zig {at}-{at+3}')
        else:
            at=want; s=1; done=[]                                 # on up the street as long as there is room, then back
            for i,h in enumerate(hs):
                go=[(n,s) for n in (range(at,b+1) if s>0 else range(at,a-1,-1))]+[(n,-s) for n in (range(at-s,a-1,-1) if s>0 else range(at-s,b+1))]; hit=next(((n,d,line_fits(e,a,b,n,d,h)) for n,d in go if line_fits(e,a,b,n,d,h)),None)
                if hit is None: break
                n,s,Q=hit; storey(tag,low+i,Q,s,look); at=n+2*s; done.append(n); steps+=1
            at=done if len(done)==len(hs) else None; said.append(f'{tag} climb {done}')
        if at is None: print(f'WELLS: NO ROOM for the stair {tag}, side {e}, feet {a} to {b}')
        for n in range(a,b+1):
            if foot(n,e) and foot(n,e).land and not getattr(foot(n,e),'done',0): landings(foot(n,e),look); foot(n,e).done=1
    lines=postlines(); quay(); gate_stair(); laid=planks(); free(); cut=open_rails(); top=lambda t:max(((round(v[0]),round(v[1]),k) for k,v in LOADS.items() if t in k),default=None); print(f'wells: {steps} storeys joined in the Black Streets: {", ".join(said)}; {cut} rails opened, {lines} posts in line, {laid} planks over gaps; most on one lane (dead, crowd, kN) {top("lane")}, on one foot {top("foot")}')
def build(G):
    """WELLS=all draws the stairwells too. They do not stand in a storm yet, so by default only the way in is drawn: the stair behind the gate, the quay and the low bridge"""
    begin('under')
    if os.environ.get('WELLS','gate')=='all': black()
    else: quay(); gate_stair(); free()
