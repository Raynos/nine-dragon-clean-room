"""Places that a mission needs and that belong to the skeleton: the terminus in the rock behind the market (M2, M19), the station's hall and platform (M2, M19), the storm doors at the start square (M9, M19, M20).
Simple and true to size: floor, walls, a way in at least 1.2 m wide, at least 2.1 m of headroom. Every piece has its weight and is tested. band.py calls build() after the station's own pieces.
STARTS says where the stairs helper begins: name, x, y, z, what is missing."""
from kit import *
STARTS=[]; ROCK=260.      # kPa on the roof of every room in the rock: ten metres of it. What lies higher carries itself like an arch
IRON=(.13,.14,.15); LACQ=(.50,.035,.03); GOLD=(.95,.62,.18); TILE=(.07,.20,.15); RUST=(.30,.13,.07)
def bx(kind,id,x,y,z,on='rock',col=CONC,g=None,dist=5,**k):
    """a box from edge to edge. A wall with a door is turned so that its length is its first side: the door is cut along that one"""
    l,w,yw=x[1]-x[0],z[1]-z[0],0
    if k.get('arch') and w>l: l,w,yw=w,l,90
    return add(kind,id,((x[0]+x[1])/2,(y[0]+y[1])/2,(z[0]+z[1])/2),(l,y[1]-y[0],w),yw,on=on,col=col,g=g,dist=dist,**k)
def db(x,y,z,mat=0,col=CONC,dist=5,**k): dress(((x[0]+x[1])/2,(y[0]+y[1])/2,(z[0]+z[1])/2),(x[1]-x[0],y[1]-y[0],z[1]-z[0]),0,mat,col,dist=dist,**k)
# ---- the terminus: a hall in the south ridge, its floor level with the market's upper hall at -24. The track comes in from the south, inside the rock, and ends at a gate across the way to the market
TERM=dict(x=(-15.,7.),z=(148.6,222.6),y=-24.,track=(-6.6,-1.4),way=(-7.6,-.4))
def terminus():
    g='terminus'; X0,X1=TERM['x']; Z0,Z1=TERM['z']; y=TERM['y']; a,b=TERM['track']; w0,w1=TERM['way']; bed=y-1.1; n=16; Zs=[151.6+(Z1-151.6)*q/n for q in range(n+1)]
    hole(X0-1.2,X1+1.2,bed-.5,y+13.2,Z0-.65,Z1+.65,(.9,.55,.25)); hole(w0-.6,w1+.6,y-.02,y+5.9,126.6,Z0,(.9,.5,.2)); hole(a-.8,b+.8,bed-.5,y+5.6,Z1,250.,(.4,.25,.12))
    # the way's cut begins 7.4 m inside the market: from z 128 on the hill still slopes up through the market's back row
    for q in range(2): z0,z1=134.+7.3*q,134.+7.3*(q+1); bx('slab',f'{g}.way{q}',(w0-.5,w1+.5),(y-.6,y),(z0+.02,z1),g=g+'.way',mat=2,col=PAVE,walk=True); ws=[bx('wall',f'{g}.way{q}.wall{e}',(w0-.5,w0) if e==0 else (w1,w1+.5),(y,y+4.4),(z0+.02,z1),on=[f'{g}.way{q}'],col=STONE,g=g+'.way') for e in (0,1)]; bx('slab',f'{g}.way{q}.roof',(w0-.5,w1+.5),(y+4.4,y+5.8),(z0+.02,z1),on=ws,g=g+'.way',rho=24.5+ROCK/1.4); lamp((w0+w1)/2,y+3.7,(z0+z1)/2,(1.,.6,.28),6,5)
    bx('slab',f'{g}.head',(X0,X1),(bed-.5,y),(Z0,151.58),g=g+'.floor0',links=True,mat=2,col=PAVE,walk=True)      # the end of the platforms, round the end of the track
    for q,(z0,z1) in enumerate(zip(Zs,Zs[1:])):
        bx('slab',f'{g}.west{q}',(X0,a),(bed,y),(z0,z1-.02),g=g+f'.floor{q}',links=True,mat=2,col=PAVE,walk=True); bx('slab',f'{g}.east{q}',(b,X1),(bed,y),(z0,z1-.02),g=g+f'.floor{q}',links=True,mat=2,col=PAVE,walk=True); bx('slab',f'{g}.bed{q}',(a+.02,b-.02),(bed-.45,bed-.05),(z0,z1-.02),g=g+f'.floor{q}',col=(.16,.15,.14))
        for e,x in ((0,(X0-1.1,X0-.02)),(1,(X1+.02,X1+1.1))): bx('wall',f'{g}.wall{e}.{q}',x,(bed,y+9.5),(z0 if q else Z0,z1-.02 if q<n-1 else Z1),g=g,col=STONE)
        for u in (a+1.88,b-1.88): db((u-.04,u+.04),(bed-.05,bed+.12),(z0,z1),3,(.32,.30,.28))
        for s in range(int((z1-z0)/.9)): db((a+1.2,b-1.2),(bed-.06,bed+.02),(z0+.2+s*.9,z0+.45+s*.9),11,WOOD)
        for u,sg in ((a,-1),(b,1)): db(sorted((u+sg*.35,u+sg*.75)),(y,y+.02),(z0,z1),0,(.62,.55,.12))      # the line one stands behind
    db((X0,X1),(bed-.45,bed),(Z0,Zs[0]),0,CONC)
    zs=[Z0+1.5,*Zs[1:-1],Z1-1.5]
    for q,z in enumerate(zs):                            # iron columns on the platforms and a beam of three lengths over them
        cs=[]
        for e,x in enumerate((-10.8,2.8)): f=f'{g}.west{max(0,q-1)}' if e==0 else f'{g}.east{max(0,q-1)}'; cs.append(bx('column',f'{g}.post{e}.{q}',(x-.6,x+.6),(y,y+6.7),(z-.6,z+.6),on=[f'{g}.head'] if q==0 else [f],col=IRON,strong='steel',rho=78.,g=g)); [db((x-.7,x+.7),v,(z-.7,z+.7),3,(.20,.05,.04)) for v in ((y,y+.9),(y+5.9,y+6.7))]
        wl=[f'{g}.wall{e}.{min(q,n-1)}' for e in (0,1)]
        for k,x0,x1,h,on in ((1,-11.2,3.2,2.8,cs),(0,X0-.03,-11.2,2.2,[wl[0],f'{g}.beam1.{q}']),(2,3.2,X1+.03,2.2,[wl[1],f'{g}.beam1.{q}'])): bx('beam',f'{g}.beam{k}.{q}',(x0,x1),(y+9.5-h,y+9.5),(z-.9,z+.9),on=on,g=g)      # the middle one, 13.6 m from post to post, is 2.8 m deep and holds ten metres of rock
    for q,(z0,z1) in enumerate(zip(zs,zs[1:])): bx('slab',f'{g}.roof{q}',(X0-1.1,X1+1.1),(y+9.5,y+13.1),(z0 if q else Z0,z1 if q<n-1 else Z1),on=[f'{g}.beam{k}.{v}' for v in (q,q+1) for k in range(3)],g=g,rho=24.5+ROCK/3.6); [lamp(x,y+6.4,(z0+z1)/2,(1.,.62,.30),9,5,26.) for x in (-10.8,2.8)]; [DR.append((4,(x,y+7.,(z0+z1)/2),(.35,.45,.35),0,13,(1.,.62,.30),2.,(),5,None)) for x in (-10.8,2.8)]
    for nm,zz,u0,u1,yo in (('n',(Z0-.66,Z0-.08),w0-.52,w1+.52,y+5.82),('s',(Z1+.08,Z1+.66),a-.6,b+.6,y+5.42)):
        ws=[bx('wall',f'{g}.end{nm}{e}',x,(bed,y+9.4),zz,g=f'{g}.end{nm}',col=STONE) for e,x in enumerate(((X0-.8,u0),(u1,X1+.8)))]; bx('wall',f'{g}.end{nm}2',(u0,u1),(yo,y+9.4),zz,on=ws,g=f'{g}.end{nm}',col=STONE)
    bx('foundation',f'{g}.buffer',(a+1.4,b-1.4),(bed-.05,bed+1.3),(152.,153.4),on=[f'{g}.bed0'],g=g+'.buffer',col=RUST); [db((u-.25,u+.25),(bed+.7,bed+1.2),(153.4,153.9),3,IRON) for u in (a+1.9,b-1.9)]
    for e,(x0,x1) in enumerate(((w0,w0+1.7),(w1-1.7,w1))): bx('wall',f'{g}.gate{e}',(x0+.05,x1-.05),(y+.04,y+4.),(147.9,148.25),on=[f'{g}.way1.wall{e}'],col=RUST,strong='steel',rho=14.,g=f'{g}.gate{e}',fix=[f'{g}.way1.wall{e}']); [db((x0+.2+.38*v,x0+.3+.38*v),(y+.1,y+3.9),(147.8,148.35),3,(.42,.10,.05)) for v in range(4)]      # the gate across the end of the line. It stands folded back; 3.8 m are open between its halves
    DR.append((4,((w0+w1)/2,y+6.7,Z0+.15),(.9,.9,.12),0,13,(.95,.90,.70),1.4,(),5,None)); db(((w0+w1)/2-1.1,(w0+w1)/2+1.1),(y+5.6,y+7.8),(Z0,Z0+.08),3,IRON); lamp((w0+w1)/2,y+6.7,Z0+1.5,(1.,.9,.7),4,5)      # the station clock, over the way out
    for q,z in enumerate((160.,172.,184.,196.,208.)): [db((x-.25,x+.25),(y+.38,y+.46),(z,z+2.4),11,WOOD) for x in (-13.6,5.6)]; [db((x-.2,x+.2),(y,y+.38),(z+.3+v,z+.4+v),3,IRON) for x in (-13.6,5.6) for v in (0.,1.7)]
    db((a-.6,b+.6),(bed-.4,y+5.4),(249.2,249.4),3,(.01,.01,.012)); bx('slab',f'{g}.tunnel',(a-.6,b+.6),(bed-.45,bed-.05),(Z1+.02,249.),g=g+'.tunnel',col=(.16,.15,.14)); [lamp((a+b)/2,y+4.,z,(1.,.45,.2),3,5,12.) for z in (228.,238.)]
    keep('the terminus in the rock',X0-1,X1+1,bed-1,y+10.5,133.,250.); ROOMS.append(dict(name='terminus',owner='skeleton',at=((X0+X1)/2,y,Z0+20),size=(X1-X0,8.4,Z1-Z0),why='M2, M19'))
    STARTS.append(('terminus, from the market',(w0+w1)/2,y,134.,'none: the way joins the floor of the market at -24')); STARTS.append(('the long stair to the pump shaft (M19)',X1-1.,y,170.,'a stair down from the east platform; its door is not cut yet'))
# ---- the station: the south house gets a hall at the street and a platform at the track. band.py leaves out its old solid house
def station(x0,x1,z0,z1,rail):
    g='station'; t=.5; y0,y1=1.4,8.4; P_=rail+1.1; top=35.4
    for q in range(4): bx('slab',f'{g}.step{q}',(x0-.4-.42*(4-q),x0-.42*(3-q)-.4),(-.3,.28*(q+1)),(10.3,16.3),g=f'{g}.steps',mat=2,col=PAVE,dist=3,walk=True)      # five real steps of 28 cm: four here, the fifth is the floor
    W=[bx('wall',f'{g}.hall.w',(x0,x0+t),(y0,y1),(z0,z1),on=[f'{g}.base1'],col=LACQ,g=g,dist=3,arch=(1.7,2.9,.9)),bx('wall',f'{g}.hall.e',(x1-t,x1),(y0,y1),(z0,z1),on=[f'{g}.base1'],col=LACQ,g=g,dist=3,arch=(1.2,2.4,.6)),bx('wall',f'{g}.hall.n',(x0+t,x1-t),(y0,y1),(z0,z0+t),on=[f'{g}.base1'],col=LACQ,g=g,dist=3),bx('wall',f'{g}.hall.s',(x0+t,x1-t),(y0,y1),(z1-t,z1),on=[f'{g}.base1'],col=LACQ,g=g,dist=3)]
    xm=(x0+x1)/2; L_=z1-z0; ps=[bx('column',f'{g}.hall.post{q}',(xm-.4,xm+.4),(y0,y1-2.4),(z-.45,z+.45),on=[f'{g}.base1'],col=(.36,.02,.02),g=g,dist=3) for q,z in enumerate((z0+L_*.26,z0+L_*.5,z0+L_*.74))]; W.append(bx('beam',f'{g}.hall.beam',(xm-.6,xm+.6),(y1-2.4,y1),(z0+t,z1-t),on=ps+[W[2],W[3]],col=(.36,.02,.02),g=g,dist=3))      # three red posts and a beam in the middle of the hall: the house above is 20 m high
    bx('slab',f'{g}.ceiling',(x0,x1),(y1,y1+1.),(z0,z1),on=W,g=g,dist=3); bx('shell',f'{g}.house1',(x0,x1),(y1+1.,P_-1.2),(z0,z1),on=[f'{g}.ceiling'],mat=0,col=LACQ,g=g,dist=3)
    bx('slab',f'{g}.platform',(x0,x1),(P_-1.2,P_),(z0,z1),on=[f'{g}.house1'],mat=2,col=PAVE,g=g,dist=3,walk=True)
    w_,h_=1.3,2.2; R_=[bx('wall',f'{g}.upper.e',(x1-w_+.4,x1),(P_,top-1.),(z0,z1),on=[f'{g}.platform'],col=LACQ,g=g,dist=3,arch=(1.2,2.4,.6)),bx('wall',f'{g}.upper.s',(x0,x1-w_+.4),(P_,top-1.),(z1-t,z1),on=[f'{g}.platform'],col=LACQ,g=g,dist=3)]
    R_+=[bx('column',f'{g}.upper.post{q}',(x-.45,x+.45),(P_,top-1.-h_),(z-.45,z+.45),on=[f'{g}.platform'],col=(.36,.02,.02),g=g,dist=3) for q,(x,z) in enumerate(((x0+.45,z0+.45),(x0+3.4,z0+.45),(x0+.45,z0+4.9),(x0+.45,z0+9.3)))]
    R_+=[bx('beam',f'{g}.upper.beam0',(x0,x0+w_),(top-1.-h_,top-1.),(z0,z1-t),on=[R_[2],R_[4],R_[5],R_[1]],col=(.36,.02,.02),g=g,dist=3)]; R_+=[bx('beam',f'{g}.upper.beam1',(x0+w_,x1-w_+.4),(top-1.-h_,top-1.),(z0,z0+w_),on=[R_[3],R_[0],R_[-1]],col=(.36,.02,.02),g=g,dist=3)]      # beams from post to post: they carry the room over the track, the roof and the tower. 2.2 m high and 1.3 wide since 22 December: with the slab above in finer blocks 1.6 by 0.9 bent too far (129%), and so did the wall at 0.5 m (121%); it is 0.9 now
    bx('slab',f'{g}.upper',(x0,x1),(top-1.,top),(z0,z1),on=R_,g=g,dist=3)
    bx('slab',f'{g}.edge',(x0+.02,x1),(P_-.65,P_),(1.72,z0-.02),on=[f'{g}.platform'],mat=2,col=PAVE,g=g,dist=3,walk=True); bx('slab',f'{g}.nose',(x0+.02,x1),(P_-.22,P_),(1.25,1.7),on=[f'{g}.edge'],mat=2,col=PAVE,g=g,dist=3,walk=True); db((x0,x1),(P_,P_+.02),(1.62,1.92),0,(.62,.55,.12),dist=3)      # the platform reaches 3.7 m out over the track's deck. Its edge is 1.95 m from the middle of the track (z -0.7): the train is 1.75 m wide there on each side, so 20 cm stay free. The last half metre is thin, over the raised beam of the track
    for k_,t in enumerate(list(DR)):                     # the painted railing of the track's deck opens along the platform
        if t[0]==3 and abs(t[1][1]-rail-.55)<.02 and abs(t[1][2]-3.3)<.03 and abs(t[1][0]-(x0+x1)/2)<t[2][0]/2 and abs(t[3])<.1:
            u0,u1=t[1][0]-t[2][0]/2,t[1][0]+t[2][0]/2; DR[k_]=(3,((u0+x0)/2,*t[1][1:]),(x0-u0,*t[2][1:]),*t[3:]); DR.append((3,((x1+u1)/2,*t[1][1:]),(u1-x1,*t[2][1:]),*t[3:]))
    [lamp(x,y,z,(1.,.55,.25),7,3) for x,y,z in ((193.5,6.5,9.),(193.5,6.5,15.),(193.5,33.6,8.),(193.5,33.6,15.))]; [db((x0+.1,x0+.18),(P_+.95,P_+1.05),(z0+.7,z1-.5),3,(.36,.02,.02),dist=3)]; [db((x0+.1,x0+.18),(P_,P_+1.),(z,z+.08),3,(.36,.02,.02),dist=3) for z in np.arange(z0+1.6,z1-.6,1.2)]; [db((192.2,192.7),(y0+.38,y0+.46),(z,z+2.2),11,WOOD,dist=3) for z in (6.6,)]; [db((x1-1.3,x1-.8),(P_+.38,P_+.46),(z,z+2.2),11,WOOD,dist=3) for z in (6.4,14.6)]
    ROOMS.append(dict(name='station platform',owner='skeleton',at=((x0+x1)/2,P_,(z0+z1)/2),size=(x1-x0,5.8,z1-z0),why='M2: a crowd, porters, the 6:10'))
    zm=(z0+z1)/2; STARTS.append(('station, foot of the porters\' stair',x1+.4,1.4,zm,f'a stair from the hall\'s back door (2.4 m wide) up to the platform\'s back door at y {P_:.1f}, same x and z')); STARTS.append(('station, head of the porters\' stair',x1+.4,P_,zm,'its upper end'))
# ---- the west and the east gate: two road tunnels from the street at 0 to the edge of the city
def tunnel(k,sg,zc,xs,road):
    """from x = xs (the mouth, sg says on which side) to 250, 10 m wide and 9 m high inside. Lining: a floor, two walls of 1 m, a roof of 2.6 m that carries itself and ten metres of rock. road: from here the street's floor runs to the mouth"""
    g=f'tunnel.{k}'; X=lambda a,b:tuple(sorted((sg*a,sg*b))); n=max(1,round((250-xs)/9.5)); L=(250-xs)/n; hole(*X(xs-8.,250.),-.65,11.65,zc-6.05,zc+6.05)      # cut from 8 m before the mouth: the cliff leans out there and stood in the gate
    m=max(1,round((xs-road)/10.)); r=(xs-road)/m
    for q in range(m): bx('slab',f'{g}.road{q}',X(road+r*q+.02,road+r*(q+1)),(-.6,0.),(zc-5.,zc+5.),g=f'{g}.road{q}',mat=2,col=PAVE,dist=2,walk=True); lamp(sg*(road+r*(q+.5)),4.5,zc+(4. if q%2 else -4.),(1.,.68,.36),5,2)
    for q in range(n):
        x=X(xs+L*q+.02,xs+L*(q+1)); h=f'{g}.{q}'; f=bx('slab',f'{h}.floor',x,(-.6,0.),(zc-4.98,zc+4.98),g=h+'.floor',mat=2,col=PAVE,dist=2,walk=True)
        w=[bx('wall',f'{h}.wall{e}',x,(-.6,9.),(zc-6.,zc-5.) if e==0 else (zc+5.,zc+6.),on=[bx('foundation',f'{h}.foot{e}',x,(-1.8,-.6),(zc+(2*e-1)*5.5-1.,zc+(2*e-1)*5.5+1.),g=h,dist=2)],col=STONE,g=h,dist=2) for e in (0,1)]; bx('slab',f'{h}.roof',x,(9.,11.6),(zc-6.,zc+6.),on=w,g=h,dist=2,rho=24.5+ROCK/2.6)
        xm=sum(x)/2; lamp(xm,7.6,zc,(1.,.66,.34),9,2,26.); db((xm-1.1,xm+1.1),(8.86,8.98),(zc-.2,zc+.2),13,(1.,.72,.40),dist=2,em=2.4); [db(x,(0.,.22),(zc+e*4.98-.35,zc+e*4.98+.35),0,(.36,.35,.33),dist=2) for e in (-1,1)]; [db(x,(3.2,3.5),(zc+e*4.9-.12,zc+e*4.9+.12),3,(.30,.10,.07),dist=2) for e in (-1,1)]
    for nm,u in (('in',xs),('out',250.)):                # the mouths: two stone piers and a beam over them, red lacquer and gold like every gate of the city
        x=X(u-1.6,u-.02) if nm=='out' else X(u-3.2,u); z=(zc-7.4,zc-6.02),(zc+6.02,zc+7.4)
        if nm=='in': ps=[bx('wall',f'{g}.{nm}.pier{e}',x,(-.6,10.6),z[e],g=f'{g}.{nm}',col=STONE,dist=2,clear=[f'{g}.0.roof',f'{g}.0.wall{e}',f'{g}.0.foot{e}']) for e in (0,1)]; bx('beam',f'{g}.{nm}.beam',x,(10.6,12.4),(zc-7.4,zc+7.4),on=ps,col=(.46,.05,.035),g=f'{g}.{nm}',dist=2,clear=[f'{g}.0.roof',f'{g}.0.wall0',f'{g}.0.wall1']); db((x[0]-.1,x[1]+.1),(12.4,12.7),(zc-8.,zc+8.),3,(.07,.20,.15),dist=2); db((x[0]-.06,x[1]+.06),(10.5,10.62),(zc-6.,zc+6.),13,(.95,.62,.18),dist=2,em=1.4); [lamp(sg*(u-4.8),6.5,zc+e*6.4,(1.,.40,.14),7,2) for e in (-1,1)]; [DR.append((4,(sg*(u-3.5),7.6,zc+e*6.7),(.45,.6,.45),0,13,(1.,.25,.08),2.2,(),2,None)) for e in (-1,1)]
        else: [db(x,(0.,9.),(zc+e*4.6-.4,zc+e*4.6+.4),0,(.46,.05,.035),dist=2) for e in (-1,1)]; db(x,(8.2,9.),(zc-5.,zc+5.),0,(.46,.05,.035),dist=2); db((x[0]-.05,x[1]+.05),(8.05,8.22),(zc-4.2,zc+4.2),13,(.95,.62,.18),dist=2,em=1.4); lamp(sg*247.,6.5,zc,(.62,.80,1.),12,2,20.)      # the way out of the city: a red frame against the light of the sky
    keep(f'the {"west" if sg<0 else "east"} gate and its road',*X(road,250.),-.6,12.7,zc-7.4,zc+7.4); ROOMS.append(dict(name=f'{"west" if sg<0 else "east"} gate',owner='skeleton',at=(sg*(xs+250)/2,0.,zc),size=(250-xs,9.,10.),why='the road out of the city'))
# ---- the First Station behind its wooden wall (M12, M13): the supper hall. The nave turns west here, so that 5 m of rock stay beside the main tower's feet. Two rows of the nave's own piers, a wall on every side and a roof of 6 m that carries 11 m of rock and 180 kPa of river or houses on it (by hand 109 on average, 175 at most). At the south end wide steps go up to the front door, behind the great fall. Tables, shops and lamps on strings are the under city's
SUPPER=dict(x=(-80.,-55.),z=(-45.,8.),y=-242.8,rows=(-73.4,-61.6),piers=(-41.,-33.,-25.,-17.,-9.5,-2.),door=(-77.5,-72.5,-240.))
def supper():
    g='supper'; (X0,X1),(Z0,Z1),fl=SUPPER['x'],SUPPER['z'],SUPPER['y']; A,B=SUPPER['rows']; zs=SUPPER['piers']; d0,d1,dy=SUPPER['door']; lo,top=-243.6,-203.; d=6; ST=(.33,.30,.26); w=1.2
    hole(X0,X1,lo,top,Z0,Z1,(.95,.70,.30)); hole(d0,d1,dy,dy+5.6,Z1,12.,(.9,.6,.3))
    ed=[-47.48]+[(a+b)/2 for a,b in zip(zs,zs[1:])]+[Z1]; load=24.5+(11*26.+180.)/6.
    far=bx('wall',f'{g}.far',(X1+.02,-35.6),(-246.,top),(Z0-w,Z0),g=g,col=ST,dist=d); north=bx('wall',f'{g}.north',(X0+w,-70.),(lo,top),(Z0,Z0+w),g=g,col=ST,dist=d)      # the far wall stands straight ahead of the wooden doors: here the telephone hangs
    S=[bx('wall',f'{g}.south{k}',x,y,(Z1-w,Z1),g=g,col=ST,dist=d,on=o,clear=[f'{g}.wall{k}.{len(zs)-1}']) for k,x,y,o in ((0,(X0+w,d0),(lo,dy+5.6),'rock'),(1,(d1,-59.82),(lo,dy+5.6),'rock'))]; S.append(bx('wall',f'{g}.south1.door',(-59.8,X1-w),(lo,dy+5.6),(Z1-w,Z1),g=g,col=ST,dist=d,on='rock',arch=(1.2,3.4,.05),clear=[f'{g}.wall1.{len(zs)-1}'])); bx('slab',f'{g}.floor.door',(-59.18,-56.82),(lo,fl),(Z1-w,Z1+.02),g=f'{g}.floor.door',mat=2,col=PAVE,dist=d,walk=True); bx('slab',f'{g}.floor.sill',(-69.98,X1-w-.02),(lo,fl),(Z0-w+.02,Z0-.02),g=f'{g}.floor.sill',mat=2,col=PAVE,dist=d,walk=True)      # the warm wall at the end of the way from the Black Streets (M12): 2.4 m wide, 2.6 high, x -59.2 to -56.8
    S.append(bx('wall',f'{g}.south2',(X0+w,X1-w),(dy+5.6,top),(Z1-w,Z1),g=g,col=ST,dist=d,on=S[:3]))
    for q,(z0,z1) in enumerate(zip(ed,ed[1:])):
        ws=[bx('wall',f'{g}.wall{e}.{q}',x,(lo,top),(max(z0,Z0 if e==0 else Z0-w),z1-.02),g=g,col=ST,dist=d) for e,x in enumerate(((X0,X0+w),(X1-w,X1)))]
        ps=[bx('column',f'{g}.p{q}.{e}',(x-1.8,x+1.8),(lo,top),(zs[q]-1.8,zs[q]+1.8),on=[bx('foundation',f'{g}.pad{q}.{e}',(x-2.4,x+2.4),(lo-1.6,lo),(zs[q]-2.4,zs[q]+2.4),g=g,dist=d)],g=g,col=ST,dist=d) for e,x in enumerate((A,B))]
        for e,(x,o) in enumerate((((X0,A),[ws[0],ps[0]]),((A,B),ps),((B,X1),[ps[1],ws[1]]))): bx('slab',f'{g}.roof{q}.{e}',x,(top,top+6.),(z0,z1-.02),on=o+(S if q==len(zs)-1 else []),g=g,col=(.28,.26,.23),dist=d,rho=load)
        for x in (A,B): lamp(x+2.4,fl+4.,zs[q],(1.,.66,.32),8,d,20.); lamp(x-2.4,fl+4.,zs[q]+3,(1.,.66,.32),8,d,20.)
    bx('slab',f'{g}.roof.far',(X1+.02,-35.6),(top,top+6.),(ed[0],Z0),on=[far],g=g,col=(.28,.26,.23),dist=d,rho=load)
    xs=[X0+w+.03,A-1.82,A+1.82,B-1.82,B+1.82,X1-w-.02]; zz=sorted([Z0+.02]+[z+e*1.82 for z in zs for e in (-1,1)]+[0.])
    for i,(a,b) in enumerate(zip(zz,zz[1:])):            # the floor, between the piers and round them
        for k in ((0,2,4) if any(a<z<b for z in zs) else (0,1,2,3,4)): bx('slab',f'{g}.floor{i}.{k}',(xs[k]+.01,xs[k+1]-.01),(lo+.02,fl),(max(a,Z0+w+.03) if k<3 and i==0 else a+.01,b-.01),g=f'{g}.floor{i}.{k}',mat=2,col=PAVE,dist=d,walk=True)
    n=17; h=(dy-fl)/n; sx=(X0+w+.02,B-1.82); [bx('foundation',f'{g}.step{q}',sx,(lo,fl+h*(q+1)),(.02+.3*q,.3*(q+1)) if q<n-1 else (.02+.3*q,Z1-w-.02),g=f'{g}.step',mat=2,col=PAVE,dist=d,walk=True) for q in range(n)]; bx('slab',f'{g}.floor.east',(B+1.84,X1-w-.02),(lo,fl),(.02,Z1-w-.02),g=f'{g}.floor.east',mat=2,col=PAVE,dist=d,walk=True)
    # the front door stays shut until M13: a landing at -240, seventeen more steps, and a threshold at -237.1, over the river's highest water. One leaf of old sluice plate across it, a piece of its own that the game can open. Below the threshold it is solid down to the river's bed
    m_,ts,z0_,z1_=17,-237.1,6.,10.8; [bx('foundation',f'{g}.rise{q}',(d0+.02,d1-.02),(dy if a_<Z1-w-.02 else dy-1.,dy+(ts-dy)*(q+1)/m_),(a_,b_),g=f'{g}.rise',mat=2,col=PAVE,dist=d,walk=True) for q in range(m_) for a_,b_ in ((z0_+(z1_-z0_)*q/m_,z0_+(z1_-z0_)*(q+1)/m_),)]; bx('foundation',f'{g}.sill',(d0+.02,d1-.02),(dy-1.,ts),(z1_,12.),g=f'{g}.rise',mat=2,col=PAVE,dist=d,walk=True)
    bx('wall',f'{g}.frontdoor',(d0+.03,d1-.03),(ts,dy+5.57),(11.45,11.85),g=f'{g}.frontdoor',mat=3,col=(.19,.11,.07),dist=d,on=f'{g}.sill',strong='steel',fix=[f'{g}.sill']); [db((d0+.1,d1-.1),(ts+.25+q*.75,ts+.43+q*.75),(11.85,11.97),3,(.13,.08,.06),dist=d) for q in range(4)]; [db((d0+.4+q*1.02,d0+.5+q*1.02),(ts,dy+5.5),(11.85,11.93),3,(.24,.13,.07),dist=d) for q in range(5)]      # from the river it looks like a rusted sluice plate, with its ribs
    ex=[-69.98,-66.82,-61.28,-57.72,-51.85,-48.75,-48.28,-44.72,-39.18,-36.02]; ez=[-58.5,-54.45,-53.57,-49.93,Z0-w-.02]      # in the nave itself, between the wooden wall and the far wall: a floor on the cave's bottom, round the last piers and the end of the walkway
    for i,(a,b) in enumerate(zip(ez,ez[1:])):
        for k,(u,v) in enumerate(zip(ex,ex[1:])):
            if (i==2 and k in (1,2,6,7) and k in (0,)) or (i==2 and k in (0,2,6,8)) or (i==0 and k==4): continue
            bx('foundation',f'{g}.quay{i}.{k}',(u+.01,v-.01),(-246.,fl),(a+.01,b-.01),g=f'{g}.quay{i}.{k}',mat=2,col=PAVE,dist=d,walk=True)
    for e,x in enumerate((d0,d1)): sg=1 if e==0 else -1; db(sorted((x+sg*.05,x+sg*.2)),(ts+.05,dy+5.45),(Z1+.1,Z1+2.5),3,(.34,.20,.09),dist=d); [db(sorted((x+sg*.2,x+sg*.26)),(dy+v,dy+v+.12),(Z1+.2,Z1+2.4),3,(.52,.33,.14),dist=d) for v in (3.1,4.,4.9)]      # two bronze leaves, standing open
    db((d0-.6,d1+.6),(dy+5.7,dy+7.3),(Z1-w-.12,Z1-w),0,(.42,.38,.31),dist=d); [db((d0+.35+q*.9,d0+.95+q*.9),(dy+6.1,dy+6.9),(Z1-w-.18,Z1-w-.1),3,(.78,.55,.20),dist=d) for q in range(5)]; lamp((d0+d1)/2,dy+4.4,Z1-2.6,(1.,.70,.36),9,d,18.); lamp((d0+d1)/2,dy+4.7,10.2,(.60,.80,.95),8,d,16.)      # five characters over it, for people coming in: the First Power Station
    for q in [q for q in P if q['id'].startswith('land.') and 'rock' in q['on'] and -190<q['c'][1]-q['size'][1]/2<-180]:      # a landing wall within 17 m of either hall goes down to the hall's floor too
        (x,_,z),(l,h,t),y=q['c'],q['size'],q['c'][1]-q['size'][1]/2; c,s=abs(math.cos(math.radians(q['yaw']))),abs(math.sin(math.radians(q['yaw']))); ex,ez=(l*c+t*s)/2,(l*s+t*c)/2
        if any(max(a-x-ex,x-ex-b,u-z-ez,z-ez-v)<17. for a,b,u,v in ((-70.,-36.,-175.,-45.),(X0,X1,Z0,Z1))): add('foundation',q['id']+'.deep',(x,(y-246.)/2,z),(l+.8,y+246.,t+.8),q['yaw'],on='rock',col=CONC,g=q['id']+'.deep',dist=6)
    keep('the supper hall of the First Station',X0,X1,lo-1.6,top+6.,Z0,Z1); ROOMS.append(dict(name='First Station, supper hall',owner='skeleton',at=((X0+X1)/2,fl,(Z0+Z1)/2),size=(X1-X0,top-fl,Z1-Z0),why='M12, M13: supper for nine thousand, and the front door behind the great fall'))
# ---- mission 6's last scene stands on the Drum's gallery at -54, bays 29 and 30 (BARE in kit.py), with the fallen Red Door across the gorge
def gallery():
    """from the gallery's end one steps over to the covered bridge, in front of its hall: the way in, and the way out where two guards can stand"""
    q=P[IX['drum E-54']]; o='drum.out5.31.30.gallery'; a=math.radians(q['yaw']); L,W=q['size'][0],q['size'][2]; f=lambda u,v:(q['c'][0]+math.cos(a)*u+math.sin(a)*v,q['c'][2]-math.sin(a)*u+math.cos(a)*v); x,z=f(-L/2+1.45,-W/2-.05-1.35)
    add('slab','drum.out5.31.30.step',(x,-54.2,z),(2.2,.4,2.7),q['yaw'],on=[o],mat=2,col=PAVE,g='drum',dist=5,walk=True,fix=[o],clear=['drum E-54*','drum.4.31*','drum.5.31*','drum.out5.31.30.b*'])
# ---- the storm doors: two steel leaves over the stair that comes up to the start square. They stand open; shut, they lie over the well, level with the square. One small leaf in the south one is wound by hand
def stormdoors():
    g='storm'; X=(13.5,19.4); y=0.
    for e,(z0,z1,f,sg) in enumerate(((84.55,84.8,'prow.stair.front9',-1),(93.2,93.45,'prow.stair.back9',1))):
        ft=[bx('beam',f'{g}.foot{e}.{q}',(u-.5,u+.5),(y,y+.45),(z0-.35,z1+.35),on=[f],col=IRON,strong='steel',rho=78.,g=f'{g}{e}',fix=[f],dist=1) for q,u in enumerate((X[0]+.9,X[1]-.9))]; [db((u-.7,u+.7),(y,y+.05),(z0-.55,z1+.55),3,(.16,.16,.17),dist=1) for u in (X[0]+.9,X[1]-.9)]      # two hinge blocks of solid steel on plates bolted right through the floor. A storm on the open leaf pushes with 98 kN, 2 m up: lying loose it would tip over. Two, not one long beam: that would bend with the floor
        lf=f'{g}.leaf{e}'; bx('wall',lf,X,(y+.45,y+3.75),(z0,z1),on=ft,col=RUST,strong='steel',rho=16.,g=f'{g}{e}',dist=1)
        for v in range(5): u=X[0]+.5+v*(X[1]-X[0]-1.)/4; db((u-.09,u+.09),(y+.5,y+3.7),(z0-.12,z1+.12),3,(.20,.08,.05),dist=1)
        for v in (.9,2.2,3.5): db(X,(y+v-.07,y+v+.07),(z0-.1,z1+.1),3,(.20,.08,.05),dist=1)
    db((17.55,18.75),(y+.95,y+3.05),(84.42,84.5),3,(.55,.45,.12),dist=1); DR.append((4,(18.15,y+2.,84.36),(.32,.32,.06),0,3,(.62,.10,.05),0,(),1,None)); lamp(18.1,y+3.4,84.0,(1.,.35,.15),4,1,9.)      # the small leaf, 1.2 by 2.1 m, with its hand wheel
    ROOMS.append(dict(name='storm doors',owner='skeleton',at=(16.4,y,89.),size=(6.,3.3,6.6),why='M9, M19, M20: one small leaf, wound by hand, in sight of the last street'))
