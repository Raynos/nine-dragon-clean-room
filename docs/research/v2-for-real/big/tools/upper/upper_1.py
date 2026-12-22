# ================================================================================================ 0b. the street at standing height. The kit is life.py, the under city's; this only adds what the upper city has and the under city has not: sun, bright cloth, glass and money, old people at cards, birds
import life
SUN=[(.78,.16,.08),(.85,.48,.05),(.80,.66,.10),(.10,.42,.44),(.12,.34,.58),(.66,.62,.52),(.20,.46,.18),(.74,.22,.34)]
life.RAG[:]=[(.62,.12,.07),(.70,.38,.05),(.66,.52,.10),(.08,.34,.36),(.10,.26,.46),(.56,.53,.45),(.16,.36,.15),(.58,.18,.28)]          # my copy only: cloth that has seen the sun
CLOTHES=[(.05,.05,.06),(.16,.15,.14),(.44,.42,.38),(.07,.09,.13),(.40,.10,.07),(.10,.24,.30),(.46,.34,.12)]
LIFE=[]                                                   # stretches of DR that the 5 kPa of crowd already pays for
def paid(fn):
    def run(*a,**k): n=len(DR); r=fn(*a,**k); LIFE.append((n,len(DR))); return r
    return run
@paid
def person(x,y,z,rn=R,col=None,umb=None):                 # everybody up here is one of the kit's people, with arms, legs and hair
    if any(abs(y+1.6-e[1])<2 and math.hypot(x-e[0],z-e[2])<2.2 for e in EYES): return
    b=life.Bay(lambda u,d:(x+u,z+d),y,0,where(x,y,z),rn); life.body(b,0,0)
kit.person=person
def parasol(b,u,d,r=1.3):
    c=b.rn.choice(SUN); b.rod((u,0,d),(u,2.5,d),.03,3,(.6,.58,.52)); b.rod((u,0,d),(u,.12,d),.26,0,(.4,.4,.38))
    for q in range(4): b.rod((u,2.12+q*.11,d),(u,2.24+q*.11,d),r*(1-q*.24),14,c if q%2==0 else (.80,.76,.66))
def cards(b,u,d):
    """four old people and a game, under a parasol"""
    rn=b.rn; b.box(u,.68,d,(.82,.04,.82),12,(.10,.30,.20)); [b.rod((u+e,0,d+g),(u+e,.67,d+g),.02,3,life.IRON) for e in (-.34,.34) for g in (-.34,.34)]; keep_=life.RAG[:]
    for e,g,t in ((0,-.78,0),(0,.78,180),(-.78,0,90),(.78,0,270)): life.stool(b,u+e,d+g); life.body(b,u+e,d+g,sit=True,turn=t); b.ball(u+e,1.225,d+g,(.118,.085,.122),12,(.46,.45,.42))
    for _ in range(12): b.box(u+rn.uniform(-.3,.3),.705,d+rn.uniform(-.3,.3),(.06,.006,.09),12,(.62,.60,.54),turn=rn.uniform(0,90))
    parasol(b,u+.95,d+.7,1.7)
def birdcage(b,u,h,d):
    b.rod((u,h+.42,d),(u,h+.7,d),.008,3,life.IRON); b.rod((u,h-.01,d),(u,h+.02,d),.17,11,(.34,.20,.08)); [b.rod((u+.16*math.cos(a),h,d+.16*math.sin(a)),(u+.10*math.cos(a),h+.4,d+.10*math.sin(a)),.006,12,(.50,.34,.12)) for a in np.arange(0,6.2,.52)]; b.ball(u,h+.12,d,(.05,.06,.07),12,b.rn.choice(((.80,.62,.05),(.10,.44,.16),(.62,.14,.08))))
def striped(b,u0,u1,f,rn):
    """a striped cloth awning on arms, bright, leaning down to the street"""
    s=u1-u0; m=(u0+u1)/2; dp=min(f-.9,rn.uniform(1.1,1.9)); h=rn.uniform(2.75,3.); c=rn.choice(SUN); w_=(.82,.79,.70); n=max(3,int(s/.42))
    for i in range(n):
        u=u0+(i+.5)*s/n; k=c if i%2 else w_
        for q in range(3): b.box(u,h-q*.14,f-dp*(q+.5)/3,(s/n+.004,.05,dp/3+.03),14,k)
        b.box(u,h-.46,f-dp,(s/n+.004,.26,.02),14,k)
    for e in (-1,1): b.rod((m+e*(s/2-.06),h-.75,f),(m+e*(s/2-.06),h-.34,f-dp+.03),.016,3,life.IRON)
_ground=life.ground_
def ground_dry(b,w,f,rn):
    """the kit's patched floor, but up here most puddles have dried"""
    n=len(DR); _ground(b,w,f,rn); DR[n:]=[q for q in DR[n:] if not (q[0]==4 and q[4]==7 and rn.random()<.8)]
life.ground_=ground_dry
class Leaning(life.Bay):
    """the same people, tipped back against a post or a wall"""
    def p(s,u,h,d): x,z=s.at(u-.17*h*math.sin(s.a),d-.17*h*math.cos(s.a)); return (float(x),float(s.y+h),float(z))
def leaning(b,u,d,turn): q=Leaning(b.at,b.y,b.yw,b.dd,b.rn); q.a=math.radians(turn); life.body(q,u,d,turn=turn)
class Small(life.Bay):
    def p(s,u,h,d): x,z=s.at(s.u+(u-s.u)*.62,s.d+(d-s.d)*.62); return (float(x),float(s.y+h*.62),float(z))
    def rod(s,a,b,r,*k,**q): life.Bay.rod(s,a,b,r*.66,*k,**q)
    def ball(s,u,h,d,r,*k,**q): life.Bay.ball(s,u,h,d,tuple(v*(.72 if h>1.3 else .64) for v in r),*k,**q)
    def box(s,u,h,d,size,*k,**q): life.Bay.box(s,u,h,d,tuple(v*.62 for v in size),*k,**q)
def child(b,u,d,turn): q=Small(b.at,b.y,b.yw,b.dd,b.rn); q.u,q.d=u,d; life.body(q,u,d,turn=turn)
def paper_kite(b,u,h,d,s,rn,turn=0,flat=False,tail=True):
    """a diamond of paper in two colours on two sticks, with a tail; flat = lying on a table"""
    c,c2=rn.sample(SUN+[(.80,.76,.66)],2); n=21
    for i in range(n):
        t=(i-(n-1)/2)/((n-1)/2); w=s*(1-abs(t))*.95+.03; e=t*s*.62
        for q in (-1,1): (b.box(u+q*w/4,h,d+e,(w/2,.012,s*1.24/n),14,c if q>0 else c2) if flat else b.box(u+q*w/4*math.cos(math.radians(turn)),h+e,d-q*w/4*math.sin(math.radians(turn)),(w/2,s*1.24/n+.004,.014),14,c if q>0 else c2,turn=turn))
    if not flat: b.rod((u,h-s*.62,d-.015),(u,h+s*.62,d-.015),.012,11,(.42,.28,.12))
    if tail and not flat:
        p=(u,h-s*.62,d)
        for i in range(4): q=(p[0]+rn.uniform(-.12,.12),p[1]-.2,p[2]+rn.uniform(-.06,.06)); b.rod(p,q,.02,14,rn.choice((c,c2))); p=q
def kite_rack(b,u,d,rn,L=3.4):
    """a frame of bamboo as tall as a door and a half, hung with kites for sale"""
    for e in (-L/2,L/2): b.rod((u+e,0,d-.35),(u+e,2.9,d),.035,11,(.52,.38,.16)); b.rod((u+e,0,d+.35),(u+e,2.9,d),.035,11,(.52,.38,.16))
    for h in (1.55,2.85): b.rod((u-L/2-.2,h,d),(u+L/2+.2,h,d),.03,11,(.52,.38,.16))
    for h,z in ((2.15,-.06),(.95,-.2)):
        for i in range(4): paper_kite(b,u-L/2+(i+.5)*L/4,h+rn.uniform(-.06,.06),d+z,rn.uniform(.66,.84),rn,turn=rn.uniform(-9,9))
def patched(f,L,v0,v1,y,dd,rn):
    """a floor nobody laid in one go: slabs of every size and age, joints that do not meet, one drain with bars. Dry"""
    u=-L/2
    while u<L/2-.05:
        w=min(rn.uniform(1.1,2.7),L/2-u); w=L/2-u if L/2-u-w<.6 else w; v=v0
        while v<v1-.05:
            d=min(rn.uniform(1.,3.1),v1-v); d=v1-v if v1-v-d<.6 else d; k=rn.random(); t=rn.uniform(0,.022); db(f,u+w/2,v+d/2,y-.06,y+t,w-.018,d-.018,0 if k<.7 else 2 if k<.93 else 3,rn.choice(((.30,.28,.25),(.25,.235,.21),(.34,.31,.27),(.22,.20,.18),(.29,.23,.18),(.24,.26,.25))) if k<.93 else (.20,.17,.14),dist=dd); v+=d
        u+=w
def birds(x,y,z,n,rn,r=9.):
    for _ in range(n):
        a=rn.uniform(0,6.28); q=rn.uniform(1,r); p=(x+q*math.cos(a),y+rn.uniform(-3,4),z+q*math.sin(a)); t=rn.uniform(0,6.28); w=rn.uniform(.22,.34); l=(math.cos(t),math.sin(t)); up=rn.uniform(-.06,.16); c=rn.choice(((.75,.74,.70),(.16,.16,.17),(.45,.44,.42)))
        DR.append((4,p,(.07,.05,.07),0,12,c,0,(),where(*p),None)); [pipe(p,(p[0]+e*w*l[0],p[1]+up,p[2]+e*w*l[1]),.022,c,12) for e in (-1,1)]
def openings(w,rn,lo=2.9,hi=4.4):
    n=max(1,round((w-.3)/rn.uniform(lo,hi))); s=(w-.3)/n; return [(-w/2+.15+i*s+.09,-w/2+.15+(i+1)*s-.09) for i in range(n)]
@paid
def shopfront(f,id,w,y,H,dd,rn,walk=3.2,style='sun',busy=1.,carve_=True,R_=2.2,lift=.085):
    """the street in front of one house: open shops, cloth, wires, things on the ground, a clear line. walk = how much pavement it has"""
    y+=0. if abs(y-K.ADECK)<.05 and abs(f.z-K.AZ)<12 else lift; ops=openings(w,rn) if carve_ and life.carve(id,R_) else []; at=lambda u,d:f(u,d-walk); b=life.Bay(at,y,f.yw,dd,rn)
    if style=='rich': return rich_front(b,w,walk,ops,rn)
    if walk<2.2: [life.shop(b,u0,u1,walk,R_,rn) for u0,u1 in ops]; [striped(b,u0,u1,walk,rn) for u0,u1 in ops if walk>1.9 and rn.random()<.7]; return
    if style in('gold','both'):                          # a street with shops on both sides: everything stands against the houses, and the middle is the way through
        n_=len(DR); life.ground_(b,w,walk,rn); DR[n_:]=[r for r in DR[n_:] if not (r[0]==0 and abs(r[2][1]-.12)<1e-6)]; [life.shop(b,u0,u1,walk,R_,rn) for u0,u1 in ops]; life.ceiling(b,w,walk,min(H,9.),rn,ops or [(-w/2+.2,w/2-.2)]); along(b,w,walk,rn,busy)
    else: life.bay(at,w,y,walk,min(H,9.),f.yw,dd,rn,ops,R_,busy)
    for u0,u1 in ops:
        if rn.random()<.62: striped(b,u0,u1,walk,rn)
        if rn.random()<.30: birdcage(b,rn.uniform(u0+.3,u1-.3),2.25,walk-rn.uniform(.35,.8))
    if style=='gold': [b.ball(u,2.75,walk-1.5,(.17,.21,.17),13,(1.,.30,.10),1.8) for u in np.arange(-w/2+.5,w/2,1.3)]
def along(b,w,f,rn,busy=1.):
    """what stands in front of the shops, no more than 1.5 m out"""
    u=-w/2+.4
    while u<w/2-.4:
        k=rn.random(); d=f-rn.uniform(.35,.5)
        if k<.13 and u<w/2-2.2 and f>2.4: life.cart(b,u+1.,f-1.15); u+=2.9
        elif k<.30 and u<w/2-1.5: life.table(b,u+.6,f-.6); u+=2.
        elif k<.30+.58*busy: rn.choice(life.SMALL)(b,u,d); u+=rn.uniform(.5,.9)
        else: u+=rn.uniform(.6,1.5)
    v=-w*.45
    while v<w*.45:
        if rn.random()<.36*busy: life.body(b,v,f-rn.uniform(1.6,2.1),turn=rn.choice((90,270))+rn.uniform(-25,25))
        v+=rn.uniform(1.2,2.)
def rich_front(b,w,f,ops,rn):
    """money: clear glass, stone, brass, one thing in each window, a clipped tree, a doorman, and room to walk"""
    brass=(.62,.44,.16); stone=(.52,.50,.46); light=(1.,.80,.52)
    b.box(0,.012,f/2,(w,.024,f),2,stone); [b.box(u,.026,f/2,(.05,.006,f),3,brass) for u in np.arange(-w/2+1.5,w/2,3.)]; b.box(0,3.25,f-.08,(w-.2,.42,.14),0,(.10,.09,.09)); b.box(0,3.25,f-.17,(min(w*.5,3.2),.24,.03),13,light,em=2.2)
    for i,(u0,u1) in enumerate(ops):
        m=(u0+u1)/2; s=u1-u0; b.box(m,.06,f+1.1,(s,.12,2.2),2,(.62,.60,.56)); b.box(m,1.5,f+2.15,(s,3.,.06),0,rn.choice(((.60,.57,.50),(.20,.10,.08),(.12,.20,.20)))); b.box(m,2.9,f+1.1,(s,.06,2.2),0,(.6,.58,.54)); [b.box(u,1.5,f+1.1,(.08,3.,2.2),0,(.5,.48,.44)) for u in (u0+.04,u1-.04)]
        b.box(m,2.78,f+1.2,(s*.7,.05,.12),13,light,em=4.); b.lamp(m,2.4,f+1.,light,3.6,8.); [b.rod((u,.1,f+.05),(u,2.9,f+.05),.03,3,brass) for u in (u0+.1,m-.55,m+.55,u1-.1)]; b.box(m,2.45,f+.05,(s-.2,.05,.05),3,brass)
        k=rn.random()
        for e in (-1,1):
            u=m+e*s*.3; b.box(u,.4,f+.9,(.55,.7,.55),12,(.66,.64,.58))
            if k<.4: b.rod((u,.76,f+.9),(u,1.25,f+.9),.13,14,rn.choice(SUN)); b.ball(u,1.42,f+.9,(.18,.16,.13),14,rn.choice(SUN)); b.ball(u,1.68,f+.9,(.09,.12,.10),12,(.62,.60,.56))
            elif k<.75: b.ball(u,.98,f+.9,(.16,.22,.16),12,rn.choice(((.10,.28,.42),(.56,.10,.08),(.70,.66,.58),brass)))
            else: b.box(u,1.1,f+.9,(.4,.6,.06),13,rn.choice(((.8,.5,.2),(.2,.5,.6),(.7,.2,.2))),em=.5)
    for u in np.arange(-w/2+1.2,w/2-.6,3.4): b.box(u,.3,f-.55,(.6,.6,.6),12,(.12,.11,.11)); b.rod((u,.6,f-.55),(u,1.3,f-.55),.035,12,(.2,.14,.08)); b.ball(u,1.62,f-.55,(.36,.42,.36),6,(.05,.14,.04))
    if ops: life.body(b,(ops[0][0]+ops[0][1])/2+.9,f-.5,turn=180)
    v=-w*.4
    while v<w*.4: rn.random()<.35 and life.body(b,v,rn.uniform(.5,f-1.3),turn=rn.choice((90,270))); v+=2.4
@paid
def square(f,L,D,y,dd,rn):
    """an open sunny place: card tables, parasols, plants, a cart, birds on the ground"""
    b=life.Bay(lambda u,d:f(u,d-D/2),y,f.yw,dd,rn); u=-L/2+1.4
    while u<L/2-1.2:
        k=rn.random(); d=rn.uniform(1.2,max(1.3,D-1.2)); (cards if k<.42 else life.table if k<.6 else parasol if k<.7 else life.cart if k<.82 and D>2.6 else life.plant)(b,u,d); u+=rn.uniform(2.,3.1)
