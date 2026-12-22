"""Stairs that a person can walk, from the lowest street to the highest. skeleton.finish() calls build(globals()) once the towers stand.
 1. the six stairs up the walls: every stack rise.* is taken out and drawn again as a stair house
 2. from ring street to ring street in the three towers
 3. small steps on the Gauge's spiral street
MEASURES: steps 15 to 18 cm, 30 to 37 degrees, 2.4 m wide or more between the rails, 2.6 m of air over every step, a landing at every turn, rails on open sides.
A STAIR HOUSE is a row of fins: walls that stand crosswise to the cliff, 1 m thick, each cast in one piece from its top to the rock. Streets, landings and beams are cast to their sides. The side to the gorge is open: the street at every shelf hangs out on stepped brackets, 5 m in front of the fins, and nothing stands in front of it.
What carries: 'flight' = a sloping slab of reinforced concrete (teststand.py reads it from 'ends3'), cast to a landing at each end. Its steps are drawn on top as boxes, and their weight is in the flight's own.
Rock: every fin stands on a footing, and at every storey it goes on into a slot cut 2 m deep in the cliff (st_heel). Floors and landings stop 8 cm short of the rock, so that the hill never holds a floor up on one side while the fins sink on the other.
None of these pieces is called .floor, .top, .wall or .lining, because teststand.py puts a face of rock behind those names."""
import math, os, random, re
import numpy as np
from kit import *
import kit
LAND_T=.45; WAIST=.28; AIR=2.6; RAIL=1.1; RMAX=.176
GREY=(.36,.35,.33); WORN=(.43,.41,.37); DARKW=(.16,.09,.05); IRON=(.10,.10,.10); REDW=(.36,.07,.05); GREENP=(.13,.24,.19); BLUEP=(.13,.22,.28)
class Fr:
    """a flat frame: u along the front, d into the hill"""
    def __init__(f,x,z,yaw,n): a=math.radians(yaw); f.x,f.z,f.yaw=x,z,yaw; f.t=(math.cos(a),-math.sin(a)); f.n=n
    def at(f,u,d): return f.x+f.t[0]*u+f.n[0]*d,f.z+f.t[1]*u+f.n[1]*d
    def loc(f,x,z): x,z=x-f.x,z-f.z; return x*f.t[0]+z*f.t[1],x*f.n[0]+z*f.n[1]
    def box(f,kind,id,u,d,y,**k):
        """a piece from u[0] to u[1], d[0] to d[1], y[0] to y[1]"""
        x,z=f.at((u[0]+u[1])/2,(d[0]+d[1])/2); return add(kind,id,(x,(y[0]+y[1])/2,z),(u[1]-u[0],y[1]-y[0],d[1]-d[0]),f.yaw,**k)
    def dress(f,u,d,y,mat=0,col=CONC,turn=0,**k): x,z=f.at((u[0]+u[1])/2,(d[0]+d[1])/2); dress((x,(y[0]+y[1])/2,z),(u[1]-u[0],y[1]-y[0],d[1]-d[0]),f.yaw+turn,mat,col,**k)
def risers(h): return max(2,math.ceil(h/RMAX-1e-6))
def run_of(h,most=9.,r_=.28):
    """steps for a rise h that must fit in a run of `most`: number of risers, tread. The slope stays between 30 and 37 degrees"""
    n=risers(h); r=h/n; t=min(r_,r/math.tan(math.radians(30.2)),most/(n-1)); a=math.degrees(math.atan2(r,t))
    if a>37.05: raise ValueError(f'a rise of {h:.2f} m does not fit in {most:.2f} m: {a:.1f} degrees')
    return n,t
LOG=[]                                                    # every flight, for check(): foot, head, width, risers, tread
def flight(f,id,a,b,y0,y1,w,n,g,dist,on,skin,rails=(),waist=WAIST,free=0.,**k):
    """one flight from a=(u,d) at the edge of the lower landing to b at the edge of the upper one, w wide. rails: -1 and/or 1, the open sides, left or right going up"""
    L=math.dist(a,b); r=(y1-y0)/n; t=L/(n-1); eu,ed=(b[0]-a[0])/L,(b[1]-a[1])/L; e=.12; s=r/t; A,B_=f.at(a[0]-eu*e,a[1]-ed*e),f.at(b[0]+eu*e,b[1]+ed*e)
    p0,p1=(A[0],y0-s*e,A[1]),(B_[0],y1-r+s*e,B_[1]); p1=p1 if not free else (lambda q:(b_[0],y1-r-s*q,b_[1]))(free+waist*s*cs_) if (cs_:=1/math.sqrt(1+s*s)) and (b_:=f.at(b[0]-eu*(free+waist*s*cs_),b[1]-ed*(free+waist*s*cs_))) else 0; cs=1/math.sqrt(1+s*s); yw=math.degrees(math.atan2(-(p1[2]-p0[2]),p1[0]-p0[0])); mid=tuple((u+v)/2 for u,v in zip(p0,p1))
    add('flight',id,(mid[0],mid[1]-waist/2,mid[2]),(math.dist(p0,p1),waist,w),yw,on=on,g=g,dist=dist,col=skin['step'],ends3=(p0,p1),truss=True,**{'rho':24.5+24.5*r/2*cs/waist,**k}); LOG.append((id,(*f.at(*a),y0),(*f.at(*b),y1),w,n,t))
    rn=random.Random(id); dep=r+waist/cs; ux,uz=(p1[0]-p0[0]),(p1[2]-p0[2]); l=math.hypot(ux,uz); ux,uz=ux/l,uz/l; x0,z0=f.at(*a); sx,sz=-uz,ux      # (sx,sz): to the right, going up
    for i in range(1,n):
        c=(i-.5)*t; q=rn.uniform(.9,1.08); y=y0+i*r; dress((x0+ux*c,y-dep/2,z0+uz*c),(t+.01,dep,w),yw,skin.get('mat',0),tuple(v*q for v in skin['step']),dist=dist)
        if skin.get('nose'): dress((x0+ux*(c-t/2+.03),y+.002,z0+uz*(c-t/2+.03)),(.07,.012,w-.1),yw,0,skin['nose'],dist=dist)
    for q in rails:
        o=w/2-.05; hh=RAIL+r*.5; dp=hh*cs; lean=dp*s*cs; P0,P1=((x0+ux*c+sx*q*o,y0+s*c+hh,z0+uz*c+sz*q*o) for c in (0.,L)); m=max(1,round(L/2.2)); own=skin['rail']!='solid'
        for v in range(m):                                # in lengths of about 2 m with a gap between, so that a rail holds nothing up and nothing pulls it apart. The first begins with the first step: over the landing it would stand in the way
            c0,c1=max(.05,.12+(L-.24)*v/m+.03-lean),.12+(L-.24)*(v+1)/m-.03-lean; A_,Z_=((x0+ux*c+sx*q*o,y0+s*c+hh,z0+uz*c+sz*q*o) for c in (c0,c1)); add('flight',f'{id}{"l" if q<0 else "r"}{v}.rail',(lambda m_:(m_[0],m_[1]-dp/2,m_[2]))(tuple((e_+f_)/2 for e_,f_ in zip(A_,Z_))),(math.dist(A_,Z_),dp,.1),yw,on=[id],g=g,dist=dist,ends3=(A_,Z_),truss=True,strong='steel' if own else None,rho=1.2 if own else 24.5)
        if skin['rail']=='solid':
            for i in range(1,n): c=(i-.5)*t; y=y0+i*r; dress((x0+ux*c+sx*q*o,y+RAIL/2-.06,z0+uz*c+sz*q*o),(t+.01,RAIL+.12,.12),yw,0,skin['wall'],dist=dist)
            up_=r*.5+.03; pipe((P0[0],P0[1]+up_,P0[2]),(P1[0],P1[1]+up_,P1[2]),.05,skin['hand'])      # clear of the stepped top of the wall, or it would show only between the steps
        else:
            for h,rr in ((0,.035),(-.35,.018),(-.68,.018)): pipe((P0[0],P0[1]+h,P0[2]),(P1[0],P1[1]+h,P1[2]),rr,skin['hand'])
            m=max(2,round((n-1)/4))
            for i in range(m+1): j=min(n-1,max(1,round(i*(n-1)/m))); c=(j-.5)*t; y=y0+j*r; pipe((x0+ux*c+sx*q*o,y-.05,z0+uz*c+sz*q*o),(x0+ux*c+sx*q*o,y+RAIL,z0+uz*c+sz*q*o),.025,skin['hand'])
def rail(f,id,u,d,y,g,dist,on,skin):
    """a rail on the level, along u or along d, in lengths of about 2 m"""
    al=u[1]-u[0]>d[1]-d[0]; m=((u[0]+u[1])/2,(d[0]+d[1])/2); a,b=((u[0],m[1]),(u[1],m[1])) if al else ((m[0],d[0]),(m[0],d[1])); L=math.dist(a,b); w=min(u[1]-u[0],d[1]-d[0]); n=max(1,round(L/2.2)); own=skin['rail']!='solid'
    if L<.25: return
    for v in range(n):
        c0,c1=(L*v/n+.03)/L,(L*(v+1)/n-.03)/L; p,q=(tuple(i+(j-i)*c for i,j in zip(a,b)) for c in (c0,c1)); A,B_=f.at(*p),f.at(*q)
        f.box('flight',f'{id}{v}.rail',(p[0],q[0]) if al else u,d if al else (p[1],q[1]),(y,y+RAIL),on=on,g=g,dist=dist); P[-1].update(ends3=((A[0],y+RAIL,A[1]),(B_[0],y+RAIL,B_[1])),truss=True,strong='steel' if own else None,rho=1.2 if own else 24.5,size=(math.dist(p,q),RAIL,w),yaw=f.yaw+(0 if al else 90))
    A,B_=f.at(*a),f.at(*b)
    if not own: f.dress(u,d,(y-.02,y+RAIL),0,skin['wall'],dist=dist); f.dress((u[0]-.04,u[1]+.04),(d[0]-.04,d[1]+.04),(y+RAIL,y+RAIL+.07),0,skin['step'],dist=dist); return
    for h,rr in ((RAIL,.035),(RAIL-.35,.018),(RAIL-.68,.018)): pipe((A[0],y+h,A[1]),(B_[0],y+h,B_[1]),rr,skin['hand'])
    n=max(1,round(L/1.3))
    for i in range(n+1): x,z=A[0]+(B_[0]-A[0])*i/n,A[1]+(B_[1]-A[1])*i/n; pipe((x,y,z),(x,y+RAIL,z),.025,skin['hand'])
SKIN=dict(
 stone=dict(step=(.38,.36,.31),wall=(.33,.31,.27),hand=(.22,.12,.07),rail='solid'),
 plain=dict(step=(.40,.39,.37),wall=(.36,.35,.33),hand=(.12,.25,.20),rail='bars',nose=(.55,.42,.08)),
 iron=dict(step=(.27,.27,.27),wall=(.2,.2,.2),hand=(.10,.10,.10),rail='bars'),
 red=dict(step=(.35,.30,.26),wall=(.36,.07,.05),hand=(.40,.06,.05),rail='bars'),
 tile=dict(step=(.42,.44,.41),wall=(.16,.30,.25),hand=(.35,.24,.10),rail='solid',nose=(.20,.10,.08)),
 plaster=dict(step=(.50,.47,.41),wall=(.55,.50,.40),hand=(.14,.25,.24),rail='solid',fin=(.52,.47,.38)))
SKIN['stone'].update(fin=(.33,.31,.27)); SKIN['plain'].update(fin=(.37,.36,.34)); SKIN['iron'].update(fin=(.30,.28,.26)); SKIN['red'].update(fin=(.42,.36,.30)); SKIN['tile'].update(fin=(.34,.37,.34))
TIERS=((-100,('stone','tile','iron')),(-20,('tile','iron','plain')),(70,('plain','red','tile')),(999,('plaster','red','plain')))       # what a stair wears, by the height it stands at
STAIRS6=('Wgorge','Wbowl','Warm','Egorge','Ebowl','Earm')
def face_of(st,before):
    nm=st[5:-1]; S=ST[st]; mid=(S.lv[0]+S.lv[-1])/2; kinds=next(k for y,k in TIERS if mid<y); i=STAIRS6.index(nm)+int(st[-1]); return next(k for k in (kinds[(i+q)%3] for q in range(3)) if k!=before)
RIGHT=('Warm','Wgorge3','Wgorge5','Wbowl1','Ebowl1','Earm3','Egorge3')       # the stairwell is the right one of the two openings
# ------------------------------------------------------------------ changing what the skeleton drew
def drop(test):
    gone={q['id'] for q in P if test(q['id'])}; P[:]=[q for q in P if q['id'] not in gone]; IX.clear(); IX.update({q['id']:i for i,q in enumerate(P)}); WALK[:]=[w for w in WALK if w[7] not in gone]; return len(gone)
def sweep(rooms):
    """take out the painted things that stood where a stair stands now. rooms: (frame, u0, u1, d0, d1, y0, y1)"""
    C=np.array([(np.add(c,s)/2 if t==2 else c) for t,c,s,*_ in DR],float); out=np.zeros(len(C),bool)
    for f,u0,u1,d0,d1,y0,y1 in rooms: x,z=C[:,0]-f.x,C[:,2]-f.z; u,d=x*f.t[0]+z*f.t[1],x*f.n[0]+z*f.n[1]; out|=(u>u0)&(u<u1)&(d>d0)&(d<d1)&(C[:,1]>y0)&(C[:,1]<y1)
    DR[:]=[q for q,o in zip(DR,out) if not o]; return int(out.sum())
def unpaint(st):
    """take out what kit.stack() painted for a stack that is dropped and gets no new stair, and nothing else: others have built in its place since. Its boxes lie along its bays to a hair, its lamps have one of two strengths"""
    n=0
    for (x0,z0),(nx,nz),yw,y0,y1 in STK[st]['pt'].values():
        a=math.radians(yw); tx,tz=math.cos(a),-math.sin(a)
        def mine(c): x,z=c[0]-x0,c[2]-z0; return -.6<x*tx+z*tz<7.6 and -3.<x*nx+z*nz<19. and y0-.6<c[1]<y1+1.4
        def old(q): return q[0] not in (2,4) and abs((q[3]-yw+45)%90-45)<1e-6 and mine(q[1])
        k=len(DR)+len(LAMP); DR[:]=[q for q in DR if not old(q)]; LAMP[:]=[q for q in LAMP if not (min(abs(q[3]-2.25),abs(q[3]-2.4))<1e-6 and mine(q))]; n+=k-len(DR)-len(LAMP)
    return n
# ------------------------------------------------------------------ 1. the six wall stairs
SLOT=(.5,1.2)                                           # how deep a heel's slot is in sound rock: at its shallowest, and on average over a storey. What it carries it carries by bond on both sides and the back, with nothing resting on the slot's bottom: at most 0.4 MPa asked, 1.5 times safe, on faces roughened 3 mm
ROOMS_BEHIND=('Wgorge4.3.0','Wgorge4.3.1','Wgorge5.2.0','Warm2.3.2','Egorge3.3.0','Egorge3.3.2','Egorge4.3.1')      # stack.storey.heel: here others have built in the rock right behind, and the slot stays as deep as it was
FIN=1.; STREET=5.; SLAB=.5; WELLW=5.4; TOE=2.                     # a fin's thickness, how far the street hangs out, a floor's thickness, clear width of a stairwell
class Stack:
    """where one stack stands: a straight frame along its front (u from the outer face of the first fin, d into the hill from the front of the street), its shelves, and the real rock behind it"""
    def __init__(q,st):
        s=STK[st]; q.st=st; q.lv=[float(v) for v in s['lv']]; n0=s['pt'][(0,0)]; p0=P[IX[f'{st}.0.0.pier']]['c']; p1=P[IX[f'{st}.1.0.pier2']]['c']; w=math.dist((p0[0],p0[2]),(p1[0],p1[2])); t=((p1[0]-p0[0])/w,(p1[2]-p0[2])/w); q.W=w+1.-SLIM.get(st,0); n=(-t[1],t[0]); o=n0[0]
        q.f=f=Fr(o[0]-t[0]*(.5-SIDE.get(st,0)),o[1]-t[1]*(.5-SIDE.get(st,0)),math.degrees(math.atan2(-t[1],t[0])),n); q.g=P[IX[f'{st}.0.0.floor']]['g']; q.dist=P[IX[f'{st}.0.0.floor']]['dist']; q.hung='rock' not in P[IX[f'{st}.0.0.floor']]['on']; q.name=st.replace('.','_')
        q.survey()
    def survey(q):
        f=q.f; D_=np.arange(-6.,46.,.25); U_=np.arange(0.,q.W+.01,.5); q.D_,q.U_=D_,U_; q.H=np.array([[float(ground(*f.at(u,d))) for d in D_] for u in U_])
    def rock(q,u0,u1,y,far=True):
        """how far back the hill reaches height y between u0 and u1: the furthest such place (far), or the nearest"""
        r=[next((d for d,h in zip(q.D_,row) if h>=y),46.) for u,row in zip(q.U_,q.H) if u0-.3<=u<=u1+.3]; return max(r) if far else min(r)
def brackets(S,id,u,y,on,reach=STREET,**kw):
    """three stepped brackets under a street, cast to the front of a fin that spans u"""
    for k,(f1,h0,h1) in enumerate(((.42,-3.3,-2.1),(.72,-2.12,-1.2),(.97,-1.22,0.))): S.f.box('beam',f'{id}{k}',(u[0]+.05,u[1]-.05),(STREET-reach*f1,STREET+.01),(y+h0,y+h1),on=on,col=OLD,**kw)
def far(st,part,k,d): return min(d,FULL.get(st,{}).get(part,{}).get(k,99)) if part=='heel' else min(d,FULL.get(st,{}).get('back',(99,99))[k])
def latest(S,j,a0,a1,flights):
    """how far back the flights of storey j may start at most, at the steepest slope allowed"""
    y0,y1=S.lv[j],S.lv[j+1]; h=(y1-y0)/flights; nr=risers(h); deep=min(S.rock(a0,a1,y0+h*q,False) for q in range(1,flights,2))-2.45; return h,nr,deep,deep-(nr-1)*h/nr/math.tan(math.radians(36.9))
def house_A(st,skin='stone',left=True,flip=False,grow=0.,first=5.6,flights=6,up=None,wellw=WELLW):
    """a stair house whose well lies between two fins; the flights go into the hill and back. left: the well is on the left. up: how far the front of the next stack, which stands on this one, lies behind ours"""
    S=ST[st]
    if S.hung: B=ST[BELOW[st]]; S.f=Fr(*B.f.at(0,B.up),B.f.yaw,B.f.n); S.W=B.W; S.survey(); ARR[st]=(B.F[-1]-B.up,1)     # it stands exactly over the stack below
    f,lv,n,sk=S.f,S.lv,len(S.lv)-1,SKIN[skin]; kw=dict(g=S.g,dist=S.dist); W=S.W; w=min(wellw,W-3*FIN-1.6)
    U=[(0.,FIN),((FIN+w,2*FIN+w) if left else (W-2*FIN-w,W-FIN-w)),(W-FIN,W)]; wi=0 if left else 1; oi=1-wi; cell=[(U[0][1],U[1][0]),(U[1][1],U[2][0])]; a0,a1=cell[wi]; b0,b1=cell[oi]; m=-1 if flip else 1; mid=(a0+a1)/2; lw=(a1-a0-.3)/2
    fins=[[f'{st}.{wi if k==wi or k==wi+1 else oi}.{j}.st_fin{k}' for k in range(3)] for j in range(n)]      # the three fins, storey by storey
    if not S.hung:                                        # where the hill comes too close, the whole house steps forward on its shelf
        out=5.65-min(latest(S,j,a0,a1,flights)[3] for j in range(n))
        if out>0: f.x,f.z=f.at(0,-out); S.survey(); MOVED.append((st,round(float(out),2))); up=up+out if up is not None else None
    S.up=up
    pl=[]; F=S.F=[]                                        # the flights of each storey: rise, risers, tread, where they start, where they turn
    for j in range(n):
        h,nr,deep,fmax=latest(S,j,a0,a1,flights)
        want=first+grow*j if up is None else max(first+grow*j,first+(up+.1)*(j+1)/n); was=F[-1] if F else ARR[st][0] if S.hung else None; hb=h if F or not S.hung else (lv[0]-ST[BELOW[st]].lv[-2])/6; fj=min(fmax,max(want,was or 0),was+(2*hb-3.13)/.76-.35 if was is not None else 99); nr,t=run_of(h,deep-fj,.265); F.append(fj); pl.append((h,nr,t,fj+(nr-1)*t)); SHORT.append((st,j,round(fj,2))) if fj<5.3 else None
    # the fins, with a heel to the rock at every storey. Fins and heels are poured together, one ring for each storey, with their joints at the height of the shelves: beside a heel with other joints a fin that shortens under its load would tear loose from it
    y0,yt=lv[0],lv[-1]; d1=min(S.rock(0,W,lv[0]+2.,False),14.)
    tall=any(b==st for b in BELOW.values())                # it carries one or two more stacks
    for k,(u0,u1) in enumerate(U):
        dk=far(st,'heel',k,max(9.,min(S.rock(u0,u1,y0+3.,False),14.))); at0=k in FULL.get(st,{}).get('foot',()); e0=0. if at0 else (1.5 if k==1 else 2.1) if tall else .6; on=[ST[BELOW[st]].fins[-1][k]] if S.hung else [f'{st}.0.0.st_foot{k}']
        if not S.hung: gmin=min(float(ground(*f.at(u,d))) for u in (max(0,u0-e0),u0,u1,min(W,u1+e0)) for d in np.arange(STREET-.6,dk+e0,1.)); f.box('foundation',on[0],(u0-(e0 if k else 0),u1+((e0 if tall else .6) if k<2 else 0)),(STREET-.6,dk+min(e0,1.5)),(min(y0-(3.8 if tall else 1.6),gmin-.05),y0-.5),on='rock',col=CONC,**kw)
        lo=lambda j:lv[j]-(.5 if j==0 and not S.hung else 0)
        for j in range(n): f.box('wall',fins[j][k],(u0,u1),(STREET,dk),(lo(j),lv[j+1]),on=[fins[j-1][k]] if j else on,col=sk.get('fin',OLD),**kw)
        if up is None: f.box('wall',f'{fins[-1][k][:-7]}st_cap{k}',(u0,u1),(STREET,dk-1.5),(yt,yt+1.5),on=[fins[-1][k]],col=sk.get('fin',OLD),**kw)      # it ends 1.5 m before the hill, so that one can walk round it
        for j in range(n):                               # the heel: at every storey the fin goes on into a slot cut 2 m deep in the cliff, stands on the rock there and is bolted to it. In a storm a top heel is drawn out of the hill with up to 6.5 MN, twice its weight: at the end of each slot two bars of 30 mm in every metre of height go 3 m on into the rock (270 kN each: 64% used; the rock they hold on to, at 35 kPa: 85%). They lie in the rock and are not drawn; nobody may cut a passage within 5 m behind a heel
            y=lv[j]; r=S.rock(u0,u1,y+(1. if j==0 else 0.))+TOE; rk=r-TOE; back=[S.rock(u0,u1,v) for v in np.arange(lo(j)+.5,lv[j+1],1.)]; r=max(r,max(back)+SLOT[0],sum(back)/len(back)+SLOT[1]) if max(back)<40 and f'{st[5:]}.{j}.{k}' not in ROOMS_BEHIND else r; r=far(st,'heel',k,min(r,17.6) if r<18.6 else r)
            if rk<40 and r-rk>.4 and r-dk>.3: id=f'{st}.{wi if k in (wi,wi+1) else oi}.{j}.st_heel{k}'; f.box('wall',id,(u0,u1),(dk-.01,r),(lo(j),lv[j+1]),on=[fins[j][k],*(h for h in [fins[j-1][k].replace('st_fin','st_heel')] if j and h in IX),'rock'],col=sk.get('fin',OLD),pin=[f'rock:{id}:*'],**kw)
            else: LOOSE.append((st,k,j))
    # the shelves
    arr=ARR.get(st)                                       # a stack that stands on another: where the last flight from below comes up, in our own frame
    for j in range(n+1):
        fin=fins[max(j-1,0)]; ends=[fin[wi],fin[wi+1]]; low=(lambda B:B.fins[-1]+[x.replace('st_fin','st_heel') for x in B.fins[-1]])(ST[BELOW[st]]) if j==0 and S.hung else []  # the lowest shelf lies half on the fins of the stack below
        y=lv[j]; top=j==n; hole=(F[j-1],m) if j else arr; nm=lambda b,x:f'{st}.{b}.{j}.{x}' if not top else f'{st}.{b}.'+dict(st_floor='st_topfloor').get(x,'st_top'); ground_=j==0 and not S.hung
        if top and up is not None:                        # the terrace in front of the next stack, which draws the rest of this shelf itself
            for b,(u0,u1) in enumerate(cell): f.box('slab',nm(b,'street'),(u0-FIN if b else 0,W if b else u1),(0,up+.0),(y-SLAB,y),on=fin,mat=2,col=PAVE,**kw); walk_(S,u0,u1,0,up,y,nm(b,'street'))
            for k,u in enumerate(U): brackets(S,f'{st}.{0 if k<2 else 1}.{j-1}.st_k{k}',u,y-SLAB,[fin[k]],**kw)
            edge_rail(S,f'{st}.0.st_edge',0.,W,0.,y,sk,[nm(0,'street')],**kw); continue
        for b,(u0,u1) in enumerate(cell):
            s0,s1=(0. if b==0 else u0-FIN),(W if b else u1)
            hf=hole[0] if hole and b==wi else None; sd=min(STREET,hf) if hf is not None else STREET
            f.box('slab',nm(b,'street'),(s0,s1),(0.,sd),(y-SLAB,y),on=[bank(S,nm(b,'st_bank'),(s0,s1),(.02,STREET-.64),y-SLAB,**kw)] if ground_ else fin+low,mat=2,col=PAVE,**(dict(clear=[*fins[0],f'{st}.0.0.st_foot*']) if ground_ else {}),**kw); walk_(S,u0,u1,0,sd,y,nm(b,'street'))      # the lowest street lies on a bank of its own, solid down to the rock, with a joint to the house
            r=S.rock(u0,u1,y+2.)+.3 if ground_ else S.rock(u0,u1,y-SLAB,False)-.08; r=far(st,'back',int(b!=wi),min(r,17.35 if top and y==0 else 18.5 if ground_ or (top and st!='rise.Egorge5') else 14.))
            if hf is None or ground_: f.box('slab',nm(b,'st_floor'),(u0-.01,u1+.01),(STREET,r),(y-(.6 if b==oi else SLAB),y),on=[fin[b],fin[b+1]]+low,mat=2,col=PAVE,**(dict(clear=[f'{st}.0.0.st_foot*']) if ground_ else {}),**kw)      # the lowest floor too is held by the walls alone; the rock under it carries nothing
            if top and b==oi and st not in NOSILL:                             # a sill on the edge of the hill, so that one walks from the top shelf on to the rock terrace
                e=min(S.rock(u0,u1,y-.06)+.5,r+4.,17.35 if y==0 else 99.)-SILL.get(st,0)
                air=lambda u:sum(ground(*f.at(u,r+.1+(e-r-.1)*v/6))<y-SLAB-.05 for v in range(7))>3; ua,ub=u0+.05,u1-.05       # an end of the sill that hangs mostly over air is left off, or it tips with a crowd on it
                while e>r+.6 and ub-ua>2.8 and air(ub): ub-=.2
                while e>r+.6 and ub-ua>2.8 and air(ua): ua+=.2
                if e>r+.6: f.box('foundation',f'{st}.{b}.{j-1}.st_sill',(ua,ub),(r+.1,e),(min(y-1.2,max(y-3.,min(float(ground(*f.at(u,d))) for u in (ua,(ua+ub)/2,ub) for d in (r+.1,(r+e)/2,e))-.05)),y),on='rock',mat=2,col=PAVE,clear=fin,**kw)
            if not (hf is None or ground_):               # the hole, a deep beam in front of it, a piece of floor for the way on up, and a ledge at the rock
                nxt=F[j] if j<n else hf; inf=min(nxt+.3,pl[j-1][3]-.5) if j and nxt>hf+.05 else (nxt+.3 if nxt>hf+.05 else hf); fa=max(STREET,hf)
                if hf>STREET+.02: f.box('slab',f'{st}.{b}.{j if not top else j-1}.st_front{"t" if top else ""}',(u0-.01,u1+.01),(STREET,hf),(y-(1.5 if hf-STREET>.9 else 2.1),y),on=ends+low,mat=2,col=PAVE,**kw)
                if inf>fa+.05: f.box('slab',f'{st}.{b}.{j if not top else j-1}.st_infill{"t" if top else ""}',(u0-.01,mid) if m>0 else (mid,u1+.01),(fa,inf),(y-SLAB,y),on=ends+low,mat=2,col=PAVE,**kw); rail(f,f'{st}.{b}.{j}.st_inf',(mid-.2,mid) if m>0 else (mid,mid+.2),(fa+.05,inf-.1),y,S.g,S.dist,[f'{st}.{b}.{j}.st_infill'],sk)
                if top: rail(f,f'{st}.{b}.{j}.st_hole',(a0+.02,mid-.05) if m>0 else (mid+.05,a1-.02),(hf-.12,hf-.02),y,S.g,S.dist,[nm(b,'street')],sk)
        if not ground_ and not (j==0 and S.hung):
            for k,u in enumerate(U): brackets(S,f'{st}.{0 if k<2 else 1}.{j-1}.st_k{k}',u,y-SLAB,[fin[k]],**kw)
        if not ground_ and not (j==0 and S.hung): edge_rail(S,f'{st}.0.{j}.st_edge',0.,W,0.,y,sk,[nm(0,'street')],**kw)
    # flights and landings
    uc=lambda s:(a0+.03+lw/2 if m*s<0 else a1-.03-lw/2)
    for j in range(n):
        h,nr,t,dl=pl[j]; fj=F[j]; y0=lv[j]; k0=f'{st}.{wi}.{j}'; ends=fins[j][wi:wi+2]
        for q in range(1,flights):
            y=y0+h*q; id=f'{k0}.st_l{q}'
            if q%2:
                r=far(st,'back',0,S.rock(a0,a1,y-LAND_T,False)-.08); f.box('slab',id,(a0-.01,a1+.01),(dl,r),(y-LAND_T,y),on=ends,mat=0,col=sk['step'],**kw); walk_(S,a0,a1,dl,r-.3,y,id); continue
            d0=fj-2.45; f.box('slab',id,(a0-.01,a1+.01),(max(d0,STREET),fj),(y-(LAND_T if d0>=STREET-.1 else 1.1 if fj-STREET>.8 else 1.6),y),on=ends,mat=0,col=sk['step'],**kw); walk_(S,a0,a1,d0,fj,y,id); e0,e1=a0,a1
            if d0<STREET-.1:                               # it reaches out over the street on brackets of its own
                e0,e1=a0-FIN+.1,a1+FIN-.1; f.box('slab',f'{id}p',(e0,e1),(d0,STREET),(y-.6,y),on=[id],mat=0,col=sk['step'],**kw)
                for v,(u0,u1) in enumerate((U[wi],U[wi+1])): (f.box('beam',f'{id}b{v}',(u0+.1,u1-.1),(d0+.15,STREET+.01),(y-1.5,y-.6),on=[ends[v]],col=OLD,**kw),f.box('beam',f'{id}c{v}',(u0+.1,u1-.1),(d0+1.2,STREET+.01),(y-2.3,y-1.5),on=[ends[v]],col=OLD,**kw) if d0<STREET-1.5 else None)
                for v,uu in ((0,(e0,e0+.1)),(1,(e1-.1,e1))): rail(f,f'{id}e{v}',uu,(d0+.15,STREET),y,S.g,S.dist,[f'{id}p'],sk)
            rail(f,f'{id}f',(e0+.02,e1-.02),(d0,d0+.1),y,S.g,S.dist,[id],sk)
        for q in range(flights):
            s=-1 if q%2==0 else 1; a,c=((uc(s),fj),(uc(s),dl)) if q%2==0 else ((uc(s),dl),(uc(s),fj)); flight(f,f'{k0}.st_f{q}',a,c,y0+h*q,y0+h*(q+1),lw,nr,S.g,S.dist,[f'{k0}.st_l{q}' if q else ends[0],f'{k0}.st_l{q+1}' if q<flights-1 else ends[0]],sk,rails=(-m,))
    S.fins=fins; S.wi=wi; S.cell=cell; S.pl=pl; S.U=U; S.skin=skin; return S
def bank(S,id,u,d,y,**kw):
    """solid ground under a street that lies on the shelf: down to the lowest rock below it"""
    low=min(float(ground(*S.f.at(a,b))) for a in np.linspace(*u,5) for b in np.linspace(*d,5)); S.f.box('foundation',id,u,d,(min(low-.05,y-1.1),y),on='rock',col=CONC,**kw); return id
def right(st): return any(st[5:].startswith(q) for q in RIGHT)
def wi_(st,k): return int(ST[st].fins[0][k].split('.')[2])
def walk_(S,u0,u1,d0,d1,y,id): x,z=S.f.at((u0+u1)/2,(d0+d1)/2); WALK.append((x,y,z,(u1-u0)/2,(d1-d0)/2,S.f.yaw,S.dist,id))
def edge_rail(S,id,u0,u1,d,y,sk,on,g,dist): rail(S.f,id,(u0+.02,u1-.02),(d+.02,d+.12),y,g,dist,on,sk)
SLIM={'rise.Wbowl2':2.8}                                       # and so much narrower (m): its first fin gives way to the steel shoe of the great arch
SIDE={'rise.Wbowl2':5.4,'rise.Ebowl3':1.6,'rise.Ebowl0':-.16,'rise.Egorge4':-1.85,'rise.Wbowl4':1.6,'rise.Wgorge4':1.8}                                  # moved along the wall (m), away from a leg of the elevated line, the cliff street and the houses of the upper city
FULL={'rise.Wbowl3':dict(heel={1:11.1},foot=(1,),back=(11.9,11.1)),'rise.Ebowl2':dict(heel={0:16.7}),'rise.Ebowl3':dict(foot=(0,)),'rise.Egorge2':dict(heel={0:17.,1:17.,2:17.},back=(17.,17.)),'rise.Earm2':dict(heel={0:17.2,1:17.2,2:17.2},back=(17.2,17.2))}     # places taken by the old bridge's piers and foot: how far back a fin, the stairwell and the other half may go
SILL={'rise.Wgorge3':.45}                                # a sill made shorter, in front of the upper city's feet
NOSILL=('rise.Wbowl3','rise.Egorge5')
LATER=('rise.Egorge5',)                                  # taken out: above +145 in the east one walks up through the gardens of the upper city
# ------------------------------------------------------------------ homes in the stair houses
TOWNC=[(.10,.30,.28),(.46,.20,.24),(.14,.24,.32),(.44,.36,.16),(.32,.12,.10),(.38,.42,.38),(.50,.46,.38),(.30,.28,.26)]      # painted tin and plaster
SKIPH=set()                                               # homes left out, because something of another builder stands there
def shell(S,id,u,d,y,on,rn,lit=.5,**kw):
    if id in SKIPH or u[1]-u[0]<1.6 or d[1]-d[0]<1.4: return None
    S.f.box('shell',id,u,d,y,on=on,mat=1,col=rn.choice(TOWNC+HOME[:5]),em=lit,seed=rn.randrange(9999),g=S.g,dist=S.dist,strong='rc',live=2.*max(1,round((y[1]-y[0])/3.1)),**kw); return id      # live: the people of all its storeys, who can also be out
def homes(S,up):
    """people live here: in the opening beside the stair, pushed out over the street, along both outer faces of the fins, and on the top shelf"""
    st,f,lv,n,U=S.st,S.f,S.lv,len(S.lv)-1,S.U; oi=1-S.wi; b0,b1=S.cell[oi]; bm=(b0+b1)/2; bw=b1-b0; rn=random.Random(st+'homes'); dd=S.dist
    side=lambda sg,u:(lambda a,d:f.at(u+sg*d,a))           # a wall that faces sideways: a runs into the hill, d into the wall
    for j in range(n):
        fo=S.fins[j][oi:oi+2]; y,y1=lv[j],lv[j+1]; ce=y1-SLAB-.35; nf=(ce-y)/5; back=next((q['c'],q['size']) for q in (P[IX[f'{st}.{oi}.{j}.st_floor']],)); r=f.loc(back[0][0],back[0][2])[1]+back[1][2]/2
        q=shell(S,f'{st}.{oi}.{j}.homes',(b0-.01,b1+.01),(STREET+.35,r-.1),(y+.0,ce),fo+[f'{st}.{oi}.{j}.st_floor'],rn); at=lambda u,d:f.at(bm+u,d)
        if q:
            f.dress((b0+.1,b1-.1),(STREET+.12,STREET+.3),(y,y+3.2),8,WOOD,dist=dd,seed=rn.randrange(999)); f.dress((b0,b1),(STREET-1.3,STREET+.3),(y+3.3,y+3.4),14,rn.choice(((.40,.06,.05),(.10,.17,.22),(.33,.20,.06),(.13,.20,.14))),dist=dd)
            c=rn.choice(NEON); x,z=f.at(b1-.5 if oi else b0+.5,STREET-1.2); dress((x,y+5.6,z),(1.3,3.4,.2),f.yaw+90,4,c,dist=dd,seed=rn.randrange(999)) if y<100 else None; x,z=f.at(bm,STREET-1.6); lamp(x,y+3.,z,c if y<0 and rn.random()<.5 else (1.,.62,.3),2.6,dd)
            h=y+4.; k=0                                    # rooms pushed out over the street, one on top of the other, none alike
            while h+2.9<y1-1.3:
                hh=2.95 if rn.random()<.6 or h+6>y1-1.3 else 5.9; a=rn.uniform(0,max(0,bw-3.2))*rn.random(); e=rn.uniform(0,max(0,bw-3.2-a))*rn.random(); dp=rn.uniform(1.5,3.7)
                if rn.random()<.88: shell(S,f'{st}.{oi}.{j}.out{k}',(b0+a,b1-e),(STREET+.36-dp,STREET+.36),(h,h+hh),[q],rn); f.dress((b0+a-.2,b1-e+.2),(STREET-dp,STREET+.3),(h+hh,h+hh+.12),3,rn.choice((TIN,(.24,.12,.08),(.14,.15,.15))),dist=dd); wash(at,(a-e)/2,h+hh-.4,STREET-dp-.1,f.yaw,dd,rn) if rn.random()<.4 else None
                h+=hh+.12; k+=1
        for k,sg,u in ((0,1,0.),(2,-1,S.W)):               # along the outer faces of the outer fins
            b=0 if k==0 else 1; w=[P[IX[S.fins[j][k]]]]; dk=f.loc(w[0]['c'][0],w[0]['c'][2])[1]+w[0]['size'][2]/2; h=y+(.6 if S.hung or j else 3.2)
            row=0
            while h+2.9<y1+.3 and (j<n-1 or up is not None or h+2.9<y1):
                a=STREET+rn.uniform(.05,.5); c=0
                while a+2.6<dk-.1:
                    L=min(rn.uniform(2.7,4.6),dk-.1-a); free=int(ROOM.get(f'{st[5:]}.{k}','9999')[j])/3; out=min(rn.uniform(1.5,3.0),free if free<3 else 3.,2.4); id=f'{st}.{b}.{j}.side{k}{row}{c}'
                    if rn.random()<HANG:
                        uu=(u-out,u+.01) if k==0 else (u-.01,u+out)
                        if shell(S,id,uu,(a,a+L),(h,h+2.8),[S.fins[j][k]],rn):
                            f.dress((uu[0]-.2,uu[1]) if k==0 else (uu[0],uu[1]+.2),(a-.2,a+L+.1),(h+2.8,h+2.9),3,rn.choice((TIN,(.24,.12,.08),(.14,.15,.15))),dist=dd)
                            for e in (a+.3,a+L-.3): A_,B_=f.at(u,e),f.at(u-sg*(out-.2),e); pipe((A_[0],h-1.2,A_[1]),(B_[0],h+.02,B_[1]),.06,(.12,.12,.12))
                    a+=L+rn.uniform(.15,.5); c+=1
                h+=2.95; row+=1
    if up is None:                                         # a house on the top shelf, with the way to the hill kept beside it
        y=lv[-1]; q=P[IX[f'{st}.{oi}.st_topfloor']]; r=f.loc(q['c'][0],q['c'][2])[1]+q['size'][2]/2; way=2.; u=(b0+way,b1+.01) if oi else (b0-.01,b1-way)
        if bw-way>1.8: shell(S,f'{st}.{oi}.st_roofhouse',u,(STREET+1.5,min(r-2.6,STREET+9)),(y,y+5.9),[f'{st}.{oi}.st_topfloor',S.fins[-1][oi+1] if oi else S.fins[-1][oi]],rn)
ROOM={'Earm0.2':'2229','Earm1.2':'2221','Earm2.2':'3339','Ebowl0.0':'0009','Ebowl0.2':'0009','Ebowl1.0':'0000','Ebowl1.2':'0000','Ebowl2.2':'8889','Ebowl3.0':'0009','Ebowl4.0':'0009','Ebowl4.2':'5559','Egorge0.0':'8879','Egorge1.0':'6666','Egorge1.2':'9998','Egorge2.0':'4449','Egorge2.2':'8889','Egorge3.0':'4444','Egorge3.2':'8777','Egorge4.2':'0004','Wbowl0.0':'7779','Wbowl1.0':'8888','Wbowl2.2':'0000','Wbowl3.0':'9900','Wbowl3.2':'0000','Wbowl4.0':'1133','Wgorge0.2':'0009','Wgorge1.2':'0000','Wgorge2.2':'1699','Wgorge3.2':'6669','Wgorge4.0':'9009','Wgorge5.0':'8899','Wgorge5.2':'5599'}      # room beside the outer fins, storey by storey, in thirds of a metre (9 = 3 m or more): what the neighbours leave free
HANG=.62
ST={}; BELOW={}; ARR={}; SHORT=[]; MOVED=[]; LOOSE=[]
def strangers(mine,reach=.14,among=None):
    """which pieces of the under and the upper city and of the great arch touch these pieces of ours: (ours, theirs, how deep they share room)"""
    def parts(q):                                         # a raker stands at a slant: it is looked at in short lengths, or its box would lie level where nothing is
        e=q.get('ends3')
        if q['kind']!='raker' or not e: return [q]
        w=max(q['size'][1:]); L=math.dist(*e); n=max(1,math.ceil(L/w)); return [dict(id=q['id'],kind='raker',yaw=q['yaw'],size=[w,L/n+.1 if abs(e[1][1]-e[0][1])>.7*L else w,w],c=[e[0][k]+(e[1][k]-e[0][k])*(i+.5)/n for k in range(3)],whole=q) for i in range(n)]
    T=[o for q in (P if among is None else among) if (among is not None or q.get('own') in('under','upper') or q['id'].startswith('arch.')) and q['kind']!='cable' for o in parts(q)]
    if not T: return []
    C=np.array([q['c'] for q in T]); Z=np.array([q['size'] for q in T]); Rr=np.hypot(Z[:,0],Z[:,2])/2; out=[]
    def ax(q): a=math.radians(q['yaw']); return np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
    for q in (o for m_ in mine for o in parts(m_)):
        s_=q['size']; e=q.get('ends3'); up_=(abs(e[1][1]-e[0][1])+s_[1])/2 if e else s_[1]/2
        for k in np.flatnonzero((np.hypot(C[:,0]-q['c'][0],C[:,2]-q['c'][2])<Rr+math.hypot(s_[0],s_[2])/2+reach)&(np.abs(C[:,1]-q['c'][1])<Z[:,1]/2+up_+reach)):
            o=T[k]; A,B_=ax(q),ax(o); d=np.array([o['c'][0]-q['c'][0],o['c'][2]-q['c'][2]]); deep=Z[k,1]/2+up_-abs(o['c'][1]-q['c'][1])
            for M in (*A,*B_): deep=min(deep,abs(A@M)@[s_[0]/2,s_[2]/2]+abs(B_@M)@[o['size'][0]/2,o['size'][2]/2]-abs(d@M))      # two turned boxes: the axis on which they overlap least
            if deep>-reach: out.append((q.get('whole',q),o.get('whole',o),float(deep)))
    best={}
    for q,o,deep in out:
        k=(q['id'],o['id'])
        if k not in best or best[k][2]<deep: best[k]=(q,o,deep)
    return list(best.values())
def loosen():
    """our stairs stand on their own feet. A room pushed out over the street gives way where another house stands already, and nothing of ours holds on to a neighbour or is held by one: an open joint"""
    gone=set(); mine=[q for q in P if q['id'].startswith('rise.')]
    for q,o,deep in strangers([q for q in mine if q['kind']=='shell']):
        if deep>.02 and re.search(r'\.(side|out)\d+$',q['id']): gone.add(q['id'])
        elif deep>.02:
            f=ST['.'.join(q['id'].split('.')[:2])].f if '.'.join(q['id'].split('.')[:2]) in ST else None; (x0,z0),(x1,z1)=(f.at(0,0),f.at(0,1)) if f else ((0,0),(0,0)); s_=q['size']; c=list(q['c'])
            if f and deep<.4 and f.loc(o['c'][0],o['c'][2])[1]>f.loc(c[0],c[2])[1]: e=deep+.1; q['size']=[s_[0],s_[1],s_[2]-e]; c[0]-=(x1-x0)*e/2; c[2]-=(z1-z0)*e/2; q['c']=tuple(c); q['back']=e      # its back wall steps forward
            else: CLASH.append((q['id'],o['id'],round(deep,2)))
    sills=[q for q in mine if q['id'].endswith('.st_sill')]; low=[q for q in mine if re.search(r'\.0\.st(reet|_bank)$',q['id'])]
    for q,o,deep in strangers(sills,0.)+[(q,o,d) for q,o,d in strangers(sills,0.,low) if q['id'].split('.')[1]!=o['id'].split('.')[1]]:                  # a strip on the rock ends 6 cm before a neighbour's wall, or is left out where less than half a metre stays
        st='.'.join(q['id'].split('.')[:2])
        if o['id'] in q['on'] or q['id'] in o['on'] or q['id'] in gone or st not in ST: continue
        f=ST[st].f; e=deep+.06; s_=q['size']; g=1 if f.loc(o['c'][0],o['c'][2])[1]>f.loc(q['c'][0],q['c'][2])[1] else -1; (x0,z0),(x1,z1)=f.at(0,0),f.at(0,1)
        if s_[2]-e<.5: gone.add(q['id']); continue
        q['size']=[s_[0],s_[1],s_[2]-e]; q['c']=(q['c'][0]-g*(x1-x0)*e/2,q['c'][1],q['c'][2]-g*(z1-z0)*e/2)
    for q in mine:                                       # a street's handrail stands on the one slab under its middle: over the seam it would tie the two slabs of a landing together
        m=re.match(r'(rise\.\w+)\.(\d)\.(\d+)\.st_edge\d+\.rail$',q['id'])
        if not m: continue
        def over(i): o=P[IX[i]]; a_=math.radians(o['yaw']); x,z=q['c'][0]-o['c'][0],q['c'][2]-o['c'][2]; return max(abs(x*math.cos(a_)-z*math.sin(a_))-o['size'][0]/2,abs(x*math.sin(a_)+z*math.cos(a_))-o['size'][2]/2)
        l=sorted((i for b in range(4) if (i:=f'{m[1]}.{b}.{m[3]}.street') in IX),key=over)
        if l and over(l[0])<.1: q['on']=[l[0]]; q['clear']=[*(q.get('clear') or []),*l[1:]]      # the slab under its middle
    drop(lambda i:i in gone); n=0
    for q,o,deep in strangers([q for q in P if q['id'].startswith('rise.') or re.match(r'(lantern|drum|well|gauge)\.st\d',q['id'])]):
        if o['id'] in q['on'] or q['id'] in o['on']: continue
        if o['id'] not in (q.get('clear') or []): q['clear']=[*(q.get('clear') or []),o['id']]; n+=1
    return len(gone),n
CLASH=[]
def build(K):
    if os.environ.get('STAIRS')=='0': return
    own=OWNER[0]; OWNER[0]='skeleton'; names=[k for k in STK if k.startswith('rise.') and k not in LATER]
    only=os.environ.get('STAIR'); names=[k for k in names if not only or k.startswith('rise.'+only)]
    for st in names: ST[st]=Stack(st)
    UP={}
    for st in names:
        if ST[st].hung: b=st[:-1]+str(int(st[-1])-1); BELOW[st]=b; UP[b]=ST[b].f.loc(ST[st].f.x,ST[st].f.z)[1]-(.5 if st=='rise.Warm2' else 0)-max(0,5.75-min(latest(ST[st],j,*(((ST[st].W-FIN-WELLW,ST[st].W-FIN)) if right(st) else (FIN,FIN+WELLW)),6)[3] for j in range(len(ST[st].lv)-1)))
    drop(lambda i:any(i.startswith(st+'.') for st in (*names,*LATER)))
    for st in LATER:
        if st in STK: print(f'   painted steps of {st} taken out:',unpaint(st)); STK.pop(st)
    n=sweep([(S.f,-.9,S.W+.9,-3.,19.,S.lv[0]-1.,S.lv[-1]+1.4) for S in ST.values()])
    was=nm_=None
    for st in names:
        S=ST[st]
        skin=face_of(st,was); was=skin if st[5:-1]==nm_ or not nm_ else skin; nm_=st[5:-1]; house_A(st,skin=skin,left=not right(st),up=UP.get(st)); homes(ST[st],UP.get(st))
    if not only and os.environ.get('RINGS')!='0': towers(); spiral(HT['gauge']); print('   ring stairs (tower, from ring, first bay, bays):',RUN,'| street rails opened:',len(CUT))
    if not only and os.environ.get('BAYS')=='1': import homebays; homebays.build(names,UP)
    g_,n_=loosen(); print('   rooms that gave way to a neighbour:',g_,'| open joints to neighbours:',n_,'| homes that share room with one:',CLASH) if g_+n_ else None
    if not only and os.environ.get('LINKS')!='0': import links; links.build()
    OWNER[0]=own; print(f'stairs: {len(LOG)} flights, {sum(l[4] for l in LOG)} steps, {n} painted things taken out'); print('   fins with no hill behind them:',LOOSE) if LOOSE else None; print('   moved forward on their shelves (m):',MOVED); [print('   starts too near the front:',*x) for x in SHORT]
# ------------------------------------------------------------------ 2. from ring street to ring street in the three towers
WORLD=Fr(0.,0.,0.,(0.,1.))                                # u is x and d is z
GAP=.05                                                   # the open joint at the top of each flight
LANE=2.6                                                  # how wide the stair hangs out into the hollow, in front of the ring streets
POST=.6                                                   # half the width of the posts under the landings of a ring stair: thinner ones (.35, and .6 m deep) let the landing sway, growth figure 0.6
def ring_stair(T,j,i0,skin,floor=False,vault=False):
    """a stair in the hollow, in front of the ring streets, from ring j up to ring j+1: one straight flight for each bay, round the curve. No street is cut.
    What carries it: at the two streets a stub cast to the tip of the street's own bracket; the landing next to the lower one stands on such a stub, the last but one lies on the tips of the brackets above it; those between lie on beams that come straight out of the tower's inner walls, high over the street"""
    nm,n,rc,lg,ring,x0,z0=T['name'],T['n'],T['rc'],T['lg'],T['ring'],T['x'],T['z']; ya,yb=T['TL'][j],T['TL'][j+1]+(T['helix']/n if T['helix'] else 0); fl=dict(c=(x0,ya-.1,z0),size=(1.36*(rc-3),.6,1.36*(rc-3))) if floor and nm=='drum' else None; ya=fl['c'][1]+fl['size'][1]/2 if fl else ya; H=yb-ya; yl=yb-T['helix']/n; ro=rc-lg-.15; ri=ro-LANE; rl=(ri+ro)/2; sk=SKIN[skin]; ch=2*rl*math.sin(math.pi/n); kw=dict(dist=T['d']); tag=f'{nm}.st{j}.{i0}'; G=lambda q:f'{tag}.g{q}'     # every landing is a building of its own, with what holds it and the flight that goes up from it. The flight that goes up from it hangs on it by a hinge, and its top stands on a steel rocker under the next landing: so the tower can settle and sway without tearing the stair
    most=ch-1.5; ns=next(q for q in range(3,40) if (lambda h,m:(m-1)*h/m/math.tan(math.radians(36.8))<=most)(H/q,risers(H/q))); h=H/ns; m,t=run_of(h,most,.262); hl=(ch-(m-1)*t)/2
    th=lambda i:2*math.pi*i/n; P_=lambda i,r,e=0.:(x0+math.cos(th(i))*r-math.sin(th(i))*e,z0+math.sin(th(i))*r+math.cos(th(i))*e); ids=[]
    def fins(k,y):                                         # the part of an inside wall that is at height y, and the other parts
        F=[q for q in [f'{nm}.{j}.{k%n}.fin']+[f'{nm}.{j}.{k%n}.fin.low{q}' for q in range(4)] if q in IX]; F.sort(key=lambda q:abs(P[IX[q]]['c'][1]-y)-P[IX[q]]['size'][1]/2); return F[:1],F[1:]
    WAY=2.1; more=lambda q:0. if 0<q<ns or q==0 and (floor or vault) or T['helix'] else max(0.,WAY-2*hl+.15)*(-1 if q==0 else 1)      # where a stair meets a street the landing is longer, away from the flight: the way on to it is 2 m wide between the rails. Not on a spiral: the next bay of its street lies at another height
    def land(q):
        if vault and q==0: ids.append(f'{nm}.vault.out{i0%n}'); return ids[0]      # the hall's roof is a street already: the first flight starts on it
        y=ya+h*q; k=i0+q; id=f'{tag}.l{q}'; c,s,yw=ring(ri,((rc-lg)-hl*math.sin(math.pi/n))/math.cos(math.pi/n)-.02 if q in (0,ns) else ro,y-.4,y,k,2*hl,True); e_=more(q); (gx,gz),(hx,hz)=P_(k,0.,0.),P_(k,0.,e_/2); c=(c[0]+hx-gx,c[1],c[2]+hz-gz); s=(s[0]+abs(e_),*s[1:]); add('slab',id,c,s,yw,on=[],mat=0,col=sk['step'],g=G(q),clear=[f'{nm}.floor']+[f'{nm}.{jj}.{(k+e)%n}.{w_}' for jj in (j,j+1) for e in (-1,0) for w_ in ('street','lip')],**kw); WALK.append((c[0],y,c[2],hl+abs(e_)/2,LANE/2,yw,T['d'],id)); ids.append(id); return id
    def stub(q,y,rr,jj):                                   # a beam cast to the tip of the bracket, and a short post on it under the landing
        k=(i0+q)%n; id=f'{tag}.stub{q}'; c,s,yw=ring(rr,rc-lg*.97,y-3.75,y-2.1,k,1.05,True); add('beam',id,c,s,yw,on=[f'{nm}.{jj}.{k}.bracket2'],fix=[f'{nm}.{jj}.{k}.bracket2'],col=OLD,g=G(q),**kw)
        c,s,yw=ring(rl-POST,rl+POST,y-2.1,y+(-.4 if q!=1 else h-.4),k,1.,True); add('column',f'{tag}.post{q}',c,s,yw,on=[id],col=OLD,g=G(q),**kw); return f'{tag}.post{q}'
    def seat(q):
        """under the edge of landing q+1: a nib that hangs from it; on that stands a steel rocker, and on the rocker the heel of the flight that comes up"""
        y=ya+h*(q+1); k=i0+q+1; A=lambda e0,e1,y0,y1:((*(lambda p:(p[0],(y0+y1)/2,p[1]))(P_(k,rl,(e0+e1)/2)),),(e1-e0,y1-y0,LANE-.1),ring(ri,ro,0,1,k,1,True)[2])
        c,s,yw=A(-hl-.65,-hl-GAP,y-1.05,y-.62); add('beam',f'{tag}.heel{q}',c,s,yw,on=[f'{tag}.f{q}'],col=sk['step'],g=f'{tag}.r{q}',clear=[ids[q+1],f'{tag}.hang{q}'],**kw)
        c,s,yw=A(-hl-.42,-hl-.27,y-1.45,y-1.05); add('column',f'{tag}.rock{q}',c,s,yw,on=[f'{tag}.nib{q}'],pin=[f'{tag}.nib{q}',f'{tag}.heel{q}'],strong='steel',mat=3,col=(.14,.13,.12),g=f'{tag}.k{q}',**kw)
        c,s,yw=A(-hl-.65,-hl+.5,y-1.85,y-1.45); add('beam',f'{tag}.nib{q}',c,s,yw,on=[f'{tag}.hang{q}'],col=sk['step'],g=G(q+1),**kw)
        c,s,yw=A(-hl,-hl+.5,y-1.45,y-.4); add('beam',f'{tag}.hang{q}',c,s,yw,on=[ids[q+1]],col=sk['step'],g=G(q+1),**kw)
    for q in range(ns+1): land(q)
    X=lambda q,*o:P[IX[ids[q]]]['on'].extend(o)
    vault_=[f'{nm}.vault.out{(i0+e)%n}' for e in (0,1)]
    if vault: pass
    elif floor:
        for q in (0,1): c,s,yw=ring(ri-.3,ro,ya-1.6,ya-(.4 if q==0 else 0.),i0+q,2*hl+.3 if q==0 else 1.8,True); X(q,add('foundation',f'{tag}.foot{q}',c,s,yw,on='rock',clear=[f'{nm}.floor'],col=CONC,g=G(q),**kw)) if q==0 else add('foundation',f'{tag}.foot{q}',c,s,yw,on='rock',clear=[f'{nm}.floor'],col=CONC,g=G(q),**kw)
        if fl:                                            # the floor of the hollow lies a hand higher than the rock round it, and there is water on both: between floor and landing one would stand 0.65 m deep. A slab at the height of the floor closes the gap
            e=fl['size'][0]/2/max(abs(math.cos(th(i0))),abs(math.sin(th(i0))))+.01; c,s,yw=ring(e,ri-.02,ya-.4,ya,i0,2*hl,True)
            if ri-e>.3: add('foundation',f'{tag}.apron',c,s,yw,on='rock',clear=[f'{nm}.floor',ids[0],f'{tag}.foot0'],mat=0,col=sk['step'],g=f'{tag}.apron',**kw)
    else: X(0,stub(0,ya,ri+.2,j)); X(1,stub(1,ya,ri+.2,j))
    X(ns,stub(ns,yb,ri+.2,j+1))
    k=(i0+ns-1)%n; br=[f'{nm}.{j+1}.{k}.bracket{q}' for q in (1,2)]; c,s,yw=ring(ri+.15,rc-lg*.97,yl-5.4,yb-h-.4,k,1.05,True); X(ns-1,add('beam',f'{tag}.tip',c,s,yw,on=br[1:],fix=br[1:],col=OLD,g=G(ns-1),**kw)); c,s,yw=ring(rc-lg*.97,rc-lg*.68,yl-5.4,yl-3.82,k,1.05,True); add('beam',f'{tag}.tip2',c,s,yw,on=br,fix=br,col=OLD,g=G(ns-1),**kw)     # the last landing but one is held by the tips of two brackets of the street above
    if floor or vault: c,s,yw=ring(rl-POST,rl+POST,ya,ya+h-.4,i0+1,1.,True); X(1,add('column',f'{tag}.post',c,s,yw,on=vault_ if vault else [f'{tag}.foot1'],col=OLD,g=G(1),**kw))
    for q in range(2,ns-1):
        y=ya+h*q; e=min(y-.4,yl-6.55); e=next((b_-.02 for b_ in (P[IX[o]]['c'][1]+P[IX[o]]['size'][1]/2 for o in sum(fins(i0+q,e),[])) if e-2.<b_<e and e-b_<1.3),e); c,s,yw=ring(ri+.15,rc+.02,e-2.,e,i0+q,.9,True); a_=add('beam',f'{tag}.arm{q}',c,s,yw,on=fins(i0+q,e-1.)[0],fix=fins(i0+q,e-1.)[0],clear=fins(i0+q,e-1.)[1],col=OLD,g=G(q),**kw)      # under the brackets of the street above; where that is lower than the landing, a short post makes up for it
        if e<y-.45: c,s,yw=ring(rl-POST,rl+POST,e,y-.4,i0+q,1.,True); a_=add('column',f'{tag}.post{q}',c,s,yw,on=[a_],col=OLD,g=G(q),**kw)
        X(q,a_)
    for q in range(ns):
        n0=len(P); flight(WORLD,f'{tag}.f{q}',P_(i0+q,rl,hl),P_(i0+q+1,rl,-hl),ya+h*q,ya+h*(q+1),LANE-.1,m,f'{tag}.r{q}',T['d'],[ids[q]],sk,rails=(-1,1),free=GAP,pin=[ids[q]])
        for o in P[n0:]: o['clear']=[f'{nm}.floor',ids[q+1],f'{tag}.hang{q}',f'{tag}.i{q+1}.*',f'{tag}.o{q+1}.*',f'{tag}.arm{q+1}',f'{tag}.stub{q+1}',f'{tag}.tip',f'{tag}.nib{q}',f'{tag}.i{q}.*',f'{tag}.o{q}.*',f'{tag}.e{q}.*',f'{tag}.post*',f'{tag}.arm{q}']+([ids[q],f'{tag}.heel{q}',f'{tag}.heel{q-1}'] if o['id'][-4:]=='rail' else [])      # an open joint
        seat(q); k=i0+q+.5; x,z=P_(k,ro+.5); lamp(x,ya+h*(q+.5)+3.,z,i=1.3,d=T['d']) if q%2 else None
    for q in range(ns+1):                                  # rails: towards the hollow on every landing, towards the street on those between, and across the ends
        if vault and q==0: continue
        y=ya+h*q; k=i0+q; e0,e1=-hl+min(0,more(q)),hl+max(0,more(q)); a,b=P_(k,ri+.05,e0+.05),P_(k,ri+.05,e1-.05); (floor and q==0) or wrail(f'{tag}.i{q}',a,b,y,ids[q],G(q),T['d'],sk)      # on the floor of the tower one walks off the landing on all sides
        if 0<q<ns: wrail(f'{tag}.o{q}',P_(k,ro-.06,-hl+.05),P_(k,ro-.06,hl-.05),y,ids[q],G(q),T['d'],sk)
        if T['helix'] and q==ns: wrail(f'{tag}.s{q}',P_(k,ro+.0,-hl+.05),P_(k,ro+.0,-.05),y,ids[q],G(q),T['d'],sk)      # on a spiral the street beside the first half of this landing lies a metre lower
        if 0<q<ns: pass
        elif not (floor and q==0): e=e0+.05 if q==0 else e1-.05; wrail(f'{tag}.e{q}',P_(k,ri+.12,e),P_(k,ro-.15,e),y,ids[q],G(q),T['d'],sk)
    for q,y in ((0,ya),(ns,yb)):                           # an opening in the rail of the street, and nothing painted in front of it
        if (floor or vault) and q==0: continue
        k=i0+q; a=th(k); f=Fr(x0+math.cos(a)*(rc-lg),z0+math.sin(a)*(rc-lg),90-math.degrees(a),(math.cos(a),math.sin(a))); DR[:]=[o for o in DR if not (o[0] in (0,4) and max(o[2])<9 and y-.2<o[1][1]<y+2.6 and (lambda u,d:-hl-.4+min(0,-more(q))<u<hl+.4+max(0,-more(q)) and .2<d<2.2)(*f.loc(o[1][0],o[1][2])))]
        for v,o in enumerate(DR):
            if o[0]!=3 or abs(o[1][1]-y-.55)>.1: continue
            u,d=f.loc(o[1][0],o[1][2])
            if abs(d)<1. and abs(u)<ch*.75 and o[2][0]>ch*.8:
                L_=o[2][0]; w=o[3]; e=math.radians(w); ax=(math.cos(e),-math.sin(e)); sg=1 if ax[0]*f.t[0]+ax[1]*f.t[1]>0 else -1; sg*=1 if u>0 else -1; hc=hl+(abs(more(q)) if -u*more(q)>0 else 0); DR[v]=(3,(o[1][0]+ax[0]*sg*hc/2,o[1][1],o[1][2]+ax[1]*sg*hc/2),(L_-hc,*o[2][1:]),*o[3:]); CUT.append(nm)
    return ns
CUT=[]
def wrail(id,a,b,y,on,g,dist,sk):
    """a level rail between two places"""
    L=math.dist(a,b); yw=math.degrees(math.atan2(-(b[1]-a[1]),b[0]-a[0])); m=((a[0]+b[0])/2,(a[1]+b[1])/2)
    n=max(1,round(L/1.5)); at=lambda c:(a[0]+(b[0]-a[0])*c/L,a[1]+(b[1]-a[1])*c/L)
    for v in range(n): p,q=at(L*v/n+.03),at(L*(v+1)/n-.03); add('flight',f'{id}.{v}.rail',((p[0]+q[0])/2,y+RAIL/2,(p[1]+q[1])/2),(math.dist(p,q),RAIL,.08),yw,on=[on],g=g,dist=dist,ends3=((p[0],y+RAIL,p[1]),(q[0],y+RAIL,q[1])),truss=True,strong='steel',rho=1.2)      # in short lengths, each on its own posts and free at both ends, so that no rail ever carries what moves above or beside it
    for h,rr in ((RAIL,.035),(.72,.018),(.36,.018)): pipe((a[0],y+h,a[1]),(b[0],y+h,b[1]),rr,sk['hand'])
    k=max(1,round(L/1.1)); [pipe((a[0]+(b[0]-a[0])*q/k,y-.05,a[1]+(b[1]-a[1])*q/k),(a[0]+(b[0]-a[0])*q/k,y+RAIL,a[1]+(b[1]-a[1])*q/k),.025,sk['hand']) for q in range(k+1)]
RINGS=dict(lantern=(0,16),drum=(0,16),well=(3,),gauge=(16,))           # where the stairs of the lowest gap begin
def towers():
    for nm,at0 in RINGS.items():
        T=HT[nm]; turn=0; sk=dict(lantern=('red','plain'),drum=('iron','tile'),well=('stone',),gauge=('plaster',))[nm]
        for j in range(1 if nm=='lantern' else 0,1 if nm=='gauge' else len(T['TL'])-1):      # the main tower's hall has a vault over it; its floor lies level with the first ring
            for q,a in enumerate(at0): ns=ring_stair(T,j,(a+turn)%T['n'],sk[q],floor=j==0,vault=nm=='lantern' and j==1); RUN.append((nm,j,(a+turn)%T['n'],ns))
            turn+=ns+3                                     # the next stair begins three bays past the end of this one, so that nobody climbs a tower without seeing its streets
def spiral(T):
    """the Gauge's street climbs a turn for every ring, in level bays with a ledge of almost a metre between them. Five steps against each ledge, as wide as the street, make a stair of it"""
    nm,n,rc,lg,x0,z0=T['name'],T['n'],T['rc'],T['lg'],T['x'],T['z']; r=T['helix']/n; m=risers(r); dy=r/m; t=.3; th=lambda i:2*math.pi*i/n; c0=0
    for j in range(1,len(T['TL'])):
        for i in range(n):
            up=f'{nm}.{j}.{i+1}.street' if i<n-1 else f'{nm}.{j+1}.0.street'; me=f'{nm}.{j}.{i}.street'
            if me not in IX or up not in IX: continue
            y=P[IX[me]]['c'][1]+P[IX[me]]['size'][1]/2; a=th(i+1.5); f=Fr(x0,z0,90-math.degrees(a),(math.cos(a),math.sin(a))); e0=P[IX[up]]['size'][0]/2+.02; d0,d1=rc-lg-.15,rc-.8      # against the straight edge of the street above, which reaches over the end of this one
            for q in range(1,m): f.dress((e0+(m-1-q)*t,e0+(m-q)*t+.004),(d0,d1),(y,y+dy*q),2,STONE if (q+j)%2 else tuple(v*.86 for v in STONE),dist=T['d'])
            w=(m-1)*t; f.box('beam',f'{nm}.{j}.{i}.steps',(e0,e0+w),(d0,d1),(y,y+dy),on=[me],col=STONE,mat=2,g=f'{nm}.steps{j}.{i}',dist=T['d'],rho=24.5*m/2,clear=[up,up+'*'])      # what the tester feels: a low slab with the weight of all the steps
            STEPS.append((nm,j,i,dy,t))
            p,q=f.at(e0+w,d0+.06),f.at(e0+.02,d0+.06); pipe((p[0],y+1.,p[1]),(q[0],y+r+.95,q[1]),.035,(.36,.07,.05)); [pipe((u[0],y,u[1]),(u[0],y+v,u[1]),.025,(.36,.07,.05)) for u,v in ((p,1.),(q,r+.95))]      # a handrail on the side of the hollow
            DR[:]=[o for o in DR if not (o[0] in (0,4) and o[2][1]>.15 and max(o[2])<4.1 and y+.3<o[1][1]<y+2.4 and (lambda u,d:e0-.2<u<e0+w+.35 and d0+.3<d<d1-.9)(*f.loc(o[1][0],o[1][2])))]
STEPS=[]
RUN=[]
# ------------------------------------------------------------------ python stairs.py: builds the city and measures every step
def measure(LOG,P,DR):
    """air over every step and landing edge (three lines up each flight), slope, step and clear width. Boxes only, as in the walker; cylinders thicker than 10 cm too"""
    B=[(q['c'],q['size'],q['yaw'],q['id']) for q in P if not q.get('truss') and not (q.get('arch') and q['kind']!='x')]+[(c,s,yaw,'painted') for t,c,s,yaw,*_ in DR if t==0]
    C=np.array([b[0] for b in B],float); S_=np.array([b[1] for b in B],float)/2; a=np.radians([b[2] for b in B]); ca,sa=np.cos(a),np.sin(a); rad=np.hypot(S_[:,0],S_[:,2]); low=[]; slope=[]; step=[]; wide=[]
    for id,a_,b_,w,n,t in LOG:
        r=(b_[1+1]-a_[2])/n; slope.append(math.degrees(math.atan2(r,t))); step.append(r); wide.append(w); L=math.dist(a_[:2],b_[:2]); e=((b_[0]-a_[0])/L,(b_[1]-a_[1])/L); m=((a_[0]+b_[0])/2,(a_[1]+b_[1])/2); near=np.where((np.hypot(C[:,0]-m[0],C[:,2]-m[1])<L/2+rad+1.5)&(C[:,1]+S_[:,1]>a_[2])&(C[:,1]-S_[:,1]<b_[2]+3))[0]; best=(9.,None)
        for i in range(n+1):
            c=min(max((i-.5)*t,-.6),L+.6); y=a_[2]+r*i
            for s in (-w/2+.25,0,w/2-.25):
                x,z=a_[0]+e[0]*c-e[1]*s,a_[1]+e[1]*c+e[0]*s; dx,dz=x-C[near,0],z-C[near,2]; u=dx*ca[near]-dz*sa[near]; d=dx*sa[near]+dz*ca[near]; h=near[(abs(u)<S_[near,0])&(abs(d)<S_[near,2])&(C[near,1]+S_[near,1]>y+.25)]
                if len(h): k=h[np.argmin(C[h,1]-S_[h,1])]; v=C[k,1]-S_[k,1]-y; best=min(best,(float(v),B[k][3]))
        low.append((*best,id))
    return low,slope,step,wide
if __name__=='__main__':
    import scene, stairs
    low,slope,step,wide=measure(stairs.LOG,scene.P,scene.DR); print(f'{len(low)} flights: steps {min(step)*100:.1f} to {max(step)*100:.1f} cm, slope {min(slope):.1f} to {max(slope):.1f} degrees, {min(wide):.2f} to {max(wide):.2f} m wide (0.1 m of it under each rail)')
    bad=sorted((round(v,2),k,i) for v,k,i in low if v<AIR); print(f'least air over a step {min(low,key=lambda q:q[0])[:3]}; flights with less than {AIR} m: {len(bad)}'); [print('  ',*b) for b in bad[:40]]
