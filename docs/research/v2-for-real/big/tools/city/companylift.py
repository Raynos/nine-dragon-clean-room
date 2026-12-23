"""The Company's open lift in front of the Red Door: a lattice mast of iron, put up in haste beside the terrace, its rails in sight, held to the cliff by four footbridges, four level ties and two short struts.
All places are told along the Red Door's front, u, and out of it, v (minus is over the gorge), from the middle of its front; a and b are the same from the middle of the mast. The car itself is the mission's: middle at u -10, v -25, from CAR_FOOT to CAR_HEAD. The mast touches neither the Red Door nor its terrace."""
import math, random
from kit import *
A=132.8125; _c,_s=math.cos(math.radians(A)),math.sin(math.radians(A)); HOUSE=(172.6662,38.8649); MAST=(-27.5,-20.7); H=4.; HB=3.5; LEG=.9
SET=dict(leg=1.2,br=.65,mid=.95,lo=-14.,hi=125.,ring=.55,seat=1.6,prop=2.4,shoe=2.4,strut=1.1,tie=1,flat=.55,frame=3.,street=1,short=2.,big=.4,hw=1.2,pin=1,roof=0,xw=.6,xh=.8)      # thicknesses, metres; mid: braces between the heights lo and hi
CAR=(-10.,-25.); CAR_FOOT,CAR_HEAD=-62.,145.; DECKS=(0.,43.,80.,145.); TIES=(58.,74.)
RINGS=(-52.,-39.,-26.,-13.,0.,14.,28.5,43.,50.5,58.,66.,74.,80.,93.,106.,119.,132.,145.,151.5); LOW=(-99.,-86.,-73.,-62.)      # the tops of the decks, or of the empty rings; under -57 only the two legs over the gorge are there, the others stand on the terrace's ledge
spot=lambda u,v:(HOUSE[0]+u*_c+v*_s,HOUSE[1]-u*_s+v*_c); at=lambda a,b:spot(MAST[0]+a,MAST[1]+b)
IRON_=(.20,.11,.07); DARK=(.10,.09,.09); G='clift'; DI=15
def box(kind,id,a,b,y0,y1,on,col=IRON_,**k):
    """a box from a to a, from b to b, from y0 to y1; the long side of a beam comes first, as the tester wants it"""
    (a0,a1),(b0,b1)=a,b; x,z=at((a0+a1)/2,(b0+b1)/2); L,D=a1-a0,b1-b0; yw=A
    if D>L and kind=='beam': L,D,yw=D,L,A-90.
    return add(kind,id,(x,(y0+y1)/2,z),(L,y1-y0,D),yw,on=on,mat=k.pop('mat',3),col=col,g=k.pop('g',id),dist=DI,**k)
def rods(p,q,w,h,r=.13,col=IRON_,step=None):
    """paints a lattice box round the line p to q: four chords and zigzags"""
    p,q=(tuple(map(float,e)) for e in (p,q)); L=math.dist(p,q); d=[(j-i)/L for i,j in zip(p,q)]; run=math.hypot(d[0],d[2]); s=(-d[2]/run,0.,d[0]/run); n=(d[1]*s[2],d[2]*s[0]-d[0]*s[2],-d[1]*s[0]); n=n if n[1]>0 else tuple(-e for e in n)
    P_=lambda t,i,j:tuple(p[k]+d[k]*t+s[k]*i*w/2+n[k]*j*h/2 for k in range(3)); m=max(2,round(L/(step or max(w,h))))
    for i in (-1,1):
        for j in (-1,1): DR.append((2,P_(0,i,j),P_(L,i,j),r,3,col,0,(),DI,None))
    for k in range(m):
        t0,t1=L*k/m,L*(k+1)/m; f=1 if k%2 else -1
        for i in (-1,1): DR.append((2,P_(t0,i,f),P_(t1,i,-f),r*.6,3,col,0,(),DI,None))
        for j in (-1,1): DR.append((2,P_(t0,f,j),P_(t1,-f,j),r*.6,3,col,0,(),DI,None))
def leg_of(sa,sb): return f'{G}.leg{"w" if sa<0 else "e"}{"g" if sb<0 else "c"}'      # w away from the car, e at the car; g over the gorge, c at the cliff
def legs():
    """four steel posts, a length from ring to ring, each on its own block in the hill"""
    for sa in (-1,1):
        for sb in (-1,1):
            n=leg_of(sa,sb); a,b=sa*H,sb*HB; B=SET['big'] if sa<0 else 0.; U0,U1,V1=(2.6 if sa<0 else 1.8)+B,1.8+B,(1.2 if sb<0 else 1.85+B); R_=[float(ground(*at(a+i*(U0 if i<0 else U1),b+j*V1))) for i in (-1,0,1) for j in (-1,0,1)]; top=max(R_)+.4; bot=min(R_)-1.2
            lv=[y-.3 for y in ((LOW+RINGS) if sb<0 else RINGS)]; lv=[y for y in lv if y>top+3.]
            on=box('foundation',f'{n}.foot',(a-U0,a+U1),(b-V1,b+V1),bot,top,'rock',CONC,mat=0,g=n,anchor=True,clear=['d.terrace*','d.spa*','d.nexttall*'])
            on=box('foundation',f'{n}.plate',(a-1.15,a+1.15),(b-1.15,b+1.15),top,top+.35,on,g=n,strong='steel',fix=[on],clear=[f'{G}.*']); y=top+.35
            for k,t in enumerate(lv): on=box('column',f'{n}.{k}',(a-SET['leg']/2,a+SET['leg']/2),(b-SET['leg']/2,b+SET['leg']/2),y,t,on,g=n,strong='steel',fix=[on]); LEGS.setdefault(n,[]).append((y,t,on)); y=t
def post(sa,sb,y): return next((i for y0,y1,i in LEGS.get(leg_of(sa,sb),()) if y0-.01<=y<=y1+.01),None)
def brace(id,p,q,on,t=None):
    """a steel diagonal from leg to leg: p and q are (a,b,y)"""
    t=t or (SET['mid'] if SET['lo']<(p[2]+q[2])/2<SET['hi'] else SET['br']); e=[(lambda w:(w[0],y,w[1]))(at(a,b)) for a,b,y in (p,q)]; m=tuple((i+j)/2 for i,j in zip(*e))
    return add('raker',id,m,(math.dist(*e),t,t),0,on=on,mat=3,col=IRON_,g=id,dist=DI,strong='steel',ends3=tuple(e),fix=list(on),clear=[f'{G}.*'])
def rings():
    """at every ring two long beams inside the legs, which reach out to the rails, two short ones under them, and a diagonal in each face of the storey below"""
    for k,y in enumerate(RINGS):
        t=y-.3; deck=y in DECKS or y in TIES or k==0; xw=SET['hw'] if y in TIES+(145.,) or k==0 else SET['xw']; w=[post(sa,1,t-.4) for sa in (-1,1)]
        for sb in (-1,1): p=[post(sa,sb,t-.4) for sa in (-1,1)]; box('beam',f'{G}.r{k}.x{"g" if sb<0 else "c"}',(-7.4 if y in DECKS else -4.45,12.4),((sb*3.05)-(xw if sb>0 else 0.),(sb*3.05)+(0. if sb>0 else xw)),t-(SET['xh'] if deck else SET['ring']),t,p,strong='steel',fix=p,clear=[f'{G}.*'])
        for sa in (-1,1): p=[post(sa,sb,t-1.) for sb in (-1,1)]; box('beam',f'{G}.r{k}.y{"w" if sa<0 else "e"}',(sa*H-.3,sa*H+.3),(-3.05,3.05),t-(1.4 if deck else 2*SET['ring']),t-(.8 if deck else SET['ring']),p,strong='steel',fix=p,clear=[f'{G}.*'])
        x=[f'{G}.r{k}.xg',f'{G}.r{k}.xc']; box('beam',f'{G}.r{k}.arm',(11.75,12.35),(-7.4,3.05),t-(1.4 if deck else 2*SET['ring']),t-(.8 if deck else SET['ring']),x,strong='steel',fix=x,clear=[f'{G}.*'])      # carries the two rails
        if SET['flat']:      # flat diagonals: the props and struts push on one leg only, and the ring has to hand it on to the other three
            z=t-2.9; q=H-.3; e=HB-.3; brace(f'{G}.r{k}.flat',(-q,e,z),(q,-e,z),[post(-1,1,z),post(1,-1,z)],SET['flat'])
            if SET['flat']>.55 or y in (0.,-13.,80.,145.)+TIES: z=t-3.6; brace(f'{G}.r{k}.flat2',(-q,-e,z),(q,e,z),[post(-1,-1,z),post(1,1,z)],SET['flat'])
    for k,(y0,y1) in enumerate(zip(RINGS,RINGS[1:])):
        lo,hi=y0+.9,y1-2.3; f=1 if k%2 else -1; q=H-.3
        for sb in (-1,1): brace(f'{G}.d{k}.x{"g" if sb<0 else "c"}',(-f*q,sb*HB,lo),(f*q,sb*HB,hi),[post(-f,sb,lo),post(f,sb,hi)])
        for sa in (-1,1): brace(f'{G}.d{k}.y{"w" if sa<0 else "e"}',(sa*H,-f*(HB-.3),lo),(sa*H,f*(HB-.3),hi),[post(sa,-f,lo),post(sa,f,hi)])
    for k,y in enumerate(LOW):      # the two legs that go down to the ledge over the gorge
        p=[post(sa,-1,y-.7) for sa in (-1,1)]; box('beam',f'{G}.l{k}.x',(-3.55,3.55),(-HB-.25,-HB+.25),y-1.1,y-.3,p,strong='steel',fix=p,clear=[f'{G}.*'])
    for k,(y0,y1) in enumerate(zip(LOW,LOW[1:]+RINGS[:1])): f=1 if k%2 else -1; q=H-.3; brace(f'{G}.c{k}',(-f*q,-HB,y0+.5),(f*q,-HB,y1-2.),[post(-f,-1,y0+.5),post(f,-1,y1-2.)])
def rail_(p,q,y,h=1.1):
    """paints a hand rail"""
    L=math.dist(p,q); n=max(1,round(L/1.6)); e=lambda t,o:(p[0]+(q[0]-p[0])*t,y+o,p[1]+(q[1]-p[1])*t)
    for o in (h,h*.55): DR.append((2,e(0,o),e(1,o),.035,3,DARK,0,(),DI,None))
    for i in range(n+1): DR.append((2,e(i/n,0),e(i/n,h),.03,3,DARK,0,(),DI,None))
def decks():
    for k,y in enumerate(RINGS):
        if y not in DECKS: continue
        x=[f'{G}.r{k}.xg',f'{G}.r{k}.xc']; id=box('slab',f'{G}.deck{DECKS.index(y)}',(-7.4,10.5),(-3.,3.),y-.3,y,x,(.16,.13,.11),strong='steel',rho=4.,walk=True,fix=x,clear=[f'{G}.*'])      # an open grating on ribs
        rail_(at(10.4,-2.9),at(10.4,2.9),y); rail_(at(-7.3,-2.9),at(-7.3,2.9),y); rail_(at(-7.3,-2.9),at(-4.6,-2.9),y); rail_(at(-3.4,-2.9),at(3.4,-2.9),y); rail_(at(4.6,-2.9),at(10.4,-2.9),y); rail_(at(4.6,2.9),at(10.4,2.9),y)
        for a in (-5.8,0.,7.5): X,Z=at(a,-2.7); lamp(X,y+2.6,Z,(1.,.62,.28),3.,DI)
        if y<140:
            for a,b in ((9.2,-1.6),(8.3,1.9)): X,Z=at(a,b); person(X,y,Z)
def rails():
    """two rails on the side of the mast, 1 m from the car. A length to each arm, bolted there in its middle, 3 cm short of the next: in one piece they were a fifth leg of the mast, the outermost one, and the arms broke"""
    c=[y-.3-(1.1 if y in DECKS+TIES+RINGS[:1] else 1.5*SET['ring']) for y in RINGS]; e=[CAR_FOOT]+[(p+q)/2 for p,q in zip(c,c[1:])]+[RINGS[-1]+.6]
    for n,b in (('g',-6.8),('c',-1.8)):
        for k in range(len(RINGS)): box('column',f'{G}.rail{n}.{k}',(12.35,12.65),(b-.15,b+.15),e[k]+.015,e[k+1]-.015,[f'{G}.r{k}.arm'],(.36,.33,.30),strong='steel',fix=[f'{G}.r{k}.arm'],clear=[f'{G}.*'])
def deckbridge(n,p,q,y,w,dep,rock_end):
    """a lattice footbridge from p to q, (u,v): on a beam across the legs, and on what is at the far end"""
    P0,P1=spot(*p),spot(*q); L=math.dist(P0,P1); yw=-math.degrees(math.atan2(P1[1]-P0[1],P1[0]-P0[0])); seat_=f'{G}.b{n}.seat'
    far=n>1-SET['roof'] or n==0 and SET['street']; e=SET['frame'] if n>1 else SET['short'] if n==0 else 0.; c=lambda a,b:((P0[0]+(P1[0]-P0[0])*(a+b)/2/L),y-dep/2,(P0[1]+(P1[1]-P0[1])*(a+b)/2/L)); own=[f'{G}.*','zero.*','u.*','d.*']; at_=seat_
    if e: at_=add('beam',f'{G}.b{n}.frame',c(0,e),(e,dep,w),yw,on=[seat_],mat=22,col=IRON_,g=f'{G}.b{n}.frame',dist=DI,walk=True,rho=2.5,strong='steel',fix=[seat_] if n==0 else [],pin=[] if n==0 else [seat_],clear=own); P[-1]['truss']=True      # a steel frame on the seat: one pin alone sheared out of the lattice. The short street bridge is bolted down, on two pins it rolled over
    id=add('truss',f'{G}.b{n}',c(e,L),(L-e,dep,w),yw,on=[at_,rock_end],mat=22,col=IRON_,g=f'{G}.b{n}',dist=DI,walk=True,rho=1.6,fix=[at_] if e else [],pin=([] if e else [seat_])+([rock_end] if far else []),lean=[] if far else [rock_end],clear=own); P[-1]['truss']=True
    ux,uz=(P1[0]-P0[0])/L,(P1[1]-P0[1])/L; rods((P0[0],y-dep/2-.1,P0[1]),(P1[0],y-dep/2-.1,P1[1]),w-.2,dep-.4,.14); m=round(L/2.2)
    for i in range(m): t=(i+.5)*L/m; dress((P0[0]+ux*t,y-.05,P0[1]+uz*t),(L/m-.06,.1,w),yw,3,(.17,.14,.12) if i%5 else (.24,.17,.11),dist=DI)
    for o in (-w/2+.05,w/2-.05): rail_((P0[0]-uz*o,P0[1]+ux*o),(P1[0]-uz*o,P1[1]+ux*o),y)
    rn=random.Random(n)
    for i in range(1,max(2,int(L/11))): t=i*L/max(2,int(L/11)); lamp(P0[0]+ux*t-uz*(w/2-.3),y+2.7,P0[1]+uz*t+ux*(w/2-.3),(1.,.62,.28),2.2,DI); person(P0[0]+ux*(t+1.5)-uz*rn.uniform(-.6,.6),y,P0[1]+uz*(t+1.5)+ux*rn.uniform(-.6,.6),rn)
    return id
def seat_beam(n,y,dep,a0=-4.6,a1=4.6):
    t=y-dep; p=[post(sa,1,t-.4) for sa in (-1,1)]; return box('beam',f'{G}.b{n}.seat',(a0,a1),(3.95,3.95+SET['seat']),t-.9,t,p,strong='steel',fix=p,clear=[f'{G}.*'])
def abutment(n,p,y,yw,w=3.4,d=3.4,anchor=True):
    """a block let into the hill, its top at y; the bridge ends on it"""
    x,z=spot(*p); r=math.radians(yw); R_=[float(ground(x+i*w/2*math.cos(r)+j*d/2*math.sin(r),z-i*w/2*math.sin(r)+j*d/2*math.cos(r))) for i in (-1,0,1) for j in (-1,0,1)]; bot=max(min(R_)-1.,y-9.)
    return add('foundation',f'{G}.b{n}.block',(x,(bot+y)/2,z),(w,y-bot,d),yw,on='rock',mat=0,col=CONC,g=f'{G}.b{n}.block',dist=DI,clear=['zero.*','u.*','d.*'],**(dict(anchor=True,**(dict(bolts=[((x+math.cos(r)*(w/2+2.),y-1.7,z-math.sin(r)*(w/2+2.)),(4.,3.,d),yw)]) if n>1 else {})) if anchor else {}))
def bridges():
    yw=lambda p,q:-math.degrees(math.atan2(spot(*q)[1]-spot(*p)[1],spot(*q)[0]-spot(*p)[0])); mu,mv=MAST
    p,q=(mu-6.,mv+3.1),(-38.2,-5.6); d=1.; seat_beam(0,0.,d,-7.6,4.6); deckbridge(0,p,q,0.,2.2,d,abutment(0,q,-d,yw(p,q),2.6,3.))                                 # to the start's street
    p,q=(mu-6.,mv+3.1),(-50.2,4.4); d=1.9; seat_beam(1,43.,d,-7.6,4.6); deckbridge(1,p,q,43.,2.2,d,'u.E3c3l2')                                                       # lies on the flat roof at 41.1; the bridge is 1.9 m deep and lies on it
    p,q=(mu,mv+3.1),(-30.2,34.6); d=3.2; seat_beam(2,80.,d); deckbridge(2,p,q,80.,3.,d,abutment(2,(-30.1,33.),80.-d,yw(p,q),3.2,4.))                                   # to the tower road
    p,q=(mu-1.,mv+3.1),(-42.,48.6); d=3.8; seat_beam(3,145.,d); deckbridge(3,p,q,145.,3.2,d,abutment(3,(-41.7,47.2),145.-d,yw(p,q),3.2,4.2))                         # to the ground before the upper city's staff room
def ties():
    """level lattice ties to the cliff, one to each side, at two heights: they hold the mast both ways and lift nothing. Props that lean pulled one leg out of the ground. At the mast a steel shoe on the leg, in the cliff a block bolted to the rock behind it"""
    for k,t in enumerate(TIES):
        for n,sa,az in (('w',-1,-49.),('e',1,12.)):
            y=t-1.6; l=post(sa,1,y); X,Z=at(sa*H,HB); a=math.radians(az); q=(MAST[0]+sa*H,MAST[1]+HB); d=(math.sin(a),math.cos(a)); f=lambda m:spot(q[0]+d[0]*m,q[1]+d[1]*m)
            m=next(v/4 for v in range(24,400) if min(float(ground(*(lambda p:(p[0]+i,p[1]+j))(f(v/4)))) for i in (-1.6,0,1.6) for j in (-1.6,0,1.6))>=y+1.5); w=SET['prop']; e=f(m); yw=-math.degrees(math.atan2(e[1]-Z,e[0]-X))      # there the rock is all round the block
            g=f'{G}.tie{k}{n}'; c=f(SET['leg']/2+.55); sh=add('beam',g+'.shoe',(c[0],y,c[1]),(1.8,w+.8,w+.3),yw,on=[l],mat=3,col=IRON_,g=g+'.shoe',dist=DI,strong='steel',rho=5.,fix=[l],clear=[f'{G}.*'])
            c=f(m); B_=4.2; bl=add('foundation',g+'.block',(c[0],y,c[1]),(3.,B_,B_),yw,on='rock',mat=0,col=CONC,g=g+'.block',dist=DI,anchor=True,bolts=[((f(m+3.5)[0],y,f(m+3.5)[1]),(4.,B_,B_),yw)],clear=['zero.*','u.*','d.*'])
            p,q_=f(SET['leg']/2+1.2),f(m-1.3); p,q_=(p[0],y,p[1]),(q_[0],y,q_[1]); add('raker',g,tuple((i+j)/2 for i,j in zip(p,q_)),(math.dist(p,q_),w,w),0,on=[sh,bl],mat=22,col=IRON_,g=g,dist=DI,truss=True,ends3=(p,q_),fix=[sh,bl],clear=[f'{G}.*','u.*','zero.*','d.*']); rods(p,q_,w-.2,w-.2,.15)
def struts():
    """two short steel struts from the leg by the cliff to blocks in the cliff face, just under the start's street"""
    for n,(u,v) in enumerate(((-41.2,-8.2),(-35.8,-4.6))):
        y=-4.4-1.9*n; x,z=spot(u,v); l=post(-1,1,y); X,Z=at(-H,HB); d=math.hypot(x-X,z-Z); yw=-math.degrees(math.atan2(z-Z,x-X)); ux,uz=(x-X)/d,(z-Z)/d; R_=[float(ground(x+i*1.7,z+j*1.7)) for i in (-1,0,1) for j in (-1,0,1)]
        bl=add('foundation',f'{G}.strut{n}.block',(x,(y+1.+min(min(R_)-1.,y-2.))/2,z),(3.4,y+1.-min(min(R_)-1.,y-2.),3.4),yw,on='rock',mat=0,col=CONC,g=f'{G}.strut{n}.block',dist=DI,anchor=True,clear=['zero.*','d.*','u.*',f'{G}.*'])
        t=SET['strut']; pl=add('beam',f'{G}.strut{n}.plate',(x-ux*1.5,y,z-uz*1.5),(.4,1.9,2.3),yw,on=[bl],mat=3,col=IRON_,g=f'{G}.strut{n}.plate',dist=DI,strong='steel',fix=[bl],clear=[f'{G}.*','zero.*','d.*','u.*']); p,q=(X+ux*.3,y,Z+uz*.3),(x-ux*1.4,y,z-uz*1.4); add('raker',f'{G}.strut{n}',tuple((i+j)/2 for i,j in zip(p,q)),(math.dist(p,q),t,t),0,on=[l,pl],mat=3,col=IRON_,g=f'{G}.strut{n}',dist=DI,strong='steel',ends3=(p,q),fix=[l,pl],clear=[f'{G}.*','zero.*','d.*','u.*'])
def foot():
    """the Company's landing at the foot, over the gorge: a grating on arms, and a gate that is shut"""
    y=CAR_FOOT; k=LOW.index(y); p=[post(sa,-1,y-1.) for sa in (-1,1)]
    arms=[box('beam',f'{G}.foot.arm{e}',(sa*H-.3,sa*H+.3),(-7.0,-3.95),y-1.6,y-.8,[p[e]],strong='steel',fix=[p[e]],clear=[f'{G}.*']) for e,sa in enumerate((-1,1))]
    st=[brace(f'{G}.foot.strut{e}',(sa*H,-6.4,y-1.5),(sa*H,-3.8,y-6.),[post(sa,-1,y-6.)]) for e,sa in enumerate((-1,1))]
    for e in (0,1): P[IX[st[e]]]['fix'].append(arms[e])
    sl=[box('beam',f'{G}.foot.x{e}',(-4.4,11.6),(b-.25,b+.25),y-.8,y-.2,arms,strong='steel',fix=arms,clear=[f'{G}.*']) for e,b in enumerate((-6.7,-4.3))]
    box('slab',f'{G}.foot.deck',(-4.4,11.5),(-7.,-4.),y-.2,y,sl,(.16,.13,.11),strong='steel',rho=4.,walk=True,fix=sl,clear=[f'{G}.*'])
    rail_(at(-4.3,-6.9),at(11.4,-6.9),y); rail_(at(-4.3,-4.1),at(-4.3,-6.9),y); rail_(at(-4.3,-4.1),at(11.4,-4.1),y)
    x,z=at(11.35,-5.5); dress((x,y+1.2,z),(.08,2.4,2.8),A,3,(.30,.05,.04),dist=DI); [dress((*at(11.3,-5.5+o),)[:1]+(y+1.2,)+(at(11.3,-5.5+o)[1],),(.12,2.4,.12),A,3,DARK,dist=DI) for o in (-1.4,0.,1.4)]; x,z=at(5.,-5.5); lamp(x,y+2.6,z,(1.,.45,.2),3.,DI)
def head():
    """the low staff room beside the top landing: steel sheets on the grating, open to the car, a door to the bridge; over it the wheels"""
    y=145.; k=RINGS.index(y); d=f'{G}.deck3'; w=dict(strong='steel',mat=9,rho=6.); c=(.34,.36,.33); a0,a1,h=1.4,10.4,2.6; wl=[]
    for n,a,b in (('g',(a0,a1),(-2.95,-2.8)),('c',(a0,a1),(2.8,2.95)),('w0',(a0,a0+.15),(-2.75,.6)),('w1',(a0,a0+.15),(1.9,2.75))): wl.append(box('wall',f'{G}.room.{n}',a,b,y,y+h,[d],c,g=f'{G}.room',fix=[d],clear=[f'{G}.leg*',f'{G}.d*',f'{G}.r*.*'],**w))
    box('slab',f'{G}.room.roof',(a0-.1,a1),(-3.,3.),y+h,y+h+.2,wl,(.20,.17,.15),g=f'{G}.room',strong='steel',rho=6.,fix=wl,clear=[f'{G}.leg*',f'{G}.d*',f'{G}.r*.*'])
    x,z=at(6.,0.); lamp(x,y+2.3,z,(1.,.82,.55),5.,DI); x,z=at(a0-.05,2.35); dress((x,y+2.0,z),(.1,.3,.9),A,13,(1.,.22,.06),em=1.6,dist=DI)
    t=RINGS[-1]
    for b in (-6.8,-1.8): x,z=at(12.1,b); dress((x,t+.5,z),(1.8,1.8,.35),A,3,DARK,dist=DI)      # the wheels
    x,z=at(12.1,-4.3); dress((x,t+.3,z),(.3,.3,5.6),A,3,DARK,dist=DI); x,z=at(0.,0.); dress((x,t+.85,z),(8.4,2.3,6.2),A,9,(.30,.20,.15),dist=DI)
    X=(-1.5,1.5)
    for a in X: p,q=at(a,-4.6),at(a,-4.6); DR.append((2,(p[0],t+.4,p[1]),(q[0],64.,q[1]),.05,3,DARK,0,(),DI,None))
    x,z=at(0.,-4.6); dress((x,61.5,z),(3.8,5.,.8),A,3,(.13,.10,.09),dist=DI)      # the counterweight, on the gorge side of the mast
    for y_ in (-20.,20.,60.,100.,140.): x,z=at(5.2,-4.1); dress((x,y_,z),(.25,.25,.25),A,13,(1.,.12,.05),em=3.,dist=DI)
LEGS={}
from ground import ground
def build(): LEGS.clear(); begin('under'); legs(); rings(); decks(); rails(); bridges(); ties(); SET['tie'] and struts(); foot(); head()
