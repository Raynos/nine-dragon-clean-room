"""life.py: what makes a street of the under city lived in. Open shops with something in them, mess on the ground with a clear line to walk, patched floors, a crowded ceiling.
at(u,d): u along the street, d from its outer edge towards the shops, which stand at d=f. Every street calls bay().
It is all picture. The tester carries it as the 5 kPa of crowd on every deck."""
from kit import *
PLAST=[(.30,.05,.04),(.05,.10,.20),(.05,.16,.10),(.34,.23,.05),(.27,.26,.24),(.26,.25,.22),(.20,.07,.10),(.07,.17,.19)]
CARD=[(.36,.25,.14),(.42,.31,.18),(.30,.20,.12),(.24,.15,.09)]
RAG=[(.24,.05,.04),(.07,.10,.15),(.22,.15,.06),(.09,.13,.10),(.24,.22,.19),(.17,.07,.12),(.08,.15,.17),(.13,.12,.11)]
GREEN=[(.05,.12,.04),(.07,.15,.05),(.10,.16,.05),(.04,.10,.05)]
SKIN=[(.34,.22,.15),(.42,.29,.20),(.27,.17,.11)]
WARM=(1.,.66,.34); COOL=(.80,.92,1.); REDL=(1.,.28,.16); DARK=(.03,.03,.03); IRON=(.28,.28,.28); ZINC=(.31,.32,.32)


class Bay:
    """one length of street with its own axes: every place is (u, height, d)"""
    def __init__(s,at,y,yw,dd,rn): s.at,s.y,s.yw,s.dd,s.rn=at,y,yw,dd,rn
    def p(s,u,h,d): x,z=s.at(u,d); return (float(x),float(s.y+h),float(z))
    def box(s,u,h,d,size,mat,col,turn=0,em=0): dress(s.p(u,h,d),size,s.yw+turn,mat,col,em=em,dist=s.dd,seed=s.rn.randrange(9999))
    def rod(s,a,b,r,mat,col,em=0): DR.append((2,s.p(*a),s.p(*b),r,mat,col,em,(),s.dd,None))
    def ball(s,u,h,d,r,mat,col,em=0): DR.append((4,s.p(u,h,d),r,0,mat,col,em,(),s.dd,None))
    def lamp(s,u,h,d,c,i,r): x,y,z=s.p(u,h,d); lamp(x,y,z,c,i,s.dd,r)
    def wire(s,a,b,r=.014,sag=.3,n=4):
        q=[tuple(a[k]+(b[k]-a[k])*i/n-(sag*4*(i/n)*(1-i/n) if k==1 else 0) for k in range(3)) for i in range(n+1)]
        for i in range(n): s.rod(q[i],q[i+1],r,12,DARK)


# ---- people
def body(b,u,d,sit=False,busy=False,turn=None,bag=True):
    """a person: standing or walking, sitting on a stool, or bent over work"""
    rn=b.rn; c=rn.choice(RAG+[(.05,.05,.06),(.16,.15,.14),(.44,.42,.38),(.07,.09,.13)]); tr=rn.choice([(.04,.04,.05),(.08,.09,.13),(.14,.12,.10)]); sk=rn.choice(SKIN)
    a=math.radians(rn.uniform(0,360) if turn is None else turn); k=rn.uniform(.92,1.04); f=lambda q,w:(u+q*math.cos(a)+w*math.sin(a),d-q*math.sin(a)+w*math.cos(a)); hip=.46 if sit else .86*k; top=hip+.56*k
    for e in (-.09,.09):
        q=f(e,0)
        if sit: g=f(e,.42); b.rod((q[0],hip,q[1]),(g[0],hip,g[1]),.075,12,tr); b.rod((g[0],hip,g[1]),(g[0],.04,g[1]),.06,12,tr)
        else: g=f(e*1.3,rn.uniform(-.18,.18)); b.rod((q[0],hip,q[1]),(g[0],.04,g[1]),.075,12,tr)
    n=f(0,.14 if busy or sit else .02); b.ball((u+n[0])/2,(hip+top)/2-.03,(d+n[1])/2,(.185,(top-hip)/2+.05,.15),0,c); b.ball(n[0],top-.13,n[1],(.215,.10,.14),0,c); b.ball(u,hip+.02,d,(.165,.13,.145),12,tr); b.rod((n[0],top-.08,n[1]),(n[0],top+.09,n[1]),.052,12,sk); h=f(0,.22 if busy else .05)
    b.ball(h[0],top+.17,h[1],(.10,.13,.11),12,sk); b.ball(h[0],top+.23,h[1],(.112,.09,.118),12,rn.choice([(.02,.02,.02),(.02,.02,.02),(.20,.20,.19)]))
    for e in (-.21,.21):
        s=f(e,.10 if busy else 0); g=f(e*1.1,.45 if busy or rn.random()<.35 else .08); b.rod((s[0],top-.08,s[1]),(g[0],top-.45,g[1]),.044,0,c); b.ball(g[0],top-.48,g[1],(.045,.05,.045),12,sk)
    if rn.random()<.3 and bag and not busy and not sit: q=f(.27,.05); b.box(q[0],.60,q[1],(.26,.34,.12),12,rn.choice(PLAST),turn=math.degrees(a))


# ---- things on the ground
def stool(b,u,d):
    c=b.rn.choice(PLAST[:4]); b.rod((u,.40,d),(u,.45,d),.17,12,c)
    for e in (-.11,.11):
        for g in (-.11,.11): b.rod((u+e*1.2,0,d+g*1.2),(u+e,.41,d+g),.02,12,c)
def sitter(b,u,d): stool(b,u,d); body(b,u,d,sit=True)
def crates(b,u,d):
    rn=b.rn; h=0.
    for _ in range(rn.randint(1,4)):
        k=rn.random()<.5; s=(rn.uniform(.42,.62),rn.uniform(.24,.36),rn.uniform(.32,.44)); b.box(u+rn.uniform(-.05,.05),h+s[1]/2,d+rn.uniform(-.03,.03),s,0,rn.choice(PLAST if k else CARD),turn=rn.uniform(-9,9)); h+=s[1]+.01
    if rn.random()<.5:
        c=rn.choice([(.60,.22,.03),(.45,.05,.04),(.18,.34,.06),(.55,.45,.10)])
        for _ in range(6): b.ball(u+rn.uniform(-.2,.2),h+.04,d+rn.uniform(-.13,.13),(.075,.07,.075),12,c)
def bucket(b,u,d): c=b.rn.choice(PLAST); r=b.rn.uniform(.13,.24); h=b.rn.uniform(.28,.75); b.rod((u,0,d),(u,h,d),r,3,c); b.rod((u,h-.03,d),(u,h+.012,d),r*.86,12,DARK)
def gas(b,u,d): c=b.rn.choice([(.50,.10,.05),(.35,.37,.38),(.08,.22,.34)]); b.rod((u,.02,d),(u,.62,d),.15,3,c); b.ball(u,.62,d,(.15,.10,.15),3,c); b.rod((u,.68,d),(u,.80,d),.05,3,IRON)
def plant(b,u,d):
    rn=b.rn; r=rn.uniform(.12,.2); h=rn.uniform(.2,.36); b.rod((u,0,d),(u,h,d),r,12,rn.choice([(.34,.14,.07),(.44,.42,.38),(.10,.18,.30)])); tall=rn.random()<.4; g=rn.choice(GREEN)
    for _ in range(rn.randint(11,18)):
        a=rn.uniform(0,6.283); l=rn.uniform(.10,.36); t=h+rn.uniform(.2,.75)*(1.4 if tall else .8); b.rod((u,h-.02,d),(u+l*math.cos(a),t,d+l*math.sin(a)),.012,12,(.10,.13,.05)); b.ball(u+l*math.cos(a),t,d+l*math.sin(a),(rn.uniform(.05,.09),.025,rn.uniform(.03,.06)),12,g)
def bike(b,u,d):
    c=b.rn.choice(PLAST); n=dict(a=(-.52,.33),b=(-.05,.34),c=(-.17,.82),e=(.38,.86),f=(.52,.33),s=(-.2,.97),g=(.36,1.04))
    for e in (-.52,.52): b.rod((u+e,.33,d-.018),(u+e,.33,d+.018),.33,12,DARK); b.rod((u+e,.33,d-.022),(u+e,.33,d+.022),.28,3,(.16,.16,.16))
    for i,j in ('ab','ac','bc','be','ce','ef','cs','eg'): b.rod((u+n[i][0],n[i][1],d),(u+n[j][0],n[j][1],d),.02,3,c)
    b.box(u-.2,1.,d,(.26,.05,.14),12,DARK); b.rod((u+.34,1.05,d-.28),(u+.34,1.05,d+.28),.016,3,IRON)
    if b.rn.random()<.6: b.box(u-.5,.92,d,(.44,.32,.34),12,b.rn.choice(CARD+PLAST))
def hose(b,u0,u1,d):
    n=8; q=[(u0+(u1-u0)*i/n,.025,d+b.rn.uniform(-.22,.22)) for i in range(n+1)]; c=b.rn.choice([(.05,.28,.14),(.50,.36,.05),(.04,.12,.30)])
    for i in range(n): b.rod(q[i],q[i+1],.022,12,c)
def cat(b,u,d):
    c=b.rn.choice([(.02,.02,.02),(.42,.22,.08),(.40,.38,.34)]); b.ball(u,.17,d,(.20,.10,.09),12,c); b.ball(u+.2,.27,d,(.075,.07,.07),12,c); b.rod((u-.18,.18,d),(u-.36,.36,d+.05),.018,12,c)
    for e in (-.12,.12): b.rod((u+e,0,d),(u+e,.14,d),.03,12,c)
def table(b,u,d):
    rn=b.rn; b.box(u,.70,d,(.72,.03,.62),12,rn.choice([(.42,.40,.36),(.30,.08,.06),(.10,.24,.22)]))
    for e in (-.3,.3):
        for g in (-.24,.24): b.rod((u+e,0,d+g),(u+e,.69,d+g),.018,3,IRON)
    for _ in range(3): e=rn.uniform(-.28,.28); g=rn.uniform(-.2,.2); b.rod((u+e,.715,d+g),(u+e,.78,d+g),rn.uniform(.04,.08),12,(.36,.36,.34))
    for e in (-.6,.6): (sitter if rn.random()<.62 else stool)(b,u+e,d)
def cart(b,u,d):
    """a food stall on wheels: counter, pots, a cloth roof, a bare bulb, somebody cooking"""
    rn=b.rn; c=rn.choice(RAG); L=rn.uniform(1.5,2.1); b.box(u,.62,d,(L,.55,.72),3,rn.choice([(.34,.35,.35),(.30,.10,.06),(.10,.20,.22)])); b.box(u,.92,d,(L+.1,.05,.82),3,(.36,.37,.37))
    for e in (-1,1):
        b.rod((u+e*(L/2-.25),.2,d-.42),(u+e*(L/2-.25),.2,d-.36),.2,12,DARK); b.box(u,2.08,d+e*.67,(L+.5,.22,.02),14,c)
        for g in (-.36,.36): b.rod((u+e*L/2,.9,d+g),(u+e*L/2,2.18,d+g),.02,3,IRON)
    b.box(u,2.2,d,(L+.5,.05,1.35),14,c)
    for q in range(3): v=u-L*.32+q*L*.3; b.rod((v,.94,d),(v,1.12+rn.uniform(0,.14),d),rn.uniform(.13,.2),3,(.42,.42,.41))
    for q in range(5): b.ball(u-L*.42+q*L*.2,1.9,d-.3,(.06,.14,.05),12,rn.choice([(.36,.13,.04),(.42,.20,.06),(.40,.05,.04)]))
    b.ball(u,1.98,d,(.05,.06,.05),13,WARM,6.); b.lamp(u,1.8,d,WARM,2.6,8.); body(b,u+rn.uniform(-.3,.3),d+.68,busy=True,turn=180)


# ---- the shops
def shutter(b,m,w,h0,h1,d):
    b.box(m,(h0+h1)/2,d,(w,h1-h0,.05),3,ZINC); h=h0+.15
    while h<h1: b.box(m,h,d-.03,(w,.03,.02),3,(.16,.17,.17)); h+=.26
def shop(b,u0,u1,f,R,rn):
    """an open room between two walls, R metres deep behind f: shut, a home, or a shop at work"""
    w=u1-u0; m=(u0+u1)/2; k=rn.random(); H=2.95; light=rn.choice((WARM,WARM,COOL,(1.,.80,.56),(.72,1.,.80))); wall=rn.choice([(.20,.24,.21),(.26,.23,.18),(.22,.14,.11),(.18,.21,.23),(.28,.27,.24)])
    b.box(m,.06,f+R/2,(w-.02,.12,R),2 if rn.random()<.5 else 0,rn.choice([(.30,.30,.28),(.26,.18,.14),(.20,.28,.26),(.36,.34,.30)])); b.box(m,H/2,f+R-.03,(w,H,.06),0,wall); b.box(m,H-.03,f+R/2,(w,.06,R),0,(.26,.25,.23))
    for u in (u0+.04,u1-.04): b.box(u,H/2,f+R/2,(.08,H,R),0,wall)
    if k<.12:                                                                                      # shut for the night, bills stuck on it
        shutter(b,m,w-.1,.1,2.85,f+.12)
        for _ in range(3): b.box(rn.uniform(u0+.4,u1-.4),rn.uniform(1.,1.9),f+.07,(.3,.42,.01),12,rn.choice([(.50,.46,.36),(.52,.12,.08),(.46,.42,.14)]))
        return
    if k<.28:                                                                                      # a home: a door with a grille, a lit window, shoes, a small red shrine
        b.box(m,1.42,f+.35,(w-.1,2.75,.12),0,wall); q=m-w*.18; b.box(q,1.12,f+.27,(.92,2.,.06),12,rn.choice([(.10,.20,.16),(.26,.10,.07),(.12,.15,.24)])); b.box(q,2.32,f+.26,(.5,.3,.02),12,(.55,.06,.04))
        for i in range(-3,4): b.rod((q+i*.14,.13,f+.14),(q+i*.14,2.1,f+.14),.012,3,IRON)
        if w>2.4:
            b.box(m+w*.24,1.62,f+.27,(.9,.9,.04),13,light,em=.75)
            for i in range(-2,3): b.rod((m+w*.24+i*.18,1.15,f+.18),(m+w*.24+i*.18,2.1,f+.18),.012,3,IRON)
        b.box(q+.72,.34,f+.2,(.26,.4,.2),13,REDL,em=.8)
        for i in range(3): b.box(q-.55+i*.13,.17,f+.12,(.09,.07,.24),12,rn.choice([DARK,(.30,.05,.05),(.35,.33,.30)]))
        return
    b.box(m+rn.uniform(-.2,.2)*w,H-.16,f+R*.5,(min(1.2,w*.45),.06,.08),13,light,turn=rn.choice((0,90,90)),em=2.6); b.lamp(m,H-.5,f+R*.45,light,3.6,8.); shelf=rn.choice([(.20,.12,.07),IRON,(.14,.20,.20)])
    for i in range(4):                                                                             # shelves right up the back, all full
        h=.62+i*.58; b.box(m,h,f+R-.24,(w-.2,.035,.38),12,shelf); v=u0+.18
        while v<u1-.2:
            g=rn.uniform(.10,.30); t=rn.uniform(.14,.42); c=rn.choice(PLAST+CARD+CARD+RAG); r=rn.random()
            if r<.35: b.rod((v+g/2,h+.02,f+R-.24),(v+g/2,h+.02+t,f+R-.24),min(.09,g/2),12,c)
            elif r<.93: b.box(v+g/2,h+.02+t/2,f+R-.24,(g*.92,t,.28),0,c)
            v+=g+.015
    cu=m+rn.uniform(-.16,.16)*w; cw=w*rn.uniform(.5,.72); b.box(cu,.58,f+.42,(cw,.92,.55),12,rn.choice([(.22,.13,.07),ZINC,(.12,.22,.22),(.34,.10,.06)])); b.box(cu,1.06,f+.42,(cw+.06,.04,.62),3,(.34,.34,.33))
    for _ in range(int(cw*4)): t=rn.uniform(.08,.30); b.box(cu+rn.uniform(-.46,.46)*cw,1.08+t/2,f+rn.uniform(.24,.58),(rn.uniform(.1,.26),t,rn.uniform(.1,.22)),12,rn.choice(PLAST+CARD))
    kind=rn.random()
    if kind<.72:                                                                                   # hooks along the front: ducks, sausages, clothes or pans
        b.rod((u0+.1,2.42,f+.22),(u1-.1,2.42,f+.22),.018,3,IRON)
        for i in range(int(w/.30)):
            v=u0+.22+i*.30
            if rn.random()<.18: continue
            if kind<.26: b.ball(v,2.14,f+.22,(.09,.24,.07),12,rn.choice([(.38,.12,.03),(.44,.18,.05),(.30,.08,.03)]))
            elif kind<.42: b.rod((v,2.40,f+.22),(v,2.40-rn.uniform(.25,.5),f+.22),.03,12,rn.choice([(.34,.05,.04),(.46,.30,.10),(.40,.38,.30)]))
            elif kind<.58: b.box(v,2.05,f+.22,(.26,rn.uniform(.55,.75),.05),14,rn.choice(RAG+PLAST))
            else: b.rod((v,2.26,f+.20),(v,2.26,f+.24),.14,3,(.36,.35,.33))
    if rn.random()<.72: body(b,cu+rn.uniform(-.2,.2)*w,f+1.05,busy=True,turn=180)
    if rn.random()<.28: shutter(b,m,w-.12,rn.uniform(1.3,2.),2.9,f+.10)


# ---- the floor, the ceiling and the mess
def ground_(b,w,f,rn):
    """nobody ever laid this floor in one go: patches, a drain with bars, a cover, steps"""
    for _ in range(rn.randint(4,7)):
        s=(rn.uniform(.5,2.4),.014+rn.random()*.012,rn.uniform(.4,min(1.7,f*.5))); m=rn.random(); u=rn.uniform(-w/2+s[0]/2,w/2-s[0]/2); d=rn.uniform(.1+s[2]/2,f-.05-s[2]/2)
        b.box(u,s[1]/2,d,s,2 if m<.35 else 0 if m<.8 else 3,rn.choice([(.15,.145,.135),(.11,.11,.11),(.17,.16,.14),(.14,.11,.09),(.10,.12,.115)]) if m<.8 else (.20,.20,.20))
    for _ in range(rn.randint(2,4)):                                                               # water lies along the drain and runs to it. The drawing tool tears the edges (patch_ts.py)
        u=rn.uniform(-w*.42,w*.42); d=f-.34-rn.uniform(.1,.5); k=rn.uniform(.5,1.3); b.ball(u,.004,d,(k,.022,k*rn.uniform(.35,.6)),7,DARK)
        if rn.random()<.6: b.ball(u+rn.uniform(-.5,.5),.004,max(.5,d-rn.uniform(.5,1.4)),(rn.uniform(.3,.6),.022,rn.uniform(.5,1.)),7,DARK)
    for _ in range(rn.randint(4,10)): s=rn.uniform(.05,.16); b.box(rn.uniform(-w*.48,w*.48),.03,rn.choice((rn.uniform(.1,.5),f-rn.uniform(.05,.5),rn.uniform(.1,f-.1))),(s*1.6,.012,s),12,rn.choice([(.34,.32,.27),(.22,.17,.10),(.28,.06,.04)]),turn=rn.uniform(0,90))      # litter
    b.box(0,.013,f-.34,(w,.026,.26),12,(.015,.015,.015))
    for i in range(int(w/.34)): b.box(-w/2+.17+i*.34,.026,f-.34,(.05,.03,.27),3,(.24,.24,.24))
    if rn.random()<.4: u=rn.uniform(-w*.35,w*.35); b.rod((u,0,f*.45),(u,.03,f*.45),.34,3,(.17,.17,.17))
    if rn.random()<.55: s=rn.uniform(1.2,2.6); b.box(rn.uniform(-w/2+s/2,w/2-s/2),.08,f-.12,(s,.16,.5),0,(.20,.19,.175))
    if rn.random()<.5: b.box(rn.uniform(-.2,.2)*w,.06,.3,(w*rn.uniform(.3,.6),.12,.36),0,(.18,.17,.155))
def ceiling(b,w,f,H,rn,shops):
    """over your head: wires, pipes, awnings, washing, cooling boxes, and signs that stick out at every height"""
    top=max(3.,min(H-.25,7.5))
    for i in range(rn.randint(7,12)): h=rn.uniform(2.75,max(2.8,min(top,4.6))); d=max(.1,f-rn.uniform(.06,1.5)*(1 if i%3 else 2)); b.wire((-w/2-.1,h,d),(w/2+.1,h+rn.uniform(-.3,.3),max(.1,d+rn.uniform(-.5,.5))),rn.choice((.010,.014,.022,.032)),rn.uniform(.08,.45))
    for i in range(rn.randint(1,3)): h=rn.uniform(2.95,min(top,3.6)); b.rod((-w/2-.05,h,f-.1-i*.17),(w/2+.05,h,f-.1-i*.17),rn.choice((.035,.05,.08)),3,rn.choice([(.30,.12,.08),ZINC,(.12,.24,.22),(.36,.30,.12)]))
    v=-w/2                                                                                         # the wall between the shops: down pipes, meters, bills one over another, dirt
    while v<w/2:
        if not any(a+.05<v<c_-.05 for a,c_ in shops):
            k=rn.random()
            if k<.4: b.rod((v,0,f-.07),(v,top,f-.07),rn.choice((.04,.06,.09)),3,rn.choice([(.20,.10,.07),(.20,.20,.20),(.10,.15,.14)]))
            elif k<.6: h=rn.uniform(1.4,1.9); b.box(v,h,f-.09,(.34,.46,.16),3,(.22,.23,.23)); b.rod((v,h+.2,f-.09),(v,top,f-.05),.02,12,DARK)
            else:
                for _ in range(rn.randint(2,5)): b.box(v+rn.uniform(-.2,.2),rn.uniform(.9,2.1),f-.02-rn.random()*.015,(rn.uniform(.18,.34),rn.uniform(.24,.46),.012),12,rn.choice([(.34,.31,.24),(.30,.08,.05),(.31,.28,.12),(.20,.24,.24)]),turn=0)
        v+=rn.uniform(.25,.55)
    for u0,u1 in shops:
        m=(u0+u1)/2; s=u1-u0
        if rn.random()<.62:                                                                        # an awning on two arms, each with its own depth and height
            dp=min(f-.8,rn.uniform(.6,1.5)); h=rn.uniform(2.35,2.8); tin=rn.random()<.4; c=rn.choice([(.24,.12,.08),TIN,ZINC]) if tin else rn.choice(RAG); mt=3 if tin else 14; b.box(m,h,f-dp/2,(s-.1,.035,dp),mt,c); b.box(m,h-.11,f-dp,(s-.1,.22,.02),mt,c)
            for e in (-1,1): b.rod((m+e*(s/2-.12),h-.5,f),(m+e*(s/2-.12),h,f-dp+.05),.014,3,IRON)
        if rn.random()<.75: lit=rn.random()<.6; b.box(m,rn.uniform(3.0,3.3),f-.09,(s-rn.uniform(.1,.9),rn.uniform(.42,.7),.12),4 if lit else 12,rn.choice(NEON) if lit else rn.choice(RAG))
        if rn.random()<.7:                                                                         # a sign on an arm, out over the walk, high enough to pass under
            h0=rn.uniform(2.5,max(2.55,min(3.3,top-.9))); h=rn.uniform(.6,max(.65,min(2.6,top-h0))); L=rn.uniform(.45,.95); u=rn.uniform(u0+.2,u1-.2); c=rn.choice(NEON); d=f-L/2-rn.uniform(.15,.5); b.box(u,h0+h/2,d,(L,h,.13),4,c,turn=90); b.rod((u,h0+h+.05,f),(u,h0+h+.05,d-L/2),.018,3,IRON); b.lamp(u+.3,h0+h/2,d,c,1.1,7.)
        if rn.random()<.75: h=rn.uniform(3.4,min(top,4.8)) if top>3.6 else 3.; v=m+rn.uniform(-.3,.3)*s; b.box(v,h,f-.26,(.82,.56,.44),3,(.29,.28,.25)); b.rod((v-.1,h,f-.50),(v-.1,h,f-.47),.2,12,(.05,.05,.05))
    for _ in range(rn.choice((0,1,1,2))):                                                          # washing across the street
        u=rn.uniform(-w*.42,w*.42); h=rn.uniform(3.0,max(3.05,min(top,4.6))); b.wire((u,h,.15),(u,h+.1,f),.008,.12)
        for i in range(int(f/.55)):
            if rn.random()<.8: t=rn.uniform(.45,.95); b.box(u,h-.08-t/2,.45+i*.55,(.44,t,.03),14,rn.choice(RAG+PLAST),turn=90+rn.uniform(-14,14))
    if rn.random()<.35:                                                                            # a string of paper lanterns
        h=rn.uniform(2.7,3.0); d=max(.3,f-1.3); b.wire((-w/2,h+.15,d),(w/2,h+.15,d),.008,.1)
        for i in range(int(w/.8)): b.ball(-w/2+.4+i*.8,h-.05,d,(.12,.14,.12),13,rn.choice((REDL,REDL,WARM)),1.6)
SMALL=[crates,crates,bucket,plant,gas,stool,sitter]
def mess(b,w,f,rn,busy=1.):
    """against the shops and against the rail. The line between them stays clear, and its width changes"""
    line=rn.uniform(1.5,2.1); inner=max(0.,min(1.5,(f-line)*.55)); outer=max(0.,f-line-inner); u=-w/2+.3
    while u<w/2-.3:                                                                                # against the shops
        if rn.random()<.84*busy and inner>.3: rn.choice(SMALL)(b,u,f-min(.32,inner/2)); u+=rn.uniform(.42,.8)
        else: u+=rn.uniform(.5,1.3)
    u=-w/2+.5
    while u<w/2-.5:                                                                                # against the rail
        k=rn.random()
        if outer>1.25 and k<.34 and u<w/2-1.2: cart(b,u+.8,.72); u+=2.7
        elif outer>.75 and k<.56 and u<w/2-.8: table(b,u+.5,.55); u+=1.9
        elif k<.66 and u<w/2-.9: bike(b,u+.6,.30); u+=1.7
        elif k<.66+.32*busy: rn.choice(SMALL[:6])(b,u,.36); u+=rn.uniform(.5,.9)
        else: u+=rn.uniform(.6,1.5)
    if rn.random()<.45: hose(b,rn.uniform(-w/2,-.5),rn.uniform(.5,w/2),f-rn.uniform(.5,.8))
    if rn.random()<.14: cat(b,rn.uniform(-w*.4,w*.4),outer+.25)
    v=-w*.45                                                                                       # people keep to the sides of the line, one behind another
    while v<w*.45:
        if rn.random()<.42*busy: body(b,v,rn.choice((outer+.22,f-inner-.22)),turn=rn.choice((90,270))+rn.uniform(-30,30))
        v+=rn.uniform(1.1,1.9)
def bay(at,w,y,f,H,yw,dd,rn,shops=(),R=2.2,busy=1.):
    """dress one length of street. shops: (u0,u1) of every opening that stands ready behind f"""
    b=Bay(at,y,yw,dd,rn); ground_(b,w,f,rn)
    for u0,u1 in shops: shop(b,u0,u1,f,R,rn)
    ceiling(b,w,f,H,rn,shops or [(-w/2+.2,w/2-.2)]); mess(b,w,f,rn,busy)
def carve(id,R=2.2,h=2.95):
    """draw a shell with its street front cut out, R deep and h tall, on the side of its lower d. The shell the tester sees is unchanged"""
    if id not in IX or P[IX[id]]['kind']!='shell': return False
    q=P[IX[id]]; (x,y,z),(w,H,D)=q['c'],q['size']; a=math.radians(q['yaw']); n=(math.sin(a),math.cos(a))
    if D<R+.6 or H<h+.4: return False
    q['draw']=[((x+n[0]*R/2,y,z+n[1]*R/2),(w,H,D-R),0.),((x-n[0]*(D-R)/2,y+h/2,z-n[1]*(D-R)/2),(w,H-h,R),h)]; return True
