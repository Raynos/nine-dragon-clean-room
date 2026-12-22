# ================================================================================================ 12. places the missions, the bosses and the side stories need, and what was still owed
IRON=(.24,.20,.17)
def free(L,D,y,near,h=5.,low=.6,far=90.,step=3,flat=.7,yaws=range(0,360,30)):
    """the nearest flat, empty ground at height y, big enough for L by D; its frame has v=0 in the middle"""
    C=[(math.hypot(x-near[0],z-near[1]),x,z) for x in np.arange(-244,245,step) for z in np.arange(-244,245,step) if math.hypot(x-near[0],z-near[1])<far and abs(float(ground(x,z))-y)<flat]
    for _,x,z in sorted(C):
        for yw in yaws:
            f=F(x,z,yw); C4=[f(u,v) for u in (-L/2,0,L/2) for v in (-D/2,0,D/2)]
            if max(abs(c) for p in C4 for c in p)<247 and all(abs(float(ground(*p))-y)<flat for p in C4) and not hit(f,-L/2,L/2,-D/2,D/2,y+low,y+h) and not taken(x,z,min(L,D)/2,y,y+h) and not any(taken(*p,.3,y,y+h) for p in C4): return f
def staff_room():
    """M7: the room where the lift's forty actors change. The lift itself belongs to the skeleton; it ends at the gate drawn here"""
    y=145.; dd=21; g='u.staff'; rn=random.Random('staff'); best=None
    for x in np.arange(226,244,1.):                      # the spot on the lip, near the lift, where the whole room and the hoist's four legs have rock under them and the gate looks over the edge
        for z in np.arange(4,44,1.):
            for yw in range(90,180,6):
                f=F(x,z,yw); C_=[f(u,v) for u in (-7.4,0,8,10.6) for v in (1.2,7,13.6)]
                if max(abs(c) for p in C_ for c in p)>248.5 or any(abs(float(ground(*p))-y)>.5 for p in C_) or float(ground(*f(0,-2.4)))>126 or float(ground(*f(8.6,-3.4)))>126: continue
                q=math.dist((x,z),(234,22)); best=min(best or (99,),(q,x,z,yw))
    f=F(*best[1:]); note('lift top and staff room',f,y); red=(.46,.08,.05); gold=(.60,.44,.14)
    bx('foundation',g+'.foot',f,0,8.3,y-1.4,y+.1,15.,9.,on='rock',col=CONC,g=g,dist=dd); bx('shell',g,f,0,8.3,y+.1,y+3.7,14.4,8.4,on=[g+'.foot'],mat=0,col=(.40,.40,.37),g=g,dist=dd,strong='rc'); bx('slab',g+'.roof',f,0,8.3,y+3.7,y+4.,15.,9.,on=[g],mat=2,col=PAVE,g=g,dist=dd,walk=True)
    db(f,0,2.2,y,y+.12,16.,4.2,2,PAVE,dist=dd); db(f,-4.6,4.,y+.1,y+2.6,1.5,.16,11,(.16,.24,.22),dist=dd); db(f,-4.6,3.95,y+2.75,y+3.35,3.2,.12,4,(1.,.30,.16),dist=dd,seed=31); lamp(*[f(-4.6,2.4)[0],y+2.8,f(-4.6,2.4)[1]],(1.,.7,.4),4,dd)
    for i in range(4): u=-1.6+i*2.35; db(f,u,4.,y+.1,y+3.,1.9,.2,3,(.33,.33,.30),t=0,dist=dd); db(f,u,3.86,y+1.2,y+1.6,1.2,.06,14,(.86,.82,.66),dist=dd); db(f,u,3.88,y+3.1,y+3.5,.8,.1,4,(.9,.85,.7),dist=dd,seed=40+i)      # GOODS 1 to 4, a paper seal over each
    db(f,3.2,9.2,y+4.,y+4.3,1.6,1.6,9,(.9,.7,.4),em=1.1,dist=dd)                              # the pane in the ceiling that he drops through
    for u in (-2.6,2.6): db(f,u,-.6,y-.2,y+5.4,.5,.5,3,gold,dist=dd)
    db(f,0,-.6,y+5.4,y+6.2,6.4,.9,13,(1.,.72,.30),em=1.2,dist=dd); db(f,0,-.6,y+.1,y+4.4,4.6,.16,9,(.7,.55,.3),em=.9,dist=dd); lamp(*[f(0,.8)[0],y+4.2,f(0,.8)[1]],(1.,.75,.4),6,dd)
    for q,v in enumerate((2.6,13.1)):                    # the hoist over the edge: the long way home starts here. Two portals of steel, wider than the beam they carry
        for e in (-1,1): bx('column',f'{g}hoist.c{q}{e}',f,8.6+e*1.1 if q==0 else 8.6+e*1.1,v,y,y+6.4,.9,.9,on=[bx('foundation',f'{g}hoist.foot{q}{e}',f,8.6+e*1.1,v+(.5 if q==0 else 0.),y-9.,y,2.,2.4,on='rock',col=CONC,g=g+'hoist',dist=dd)],col=red,g=g+'hoist',dist=dd,strong='steel')
        bx('beam',f'{g}hoist.tie{q}',f,8.6,v,y+6.4,y+7.1,3.2,1.,on=[f'{g}hoist.c{q}-1',f'{g}hoist.c{q}1'],col=red,g=g+'hoist',dist=dd,strong='steel'); [pipe((f(8.6-1.1,v)[0],y+3*k,f(8.6-1.1,v)[1]),(f(8.6+1.1,v)[0],y+3*k+3,f(8.6+1.1,v)[1]),.09,red) for k in range(2)]
    bx('beam',g+'hoist',f,8.6,5.6,y+7.1,y+7.8,17.,.7,yaw=90,on=[f'{g}hoist.tie0',f'{g}hoist.tie1'],col=red,g=g+'hoist',dist=dd,strong='steel'); a=f(8.6,-2.); pipe((a[0],y+7,a[1]),(a[0],y-7,a[1]),.05,(.1,.1,.1)); ball(a[0],y-7.2,a[1],(.4,.5,.4),red,0,3,dd); lamp(a[0],y+6.6,a[1],(1.,.2,.1),4,dd); MINE.append((*f(0,7),10,y,y+11))
def ice_rink():
    """at the foot of the rich towers: the only ice in a city that is always warm"""
    f=free(24,14,80.,(146,-102),far=30) or free(20,12,80.,(146,-102)); L,D=(24.,14.); y=80.; dd=20; rn=random.Random('rink'); g='u.rink'
    if not f: print('no room for the rink'); return
    note('ice rink',f,y); bx('slab',g,f,0,0,y-.3,y+.5,L,D,on='rock',col=(.6,.62,.62),g=g,dist=dd,walk=True); db(f,0,0,y+.5,y+.56,L-1.4,D-1.4,7,(.72,.86,.94),em=.22,dist=dd)
    for e in (-1,1): db(f,0,e*(D/2-.5),y+.5,y+1.6,L-.8,.2,14,(.86,.88,.88),dist=dd); db(f,e*(L/2-.5),0,y+.5,y+1.6,D-.8,.2,14,(.86,.88,.88),90,dist=dd); db(f,0,e*(D/2-.5),y+.7,y+.95,L-.8,.24,0,(.55,.06,.05),dist=dd)
    P4=[(a*(L/2-.3),b_*(D/2-.3)) for a in (-1,1) for b_ in (-1,1)]
    for q,(u,v) in enumerate(P4): bx('column',f'{g}.post{q}',f,u,v,y+.5,y+6.5,.35,.35,on=[g],col=IRON,g=g,dist=dd,strong='steel')
    for q in range(7): u=-L/2+1+q*(L-2)/6; a,c=f(u,-D/2+.3),f(u,D/2-.3); rope((a[0],y+6.3,a[1]),(c[0],y+6.3,c[1]),1.,.03); [ball(*[f(u,v)[0],y+6.2-4*1.*(.5+v/(D-.6))*(.5-v/(D-.6)),f(u,v)[1]],.16,(1.,.85,.55),3.,dist=dd) for v in np.linspace(-D/2+1.5,D/2-1.5,6)]
    for u in (-7,0,7): lamp(*[f(u,0)[0],y+5.4,f(u,0)[1]],(.85,.93,1.),8,dd,20.)
    for _ in range(16): u,v=rn.uniform(-L/2+1.5,L/2-1.5),rn.uniform(-D/2+1.5,D/2-1.5); person(f(u,v)[0],y+.56,f(u,v)[1],rn)
    db(f,0,D/2+.2,y+4.,y+6.2,7.,.3,4,(.55,.85,1.),dist=dd,seed=52); MINE.append((f.x,f.z,12,y,y+7))
def indoor_summer():
    """a glass house of palms and warm water, at the back of the Kite Roofs. The great one is the beach hall; this is the one that people can pay for"""
    f=free(24,14,145.,(198,-234),h=9.,far=40) or free(18,11,145.,(198,-234),h=9.,far=60); y=145.; dd=21; g='u.summer'; rn=random.Random('summer')
    if not f: print('no room for the summer house'); return
    L,D=(23.,13.); L,D=(L,D) if not hit(f,-L/2,L/2,-D/2,D/2,y+.6,y+9) else (17.,10.); note('indoor summer',f,y); fr=(.80,.84,.82); n=6
    bx('slab',g+'.floor',f,0,0,y-.4,y+.2,L,D,on='rock',mat=2,col=(.62,.56,.44),g=g,dist=dd,walk=True); on=[]
    for q in range(n):
        u=-L/2+.4+q*(L-.8)/(n-1)
        for e in (-1,1): on.append(bx('column',f'{g}.c{q}{e}',f,u,e*(D/2-.4),y+.2,y+5.,.35,.35,on=[g+'.floor'],col=fr,g=g,dist=dd,strong='steel'))
        a=[(f(u,(D/2-.4)*-math.cos(t)),y+5.+3.4*math.sin(t)) for t in np.linspace(0,math.pi,11)]; [pipe((p[0],h_,p[1]),(p2[0],h2,p2[1]),.10,fr) for (p,h_),(p2,h2) in zip(a,a[1:])]
    for e in (-1,1): bx('beam',f'{g}.eave{e}',f,0,e*(D/2-.4),y+5.,y+5.35,L,.35,on=[i for i in on if i.endswith(f'{e}') and (e==-1 or not i.endswith('-1'))],col=fr,g=g,dist=dd,strong='steel'); db(f,0,e*(D/2-.3),y+.2,y+5.,L-.4,.1,9,(.6,.72,.62),em=.8,dist=dd)
    for t in np.linspace(.12,math.pi-.12,9): db(f,0,-(D/2-.4)*math.cos(t),y+4.95+3.35*math.sin(t),y+5.05+3.35*math.sin(t),L-.4,1.1,9,(.72,.80,.62),em=.7,dist=dd)
    db(f,-L*.12,0,y+.2,y+.3,L*.5,D*.5,7,(.10,.55,.58),em=.35,dist=dd); [ball(*[f(rn.uniform(-L*.44,L*.44),rn.uniform(-D*.4,D*.4))[0],y+rn.uniform(1.4,4.6),f(0,rn.uniform(-D*.4,D*.4))[1]],(1.5,1.1,1.5),(.07,.24,.06),.1,6,dd) for _ in range(12)]
    for u in (-L*.3,0,L*.3): lamp(*[f(u,0)[0],y+5.6,f(u,0)[1]],(1.,.85,.5),9,dd,22.)
    db(f,L*.3,-D/2-.5,y+3.6,y+4.9,5.,.25,4,(1.,.66,.2),dist=dd,seed=61); MINE.append((f.x,f.z,11,y,y+9))
def cable_station():
    """the top of the cable car: the skeleton has the four posts and the car's house; this is the station built round them"""
    x,yc,z=(float(v) for v in K.CABLE[0]); dd=21; rn=random.Random('cablecar'); y=145.; f=F(x,z,90)      # v into the hill (east)
    side=[g for g in (F(x,z,yw) for yw in (90,0,180)) if all(abs(float(ground(*g(u,8.)))-y)<1. for u in (-5,0,5))]; note('cable car, top station',f,yc)
    if side:
        g=side[0]
        for q,(h,u) in enumerate(((1.9,-9.3),(3.8,-6.7),(5.7,-4.1),(7.7,-1.0))): bx('foundation',f'u.cablestep{q}',g,u,7.3,y-.6,y+h,2.7 if q<3 else 3.6,2.8,on='rock',mat=2,col=STONE,g='u.cablestep',dist=dd,walk=True) if not hit(g,u-1.2,u+1.2,6.2,8.6,y+.4,y+h+2,keeps=False) else None
        rail(g,-10.5,1.,8.6,y+4.6,dd); db(g,-1.,6.,y+7.7,y+7.8,3.4,1.6,2,PAVE,dist=dd)
    for e in (-1,1): db(F(x,z,90),e*5.3,-4.,yc+.8,yc+4.2,.3,.3,0,(.5,.07,.05),dist=dd)
    fw=F(x,z,-90); db(fw,0,-5.1,yc+7.4,yc+9.6,8.6,.3,4,(1.,.42,.14),dist=dd,seed=88); db(fw,0,-5.6,yc+4.2,yc+4.4,10.4,1.8,3,(.12,.17,.14),dist=dd); [lantern(*[fw(u,-6.)[0],yc+3.6,fw(u,-6.)[1]],.3,i=2.,d=dd) for u in (-4,-1.4,1.4,4)]; people(fw,-4,4,-5.4,-4.9,yc+.8,5,rn)
def climb_west():
    """the second climb on the west side: an open stair of wide landings from the 0 m street to Gold Street at 75, a stall on every other landing"""
    k='W'; best=None; run,rise=9.,4.7
    for m in np.arange(sW(-226),sW(-78),3.):
        ok=[not hit(on_wall(k,m+e*run/2,inv(k,m+e*run/2,yy)),-2.4,2.4,-3.2,-.6,yy-.6,yy+3.4) and not near_duct(*(lambda p:(p[0],yy,p[1]))(B[k].at(m,inv(k,m,yy)-1.)),6.) for yy in np.arange(rise,75.,rise) for e in (-1,1)]
        c=sum(ok)/len(ok); best=max(best or (0,0),(c,-abs(m-sW(-150)),m) if 0 else (c,m))
    c,m=best; rn=random.Random('climb'); y=0.; q=0; col=(.50,.10,.06)
    while y<74.9:
        y2=min(75.,y+rise); sg=1 if q%2 else -1; m2=m+sg*run/2; d=inv(k,m2,min(y2,74.4)); f=on_wall(k,m2,d); g=on_wall(k,m,inv(k,m,min(74.,(y+y2)/2))-1.4); dd=18
        bx('slab',f'u.climb.{q}',f,0,-.1,y2-.45,y2,4.6,4.2,on='rock',mat=2,col=STONE,g=f'u.climb.{q}',dist=dd,walk=True,cliff=(k,m2)); rail(f,-2.2,2.2,-2.1,y2,dd,(.36,.09,.06)); n=26
        for s in range(n): t=(s+.5)/n; db(g,-sg*run/2+sg*run*t,0,y+(y2-y)*t-.14,y+(y2-y)*t+.03,run/n+.05,2.6,2,STONE,dist=dd)
        for v in (-1.35,1.35): a,c_=g(-sg*run/2,v),g(sg*run/2,v); pipe((a[0],y-.15,a[1]),(c_[0],y2-.15,c_[1]),.2,col); v<0 and pipe((a[0],y+1.05,a[1]),(c_[0],y2+1.05,c_[1]),.06,col)
        for t in (.2,.5,.8): p=g(-sg*run/2+sg*run*t,-1.3); lantern(p[0],y+(y2-y)*t+2.3,p[1],.24,i=1.6,d=dd)
        if q%2==0: db(f,sg*1.,.7,y2,y2+1.,2.,.9,11,WOOD,dist=dd); db(f,sg*1.,.2,y2+2.4,y2+2.5,2.8,2.6,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06),(.14,.24,.15))),dist=dd); lamp(*[f(sg,0)[0],y2+2.1,f(sg,0)[1]],i=3.,d=dd); person(f(sg,1.4)[0],y2,f(sg,1.4)[1],rn)
        MINE.append((*f(0,0),3.,y2-1,y2+4)); y=y2; q+=1
    note('second climb, west',on_wall(k,m,0),0.); print('its landings',q,'clear on',round(c,2),'of the way')
def boss_rooms():
    dd=18; rn=random.Random('kwok'); k='W'; s0,s1=CARP; n=5                # Kwok: the kitchen behind the Carp's top row of arches, 42 m long, the ranges all on the hill side, forty woks
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; m=(a+c)/2; f=on_wall(k,m,max(front(k,m,1),edge(k,m,2)+.9)); D=inv(k,m,66.)-f.v0 if hasattr(f,'v0') else inv(k,m,66.)-max(front(k,m,1),edge(k,m,2)+.9); v=max(5.2,D-2.6)
        db(f,0,v,66.,66.95,7.4,1.1,3,(.36,.37,.36),dist=dd); db(f,0,v+.1,69.2,70.2,7.4,1.7,3,(.42,.43,.42),dist=dd); [pipe((f(u,v+.3)[0],70.2,f(u,v+.3)[1]),(f(u,v+.3)[0],74.2,f(u,v+.3)[1]),.3,(.36,.36,.35),3) for u in (-2.2,2.2)]
        for u in np.linspace(-3.2,3.2,8): p=f(u,v-.1); ball(p[0],67.02,p[1],(.36,.14,.36),(.05,.05,.05),0,3,dd); ball(p[0],66.92,p[1],(.24,.1,.24),(1.,.42,.08),3.6,13,dd)
        lamp(*(lambda p:(p[0],68.4,p[1]))(f(0,v-.8)),(1.,.5,.16),7,dd,16.); people(f,-3,3,v-1.4,v-1.1,66.,3,rn)
        if i==2: note("Kwok's kitchen",F(*f(0,v-3),0),66.)
    dd=20; fb,fc=rich_frame('B'),rich_frame('C'); y=146.; v=-5.3              # Yeung: forty metres of glass from the middle of tower B to the middle of tower C; the open part hangs over the gap
    (p,ea),(q,eb)=min((((fb(a*12.,v),a),(fc(b_*13.,v),b_)) for a in (-1,1) for b_ in (-1,1)),key=lambda t:math.dist(t[0][0],t[1][0])); L=math.dist(p,q); yw=math.degrees(math.atan2(-(q[1]-p[1]),q[0]-p[0])); f=F((p[0]+q[0])/2,(p[1]+q[1])/2,yw)
    gap=L-.05-.12; bx('beam','u.gallery.seatB',fb,ea*(12.+gap/2),v,y-2.,y,gap,5.4,on=['u.richB.s1'],col=(.55,.52,.46),g='u.gallery',dist=dd,strong='steel')          # it all hangs from tower B. The two towers settle and sway each in its own way, so there is a gap of 12 cm at tower C under a hinged plate
    db(fb,ea*(12.+gap+.05),v,y,y+.06,1.1,4.2,3,(.42,.33,.16),dist=dd)
    note("Yeung's gallery",f,y)
    bx('shell','u.gallery',fb,ea*(12.+gap/2),v,y,y+4.4,gap-.1,4.4,on=['u.gallery.seatB'],mat=9,col=(.55,.46,.30),em=.9,g='u.gallery',dist=dd,strong='steel'); db(f,0,0,y+4.4,y+4.8,L+.2,5.2,0,(.55,.52,.46),dist=dd); db(f,0,0,y-.4,y,L+.2,5.2,0,(.55,.52,.46),dist=dd)
    for e in (-1,1): [db(f,u,e*2.4,y,y+4.4,.16,.16,3,(.5,.4,.2),dist=dd) for u in np.linspace(-L/2,L/2,6)]
    for u in (-L/3,0,L/3): lamp(*[f(u,0)[0],y+3.6,f(u,0)[1]],(1.,.78,.42),6,dd)
    print('gallery over the gap',round(L,1),'m, middle to middle',round(math.dist((fb.x,fb.z),(fc.x,fc.z)),1))
    dd=19; s=sW(-88); e6=on_wall('W',s,edge('W',s,5)+11.); f=free(20,10,200.,(e6.x,e6.z),h=4.,low=.15) or free(16,10,200.,(e6.x,e6.z),h=4.,low=.15); g='u.fung'      # Fung: an iron deck behind the sixth engine, which hums when the engine turns
    if f:
        note("Fung's deck",f,200.); L=20. if not hit(f,-10,10,-4,4,200.6,204) else 16.
        for a in np.linspace(-L/2+1,L/2-1,5): bx('foundation',f'{g}.sill{a:.0f}'.replace('-','m'),f,a,0,199.2,200.5,.8,7.4,on='rock',col=CONC,g=g,dist=dd)
        bx('slab',g,f,0,0,200.5,200.75,L,8.,on=[f'{g}.sill{a:.0f}'.replace('-','m') for a in np.linspace(-L/2+1,L/2-1,5)],mat=3,col=(.27,.17,.12),g=g,dist=dd,walk=True,strong='steel')
        [rail(f,-L/2,L/2,e*3.95,200.75,dd,(.40,.15,.09)) for e in (-1,1)]; db(f,-L/2+1.5,2.6,200.75,203.3,2.6,2.2,3,(.36,.16,.10),dist=dd); db(f,L/2-1.6,2.6,200.75,203.1,2.8,2.2,3,(.16,.22,.22),dist=dd); [pipe((f(L/2-3.4+u,3.7)[0],200.7,f(L/2-3.4+u,3.7)[1]),(f(L/2-3.4+u,3.7)[0],206.2,f(L/2-3.4+u,3.7)[1]),.05,(.4,.15,.09)) for u in (0,.5)]
        for u in (-L/3,L/3): lamp(*[f(u,0)[0],204,f(u,0)[1]],(1.,.6,.3),5,dd)
        MINE.append((f.x,f.z,10,199,206))
def side_places():
    # 10, the medicine store, is in Coffin Row at -44: the under city builds it
    xd,zd=TOWER['drum'][:2] if 'drum' in TOWER else (0,0); f=free(15,10,0.,(xd,zd),h=19.,far=110)      # 30: Air Works' front hall, with Miss Ngan's desk
    if f:
        note('front hall, complaints desk',f,0.); g=f.by(0,-3.5); house('u.fronthall',g,14.6,8.,0.,2,rn=random.Random('hall'),kind='rich',lit=.8,strong='rc',shop=False,col=(.52,.50,.45),fh=3.4); dd=P[-1]['dist']; db(g,0,-.2,.1,3.4,6.,.2,9,(.6,.5,.32),em=1.,dist=dd); db(g,0,-.4,4.2,5.7,9.,.3,4,(1.,.80,.46),dist=dd,seed=93); lamp(*[g(0,-1.6)[0],3.6,g(0,-1.6)[1]],(1.,.8,.5),7,dd); house('u.records',g.by(0,.2),14.2,7.6,7.3,3,on=['u.fronthall'],rn=random.Random('records'),kind='new',lit=.35,strong='rc',shop=False,col=(.46,.45,.41),fh=3.1,top='roof',dist=dd)      # 12: the records hall over it, drawers from floor to roof behind tall narrow windows
        [db(g,u,.1,8.2,15.6,.75,.2,9,(.55,.62,.50),em=.8,dist=dd) for u in np.arange(-6,6.1,1.5)]; note('records hall',g,7.3); MINE.append((f.x,f.z,8,0,18))
    t=next((q for q in P if q['id']=='u.tall3'),None)                          # 18: an ordinary upper tower: the rope store on its roof, four ropes and a cradle down its face
    if t:
        f=F(t['c'][0],t['c'][2],t['yaw']); y=t['c'][1]+t['size'][1]/2; L,H,D=t['size']; dd=21; note("the riggers' tower",f,y); db(f,L*.2,1.,y+.4,y+2.9,3.,2.4,3,(.30,.16,.10),dist=dd)
        for u in (-2.2,-.7,.7,2.2): a=f(u,-D/2-.7); pipe((a[0],y+1.1,a[1]),(a[0],y-rn_drop(u),a[1]),.05,(.60,.48,.26)); db(f,u,-D/2-.1,y+1.,y+1.2,.14,1.8,3,IRON,dist=dd)
        db(f,0,-D/2-.9,y-13.,y-12.,3.4,.8,3,(.55,.40,.10),dist=dd)
def rn_drop(u): return 12.+abs(u)*5
if part('places'):
    _A.clear(); staff_room(); _A.clear(); climb_west(); _A.clear(); ice_rink(); indoor_summer(); cable_station(); boss_rooms(); _A.clear(); side_places(); _A.clear()
