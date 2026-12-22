"""wells.py: stairs from storey to storey inside the under city's houses and streets. under.py calls build(globals()) at its very end, when every house stands.
It reads the pieces that are there and draws on to them. No list of positions: a house that moves takes its stair along.
MEASURES: steps up to 17.9 cm, 25.5 cm deep or more, 1.2 m clear between the rails, at least 2.1 m of air, a landing at every storey, rails on open sides. The stair behind the gate is a main way: 1.5 m clear on its flights and landings, 2 m on the quay, the low bridge and the lowest street.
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
RAFT=(30,3.,2.6)                                                   # under the raft of a stairwell on its own legs: how many rods, how deep they go into the rock, and how far the raft reaches out over the river side
BOLTS={}                                                          # landings of the gate stair that need more rods than four or eight: (along x, along z)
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
    """one flight between two feet that move apart in the wind, held as real ones are: both ends lie on flat bearings. The upper end lies on a ledge under the edge of its landing and is bolted there in two places; the lower end, a shoe of 0.35 m, lies loose on its landing, between two lips and on two bolts in long holes, so that it can slide along but not jump off"""
    sk=LOOK[look]; st=look in STEEL; own=lambda i:i if not i.startswith('d.black.') else (lambda w:f'd.well.{"w" if w[3]=="-1" else "e"}{w[2]}.{w[4]}.land')(i.split('.')); lo_,hi_=(own(i if isinstance(i,str) else i['id']) for i in on); k=dict(strong='steel',rho=14.) if st else {}; wa=.2 if st else .24
    L=math.dist(a,b); e=((b[0]-a[0])/L,(b[1]-a[1])/L); h=(y1-y0)/n; t=L/(n-1); c=(t-.35)/2; yw=math.degrees(math.atan2(-e[1],e[0])); ys=y1-h-wa*math.hypot(1,h/t)-.37*h/t-.03; at=lambda u,v,y:(b[0]+e[0]*u-e[1]*v,y,b[1]+e[1]*u+e[0]*v); sill,hang=id+'.sill',id+'.hang'; q=dict(mat=2,col=sk['step'],dist=26)
    flight(WORLD,id,a,b,y0,y1,W,n,id,26,on,sk,rails=(-1,1),waist=wa,clear=[lo_,hi_,sill,hang],**k)
    add('wall',sill,at(-.035,0,ys-.13),(.67,.26,W),yw,on=[on[1]],g=r.kw['g'],clear=[lo_],**q); add('wall',hang,at(.15,0,(ys+y1-.3)/2),(.3,y1-.3-ys,W),yw,on=[on[1]],g=r.kw['g'],clear=[lo_],**q)
    for i_,v in enumerate((-1,1)):
        add('wall',f'{id}.head{i_}',at(-.21,v*(W/2-.16),(ys+y1-h-wa*.6)/2),(.3,y1-h-wa*.6-ys,.3),yw,on=[sill],pin=[sill],clear=[lo_,hi_,hang],mat=3,col=sk['hand'],g=id,dist=26,strong='steel'); dress((*(lambda p:p)(at(-.21,v*(W/2-.16),ys-.27)),),(.2,.03,.2),yw,3,IRONB,dist=20)
        dress((a[0]+e[0]*c-e[1]*v*(W/2+.03),y0+.05,a[1]+e[1]*c+e[0]*v*(W/2+.03)),(t+.4,.1,.04),yw,3,IRONB,dist=20)      # the lips
    for v in (-1,1): dress((a[0]+e[0]*(c+.05)-e[1]*v*.45,y0+h+.01,a[1]+e[1]*(c+.05)+e[0]*v*.45),(.18,.02,.08),yw,3,IRONB,dist=20)      # a bolt on each side, in a hole 8 cm long
    add('bridge',id+'.shoe',(a[0]+e[0]*c,y0+h/2,a[1]+e[1]*c),(t+.35,h,W),yw,on=[on[0]],fix=[id],mat=sk.get('mat',0),col=sk['step'],g=id,dist=26,**({'rho':14.} if st else {})); return L*W*(3.4 if st else 9.),L*W*5.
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
def frame(tag,A,B,s,low,look):
    """a stairwell on its own legs: a shaft of concrete walls on a raft that is bolted to the rock, cast together with its landings and flights. It touches neither lane nor foot of an arch, for those move against each other in the wind. It stands before the lanes of foot A, 0.1 m off; a loose plate covers the gap. Open to the lane and to the river at every storey, a window at every half landing. u runs to the next foot, d out over the river from its own back"""
    sk=LOOK[look]; q=.3; th=.3; col=sk.get('fin',OLD); a_,b_=A.f.at(0,FACE),B.f.at(0,FACE); L=math.dist(a_,b_); t=((b_[0]-a_[0])/L,(b_[1]-a_[1])/L); o=(-t[1],t[0]); w=A.f.at(0,1.); v=A.f.at(0,0.); o=o if o[0]*(w[0]-v[0])+o[1]*(w[1]-v[1])>0 else (t[1],-t[0]); f=Fr(a_[0]+o[0]*.1,a_[1]+o[1]*.1,math.degrees(math.atan2(-t[1],t[0])),o); g=f'd.well.{tag}'; k=dict(g=g,dist=26,clear=['d.black.*','d.lid.*','d.shut.*','d.well.street*','d.well.quay*','d.well.ford.*'])
    hs=[A.y[j+1]-A.y[j] for j in range(low,6)]; ns=[max(2,math.ceil(h/2/STEP-1e-6)) for h in hs]; run=max(.262*(n-1) for n in ns); D=2*W+.05+2*q; l1,l2=q+W/2,q+W*1.5+.05; u0,u1=-.6-q,.6+q; v0,v1=u1+run,u1+run+1.3+q; ya=[A.y[j] for j in range(low,7)]; yb=[(A.y[j]+A.y[j+1])/2 for j in range(low,6)]; land=[]; half=[]; side=1 if o[0]==-t[1] else -1
    out=max([0.]+[f.loc(q_['c'][0]+math.cos(a)*x*q_['size'][0]/2+math.sin(a)*y*q_['size'][2]/2,q_['c'][2]-math.sin(a)*x*q_['size'][0]/2+math.cos(a)*y*q_['size'][2]/2)[1]+.1 for m in (A.n-1,A.n,B.n,B.n+1) for j in range(7) for i_ in (f'd.black.{m}.{A.e}.{j}',f'd.black.{m}.{A.e}.{j}.lane') if i_ in IX for q_ in (P[IX[i_]],) for a in (math.radians(q_['yaw']),) for x in (-1,1) for y in (-1,1) if u0-3<f.loc(q_['c'][0],q_['c'][2])[0]<v1+3]); f=Fr(f.x+o[0]*out,f.z+o[1]*out,f.yaw,o)      # at a bend the floors of the row reach out past the line of the lanes: the shaft stands clear of them, its landings reach back to the lane
    raft=f.box('foundation',f'{g}.raft',(u0-.7,v1+.7),(0.,D+RAFT[2]),(-241.4,-240.2),on='rock',col=STONE,anchor=True,bars=RAFT[0],deep=RAFT[1],**k); under=dict.fromkeys('abcde',raft)
    def wall(c,i,u,d,y): under[c]=f.box('wall',f'{g}.{c}{i}',u,d,y,on=[under[c]],col=col,**k)
    for i in range(len(hs)):                                       # a: the end beside the landing, b: the back, c: the river side, d: the far end. The river side has a window at the half landing
        y0,y1,w0=-240.2 if i==0 else ya[i],ya[i+1],yb[i]+1.1; wall('a',i,(u0,u0+q),(0.,D),(y0,y1)); wall('b',i,(u1,v1),(0.,q),(y0,y1)); wall('c',i,(u1,v0+.1),(D-q,D),(y0,y1)); wall('d',i,(v1-q,v1),(q,D-q),(y0,y1)); under['e']=under['c'] if i else raft
        f.box('wall',f'{g}.e{i}',(v0+.1,v1),(D-q,D),(y0,w0),on=[under['c'],under['d']],col=col,**k)
        if y1-w0-1.2>.3: f.box('wall',f'{g}.h{i}',(v0+.1,v1),(D-q,D),(w0+1.2,y1),on=[under['c'],under['d']],col=col,**k)
        for v in range(1,6): x=v0+.1+(v1-q-v0-.1)*v/6; f.dress((x-.012,x+.012),(D-q/2-.012,D-q/2+.012),(w0,w0+1.2),3,IRONB,dist=26)
    for i,y in enumerate(ya):                                      # a landing is held on three sides: by the end wall, by a beam along the river between that wall and the river side, and by the back wall's corner
        if i: f.box('beam',f'{g}.{low+i}.edge',(u0+q,u1+.02),(D-q,D),(y-th-.35,y-th),on=[f'{g}.a{i-1}',f'{g}.c{i-1}'],col=col,**k)
        land.append(f.box('slab',f'{g}.{low+i}.land',(u0+q,u1+.02),(-out,D),(-240.2 if i==0 else y-th,y),on=[f'{g}.a{i-1}',f'{g}.b{i-1}',f'{g}.c{i-1}',f'{g}.{low+i}.edge'] if i else [raft],mat=2,col=sk['step'],walk=True,**k))
    for i,y in enumerate(yb): half.append(f.box('slab',f'{g}.{low+i}.half',(v0,v1-q),(q,D-q),(y-th,y),on=[f'{g}.b{i}',f'{g}.d{i}',f'{g}.e{i}'],mat=2,col=sk['step'],walk=True,**k))
    for i,n in enumerate(ns):
        j=low+i; flight(f,f'{g}.{j}.flight0',(u1,l1),(v0,l1),ya[i],yb[i],W,n,g,26,[land[i],half[i]],sk,rails=(side,),waist=.24,clear=k['clear']); flight(f,f'{g}.{j}.flight1',(v0,l2),(u1,l2),yb[i],ya[i+1],W,n,g,26,[half[i],land[i+1]],sk,rails=(side,),waist=.24,clear=k['clear'])
    r=lambda i,u,d,y,on:rail(f,i,u,d,y,g,26,[on],sk)
    for i,y in enumerate(ya):
        e=land[i]; r(e+'.o',(u0+q+.03,u1-.03),(D-.15,D-.05),y,e); f.dress((-.6,.6),(-out-.32,-out+.2),(y,y+.02),3,IRONB,dist=26)
        if i==0: r(e+'.a',(u1-.12,u1-.02),(l2-W/2+.05,l2+W/2-.03),y,e)
        if i==len(ya)-1: r(e+'.a',(u1-.12,u1-.02),(l1-W/2+.03,l1+W/2-.05),y,e)
    for i,y in enumerate(yb): light(f,v1-q-.25,D/2,y,sk['hand'])
    return f'{tag} {look}, feet {A.n}-{B.n}, {out:.2f} m out, {len(ns)} storeys, steps of {max(h/2/n for h,n in zip(hs,ns)):.3f} by {min(run/(n-1) for n in ns):.3f}'
def deep():
    """the way from the Black Streets to the First Station (M11, M12): in beside the first foot of the west row (-237.3), through the rock, 31 steps down to a room before a wall that is warm to the touch and hums. The wall is a door, d.nave.leaf0 (the join walks once with it and once without), with its bolt on the inside: from the supper hall (-242.8) one can always go out and up, from here nobody gets in before mission 12. 2.4 m wide, everything lies on the rock"""
    A=foot(0,-1); Y0,Y1=-242.8,A.y[0]; N=31; r=(Y1-Y0)/N; T=.3; X0,X1=-59.2,-56.8; H=3.; g='d.well.deep'; WET,PALE=(.17,.165,.15),(.30,.29,.26); kw=dict(on='rock',mat=2,col=(.22,.21,.19),dist=16,walk=True); n_=[0]; ym=Y0+16*r
    def floor(x0,x1,z0,z1,y,th=.3,**k): i=f'{g}.floor{n_[0]}'; n_[0]+=1; return add('foundation',i,((x0+x1)/2,y-th/2,(z0+z1)/2),(x1-x0,th,z1-z0),0,g=i,**{**kw,**k})
    def box(x0,x1,y0,y1,z0,z1,mat=0,col=WET,**k): dress(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0),0,mat,col,**{'dist':16,**k})
    def cut(x0,x1,z0,z1,y,open='',y1=None):
        """a length of passage: the hole in the rock and its lining. open: the sides that go on, n s w e"""
        y1=y if y1 is None else y1; t=.35; hole(x0-t if 'w' not in open else x0-.02,x1+t if 'e' not in open else x1+.02,y-.35,y1+H+t,z0-t if 'n' not in open else z0-.02,z1+t if 's' not in open else z1+.02); box(x0-t,x1+t,y1+H,y1+H+t,z0,z1)
        if 'w' not in open: box(x0-t,x0,y-.3,y1+H,z0-.02,z1+.02)
        if 'e' not in open: box(x1,x1+t,y-.3,y1+H,z0-.02,z1+.02)
        if 'n' not in open: box(x0-t,x1+t,y-.3,y1+H,z0-t,z0)
        if 's' not in open: box(x0-t,x1+t,y-.3,y1+H,z1,z1+t)
    def steps(z,y,n):
        for i in range(n):
            floor(X0,X1,z+i*T,z+(i+1)*T-.004,y+(i+1)*r,.3+r,**({} if i%4 else dict(col=(.26,.25,.22))))
            if i%4==0: m=min(4,n-i); cut(X0,X1,z+i*T,z+(i+m)*T,y+i*r,'ns',y+(i+m)*r)
        for x in (X0+.09,X1-.09): pipe((x,y+.95+r,z),(x,y+.95+n*r,z+(n-1)*T),.03,(.30,.10,.07),3)      # a rail on both walls
        return z+n*T
    U0,U1,Z0,Zr=-61.5,-54.5,8.06,13.4; cut(U0,U1,Z0+.36,Zr,Y0,'ns'); floor(U0,U1,Z0,Zr,Y0); box(U0-.35,X0,Y0-.3,Y0+H+.35,Zr,Zr+.35); box(X1,U1+.35,Y0-.3,Y0+H+.35,Zr,Zr+.35)      # the room before the wall, 7 m wide
    HOLES.append(((X0+X1)/2,Y0+1.15,Z0-.45,1.2,1.5,.85,1.,0.)); add('wall','d.nave.leaf0',((X0+X1)/2,Y0+1.3,Z0+.18),(2.36,2.6,.3),0,on=[f'{g}.floor0'],mat=2,col=(.27,.17,.13),dist=16,g='d.nave.leaf0',clear=['supper.*'])      # the warm wall
    for x0,x1 in ((U0,X0),(X1,U1)): box(x0,x1,Y0,Y0+H,Z0+.02,Z0+.36,2,(.25,.16,.12))
    box(X0-.02,X1+.02,Y0+2.6,Y0+H,Z0+.02,Z0+.36,2,(.25,.16,.12))
    z1=14.4; cut(X0,X1,Zr,z1,Y0,'ns'); floor(X0,X1,Zr+.01,z1,Y0); z2=steps(z1,Y0,16); za=z2+2.; cut(X0,X1,z2,za,ym,'ns'); floor(X0,X1,z2+.01,za,ym); z3=steps(za,ym,15); cut(X0,X1,z3,40.2,Y1,'ns'); floor(X0,X1,z3+.01,40.2,Y1); cut(-66.9,X1,40.2,42.6,Y1,'nw'); floor(-66.,X1,40.22,42.6,Y1)
    for nm,x0,x1,za_,zb in (('quay3',-70.5,-66.,40.05,43.6),('quay4',-70.5,-68.2,43.6,44.7)): add('foundation','d.well.'+nm,((x0+x1)/2,(Y1-.004-240.2)/2,(za_+zb)/2),(x1-x0,Y1-.004+240.2,zb-za_),0,on='rock',mat=2,col=STONE,dist=26,walk=True,g='d.well.quay3',clear=[A.lane(0),A.lane(0)[:-5],A.id,'d.well.street*'])      # and out on the first lane of the west row, round the foot of the arch
    for z in np.arange(z3+1.2,40.,4.):                             # ribs of old concrete
        box(X0,X0+.12,Y1,Y1+H,z-.2,z+.2,col=PALE); box(X1-.12,X1,Y1,Y1+H,z-.2,z+.2,col=PALE); box(X0,X1,Y1+H-.18,Y1+H,z-.2,z+.2,col=PALE)
    for x,h,q in ((X1-.22,2.62,.09),(X1-.42,2.68,.05),(X0+.2,2.66,.06)): pipe((x,Y1+h,z3),(x,Y1+h,40.),q,(.19,.12,.08),3)
    for x in (X0-.5,X0-1.,X1+.6): pipe((x,Y0,Z0+.5),(x,Y0+H,Z0+.5),.07 if x<X0 else .12,(.24,.11,.07),3)      # pipes go up the warm wall: something runs behind it
    for x,z,y in ((-58.,11.,Y0),(-58.,z2+1.,ym),(-58.,28.,Y1),(-58.,38.,Y1),(-63.,41.4,Y1)): dress((x,y+2.74,z),(.5,.1,.18),0,13,(1.,.66,.34),em=.5,dist=16); lamp(x,y+2.5,z,(1.,.62,.30),.9,16,8.)      # weak lamps: the one bright thing down here is the lamp in his hand
    rn=random.Random('warm wall')
    for i in range(9):                                             # what two hundred people set down here
        x=rn.choice((rn.uniform(U0+.3,X0-.5),rn.uniform(X1+.4,U1-.3))); z=rn.uniform(Z0+1.,Zr-.4); h=rn.uniform(.22,.5); box(x-.3,x+.3,Y0,Y0+h,z-.22,z+.22,7,rn.choice(((.34,.12,.09),(.16,.24,.26),(.36,.31,.20),(.20,.26,.17))))
    return f'{n_[0]} floors and steps, {r:.3f} by {T}'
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
            for j in range(1,7):                             # the lowest street is filled up instead: street()
                q=P[IX[A.lane(j)[:-5]]] if A.lane(j)[:-5] in IX else P[IX[A.lane(j)]]; z=P[IX[B.lane(j)]]
                def end(o,F,s):                               # the middle of the end that looks along the row, 1 m behind the lane's edge
                    u,_=F.f.loc(o['c'][0],o['c'][2]); a=math.radians(o['yaw']-F.f.yaw); u+=s*o['size'][0]/2*abs(math.cos(a)); return F.f.at(u,FACE-1.05)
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
    A.f.box('foundation','d.well.quay0',(-8.4,-1.98),(-2.6,FACE),(-240.2,y),g='d.well.quay0',clear=[A.lane(0),A.id],**k)
    for i,(x0,x1,z0,z1) in enumerate(((-90.05,-85.2,73.4,79.7),(-91.95,-90.05,77.24,79.7)),1): add('foundation',f'd.well.quay{i}',((x0+x1)/2,(y-240.2)/2,(z0+z1)/2),(x1-x0,y+240.2,z1-z0),0,g=f'd.well.quay{i}',clear=['d.well.quay0'],**k)      # the last one is where the stair behind the gate ends
    sk=dict(LOOK['stone'],rail='bars'); rail(A.f,'d.well.quay0.o',(-6.2,-2.6),(FACE-.1,FACE),y,'d.well.quay0',26,['d.well.quay0'],sk)
    a,b=foot(6,-1),foot(6,1); p,q=a.f.at(0,FACE),b.f.at(0,FACE); L=math.dist(p,q); t=((q[0]-p[0])/L,(q[1]-p[1])/L); f=Fr(p[0],p[1],math.degrees(math.atan2(-t[1],t[0])),(-t[1],t[0])); g='d.well.ford'; kw=dict(g=g,dist=26); P_=[f.box('wall',f'{g}.pier{i}',(L*c-.35,L*c+.35),(-1.1,1.1),(-240.2,y-.55),on='rock',col=STONE,**kw) for i,c in enumerate((.45/L,1/3,2/3,1-.45/L))]      # over the middle of the river the arches stand 50 m high: nothing is in its way
    f.box('slab',f'{g}.deck',(-.01,L+.01),(-1.1,1.1),(y-.55,y),on=P_,mat=2,col=STONE,walk=True,clear=[a.lane(0),b.lane(0),a.lane(0)[:-5],b.lane(0)[:-5]],**kw)
    for i in (-1,1): rail(f,f'{g}.r{i}',(.3,L-.3),(i*1.05-.05,i*1.05+.05),y,g,26,[f'{g}.deck'],sk)
BESIDE=set()                                                      # (side, foot) where a stairwell stands in the river beside the lowest street: the street keeps its line there
def street():
    """the lowest street is a main way, 2 m clear: between one lane and the next the quay goes on in the same line, or he would have to squeeze past the corner of the slab behind"""
    n_=0
    for e in (-1,1):
        for n in range(0,40):
            a,b=foot(n,e),foot(n+1,e)
            if not a or not b or abs(a.y[0]-b.y[0])>.35 or a.y[0]<-238.9: continue
            s=1 if a.f.at(1,0)[0]*(b.f.at(0,0)[0]-a.f.at(0,0)[0])+a.f.at(1,0)[1]*(b.f.at(0,0)[1]-a.f.at(0,0)[1])>a.f.at(0,0)[0]*(b.f.at(0,0)[0]-a.f.at(0,0)[0])+a.f.at(0,0)[1]*(b.f.at(0,0)[1]-a.f.at(0,0)[1]) else -1
            p,q=a.f.at(s*1.9,1.4 if (e,n) not in BESIDE else 1.),b.f.at(-s*1.9,1.4 if (e,n) not in BESIDE else 1.); L=math.dist(p,q)
            if L<.05 or L>9: continue
            y=min(a.y[0],b.y[0]); i=f'd.well.street{"w" if e<0 else "e"}{n}'; w_=2.8 if (e,n) not in BESIDE else 2.; add('foundation',i,((p[0]+q[0])/2,(y-.004-240.2)/2,(p[1]+q[1])/2),(L+1.,y-.004+240.2,w_),math.degrees(math.atan2(-(q[1]-p[1]),q[0]-p[0])),on='rock',mat=2,col=STONE,dist=26,walk=True,g=i,clear=[a.lane(0),b.lane(0),a.lane(0)[:-5],b.lane(0)[:-5],a.id,b.id,'d.well.ford.*','d.well.quay0','d.well.street*']); n_+=1
    return n_
GATE=[(0,1,16,''),(0,1,18,''),(0,1,18,''),(0,1,18,''),(0,1,18,'turn'),(1,-1,18,'turn'),(0,1,11,''),(0,1,14,'side'),(1,1,18,''),(1,1,18,'turn'),(2,-1,16,'turn'),(1,1,16,'side'),(2,1,18,'side'),(3,1,16,'turn'),(2,-1,10,'turn'),(3,1,18,'turn'),(2,-1,9,'turn'),(3,1,18,'')]      # every flight behind the gate: lane (2 m apart, from the west wall out), down the ramp or back, risers, how the landing at its end leads on. Found by search (22 December): over the rock, 2.15 m of air, past the bars, down to the quay
def gate_stair():
    """the stair behind the gate, down beside the fall (M11), a main way: 51 m from the riverside to the quay, 1.5 m clear between the rails, in the ramp that ground.py cuts in the west wall of the slot. First one lane past the bars, then to and fro in two lanes side by side. It cuts no rock: the banks under the arches of the lid stay whole"""
    id='d.well.gate'; g=id; f=WORLD; Y0,Y1=-186.,foot(4,1).y[0]; N=sum(q[2] for q in GATE); r=(Y0-Y1)/N; t=.27; V=1.7; h=V/2; XC=[-97.,-95.,-93.,-91.]; LT,LI=1.7,1.5; iron,stone=LOOK['iron'],dict(LOOK['stone'],rail='bars'); kw=dict(col=STONE,mat=2,g=g,dist=20); lo=lambda x0,x1,z0,z1:min(float(ground(x,z)) for x in np.linspace(x0,x1,13) for z in np.linspace(z0,z1,13)); S=[]; L=[]; y,z=Y0,16.7
    for k,(l,d,n,way) in enumerate(GATE):                          # first the lines, then the blocks: a block needs to know what passes under its landing
        z1=z+d*(n-1)*t; y1=y-n*r; S.append(dict(l=l,d=d,n=n,z0=z,z1=z1,y0=y,y1=y1)); y=y1
        if k<len(GATE)-1: l2=GATE[k+1][0]; D=LT if way else LI; a,b=(z1,z1+D) if d>0 else (z1-D,z1); L.append(dict(l=sorted({l,l2}),a=a,b=b,y=y1,way=way,d=d,i=l,o=l2)); z=a if GATE[k+1][1]<0 else b
    def bolts(x0,x1,z0,z1,b,y,nx=2,nz=2):
        """rods of 32 mm down through the block and 3 m into the rock, a plate on each, round the rim: nx along x, nz along z. Summed by hand from the storm's forces, turning both ways at once, the weight taken off and the whole sideways push on the rods (see the commit)"""
        at=[(x,z) for i,x in enumerate((np.linspace(x0+.15,x1-.15,nx) if nx>1 else [(x0+x1)/2])) for j,z in enumerate(np.linspace(z0+.15,z1-.15,nz)) if i in (0,nx-1) or j in (0,nz-1)]
        for x,z in at: pipe((x,b-3.,z),(x,y+.02,z),.016,IRONB,3); f.dress((x-.07,x+.07),(z-.07,z+.07),(y,y+.02),3,IRONB,dist=20)
        return dict(anchor=True,bars=len(at),deep=3.)
    def block(name,x0,x1,z0,z1,y,kind='foundation',**k): b=lo(x0,x1,z0,z1)-.4; w=y-b; return f.box(kind,name,(x0,x1),(z0,z1),(b,y),on='rock',**bolts(x0,x1,z0,z1,b,y,*((2,3) if kind=='wall' else BOLTS.get(name.rsplit('.',1)[-1]) or ((3,3) if w>5 else (2,2)))),**{**kw,**k})
    name=[f'{id}.land{k}' for k in range(len(L))]; top=block(f'{id}.top',XC[0]-h,XC[0]+h,15.2,16.7,Y0,walk=True); under=lambda k,l,a,b:any(q['l']==l and min(q['z0'],q['z1'])<b-.01 and max(q['z0'],q['z1'])>a+.01 for q in S[k+1:]) or any(l in q['l'] and q['a']<b-.01 and q['b']>a+.01 for q in L[k+1:])
    legs=[]
    for k,q in enumerate(L):                                       # a landing over a passing flight: on the block beside it, or on two walls outside both lanes. One lane alone then gets the lane beside it as a place to rest
        a,b=q['a'],q['b']; q['busy']=[l for l in q['l'] if under(k,l,a,b)]
        if q['busy'] and len(q['busy'])==len(q['l']):
            if len(q['l'])==1: q['l']=next(m['l'] for m in L[k+1:] if q['l'][0] in m['l'] and len(m['l'])==2 and m['a']<b and m['b']>a); q['wide']=True
            q['legs']=True
            for e in (-1,1): x=XC[q['l'][0 if e<0 else -1]]+e*(h+.29); w=next((w for w in legs if abs(w['x']-x)<.1 and w['a']<b and w['b']>a),None); w or legs.append(w:=dict(x=x,a=a,b=b,y=q['y'],k=[])); w['a'],w['b']=min(w['a'],a),max(w['b'],b); w['k'].append(k)
    for i,w in enumerate(legs): w['id']=f'{id}.leg{i}'; block(w['id'],w['x']-.29,w['x']+.29,w['a'],w['b'],w['y']-(0 if len(w['k'])>1 else .45),kind='wall')
    for k,q in enumerate(L):
        x0,x1=XC[q['l'][0]]-h,XC[q['l'][-1]]+h; a,b,y=q['a'],q['b'],q['y']
        if q.get('legs'): f.box('slab',name[k],(x0-.56,x1+.56),(a,b),(y-.45,y),on=[w['id'] for w in legs if k in w['k']],walk=True,**kw)
        elif not q['busy']: block(name[k],x0,x1,a,b,y,walk=True)
        else: u=[l for l in q['l'] if l not in q['busy']][0]; e=1 if u<q['busy'][0] else -1; c0,c1=O(XC[u]-e*h,XC[u]+e*(h+.3)); block(name[k]+'b',c0,c1,a,b,y-.45); f.box('slab',name[k],(x0,x1),(a,b),(y-.45,y),on=[name[k]+'b'],walk=True,**kw)
    for k,q in enumerate(S):
        hi_=name[k-1] if k else top; lo_=name[k] if k<len(L) else 'd.well.quay2'; x=XC[q['l']]; sk=iron if k<4 else stone; st=dict(strong='steel',rho=14.) if k<4 else {}; flight(f,f'{id}.f{k}',(x,q['z1']),(x,q['z0']),q['y1'],q['y0'],V,q['n'],g,20,[lo_,hi_] if k<len(L) else [hi_,lo_],sk,rails=(-1,1),waist=.28 if k<4 else .3,**st)
    for k,q in enumerate(L):                                       # rails on every open edge
        x0,x1=XC[q['l'][0]]-h,XC[q['l'][-1]]+h; a,b,y=q['a'],q['b'],q['y']; sk=iron if k<3 else stone; R=lambda s,u,d:rail(f,f'{name[k]}{s}',u,d,y,g,20,[name[k]],sk); R('w',(x0,x0+.1),(a+.03,b-.03)); R('e',(x1-.1,x1),(a+.03,b-.03)); near,far=((a,a+.1),(b-.1,b)) if q['d']>0 else ((b-.1,b),(a,a+.1)); lane=lambda l:(XC[l]-h+.12,XC[l]+h-.12)
        if q.get('wide'): z_=[l for l in q['l'] if l!=q['i']][0]; R('f',lane(z_),far); R('n',lane(z_),near); continue
        if q['way']=='turn': R('f',(x0+.12,x1-.12),far)
        if q['way']=='side': R('f',lane(q['i']),far); R('n',lane(q['o']),near)
    print('wells: the stair behind the gate:',N,'steps of',round(r,4),'by',t,'m,',len(S),'flights, from',Y0,'to',round(Y1,2),'; ends at z',round(S[-1]['z1'],2))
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
    lines=postlines(); quay(); street(); gate_stair(); laid=planks(); free(); cut=open_rails(); top=lambda t:max(((round(v[0]),round(v[1]),k) for k,v in LOADS.items() if t in k),default=None); print(f'wells: {steps} storeys joined in the Black Streets: {", ".join(said)}; {cut} rails opened, {lines} posts in line, {laid} planks over gaps; most on one lane (dead, crowd, kN) {top("lane")}, on one foot {top("foot")}')
def frames(only=None):
    """the stairwells of the Black Streets, each on its own legs. only: their numbers in PLAN"""
    said=[]
    for i,(e,a,b,shape,look,want) in enumerate(PLAN):
        if only is not None and i not in only: continue
        one=next(foot(n,e) for n in range(a,b+1) if foot(n,e)); low=next(j for j in range(7) if one.y[j]>-238.2); at=next(((n,s) for n in sorted(range(a,b+1),key=lambda n:abs(n-want)) for s in (1,-1) if a<=n+s<=b and foot(n,e) and foot(n+s,e)),None)      # the river stands at -238.3: no stair starts under water
        if at: BESIDE.add((e,min(at[0],sum(at)))); said.append(frame(f'{"w" if e<0 else "e"}{a}',foot(at[0],e),foot(sum(at),e),at[1],low,look))
        else: print('WELLS: NO ROOM for a stair on side',e,'feet',a,'to',b)
    print('wells:',len(said),'stairwells on their own legs:','; '.join(said))
def build(G):
    """the stair behind the gate, the quay and the low bridge, the seven stairwells of the Black Streets and the way down to the First Station. WELLS=gate leaves the stairwells out, WELLS_DEEP=0 the way down"""
    begin('under')
    if os.environ.get('WELLS_DEEP')!='0': print('wells: the way down to the First Station:',deep())
    w=os.environ.get('WELLS','all')
    if w=='old': black()
    elif w!='gate': quay(); gate_stair(); frames(None if w=="all" else [int(i) for i in w.split(",")]); street(); planks(); free()
    else: quay(); street(); gate_stair(); free()
