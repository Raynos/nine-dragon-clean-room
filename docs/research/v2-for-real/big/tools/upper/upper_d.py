# ================================================================================================ 4. Hanging Village: 88 houses on the bare cliff
def near_duct(x,y,z,r):
    D=globals().get('DUCT') or []
    for a,c in zip(D,D[1:]):
        L=max(.1,math.dist(a,c)); t=max(0,min(1,sum((p-q)*(w-q) for p,q,w in zip((x,y,z),a,c))/L**2)); 
        if math.dist((x,y,z),[q+(w-q)*t for q,w in zip(a,c)])<r: return True
    return False
def rock_at(f,u,y,lo=-6.,hi=9.):
    """how far behind the line v=0 the rock really reaches height y, at u along it"""
    v=np.arange(lo,hi,.05); h=height(f.x+f.tx*u-f.tz*v,f.z+f.tz*u+f.tx*v)[0]; i=np.nonzero(h>=y-.01)[0]; return float(v[i[0]]) if len(i) else hi
def village(count=88):
    k='W'; b=B[k]; rn=random.Random('village'); s0,s1=sW(-122)+3,sW(-42)-10; rows=(84.,90.5,96.5,103.,109.,115.5,122.,128.,134.5,140.5); made=0; spots=[]
    for y in rows:
        s=s0+rn.uniform(0,6)
        while s<s1: w=rn.choice((4.6,5.4,6.2,7.)); m=s+w/2; t=(m-s0)/(s1-s0); c=(y-86)/53; score=abs((t-.5)*1.5+(c-.5)*.5)+.35*abs(c-.45)+rn.uniform(0,.42); spots.append((score,y,m,w)); s+=w+rn.uniform(.5,1.7)
    spots.sort(); used=[]
    for score,y,m,w in spots:
        if made>=count: break
        d=inv(k,m,y); f=on_wall(k,m,d); x,z=f(0,-1)
        if near_duct(x,y+1.6,z,4.4): continue
        nf=rn.choice((1,1,2,2,2)); down=rn.random()<.3; id=f'u.v{made}'; out=rn.uniform(2.6,3.2); dep=out+2.6; h=nf*2.8+.2; wood=rn.choice(((.24,.14,.08),(.20,.11,.06),(.30,.20,.12),(.17,.12,.09),(.28,.12,.08),(.22,.22,.20)))
        bx('foundation',id+'.cut',f,0,1.5,y-1.2,y-.25,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=18,cliff=(k,m))                          # the ledge cut in the cliff: the back half of the house stands on it
        bx('slab',id+'.floor',f,0,(dep/2-out),y-.25,y+.05,w,dep,on=[id+'.cut'],mat=11,col=(.16,.10,.06),g=id,dist=18,walk=True,cliff=(k,m))
        for e in (-1,1):                                 # two braced props from the front edge back down to the rock
            for q,(v0,dy) in enumerate(((-out+.35,5.0),(-out*.45,2.6))):
                yb=y-.35-dy; sm=m+e*(w/2-.4); vr=rock_at(f,e*(w/2-.4),yb+.5); a=f(e*(w/2-.4),vr-.1); c=f(e*(w/2-.4),v0); bx('foundation',f'{id}.pad{e}{q}',f,e*(w/2-.4),vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=18,cliff=(k,sm)); add('raker',f'{id}.prop{e}{q}',tuple((p+q_)/2 for p,q_ in zip((a[0],yb,a[1]),(c[0],y-.3,c[1]))),(math.dist((a[0],yb,a[1]),(c[0],y-.3,c[1])),.34,.34),0,on=[f'{id}.pad{e}{q}'],mat=0,col=(.14,.08,.05),g=id,dist=18,ends3=((a[0],yb,a[1]),(c[0],y-.3,c[1])))
        bx('shell',id,f,0,(dep/2-out)+.25,y+.05,y+h,w-.3,dep-.5,on=[id+'.floor'],mat=1,col=wood,em=.8,g=id,dist=18,strong='timber',seed=made*13)
        g=f.by(0,-out+.5); pitch(g,0,dep/2-.4,y+h,w+1.1,dep+.6,rn.uniform(1.,2.),18,rn.choice(((.17,.19,.20),(.24,.12,.08),(.30,.16,.10),(.14,.16,.15))),3,False); db(g,0,-.45,y,y+.95,w,.08,3,(.16,.10,.06),t=3,p=(.7,0),dist=18)
        grow(g,w-.5,y+.4,y+h,0,g.yw,18,rn,.7,1.); lantern(*[g(rn.uniform(-w/3,w/3),-.5)[0],y+2.3,g(0,-.5)[1]],.3,i=2.2,d=18); lamp(*[g(0,-1.6)[0],y+1.5,g(0,-1.6)[1]],(1.,.62,.25),2.4,18); rn.random()<.75 and wash(g,0,y-.4,-.75,g.yw,18,rn)
        if down: bx('shell',id+'.under',f,0,-out*.2,y-2.9,y-.25,w-1.4,out*.95,on=[id+'.floor'],mat=1,col=wood,em=.8,g=id,dist=18,strong='timber',seed=made*17)     # a room that grew downward
        used.append((y,m,w,d)); made+=1
    # plank paths join the houses of a row, and ladders join the rows
    by={}
    for y,m,w,d in used: by.setdefault(y,[]).append((m,w))
    for y,L in by.items():
        L.sort()
        for (m0,w0),(m1,w1) in zip(L,L[1:]):
            a,c=m0+w0/2,m1-w1/2
            if c-a<.3 or c-a>15: continue
            n=max(1,round((c-a)/2.5))
            for i in range(n): m=a+(c-a)*(i+.5)/n; f=on_wall(k,m,inv(k,m,y)-1.5); bx('slab',f'u.vplank{int(y)}.{int(a)}.{i}',f,0,1.1,y-.2,y,(c-a)/n+.1,2.2,on='rock',mat=11,col=(.20,.13,.08),g=f'u.vplank{int(y)}.{int(a)}.{i}',dist=18,walk=True,cliff=(k,m)); db(f,0,.8,y-1.1,y-.2,.16,1.8,0,(.12,.08,.05),dist=18); pipe((*f(-(c-a)/n/2,.15)[:1],y+1.05,f(-(c-a)/n/2,.15)[1]),(*f((c-a)/n/2,.15)[:1],y+1.05,f((c-a)/n/2,.15)[1]),.03,(.4,.3,.12))
    R_=sorted(by); 
    for y0,y1 in zip(R_,R_[1:]):
        for t in (.3,.62): m=s0+(s1-s0)*(t+.05*((y0*3)%3-1)); f=on_wall(k,m,inv(k,m,y0)-1.); [pipe((*f(e,0)[:1],y0,f(e,0)[1]),(*f(e,.45)[:1],y1+1.,f(e,.45)[1]),.05,(.3,.2,.1)) for e in (-.3,.3)]; [db(f,0,.1+.4*q/18,y0+(y1-y0)*q/18,y0+(y1-y0)*q/18+.07,.6,.07,0,(.3,.2,.1),dist=18) for q in range(18)]
    # the way in: a plank path 1.5 m wide that climbs from the end of Gold Street
    n=26; a0=s0-30
    for i in range(n): m=a0+(s0+4-a0)*(i+.5)/n; y=75.6+(rows[0]-75.6)*(i+1)/n; f=on_wall(k,m,inv(k,m,y)-1.5); bx('slab',f'u.vpath{i}',f,0,1.1,y-.22,y,(s0+4-a0)/n+.1,2.2,on='rock',mat=11,col=(.22,.14,.08),g=f'u.vpath{i}',dist=18,walk=i%3==0,cliff=(k,m)); i%6==0 and lantern(*[f(0,.3)[0],y+2.1,f(0,.3)[1]],.25,i=2.,d=18); pipe((*f(-1,2.0)[:1],y+1.2,f(-1,2.0)[1]),(*f(1.,2.0)[:1],y+1.3,f(1.,2.0)[1]),.04,(.5,.4,.15))
    # the anchor on the lip above: one iron ring, four great ropes
    m=(s0+s1)/2-4; e=edge(k,m,4); f=on_wall(k,m,e+1.6); bx('foundation','u.anchor.foot',f,0,1.,138.,150.8,5.,4.,on='rock',col=CONC,g='u.anchor',dist=18); bx('beam','u.anchor',f,0,1.,150.8,152.2,6.4,1.2,on=['u.anchor.foot'],col=(.16,.10,.07),g='u.anchor',dist=18); ring=f(0,-.4); [pipe((ring[0],151.5+1.5*math.cos(a),ring[1]+1.5*math.sin(a)),(ring[0],151.5+1.5*math.cos(a+.53),ring[1]+1.5*math.sin(a+.53)),.24,(.20,.12,.08)) for a in np.arange(0,6.2,.52)]
    for q,(t,y) in enumerate(((.10,118.),(.34,100.),(.68,96.),(.94,116.))): mm=s0+(s1-s0)*t; g=on_wall(k,mm,inv(k,mm,y)-3.4); rope((ring[0],150.6,ring[1]),(*g(0,0)[:1],y,g(0,0)[1]),2.,.17,(.42,.32,.16)); [rope((*g(0,0)[:1],y,g(0,0)[1]),(*on_wall(k,mm+u,inv(k,mm+u,y-9)-3.3)(0,0)[:1],y-9-abs(u)*.3,on_wall(k,mm+u,inv(k,mm+u,y-9)-3.3)(0,0)[1]),.8,.07,(.42,.32,.16)) for u in (-9,-3,4,10)]
    print('village houses',made); return made
if part('village'): village()
if part('gold'): gold_street()
# ================================================================================================ 5. the west crown: the Last Stair, the highest roof, five engines, the last street
HALLS=[11.,8.,12.,9.,13.,8.5,10.5,8.,10.]                 # nine halls, no two neighbours alike: 90 m
LS=on_wall('W',sW(-140),edge('W',sW(-140),4)+2.4+17.)
def last_stair():
    f=LS; g='u.laststair'; n=4; W_=34.; bay=8.; y=150.; rn=random.Random('stair'); dd=19; wood=(.30,.07,.05); post=(.33,.30,.27); nl=len(HALLS)
    U=[-16.,-8.,0.,8.,16.]; bu,bw_=-4.3,24.6
    for j,v in enumerate(U): caisson(f'{g}.leg4.{j}',f,16.,v,150.,2.6,30. if v<0 else 14.,g=g,dist=dd); bx('foundation',f'{g}.strip{j}',f,bu,v,(120. if v<0 else 136.),150.2,bw_,2.6,on='rock',col=CONC,g=g,dist=dd)
    for l,H in enumerate(HALLS):
        t=1.3-.05*l; y0=y+(.2 if not l else 0); under=[f'{g}.f{l-1}.body'] if l else [f'{g}.strip{j}' for j in range(5)]; C=lambda j,l=l:f'{g}.c{l}.{j}'; body=f'{g}.hall{l}'
        bx('shell',body,f,bu,0,y0,y+H-.4,bw_,33.2,on=under,mat=11,col=wood,em=.95,g=g,dist=dd,strong='mega' if l<4 else 'steel'); bx('slab',f'{g}.f{l}.body',f,bu,0,y+H-.4,y+H,bw_,33.2,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for j,v in enumerate(U): bx('column',C(j),f,16.,v,y0,y+H-.4,t,t,on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd,strong='steel'); bx('beam',f'{g}.bu{l}.{j}',f,(8.+16.-t/2)/2,v,y+H-1.3,y+H-.4,8.-t/2+.04,.8,on=[body,C(j)],col=post,g=g,dist=dd,strong='steel')
        for j in range(4): bx('beam',f'{g}.bv{l}.{j}',f,16.,U[j]+4,y+H-1.3,y+H-.4,8.-t+.04,.8,yaw=90,on=[C(j),C(j+1)],col=post,g=g,dist=dd,strong='steel')
        for j in range(4):                               # half the bay has a floor, the other half is the well of the stair
            if l<nl-1 and j in ((0,1) if l%2 else (2,3)): continue
            bx('slab',f'{g}.f{l}.{j}',f,(8.+16.+t/2)/2,U[j]+4,y+H-.4,y+H,8.+t/2,8.02,on=[body,C(j),C(j+1)],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')
        for v in np.arange(-15.,16.,3.75): db(f,8.1,v,y,y+H-1.3,.5,.5,0,post,dist=dd)                       # dark posts on the lit walls
        for u in np.arange(-15.4,8.,3.85): db(f,u,-16.8,y,y+H-1.3,.5,.5,0,post,dist=dd)
        e=2.6 if l%2==0 else 1.7                         # eaves
        for q in range(3): db(f,0,0,y+H-.5+q*.35,y+H-.13+q*.35,W_+2*e-q*1.3,W_+2*e-q*1.3,3,(.10,.14,.13) if q%2 else (.13,.18,.16),dist=dd) if l<nl-1 else None
        for u in np.linspace(-16,16,6): lantern(*[f(u,-17.-e*.6)[0],y+H-1.6,f(u,-17.-e*.6)[1]],.4,i=1.6,d=dd); lantern(*[f(17.+e*.6,u)[0],y+H-1.6,f(17.+e*.6,u)[1]],.4,i=1.6,d=dd)
        ns=30; rev=l%2                                    # the great stair in the open south bay: one flight a hall
        for q in range(ns): v=(-14.5+29*(q+.5)/ns)*(-1 if rev else 1); yy=y+H*(q+1)/ns; db(f,12.,v,yy-.8,yy,5.4,29/ns+.04,2,STONE,yaw=0,dist=dd); q%5==0 and lamp(*[f(12.,v)[0],yy+3,f(12.,v)[1]],(1.,.55,.22),3.,dd); WALK.append((*[f(12.,v)[0],yy,f(12.,v)[1]],2.7,.5,f.yw,dd,f'{g}.flight{l}')) if q%4==0 else None
        for e_ in (9.4,14.7): a=f(e_,-14.5 if not rev else 14.5); c=f(e_,14.5 if not rev else -14.5); pipe((a[0],y+1.,a[1]),(c[0],y+H+1.,c[1]),.09,(.5,.10,.06)); pipe((a[0],y-.6,a[1]),(c[0],y+H-.6,c[1]),.32,(.30,.08,.05))
        y+=H
    # the highest roof: a low wall, the switch house at the back, a lightning mast, one great lamp
    Y=240.; [db(f,u,v,Y,Y+.9,L,.4,0,(.42,.40,.36),yaw=yw_,dist=dd) for u,v,L,yw_ in ((0,-16.4,33,0),(0,16.4,33,0),(-16.4,0,33,90),(16.4,0,33,90))]
    g2=f.by(-9.5,8.); bx('shell','u.switchhouse',g2,0,4.,Y,Y+5.6,8.,8.,on=[f'{g}.f8.body'],mat=0,col=(.36,.31,.27),g='u.switchhouse',dist=dd,strong='rc'); pitch(g2,0,4.,Y+5.6,9.6,9.6,2.2,dd,(.13,.17,.16),4); db(g2,0,-.12,Y,Y+3.4,1.8,.3,3,(.22,.10,.06),dist=dd); ball(*[g2(0,-.4)[0],Y+4.1,g2(0,-.4)[1]],.24,(1.,.8,.4),4.); lamp(*[g2(0,-1.5)[0],Y+4.,g2(0,-1.5)[1]],(1.,.75,.4),7,dd); db(g2,2.2,-.16,Y+3.6,Y+5.,1.4,.2,13,(.95,.93,.85),em=1.,dist=dd)
    x,z=f(14,13); pipe((x,Y,z),(x,249.4,z),.12,(.35,.35,.35)); print('last stair at',round(f.x,1),round(f.z,1))
def engine(n,x,z,y,yaw,on='rock',r=10.4,mast=25.,dist=19,col=(.50,.16,.10)):
    """a wind engine: four steel legs, an iron wheel with ten blades, and a tail with its number"""
    f=F(x,z,yaw); id=f'u.engine{n}'; hub=y+mast; c=(x,hub,z)
    for q,(a,b_) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        p=f(a*3.2,b_*3.2); t=f(a*.8,b_*.8); yp=y+.2 if on=='rock' else y+.8; 
        if on=='rock': bx('foundation',f'{id}.pad{q}',f,a*3.2,b_*3.2,y-3.,y+.4,2.4,2.4,on='rock',col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'
        else: bx('foundation' if 0 else 'column',f'{id}.pad{q}',f,a*3.2,b_*3.2,y,y+1.2,2.2,2.2,on=on,col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'
        add('raker',f'{id}.leg{q}',tuple((u+v)/2 for u,v in zip((p[0],yp,p[1]),(t[0],hub-1.,t[1]))),(mast,.8,.8),0,on=[o],col=col,g=id,dist=dist,ends3=((p[0],yp,p[1]),(t[0],hub-1.,t[1])))
    for h in range(4):
        t0,t1=h/4,(h+1)/4; w0,w1=3.2-2.4*t0,3.2-2.4*t1; y0,y1=y+.4+(mast-1.4)*t0,y+.4+(mast-1.4)*t1
        for (a,b_),(c_,d_) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): p,q_=f(a*w0,b_*w0),f(c_*w1,d_*w1); p2,q2=f(c_*w0,d_*w0),f(a*w1,b_*w1); pipe((p[0],y0,p[1]),(q_[0],y1,q_[1]),.13,col); pipe((p2[0],y0,p2[1]),(q2[0],y1,q2[1]),.13,col); pipe((q2[0],y1,q2[1]),(q_[0],y1,q_[1]),.13,col)
    bx('beam',id,f,0,.3,hub-1.,hub+1.,2.2,3.4,on=[f'{id}.leg{q}' for q in range(4)],mat=0,col=col,g=id,dist=dist)
    w=f.by(0,-2.2); P2=lambda a,q,v=0.:(lambda p:(p[0],hub+q*math.sin(a),p[1]))(w(q*math.cos(a),v)); iron=(.62,.60,.54); m=22
    for i in range(m): a0,a1=2*math.pi*i/m,2*math.pi*(i+1)/m; pipe(P2(a0,r),P2(a1,r),.26,col); pipe(P2(a0,r*.52),P2(a1,r*.52),.12,col)
    ph=(n*.37)%.6
    for i in range(10):
        a=2*math.pi*i/10+ph
        for q in range(4): a2=a+.075*(q-1.5); pipe(P2(a2*1. ,r*.16),P2(a+.15*(q-1.5)*.9,r*.97),.20+.05*(q in(1,2)),iron)
    ball(*P2(0,0,-.3),1.2,(.45,.12,.08),0,0,dist); t=f.by(0,7.4); pipe((x,hub,z),(*f(0,6.)[:1],hub,f(0,6.)[1]),.22,col); dress((*f(0,7.8)[:1],hub+.2,f(0,7.8)[1]),(.2,4.2,5.2),yaw,3,(.60,.50,.20),dist=dist); dress((*f(-.16,7.8)[:1],hub+.2,f(-.16,7.8)[1]),(.1,2.6,1.1),yaw,3,(.08,.08,.08),dist=dist); lamp(x,hub+2,z,(1.,.12,.06),4,dist); ball(x,hub+1.8,z,.34,(1.,.1,.05),3.,dist=dist)
def engine_row():
    rn=random.Random('fans')
    for n,z,v in ((1,-229,8.),(2,-206,9.),(3,-181,11.),(5,-112,9.),(6,-88,11.)):
        s=sW(z); f=on_wall('W',s,edge('W',s,5)+v); engine(n,f.x,f.z,200.,28 if n<4 else 20); MINE.append((f.x,f.z,6,199,240))
        q=on_wall('W',s+9,edge('W',s+9,5)+7.); hit(q,-3,3,0,5,200,204) or house(f'u.shed{n}',q,6.,5.,200.,rn.choice((1,2)),dist=19,rn=random.Random(f'shed{n}'),lit=.7)
    # the last street: twelve front doors in facing pairs, on the way to the Last Stair
    s=sW(-196)
    for q in range(6):
        for e in (0,1):
            m=s+q*5.4; d=edge('W',m,4)+(8.2 if e else 0); f=on_wall('W',m,edge('W',m,4)+8.4) if e else None
            if e: house(f'u.lastdoor{q}',f,5.1,7.,150.,(2,3,2,3,3,2)[q],dist=19,rn=random.Random(f'ld{q}'),lit=.5,shop=False,top='pitch'); db(f,0,-.12,150,152.3,1.1,.16,3,NEON[q%6] if 0 else ((.40,.08,.05),(.08,.22,.26),(.10,.26,.14),(.45,.30,.08),(.25,.10,.24),(.12,.14,.30))[q],dist=19); lantern(*[f(1.2,-.5)[0],152.3,f(1.2,-.5)[1]],.22,i=2.,d=19)
if part('crown'): last_stair(); engine_row(); MINE.append((LS.x,LS.z,20,149,250))
