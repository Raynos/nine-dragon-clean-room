# ================================================================================================ 11b. places the missions ask for by name and nobody had drawn: the seven doors, the water main, Zhen's roof (that one is in upper_b.py), the records hall (upper_i.py)
def seven_doors():
    """side story 1: seven homes in a row on the east wall over the night market, one plank gallery without a rail in front of all of them. Two doorways are empty: a chair stands across the gap. One door has its bolt on the outside"""
    k='E'; w=4.2; rn=random.Random('seven'); best=None
    for y in (40.,44.,48.,52.5,56.,60.):
        for m0 in np.arange(*sorted((sE(90),sE(-125))),2.):
            ok=0; zc=B[k].at(m0,inv(k,m0,y))[1]
            if best is not None and best[0][0]==8 and best[0][1]>-abs(zc-5)-abs(y-40)*1.5: continue
            for i in range(8):                               # seven homes, and the stair beside them
                m=m0+(i-3.5)*w; f=on_wall(k,m,inv(k,m,y))
                if hit(f,-w/2,w/2,-4.2,-.6,y-3.6,y+3.6) or stairhit(f,w,8.,y-4.,y+4.,deep=.1) or shut_in(f,y,w,4.6): break
                r_=[rock_at(f,u,y) for u in (-w/2,0,w/2)]
                if max(r_)-min(r_)>1.5: break
                ok+=1
            c=(ok,-abs(zc-5)-abs(y-40)*1.5)
            if best is None or c>best[0]: best=(c,m0,y)
    (ok,_),m0,y=best; col=(.19,.13,.08); dd=17; g='u.seven'
    if ok<8: print('SEVEN DOORS: only',ok,'of 8 bays are free')
    for i in range(7):
        m=m0+(i-3.5)*w; d=inv(k,m,y); f=on_wall(k,m,d); r_=max(rock_at(f,u,y-.3) for u in (-w/2,0,w/2))
        if r_>.4: f=f.by(0,r_-.3)
        out=3.6; id=f'{g}{i}'; bx('foundation',id+'.cut',f,0,1.5,y-1.4,y-.3,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=dd,cliff=(k,m)); bx('slab',id+'.floor',f,0,(2.8-out)/2,y-.3,y,w-.05,out+2.8,on=[id+'.cut'],mat=11,col=col,g=id,dist=dd,walk=True,cliff=(k,m),strong='steel')
        for e in (-1,1):
            u=e*(w/2-.5); yb=y-3.; vr=rock_at(f,u,yb+.5); a=f(u,vr-.1); c=f(u,-out+1.1); bx('foundation',f'{id}.pad{e}',f,u,vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',col=CONC,g=id,dist=dd,cliff=(k,m+u)); p0,p1=(a[0],yb,a[1]),(c[0],y-.35,c[1]); add('raker',f'{id}.prop{e}',tuple((p+q)/2 for p,q in zip(p0,p1)),(math.dist(p0,p1),.36,.36),0,on=[f'{id}.pad{e}'],col=(.15,.10,.07),g=id,dist=dd,ends3=(p0,p1),pin=[f'{id}.pad{e}',id+'.floor'])
        bx('shell',id,f,0,(2.6-out+1.6)/2,y,y+3.1,w-.1,out+2.6-1.6,on=[id+'.floor'],mat=1,col=rn.choice(HOME),em=.7,g=id,dist=dd,strong='timber',seed=i*31)
        v=-out+1.6; o=f(0,v-.06); gone=i in(1,4); db(f,-.9,v-.06,y+.02,y+2.15,1.05,.1,9 if gone else 3,(.60,.42,.20) if gone else (rn.choice(((.30,.08,.05),(.10,.22,.26),(.12,.24,.13),(.42,.28,.08)))),em=.9 if gone else 0.,dist=dd)
        if gone: db(f,-.9,v-.4,y+.42,y+.48,.95,.4,11,WOOD,dist=dd); [db(f,-.9+a*.4,v-.4+b*.16,y,y+(.95 if b>0 else .44),.05,.05,11,WOOD,dist=dd) for a in (-1,1) for b in (-1,1)]
        if i==5: db(f,-.9,v-.14,y+1.0,y+1.08,.7,.06,3,(.62,.58,.50),dist=dd); note('gallery of the seven doors',f,y)      # Mr Fu's: the bolt is outside
        db(f,.95,v-.05,y+1.,y+2.1,1.1,.1,9,(.62,.44,.22),em=.9,dist=dd); db(f,0,v-.5,y+2.55,y+2.65,w-.3,1.2,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06))),dist=dd); lamp(*[f(.2,v-.7)[0],y+2.2,f(.2,v-.7)[1]],(1.,.66,.30),2.4,dd); db(f,0,(2.6-out+1.3)/2,y+3.1,y+3.25,w+.3,out+2.,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26))),dist=dd); i%2 and wash(f,0,y-.5,-out-.15,f.yw,dd,rn)
        MINE.append((*f(0,0),3.,y-4,y+4))
    _A.clear(); yl=stairlevels(0.,y); m=max((m_ for m_ in np.arange(m0-34.,m0+34.,1.) if abs(m_-m0)>3.5*w+3.),key=lambda t:(stairclear(k,t,yl,deep=4.5)[0],-abs(t-m0))); n=cliffstair(g+'stair',k,m,0.,y,rn,deep=4.5); print('the seven doors at',best,'stair landings',n)
def water_main():
    """M19: a tank above the east rim, the pipe down the cliff on brackets, and beside the end of the great bridge a grille on every landing of the shaft behind the rock. The valve hall below -39 is the under city's"""
    k='E'; dd=17; rn=random.Random('main'); rust=(.33,.16,.09); steel=(.30,.31,.31); best=None
    for m0 in np.arange(*sorted((sE(-52),sE(-125))),1.):
        c=sum(not hit(on_wall(k,m0,inv(k,m0,yy)),-1.7,1.7,-1.6,-.5,yy-1.2,yy+3.) and not stairhit(on_wall(k,m0,inv(k,m0,yy)),3.6,3.,yy-1.2,yy+3.) for yy in np.arange(4.,78.,7.4)); best=max(best or (0,0),(c,m0))
    c,m=best; at=lambda y,o=1.15: (lambda p:(p[0],y,p[1]))(B[k].at(m,inv(k,m,y)-o)); n=0; f0=None
    for q,yy in enumerate(np.arange(4.,78.,7.4)):        # the shaft: he climbs it inside the rock, and through every grille comes the show
        f=on_wall(k,m,inv(k,m,yy)); f=f.by(0,min(0.,max(-1.,min(rock_at(f,u,yy+1.) for u in (-1.4,1.4)))))
        if hit(f,-1.5,1.5,-1.5,-.4,yy,yy+2.8): continue
        db(f,0,-.05,yy-.35,yy+2.9,3.4,.5,5,(.30,.29,.27),dist=dd); db(f,0,-.34,yy,yy+2.4,2.5,.12,13,(1.,.62,.26),em=.55,dist=dd); [db(f,u,-.44,yy,yy+2.4,.09,.09,3,IRON,dist=dd) for u in np.arange(-1.1,1.2,.28)]; [db(f,0,-.44,yy+h,yy+h+.09,2.5,.1,3,IRON,dist=dd) for h in (.1,1.2,2.25)]; lamp(*[f(0,-1.2)[0],yy+1.4,f(0,-1.2)[1]],(1.,.62,.26),2.6,dd); n+=1; f0=f0 or (f,yy)
    _A.clear(); yl=stairlevels(0.,TOPS[k][3]); ms=max(np.arange(m-50.,m+50.,1.),key=lambda t:(stairclear(k,t,yl,deep=4.5)[0],-abs(abs(t-m)-6.))); print('water main: stair beside it, landings',cliffstair('u.watermain',k,ms,0.,TOPS[k][3],rn,deep=4.5),'of',len(yl)-1)      # on foot beside the pipe, from the street at 0 to the one at the bridge
    top=TOPS[k][4]; ys=list(np.arange(80.,top-2.,3.)); pts=[at(y) for y in ys]; p0=at(top); f=None      # the shelf at 205 lies outside the cube nearly everywhere, so the tank stands on the one at 145, where one can walk to it
    for x_,z_ in sorted(((x_,z_) for x_ in np.arange(196.,237.5,1.) for z_ in np.arange(-190.,40.,2.)),key=lambda t:math.hypot(t[0]-p0[0],t[1]-p0[2])):      # rock under all of it, corners too, and nobody there
        if any(abs(float(ground(x_+a_,z_+b_))-top)>.7 for a_ in (-5.4,-2.7,0,2.7,5.4) for b_ in (-5.4,-2.7,0,2.7,5.4)): continue
        g_=F(x_,z_,90.)
        if not hit(g_,-5.2,5.2,-5.2,5.2,top+.6,top+15) and not taken(x_,z_,5.4,top+.5,top+15): f=g_; break
    for a,b in zip(pts,pts[1:]): pipe(a,b,.8,rust,3)
    for a in pts[1::2]: h_=on_wall(k,m,inv(k,m,a[1])); db(h_,0,-.6,a[1]-.18,a[1]+.18,2.2,1.6,3,IRON,dist=dd); ball(a[0],a[1],a[2],(.93,.12,.93),(.24,.12,.08),0,3,dd)
    if f is None: print('WATER MAIN: no room for the tank by the edge'); return
    g='u.watertank'; bx('foundation',g+'.slab',f,0,0,top-1.6,top+.3,10.4,10.4,on='rock',col=CONC,g=g,dist=19); L=[]
    for a in (-1,1):
        for b in (-1,0,1): i=f'{g}.leg{(a+1)//2}{b+1}'; bx('column',i,f,a*3.4,b*3.4,top+.3,top+6.,.7,.7,on=[g+'.slab'],mat=0,col=rust,g=g,dist=19,strong='steel'); L.append(i)
    for a,b,a2,b2 in [(a,b,a,b+1) for a in (-1,1) for b in (-1,0)]+[(-1,b,1,b) for b in (-1,1)]:      # braces from the foot of one leg to the head of the next, as every real tank has
        p,q_=f(a*3.4,b*3.4),f(a2*3.4,b2*3.4); lo,hi=(p[0],top+1.,p[1]),(q_[0],top+5.4,q_[1]); ids=[f'{g}.leg{(a_+1)//2}{b_+1}' for a_,b_ in ((a,b),(a2,b2))]; add('raker',f'{g}.brace{(a+1)//2}{b+1}{(a2+1)//2}',tuple((u+v)/2 for u,v in zip(lo,hi)),(math.dist(lo,hi),.3,.3),0,on=ids,col=rust,g=g,dist=19,ends3=(lo,hi),pin=ids,strong='steel')
    for a in (-1,1): bx('beam',f'{g}.bearer{(a+1)//2}',f,a*3.4,0,top+6.,top+6.8,8.6,.8,yaw=90,on=L[(a+1)//2*3:(a+1)//2*3+3],mat=0,col=rust,g=g,dist=19,strong='steel')
    bx('slab',g+'.floor',f,0,0,top+6.8,top+7.2,8.6,8.6,on=[g+'.bearer0',g+'.bearer1'],mat=3,col=steel,g=g,dist=19,strong='steel'); bx('shell',g,f,0,0,top+7.2,top+12.2,8.,8.,on=[g+'.floor'],mat=3,col=steel,em=0.,g=g,dist=19,strong='steel',rho=9.8)      # full of water
    for q in range(20): a=2*math.pi*(q+.5)/20; p=f(4.35*math.cos(a),4.35*math.sin(a)); dress((p[0],top+9.7,p[1]),(1.42,5.2,.14),f.yw+90-math.degrees(a),3,(.34,.35,.34) if q%3 else rust,dist=19)
    for a in range(4): db(f,0,0,top+12.3+a*.5,top+12.8+a*.5,8.8-a*2.1,8.8-a*2.1,3,rust,dist=19)
    c0=f(0,-4.4); m1=min(np.arange(*sorted((sE(60),sE(-230))),1.),key=lambda t:math.dist(B[k].at(t,edge(k,t,4)),(f.x,f.z))); q0=pts[-1]
    for t in np.linspace(m,m1,max(2,int(abs(m1-m)/6.)))[1:]: q1=(lambda p:(p[0],ys[-1],p[1]))(B[k].at(t,inv(k,t,ys[-1])-1.15)); pipe(q0,q1,.8,rust,3); q0=q1      # along under the lip of the shelf to the tank
    pipe(q0,(q0[0],top+1.4,q0[2]),.8,rust,3); pipe((q0[0],top+1.4,q0[2]),(c0[0],top+1.4,c0[1]),.8,rust,3); pipe((c0[0],top+1.4,c0[1]),(c0[0],top+7.4,c0[1]),.8,rust,3); print('water tank at',f.x,f.z,'on',top)
    up=[(lambda p:(p[0],yy,p[1]))(B[k].at(m1,inv(k,m1,yy)-1.15)) for yy in np.arange(top+15.,TOPS[k][5]+.1,3.)]+[(lambda p:(p[0],TOPS[k][5]+.6,p[1]))(B[k].at(m1,edge(k,m1,5)+9.))]      # the feed: down the last cliff from the lake above the rim, which nobody sees
    for a,b in zip(up,up[1:]): pipe(a,b,.8,rust,3)
    pipe(up[0],(f.x,up[0][1],f.z),.8,rust,3); pipe((f.x,up[0][1],f.z),(f.x,top+12.2,f.z),.8,rust,3); MINE.append((f.x,f.z,7,top,top+15)); note('water tank',f,top); WALK.append((*[f(0,-5.9)[0],top,f(0,-5.9)[1]],3.,.6,f.yw,19,g+'.foot')); note('water main, lowest grille',f0[0],f0[1]) if f0 else None; print('water main: grilles',n,'clear on',c,'of 11 heights')
# ---- rooms one can stand in, cut out of a solid block. Only the drawing is cut: the tester still sees the whole block
def cave(id,cuts):
    """cuts: (u0,u1,v0,v1,y0,y1) in the block's own directions, u along its first side, v along its third, from its middle; y is the real height"""
    if id not in IX: print('CAVE: no',id); return False
    q=P[IX[id]]; cuts=q['cuts']=q.get('cuts',[])+list(cuts); (x,y,z),(L,H,D)=q['c'],q['size']; B_=[(-L/2,L/2,-D/2,D/2,y-H/2,y+H/2)]
    for c in cuts:
        out=[]
        for b in B_:
            k=[max(b[0],c[0]),min(b[1],c[1]),max(b[2],c[2]),min(b[3],c[3]),max(b[4],c[4]),min(b[5],c[5])]
            if k[1]-k[0]<.01 or k[3]-k[2]<.01 or k[5]-k[4]<.01: out.append(b); continue
            out+=[t for t in ((*b[:4],b[4],k[4]),(*b[:4],k[5],b[5]),(b[0],k[0],b[2],b[3],k[4],k[5]),(k[1],b[1],b[2],b[3],k[4],k[5]),(k[0],k[1],b[2],k[2],k[4],k[5]),(k[0],k[1],k[3],b[3],k[4],k[5])) if t[1]-t[0]>.01 and t[3]-t[2]>.01 and t[5]-t[4]>.01]
        B_=out
    f=F(x,z,q['yaw']); q['draw']=[((*f((b[0]+b[1])/2,(b[2]+b[3])/2)[:1],(b[4]+b[5])/2,f((b[0]+b[1])/2,(b[2]+b[3])/2)[1]),(b[1]-b[0],b[5]-b[4],b[3]-b[2]),0.) for b in B_]; return True
def cells():
    """M17: in the lowest tier of the first garden, through the second arch: a guard room, 13 x 3.4 m, and three cells behind it, each 3.4 x 3.6 m with a barred door of 1.2 m. All 3 m high"""
    id='u.gardenA.body0'
    if id not in IX: return
    q=P[IX[id]]; f=F(q['c'][0],q['c'][2],q['yaw']); dd=q['dist']; y=q['c'][1]-q['size'][1]/2; v0=-q['size'][2]/2; h=3.; us=(-7.4,-3.3,.8)
    ok=cave(id,[(-4.1,-2.5,v0,v0+.6,y,y+2.3),(-9.8,3.2,v0+.6,v0+4.,y,y+h)]+[c for u in us for c in ((u-.6,u+.6,v0+4.,v0+4.4,y,y+2.2),(u-1.7,u+1.7,v0+4.4,v0+8.,y,y+h))])
    if not ok: return
    WALK.append((*[f(-3.3,v0+2.3)[0],y,f(-3.3,v0+2.3)[1]],6.2,1.4,f.yw,dd,'u.cells.guard')); lamp(*[f(-3.3,v0+2.2)[0],y+2.6,f(-3.3,v0+2.2)[1]],(.75,.88,1.),3.4,dd); lamp(*[f(-3.3,v0-1.2)[0],y+2.9,f(-3.3,v0-1.2)[1]],(.75,.88,1.),2.4,dd)
    for i,u in enumerate(us):
        WALK.append((*[f(u,v0+6.2)[0],y,f(u,v0+6.2)[1]],1.4,1.5,f.yw,dd,f'u.cells.cell{i}')); lamp(*[f(u,v0+6.6)[0],y+2.7,f(u,v0+6.6)[1]],(.70,.85,1.),1.6,dd)
        db(f,u+1.25,v0+6.6,y+.35,y+.5,.8,2.,11,WOOD,dist=dd); db(f,u-1.25,v0+7.6,y,y+.45,.5,.5,0,(.6,.6,.58),dist=dd)      # a plank bed and a bucket
        o=1.2 if i==1 else .6                              # the middle door stands open
        for t in np.arange(-.55,.6,.157): (db(f,u+t,v0+4.2,y,y+2.2,.05,.05,3,(.10,.10,.11),dist=dd) if i!=1 else db(f,u-.62,v0+4.4+t+.6,y,y+2.2,.05,.05,3,(.10,.10,.11),dist=dd))
    note('cells, way in',f.by(-3.3,v0-1.),y)
def newrail(o,a,u0,u1,r,y,dd):
    P_=lambda u:(TOWER['drum'][0]+math.cos(a)*r-math.sin(a)*u,TOWER['drum'][1]+math.sin(a)*r+math.cos(a)*u); realrail(o+'.rl',P_(u0),P_(u1),y,y,o,dd,(.45,.33,.08))
def newstair(i0,dd):
    """on foot into the New Tower: a steel stair from the street at 0 up the inside of the ring, five flights, one for each slice, to the lobby at 10 m. From there the core goes on up (new_core in upper_g.py): a lift and the emergency stair behind four concrete walls. All the way up to floor 40 the stair was tried three times and fell each time (635, 586, 396 blocks, storm 1): its landings hang 3.5 m free on a joint half a metre high, and that bent to 289%. So each of these five has something under it: a wall on the Drum's deck, or a bracket 1.6 m deep in the ring's sill"""
    N=32; tx,tz=TOWER['drum'][:2]; ys=[0.,1.76,3.52,5.4,7.45,9.5]; n=5; g='u.newstair'; r=21.2; ang=lambda k:2*math.pi*((i0+k)%N+.5)/N; prev=None; hw=lambda k:.8 if k in(1,2) else .45
    for k,y in enumerate(ys):
        a=ang(k); m=(i0+k)%N; q=0 if y<9.6 else int((y-.5-9.5)/((215.-9.5)/18)); q1=0 if y<9.6 else int((y-9.5)/((215.-9.5)/18)); u1=hw(k)
        o=[f'drum.deck{m}'] if k==0 else [f'u.new.foot{m}',f'u.new.foot{(m+1)%N}'] if y<5.3 else [f'u.new.sill{m}'] if y<9.5 else [f'u.new.{q}.{m}'] if q==q1 else [f'u.new.{q}.{m}',f'u.new.{q1}.{m}']
        if y>9.4: o=[f'u.new.sill{m}']
        r1=25.4 if k==0 else 25.6 if k<4 else 24.6; o=[f'{g}.under{k}']+[f'u.new.sill{m}']*(k==3) if 0<k<4 else o+[f'{g}.under{k}']*(k>3); f=F(tx+math.cos(a)*(20.5+r1)/2,tz+math.sin(a)*(20.5+r1)/2,90-math.degrees(a)); d_=1. if (f(1.,0)[0]-f.x)*-math.sin(a)+(f(1.,0)[1]-f.z)*math.cos(a)>0 else -1.; c_=(u1-hw(k))/2
        if k:                                                # under each landing: a wall on the deck between two of the ring's feet, or a bracket in the sill
            a0,a1,b0,c0,w_=(24.05,25.6,0.,f'drum.deck{m}',1.15) if k<4 else (21.8,24.6,y-2.1,f'u.new.sill{m}',.9); u_=F(tx+math.cos(a)*(a0+a1)/2,tz+math.sin(a)*(a0+a1)/2,90-math.degrees(a)); bx('wall' if k<4 else 'beam',f'{g}.under{k}',u_,0,0,b0,y-.5,w_,a1-a0,on=[c0],fix=[c0],mat=0,col=CONC,g=f'{g}.{k}',dist=dd,strong='rc' if k<4 else 'steel',clear=[q_ for q_ in ('u.new.*','u.floor40*')])
        id=bx('slab',f'{g}.{k}',f,d_*c_,0,y-.5,y,u1+hw(k)+.1,r1-20.5,on=o,fix=o,mat=2,col=PAVE,g=f'{g}.{k}',dist=dd,walk=True,strong='steel',clear=['u.new.*','u.floor40*']); newrail(id,a,-hw(k)+.02,u1-.02,20.55,y,dd)
        if prev is not None:
            b=ang(k-1); A_=(tx+math.cos(b)*r-math.sin(b)*hw(k-1),tz+math.sin(b)*r+math.cos(b)*hw(k-1)); C_=(tx+math.cos(a)*r+math.sin(a)*hw(k),tz+math.sin(a)*r-math.cos(a)*hw(k)); n0=len(P); more=['heel','rock','nib','hang']; realflight(f'{g}.f{k-1}',A_,C_,ys[k-1],y,1.35,[prev],dd,(1,),free=ST.GAP,pin=[prev],fix=[],clear=['u.new.*','u.floor40*']+[f'{g}.{j}' for j in range(n+1) if j!=k-1]+[f'{g}.f{j}' for j in range(n) if j!=k-1]+[f'{g}.{m_}{j}' for m_ in more for j in range(n) if (m_,j)!=('heel',k-1)])      # by name: 'u.newstair.*' cut the rails off their own flight
            for o in P[n0:]:
                o['g']=f'{g}.r{k-1}'
                if o['id'].endswith('.rail'): o['clear']=list(o.get('clear') or [])+[prev,f'{g}.heel{k-1}']
            # hung by a hinge on the landing it goes up from; cast there, it bent with the wall and shook its rocker loose (586 blocks). Its head is free, 5 cm short of the next landing, and stands on a steel rocker: the tower's slices shift against each other in a storm, and a flight held at both ends was torn (194 blocks). The drawing of the seat is the stairs helper's (ring_stair in stairs.py)
            A=lambda e0,e1,y0,y1:((tx+math.cos(a)*r-math.sin(a)*(e0+e1)/2,(y0+y1)/2,tz+math.sin(a)*r+math.cos(a)*(e0+e1)/2),(e1-e0,y1-y0,1.25),90-math.degrees(a)); h_=hw(k); no=['u.new.*','drum.*']
            add('beam',f'{g}.heel{k-1}',*A(-h_-.65,-h_-ST.GAP,y-1.05,y-.62),on=[f'{g}.f{k-1}'],fix=[f'{g}.f{k-1}'],mat=0,col=PAVE,g=f'{g}.r{k-1}',dist=dd,strong='steel',clear=no+[id,f'{g}.hang{k-1}',f'{g}.nib{k-1}'])
            add('column',f'{g}.rock{k-1}',*A(-h_-.42,-h_-.27,y-1.45,y-1.05),on=[f'{g}.nib{k-1}'],pin=[f'{g}.nib{k-1}',f'{g}.heel{k-1}'],strong='steel',mat=3,col=(.14,.13,.12),g=f'{g}.k{k-1}',dist=dd,clear=no+[f'{g}.hang{k-1}'])
            add('beam',f'{g}.nib{k-1}',*A(-h_-.65,-h_+.5,y-1.85,y-1.45),on=[f'{g}.hang{k-1}'],fix=[f'{g}.hang{k-1}'],mat=0,col=PAVE,g=f'{g}.{k}',dist=dd,strong='steel',clear=no)
            add('beam',f'{g}.hang{k-1}',*A(-h_,-h_+.5,y-1.45,y-.4),on=[id],fix=[id],mat=0,col=PAVE,g=f'{g}.{k}',dist=dd,strong='steel',clear=no)
        if k%6==0: lamp(tx+math.cos(a)*21.2,y+2.4,tz+math.sin(a)*21.2,(1.,.80,.48),2.2,dd)
        prev=id
    m=(i0+5)%N; y=ys[5]; o=f'u.new.0.{m}'                    # the lobby, on the fifth landing, 10 m above the street: a door from the stair, then a hall 5.2 m wide and 3.2 m high, and at its end the door of the core
    if o in IX and IX[o]<len(P):
        b=P[IX[o]]; w=F(b['c'][0],b['c'][2],b['yaw']); D=b['size'][2]; sg=1. if math.hypot(w(0,1)[0]-tx,w(0,1)[1]-tz)>math.hypot(w.x-tx,w.z-tz) else -1.; V=lambda d:sg*(d-D/2)      # V: how deep in the slice, from the stair. The hall ends 12 m in, where the core begins
        if cave(o,[(-1.,1.,*sorted((V(0.),V(12.))),y,y+2.6),(-2.6,2.6,*sorted((V(5.),V(12.))),y,y+3.2)]):
            WALK.append((*[w(0,V(8.5))[0],y,w(0,V(8.5))[1]],2.5,3.4,w.yw,dd,'u.new.lobby')); WALK.append((*[w(0,V(2.4))[0],y,w(0,V(2.4))[1]],.9,2.4,w.yw,dd,'u.new.lobby.door'))
            for v in (3.,7.,10.5): lamp(*[w(0,V(v))[0],y+2.8,w(0,V(v))[1]],(1.,.78,.44),2.6,dd)
            db(w,1.7,V(7.),y,y+1.05,.7,3.2,11,WOOD,dist=dd); db(w,-2.3,V(10.),y,y+.45,.5,4.,11,(.40,.09,.06),dist=dd); db(w,-2.55,V(9.6),y,y+2.1,.08,1.1,3,(.16,.30,.20),dist=dd); lantern(*[w(-2.3,V(9.6))[0],y+2.5,w(-2.3,V(9.6))[1]],.2,i=1.,d=dd); note('the lobby of the New Tower',w,y); print('lobby of the New Tower: floor',round(y,2),'in',o,'| core',CORE_ON)
    print('stair in the New Tower: flights',n,'from slice',i0,'to',(i0+n)%N,'at',round(ys[-1],2))
def core_doors():
    """a corridor 1.5 m wide on every floor, from the gallery round the open middle straight to the door of the core"""
    for q in range(18 if CORE_ON else 0):
        o=f"u.new.{q}.{CORE['i']}"
        if o not in IX: continue
        b=P[IX[o]]; D=b['size'][2]; y0=b['c'][1]-b['size'][1]/2; w=F(b['c'][0],b['c'][2],b['yaw'])
        cave(o,[(-.75,.75,-D/2,D/2,y0+b['size'][1]/3*k,y0+b['size'][1]/3*k+2.5) for k in range(3) if q or k]); [lamp(w.x,y0+b['size'][1]/3*k+2.3,w.z,(1.,.78,.44),1.3,b['dist']) for k in range(3) if q or k]
        for j in (-1,1):                                    # the slices run into each other towards the middle: a strip off the corner of both neighbours, or the corridor would begin 0.7 m wide
            n=f"u.new.{q}.{(CORE['i']+j)%32}"
            if n not in IX: continue
            c=P[IX[n]]; g=F(c['c'][0],c['c'][2],c['yaw']); tx,tz=TOWER['drum'][:2]; r_=math.hypot(g.x-tx,g.z-tz); sg=1. if math.hypot(g(0,1)[0]-tx,g(0,1)[1]-tz)>r_ else -1.; e=1. if math.dist(g(1,0),(w.x,w.z))<math.dist(g(-1,0),(w.x,w.z)) else -1.
            cave(n,[(*sorted((e*3.65,e*4.6)),*sorted((sg*(23.9-r_),sg*(27.6-r_))),y0+b['size'][1]/3*k,y0+b['size'][1]/3*k+2.6) for k in range(3)])
def floor40():
    """M18: floor 40 of the New Tower behind the one lit window: a room 5 x 8.4 m, 3.4 m high, and a corridor 1.3 m wide from the gallery round the open middle"""
    core_doors()
    g='u.new'; i=21; N=32; q_=P[IX['u.new.9.21']] if 'u.new.9.21' in IX else None
    if q_ is None: return
    tx,tz=TOWER['drum'][:2]; f=F(q_['c'][0],q_['c'][2],q_['yaw']); dd=q_['dist']; R=34.5; y=q_['c'][1]-q_['size'][1]/2+7.6; h=3.4; sg=1. if math.hypot(f(0,1)[0]-tx,f(0,1)[1]-tz)>R else -1.
    V_=lambda a,b:tuple(sorted((sg*(a-R),sg*(b-R))))
    cave('u.new.9.21',[(-2.5,2.5,*V_(36.,44.5),y,y+h),(-.65,.65,*V_(23.9,36.),y,y+2.5)])
    for n_ in ('u.new.9.20','u.new.9.22'):                  # the slices run into each other towards the middle: a strip off each neighbour's corner, where the corridor begins
        n=P[IX[n_]]; w=F(n['c'][0],n['c'][2],n['yaw']); R=math.hypot(w.x-tx,w.z-tz);      # (slice 20 ends at the core)
        p=f(0,sg*(25.-R)); e=1. if math.dist(p,w(1,sg*(25.-R)))<math.dist(p,w(-1,sg*(25.-R))) else -1.; cave(n_,[(*sorted((e*3.85,e*4.6)),*V_(23.9,26.4),y,y+2.5)])
    for k in range(-1,2):                                   # the gallery at this floor, with a rail towards the open middle
        m=(i+k)%N; a=2*math.pi*(m+.5)/N; w_=2*24.*math.tan(math.pi/N); yw=90-math.degrees(a); o=f'u.new.9.{m}'; n_=bx('slab',f'u.floor40.gallery{k+1}',F(tx+23.2*math.cos(a),tz+23.2*math.sin(a),yw),0,0,y-.35,y,w_,2.4,on=[o],fix=[o],mat=2,col=PAVE,g='u.floor40',dist=dd,walk=True,strong='steel',clear=['u.new.*','u.newstair*']+[f'u.floor40.gallery{j}' for j in range(3) if j!=k+1]); newrail(n_,a,-w_/2+.05,w_/2-.05,22.1,y,dd)
    newstair(i-6,dd)
    WALK.append((*[f(0,sg*5.7)[0],y,f(0,sg*5.7)[1]],2.2,3.9,f.yw,dd,'u.floor40.room')); lamp(*[f(0,sg*6.)[0],y+2.8,f(0,sg*6.)[1]],(1.,.76,.42),4.,dd); lamp(*[f(0,-sg*4.)[0],y+2.2,f(0,-sg*4.)[1]],(1.,.76,.42),1.2,dd)
    note('floor 40, where the corridor begins',f.by(0,sg*(23.4-R)),y)
# ---- on foot from anywhere to anywhere: the short links that were missing
def _edge(q,n=.4):
    L,_,D=q['size']; f=F(q['c'][0],q['c'][2],q['yaw']); us=np.linspace(-L/2,L/2,max(2,int(L/n)+1)); vs=np.linspace(-D/2,D/2,max(2,int(D/n)+1)); return [f(u,v) for u in us for v in (-D/2,D/2)]+[f(u,v) for v in vs for u in (-L/2,L/2)]
_top=lambda q:q['c'][1]+q['size'][1]/2
def nearest(A,B_):
    """the two closest points on the rims of two lists of slabs: distance, piece, point, piece, point"""
    best=None
    for a in A:
        pa=np.array(_edge(a))
        for b in B_:
            if math.dist((a['c'][0],a['c'][2]),(b['c'][0],b['c'][2]))>40: continue
            pb=np.array(_edge(b)); d=np.hypot(pa[:,0][:,None]-pb[:,0],pa[:,1][:,None]-pb[:,1]); i,j=np.unravel_index(d.argmin(),d.shape)
            if best is None or d[i,j]<best[0]: best=(float(d[i,j]),a,tuple(pa[i]),b,tuple(pb[j]))
    return best
def ramp(id,p,q,ya,yb,w,on,dd,clear=(),pin=None):
    L=math.dist(p,q); t=max(.35,L/24); yw=math.degrees(math.atan2(-(q[1]-p[1]),q[0]-p[0])); f=F((p[0]+q[0])/2,(p[1]+q[1])/2,yw); add('flight',id,(f.x,(ya+yb)/2+.02-t/2,f.z),(math.hypot(L,yb-ya),t,w),yw,on=list(on),pin=list(pin or on),clear=list(clear),col=(.24,.15,.09),g=id,dist=dd,ends3=((p[0],ya+.02,p[1]),(q[0],yb+.02,q[1])),strong='steel',rho=round((1.2+24.5*.1)/t,2),truss=True); WALK.append((f.x,(ya+yb)/2+.02,f.z,L/2,w/2,yw,dd,id))
    db(f,0,0,(ya+yb)/2-.1,(ya+yb)/2+.02,L,w,11,(.24,.15,.09),dist=dd) if abs(ya-yb)<.02 else [db(f,L*((i+.5)/m_-.5),0,ya+(yb-ya)*(i+.5)/m_-.1,ya+(yb-ya)*(i+.5)/m_+.03,L/m_+.02,w,11,(.24,.15,.09),dist=dd) for m_ in (max(2,int(L/.4)),) for i in range(m_)]
    for e in (-1,1): u=L/2-.5; a,c=f(-u,e*(w/2-.04)),f(u,e*(w/2-.04)); realrail(f'{id}.rl{"lr"[e>0]}',a,c,ya+(yb-ya)*.5/L,yb-(yb-ya)*.5/L,id,dd,h_=1.45 if abs(yb-ya)>1.5 else 1.1)      # near its head a steep ramp lies up to 0.36 m under the floor beside it, and the rail must guard that floor too
    lantern(*[f(0,w/2)[0],(ya+yb)/2+2.2,f(0,w/2)[1]],.24,i=1.5,d=dd)
NO={}
def bestway(A,B_,w,far):
    """the shortest way from a floor of A to a floor of B_ that a person can take: it starts and ends square enough on both floors, with 0.7 m of floor before and behind, and nothing built stands in it up to 2 m. Level or up to 1 in 5 a ramp, steeper a stair of 18 cm steps, which may begin further back on the lower floor"""
    on=lambda q,x,z,m:(lambda d,a:abs(d[0]*math.cos(a)-d[1]*math.sin(a))<=q['size'][0]/2-m and abs(d[0]*math.sin(a)+d[1]*math.cos(a))<=q['size'][2]/2-m)((x-q['c'][0],z-q['c'][2]),math.radians(q['yaw'])); C=[]
    for a in A:
        for b in B_:
            if math.dist((a['c'][0],a['c'][2]),(b['c'][0],b['c'][2]))>40: continue
            ya,yb=_top(a),_top(b); H=abs(yb-ya); n=math.ceil(H/.178-1e-6)
            for p in _edge(a,.35):
                for q in _edge(b,.35):
                    d=math.dist(p,q)
                    if d>far or d<.05: continue
                    v=((q[0]-p[0])/d,(q[1]-p[1])/d); ramp_=H<=.2*max(d,1.5); s=(-v[1],v[0]); h=w/2-.15
                    ok=lambda o,x,z,g_:all(on(o,x+g_*v[0]*t+s[0]*e,z+g_*v[1]*t+s[1]*e,.02) for t in (.12,.5,.85) for e in (-h,h))
                    back_=lambda o,x,z,g_:next((i_ for i_ in (0.,.3,.6,.9,1.2) if ok(o,x+g_*v[0]*i_,z+g_*v[1]*i_,g_)),None)      # where a way leaves a floor askew it starts a little further back, or one corner of it would hang in the air
                    if ramp_:
                        ia,ib=back_(a,p[0],p[1],-1),back_(b,q[0],q[1],1)
                        if ia is None or ib is None or max((ia if ya>yb else 0.),(ib if yb>ya else 0.))*H/(d+ia+ib)>.12: continue
                        L=d+ia+ib; P0,Q0=(p[0]-v[0]*ia,p[1]-v[1]*ia),(q[0]+v[0]*ib,q[1]+v[1]*ib)
                    else:
                        if d>(n-1)*.62: continue
                        up_,lo_=(ok(a,p[0],p[1],-1),back_(b,q[0],q[1],1)) if ya>yb else (ok(b,q[0],q[1],1),back_(a,p[0],p[1],-1))
                        if not up_ or lo_ is None: continue
                        L=max(d+lo_,(n-1)*.26); P0,Q0=(p,(p[0]+v[0]*L,p[1]+v[1]*L)) if ya>yb else ((q[0]-v[0]*L,q[1]-v[1]*L),q)
                        if not ok(*((b,*Q0,1) if ya>yb else (a,*P0,-1))): continue
                    C.append((L+(0 if ramp_ else .5),a,P0,b,Q0,v,ramp_,L))
    for c in sorted(C,key=lambda c:c[0])[:1500]:
        _,a,p,b,q,v,ramp_,L=c; ya,yb=_top(a),_top(b); f=F((p[0]+q[0])/2,(p[1]+q[1])/2,math.degrees(math.atan2(-v[1],v[0]))); y=lambda u:ya+(yb-ya)*min(1.,max(0.,u/L+.5)); m=max(2,int(L/.4)); us=np.linspace(-L/2-.95,L/2+.95,m+2)
        no=next((h_ for u0,u1 in zip(us,us[1:]) if (h_:=hit(f,u0,u1,-w/2,0.,max(y(u0),y(u1))+.2,min(y(u0),y(u1))+2.15,pad=.1,keeps=False) or hit(f,u0,u1,0.,w/2,max(y(u0),y(u1))+.2,min(y(u0),y(u1))+2.15,pad=.1,keeps=False))),None)
        no=no or next(('the rock' for u in np.linspace(-L/2-.8,L/2+.8,max(4,int(L/.5))) for e in (-w/2+.1,0.,w/2-.1) if float(ground(*f(u,e)))>y(u)+.12),None)
        if not no: return a,p,b,q,v,ramp_,L,len(C)
        NO[no]=NO.get(no,0)+1
    return None if C else 0
def link(name,A,B_,w=1.8,far=17.,dd=18,loose=False):
    """a way from a slab of A to a slab of B_: a ramp flush with both floors, or a flight of steel steps, held at both ends, with rails. Loose: its foot only lies on the lower floor, 0.4 m in, for a house that sways beside a street that doesn't"""
    NO.clear(); t=bestway(A,B_,w,far)
    if not t: print('WAY',name,'no way found:','something stands in all of them: %s'%sorted(NO.items(),key=lambda t:-t[1])[:5] if t is None else 'too far, or the floors are too small'); return False
    a,p,b,q,v,ramp_,L,n_=t; ya,yb=_top(a),_top(b); id=f'u.way.{name}'; clear=[o['id'] for o in P if o.get('own') and o['id'] not in (a['id'],b['id']) and math.dist((o['c'][0],o['c'][2]),((p[0]+q[0])/2,(p[1]+q[1])/2))<L/2+max(o['size'][0],o['size'][2])/2+3. and abs(o['c'][1]-(ya+yb)/2)<o['size'][1]/2+abs(yb-ya)/2+1.5]
    if ramp_: ramp(id,(p[0]-v[0]*.15,p[1]-v[1]*.15),(q[0]+v[0]*.15,q[1]+v[1]*.15),ya,yb,w,[a['id'],b['id']],dd,clear)
    else:
        lo,up,y0,y1,g_=(p,q,ya,yb,-1.) if ya<yb else (q,p,yb,ya,1.); top_=b['id'] if ya<yb else a['id']
        if loose: lo=(lo[0]+g_*v[0]*.4,lo[1]+g_*v[1]*.4)
        realflight(id,lo,up,y0,y1,w,[a['id'],b['id']],dd,(-1,1),clear=clear,fix=[],pin=[top_] if loose else [a['id'],b['id']])
        for e_,y_ in ((up,y1),(lo,y0)): db(F(e_[0],e_[1],math.degrees(math.atan2(-v[1],v[0]))),0,0,y_-.05,y_+.004,.36,w-.06,0,(.24,.23,.22),dist=dd)      # a nosing plate over the joint at the head and at the foot: where the way meets a floor askew, one corner gapes by a few centimetres
    print('way',name,a['id'],'to',b['id'],'%.1f m long, %.1f up'%(L,yb-ya),'ramp' if ramp_ else 'steps'); return True
def rowlinks():
    """from the ends of the rows on the cliffs over to a street that lies level with them: of a wall stair, a wall of homes, or the next row round the corner"""
    n=no=0; done=set(); S=[q for q in P if q['kind']=='slab' and not q.get('ends3') and (re.match(r'rise\..*\.street$',q['id']) or re.match(r'u\.[WE]\d\w\d.*street$',q['id']))]
    for k,j,y,row in ROWEND:
        for e in {row[0],row[-1]}:
            a=P[IX[e+'.floor']]; R=math.hypot(a['size'][0],a['size'][2])/2; B_=[q for q in S if abs(_top(q)-y)<1. and math.dist((q['c'][0],q['c'][2]),(a['c'][0],a['c'][2]))<R+12.+math.hypot(q['size'][0],q['size'][2])/2]
            B_=sorted(B_,key=lambda q:math.dist((q['c'][0],q['c'][2]),(a['c'][0],a['c'][2])))[:2]
            if not B_ or any((row[0],q['id']) in done for q in B_): continue
            m=len(P)
            if link(f'row{n}',[a],B_,1.2,far=15.): done.update((row[0],q['id']) for q in B_); n+=1
            else: no+=1
    print('rows joined to a street beside them:',n,'no way found:',no)
def streetlinks():
    """the covered streets inside the terraces lie at heights of their own, 8 to 20 m over each other, with nothing between them: a flight of steps from each to the nearest row of homes on the cliff, to a street of a wall stair or to the street of the next terrace. Every row is at most 3.2 m higher or lower"""
    T=collections.defaultdict(list); n=0; no=[]
    for q in P:
        m=re.match(r'(u\.[WE]\d\w\d)\.(\d+)\.\d+\.street$',q['id'])
        if m and q['kind']=='slab' and not q.get('ends3'): T[m[1],int(m[2])].append(q)
    G=lambda i:(lambda m:(m[1],int(m[2])) if m else None)(re.match(r'(u\.[WE]\d\w\d)\.(\d+)\.\d+\.street$',i))
    F_=[q for q in P if q['kind']=='slab' and not q.get('ends3') and (re.match(r'rise\..*\.(street|st_top)$',q['id']) or re.match(r'u\.cl\w+\.floor$',q['id']) or G(q['id']))]
    done={g for q in P if q['id'].startswith(('u.way.','way.')) for o in q.get('on',()) for g in [G(o)] if g}          # one has a way already
    for g,S in sorted(T.items()):
        if g in done: continue
        y=_top(S[0]); B_=[q for q in F_ if G(q['id'])!=g and not (G(q['id']) and G(q['id'])[0]==g[0]) and abs(_top(q)-y)<6.6 and min(math.dist((q['c'][0],q['c'][2]),(t['c'][0],t['c'][2])) for t in S)<max(q['size'][0],q['size'][2])/2+16.]
        B_=sorted(B_,key=lambda q:min(math.dist((q['c'][0],q['c'][2]),(t['c'][0],t['c'][2])) for t in S)+2*abs(_top(q)-y))[:6]
        if B_ and link(f'to{n}',S,B_,1.2,far=15.): n+=1; done.add(g); done.update(h for o in P[IX[f'u.way.to{n-1}']]['on'] for h in [G(o)] if h); _A.clear()      # the street at its other end has its way with this
        else: no.append(f'{g[0]}.{g[1]}'+('' if B_ else ' nothing near'))
    print('streets of the terraces joined by steps:',n,'of',len(T),'| no way for',no)
def openings():
    """a parapet or a painted rail with a floor of the same height on both sides of it only shuts people out. A parapet stands only where the floor next to it is missing or lower: every other stretch of it goes. The boards of the ice rink and the glass rails keep theirs, with 2 m open in the middle"""
    Q=[q for q in P if q['kind'] in('slab','bridge','truss','foundation','shell') and not q.get('ends3')]; C=np.array([q['c'] for q in Q]); H=np.array([q['size'] for q in Q])/2; Y=np.radians([q['yaw'] for q in Q]); T=C[:,1]+H[:,1]; R=np.hypot(H[:,0],H[:,2]); n=0; new=[]; gone=set()
    for i,r in enumerate(DR):
        if r is None or r[0] not in (0,3) or not .2<=r[2][1]<=1.2 or min(r[2][0],r[2][2])>.45 or max(r[2][0],r[2][2])<(1.4 if r[0]==3 else 2.4) or tuple(r[5][:3]) not in (((.16,.10,.06),(.36,.09,.06)) if r[0]==3 else ((.42,.40,.36),(.86,.88,.88),(.55,.06,.05))): continue      # type 3: the thin rails before the village's verandas and on the landings
        ax=0 if r[2][0]>=r[2][2] else 2; h=r[2][ax]/2; w=r[2][2-ax]/2; g=math.radians(r[3] or 0); y0=r[1][1]-r[2][1]/2; at=lambda a,b:(r[1][0]+(a*math.cos(g)+b*math.sin(g) if ax==0 else b*math.cos(g)+a*math.sin(g)),r[1][2]+(-a*math.sin(g)+b*math.cos(g) if ax==0 else -b*math.sin(g)+a*math.cos(g)))
        k=np.flatnonzero((abs(T-y0)<.62)&(np.hypot(C[:,0]-r[1][0],C[:,2]-r[1][2])<R+h+1.)); s=np.arange(-h+.25,h-.2,.25); ok=np.zeros((2,len(s)),bool)
        for e,b in enumerate((-w-.5,w+.5)):
            for m,a in enumerate(s):
                x,z=at(a,b); dx,dz=x-C[k,0],z-C[k,2]; ok[e,m]=((abs(dx*np.cos(Y[k])-dz*np.sin(Y[k]))<H[k,0])&(abs(dx*np.sin(Y[k])+dz*np.cos(Y[k]))<H[k,2])).any() or abs(float(ground(x,z))-y0)<.62
        both=ok.all(0); cuts=[]; m=0
        while m<len(s):
            if not both[m]: m+=1; continue
            j=m
            while j+1<len(s) and both[j+1]: j+=1
            if s[j]-s[m]>=(.7 if r[0]==3 else 1.5): c=(s[j]+s[m])/2; cuts.append((max(-h,s[m]-.26),min(h,s[j]+.26)) if tuple(r[5][:3])==(.42,.40,.36) or r[0]==3 else (c-1.,c+1.))
            m=j+1
        if not cuts: continue
        gone.add(i); n+=len(cuts); a0=-h
        for c0,c1 in cuts+[(h,h)]:
            if c0-a0>.2: z_=list(r[2]); z_[ax]=c0-a0; x,z=at((a0+c0)/2,0.); new.append(r[:1]+((x,r[1][1],z),tuple(z_))+tuple(r[3:]))
            a0=c1
    DR[:]=[r for i,r in enumerate(DR) if i not in gone]+new; print('parapets taken away between two floors of one height, or opened:',n)
HUTS=((-226.8,75.,69.3),)                                 # it shut 1,459 m2 of Gold Street's north end in
EXITS=(('u.clW33s.15',-.55,.5,-1.5,1.1),('u.clW33s.15',-2.7,-.6,-.1,1.1),('u.clW33s.15',-2.7,-1.8,.2,9.))      # past the corner of a shop on Gold Street, over the plate of goldstep(): a rail, a sign and a bush shut 91 floors in
def clearways():
    """nothing painted hangs or stands in a stair or on a link of mine: every small painted thing between knee and 1.95 m over the steps, and 0.8 m past both ends, is taken away. Built pieces stay, and stepcheck.py names them"""
    for x,y,z in HUTS:                                       # a painted hut that leaves less than 0.9 m between itself and the edge goes as a whole, floor, walls, roof and awning
        k=[i for i,r in enumerate(DR) if r is not None and r[0]==0 and math.hypot(r[1][0]-x,r[1][2]-z)<1.7 and y-.1<r[1][1]<y+3.2 and max(r[2])<6]; print('painted hut taken away at',(x,y,z),':',len(k),'boxes'); DR[:]=[r for i,r in enumerate(DR) if i not in set(k)]
    I=[i for i,r in enumerate(DR) if r is not None and r[0] in (0,1,2,3,4)]; C=np.array([((DR[i][1][0]+DR[i][2][0])/2,(DR[i][1][1]+DR[i][2][1])/2,(DR[i][1][2]+DR[i][2][2])/2) if DR[i][0]==2 else DR[i][1] for i in I],float); RR=np.array([math.dist(DR[i][1],DR[i][2])/2+DR[i][3] if DR[i][0]==2 else math.hypot(*DR[i][2])/(1 if DR[i][0]==4 else 2) for i in I]); out=set(); big=cut=0
    def lanes():
        for q in P:
            if q['kind']!='flight' or q.get('own')!='upper' or q['id'].endswith('.rail') or not q.get('ends3'): continue
            a,b=sorted(q['ends3'],key=lambda e:e[1]); L=math.hypot(b[0]-a[0],b[2]-a[2])
            if L<.3: continue
            u=((b[0]-a[0])/L,(b[2]-a[2])/L); h=max(.2,q['size'][2]/2-.16); S=np.array([(a[0]+u[0]*s-u[1]*e,a[1]+(b[1]-a[1])*min(1.,max(0.,s/L))+y,a[2]+u[1]*s+u[0]*e) for s in np.arange(-.8,L+.81,.15) for e in (-h,-h/2,0.,h/2,h) for y in ((.36,) if s<.02 or s>L-.02 or b[1]-a[1]<.2*L else ())+(.45,.65,.95,1.3,1.6,1.8)]); yield q,a,b,L,u,S,np.array([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2])
        for i_,u0,u1,v0,v1 in EXITS:                         # where a cliff stair comes out on a shelf between shops and tables
            if i_ not in IX: print('no exit cleared, not there:',i_); continue
            q=P[IX[i_]]; f=F(q['c'][0],q['c'][2],q['yaw']); y=_top(q); yield q,None,None,math.hypot(u1-u0,v1-v0)+1.,None,np.array([(f(u_,v)[0],y+h_,f(u_,v)[1]) for u_ in np.arange(u0,u1+.01,.2) for v in np.arange(v0,v1+.01,.2) for h_ in (.36,.65,.95,1.3,1.6,1.85)]),np.array([f((u0+u1)/2,(v0+v1)/2)[0],y+1.,f((u0+u1)/2,(v0+v1)/2)[1]])
        for q in P:                                          # the planks of the village: washing hangs beside them, not over them
            if q['id'].startswith('u.vplank') and q['kind']=='slab':
                f=F(q['c'][0],q['c'][2],q['yaw']); L,D=q['size'][0],q['size'][2]; y=_top(q); yield q,None,None,max(L,3.),None,np.array([(*f(u_,v)[:1],y+h_,f(u_,v)[1]) for u_ in np.arange(-L/2,L/2+.01,.2) for v in np.arange(-D/2+.3,-D/2+2.2,.3) for h_ in (.35,.65,.95,1.3,1.6,1.85)]),np.array([f(0,-D/2+1.2)[0],y+1.,f(0,-D/2+1.2)[1]])
        for q in P:                                          # and the path before the door of every house in the village and on the cliffs
            if q['kind']!='slab' or not re.match(r'u\.(v\d+|cl[WE]\w+)\.floor$',q['id']) or q['id'][:-6] not in IX: continue
            o=P[IX[q['id'][:-6]]]; f=F(q['c'][0],q['c'][2],q['yaw']); L,D=q['size'][0],q['size'][2]; e=1. if (o['c'][0]-f.x)*-f.tz+(o['c'][2]-f.z)*f.tx>0 else -1.; v1=e*((o['c'][0]-f.x)*-f.tz+(o['c'][2]-f.z)*f.tx)-o['size'][2]/2; y=_top(q)
            if v1+D/2>.7: yield q,None,None,max(L,3.),None,np.array([(*f(u_,e*v)[:1],y+h_,f(u_,e*v)[1]) for u_ in np.arange(-L/2,L/2+.01,.2) for v in np.linspace(-D/2+.3,v1-.28,5) for h_ in (.35,.65,.95,1.3,1.6,1.85)+((1.,1.04) if q['id'][:3]=='u.v' else ())]),np.array([f(0,e*(v1-D/2)/2)[0],y+1.,f(0,e*(v1-D/2)/2)[1]])
    steps=set()                                              # what people tread on, of every flight: nothing below may take it away, not even for the path to a door beside it
    for q in P:
        if q['kind']!='flight' or q['id'].endswith('.rail') or not q.get('ends3'): continue
        a,b=sorted(q['ends3'],key=lambda e:e[1]); L=math.hypot(b[0]-a[0],b[2]-a[2])
        if L<.3: continue
        u=((b[0]-a[0])/L,(b[2]-a[2])/L); m=np.array([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2])
        for k in np.flatnonzero(((C-m)**2).sum(1)<(L/2+2.)**2):
            r=DR[I[k]]; sm=(C[k][0]-a[0])*u[0]+(C[k][2]-a[2])*u[1]; em=-(C[k][0]-a[0])*u[1]+(C[k][2]-a[2])*u[0]; l=a[1]+(b[1]-a[1])*min(1.,max(0.,sm/L))
            if r[0]==0 and r[2][1]<.75 and -.3<sm<L+.3 and abs(em)<.3 and abs(C[k][1]+r[2][1]/2-l)<.4 and min(r[2][0],r[2][2])<1.1 and max(r[2][0],r[2][2])>.8: steps.add(I[k])
    for q,a,b,L,u,S,m in lanes():
        for k in np.flatnonzero(((C-m)**2).sum(1)<(L/2+3.+RR)**2):
            r=DR[I[k]]
            if I[k] in out or I[k] in steps or a is not None and r[0]==0 and .3<r[2][1]<.5 and min(r[2][0],r[2][2])<.4 and .8<max(r[2][0],r[2][2])<3.6: continue      # the steps themselves stay
            if a is not None and r[0]==0 and r[2][1]<.7:                  # and so do deep ones: whatever ends no more than 0.3 m over the line of the flight at its own middle is what he treads on
                sm=(C[k][0]-a[0])*u[0]+(C[k][2]-a[2])*u[1]; em=-(C[k][0]-a[0])*u[1]+(C[k][2]-a[2])*u[0]
                if -.3<sm<L+.3 and abs(em)<.5 and C[k][1]+r[2][1]/2<a[1]+(b[1]-a[1])*min(1.,max(0.,sm/L))+.3 and min(r[2][0],r[2][2])<1.1 and max(r[2][0],r[2][2])>.8: continue
            if r[0]==2: p0,p1=np.array(r[1],float),np.array(r[2],float); d=p1-p0; t=np.clip(((S-p0)@d)/max(1e-9,d@d),0,1); w_=(np.linalg.norm(S-p0-t[:,None]*d,axis=1)<r[3]+.02).any()
            elif r[0]==4: w_=((((S-C[k])/np.array(r[2],float))**2).sum(1)<1).any()
            else: g=math.radians(r[3] or 0); X=S-C[k]; al,ac=X[:,0]*math.cos(g)-X[:,2]*math.sin(g),X[:,0]*math.sin(g)+X[:,2]*math.cos(g); in_=(abs(al)<r[2][0]/2+.16)&(abs(ac)<r[2][2]/2+.16)&(X[:,1]-.2<r[2][1]/2)&(X[:,1]+.2>-r[2][1]/2); w_=in_.any()
            if w_:
                if RR[k]>7. and r[0] in (0,3) and I[k] not in out:      # a long eave or parapet: a gap is cut in it, as wide as the way and 0.5 m on both sides
                    ax_=0 if r[2][0]>=r[2][2] else 2; w1=(al if ax_==0 else ac)[in_]; h_=r[2][ax_]/2; m0,m1=w1.min()-.5,w1.max()+.5; out.add(I[k]); cut+=1
                    for a0,a1 in ((-h_,m0),(m1,h_)):
                        if a1-a0<.4: continue
                        o_=(a0+a1)/2; z_=list(r[2]); z_[ax_]=a1-a0; c_=(r[1][0]+(o_*math.cos(g) if ax_==0 else o_*math.sin(g)),r[1][1],r[1][2]+(-o_*math.sin(g) if ax_==0 else o_*math.cos(g))); DR.append(r[:1]+(c_,tuple(z_))+r[3:]); I.append(len(DR)-1); C=np.vstack([C,c_]); RR=np.append(RR,math.hypot(*z_)/2)
                    continue
                if RR[k]>7. and not (r[0]==2 and r[3]<.12): big+=1; print('   BIG PAINTED THING in the way of',q['id'],[round(float(v),1) for v in C[k]],'size',r[2],'r' if r[0]==2 else '',r[3]); continue
                out.add(I[k])
    DR[:]=[r for i,r in enumerate(DR) if i not in out]; print('painted things taken out of stairs, links and paths:',len(out),'gaps cut in long ones:',cut,'too big to take out:',big)
def ways():
    sl=lambda pre,y0,y1:[q for q in P if q['kind']=='slab' and not q.get('ends3') and any(q['id'].startswith(p) for p in pre) and y0<=_top(q)<=y1]
    V=globals().get('VROWS')
    if V:                                                    # the village's own stair: every second landing is a row
        k,s0,rows,first=V; ys=[y for a,b in zip(rows,rows[1:]) for y in ((a+b)/2,b)]; ys+=[(ys[-1]+150.07)/2,150.07]; m=s0-VST; run=stairclear(k,m,[rows[0]]+ys)[1]; e_=run/2+.75; n=cliffstair('u.vstair',k,m,rows[0],ys[-1],random.Random('vstair'),ys=ys,foot='u.vfoot'); vplanks(k,rows[0],s0-VST-6.1,m+e_-1.5); vplanks(k,rows[0],m+e_,first.get(rows[0],s0)); r=0
        for q in range(1,n,2):
            y=ys[q]
            if y in first and first[y]-(m+e_)<34.: vplanks(k,y,m+e_,first[y]); r+=1
        print('village stair: landings',n,'of',len(ys),'rows joined to it',r)
def goldhead():
    """the six metres between the head of the wall stair at the Carp and Gold Street: the whole west side above 73 m hangs on them. The street itself goes on, 4 m wide, held by a block sunk in the rock, and ends 3 cm short of the stair's own floor under a loose steel plate"""
    if 'rise.Wbowl3.1.st_topfloor' not in IX or 'rise.Wbowl3.1.3.st_heel2' not in IX: print('WAY goldhead: the head of the stair is not there'); return
    t=P[IX['rise.Wbowl3.1.st_topfloor']]; h=P[IX['rise.Wbowl3.1.3.st_heel2']]; c=lambda q:(q['c'][0],q['c'][2]); n=math.hypot(c(h)[0]-c(t)[0],c(h)[1]-c(t)[1]); f=F(*c(t),t['yaw']); e=max(((k,s_) for k in (0,1) for s_ in (-1,1)),key=lambda k:(lambda p:-math.dist(p,c(h)))(f(*((k[1]*t['size'][0]/2,0) if k[0]==0 else (0,k[1]*t['size'][2]/2)))))
    p=f(*((e[1]*t['size'][0]/2,0) if e[0]==0 else (0,e[1]*t['size'][2]/2))); d=((p[0]-f.x)/math.dist(p,(f.x,f.z)),(p[1]-f.z)/math.dist(p,(f.x,f.z))); a=math.degrees(math.atan2(d[0],d[1])); w=t['size'][2 if e[0]==0 else 0]; g=F(*p,a); hv=c(h); side=1. if (g(1.,0)[0]-p[0])*(hv[0]-p[0])+(g(1.,0)[1]-p[1])*(hv[1]-p[1])<0 else -1.; Y=_top(t); id='u.way.goldhead'; u=side*(2.-w/2+.45)
    r=next((v for v in np.arange(.5,14.,.25) if min(float(ground(*g(u+k,v))) for k in (-1.9,0,1.9))>=Y-.15),None)
    if r is None: print('WAY goldhead: no street there'); return
    bx('foundation',id+'.block',g,u,r+1.,Y-3.,Y-.6,4.4,5.,on='rock',col=CONC,g=id,dist=18,clear=['rise.*']); bx('slab',id,g,u,(.03+r+3.5)/2,Y-.6,Y,4.,r+3.47,on=[id+'.block'],fix=[id+'.block'],mat=2,col=PAVE,g=id,dist=18,walk=True,strong='steel',clear=['rise.*','u.carphall*']); db(g,side*.45,.02,Y+.002,Y+.02,w-.3,.5,3,(.30,.30,.29),dist=18)
    x=u+side*1.95; realrail(id+'.rl',g(x,.1),g(x,r),Y,Y,id,18); WALK.append((*g(u,r/2)[:1],Y,g(u,r/2)[1],1.9,r/2+1,g.yw,18,id)); print('way goldhead',[round(v,1) for v in p],'to the rock %.1f m on'%r)
def foldstair(g,f,y0,y1,n,on,dd,to,edge,name):
    """a steel stair that folds and stands by itself on a street: n flights (an even number, so that it ends over where it began), a landing at every turn, a post at each corner of the landings and a beam from post to post along both sides. f: its middle, u away from the floor it leads to; the last bit over to that floor, whose rim lies at u=edge, is a gangway that lies loose on it"""
    h=(y1-y0)/n; run=(math.ceil(h/.178-1e-6)-1)*.27; LW,W=1.5,2.8; f=f.by(edge+1.2+LW+run/2,0); under=lambda x,z:min(on,key=lambda q:max(0,abs((x-q['c'][0])*math.cos(math.radians(q['yaw']))-(z-q['c'][2])*math.sin(math.radians(q['yaw'])))-q['size'][0]/2)+max(0,abs((x-q['c'][0])*math.sin(math.radians(q['yaw']))+(z-q['c'][2])*math.cos(math.radians(q['yaw'])))-q['size'][2]/2))['id']; no=hit(f,-run/2-LW-.1,run/2+LW+.1,-W/2-.5,W/2+.5,y0+.1,y1+2.3,pad=0.,keeps=False)
    if no: print('WAY',name,'in the way stands',no)
    e_=run/2+LW/2; post={}
    for a in (-1,1):
        for b in (-1,1): p=f(a*e_,b*(W/2+.17)); s_=under(*p); post[a,b]=bx('column',f'{g}.post{a}{b}',f,a*e_,b*(W/2+.17),y0,y1+(1.1 if a<0 else -h+1.1),.3,.3,on=[s_],fix=[s_],mat=3,col=(.36,.09,.06),g=g,dist=dd,strong='steel')
    prev=under(*f(-e_,0))
    for q in range(n):
        a=1 if q%2==0 else -1; y=y0+h*(q+1); v=-.72 if q%2==0 else .72; own=[post[a,-1],post[a,1]]; i_=bx('slab',f'{g}.{q}',f,a*e_,0,y-.25,y,LW,W,on=own,fix=own,mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')
        realflight(f'{g}.f{q}',f(-a*run/2,v),f(a*run/2,v),y-h,y,1.35,[prev,i_],dd,(-1,1),clear=[post[a_,b_] for a_ in (-1,1) for b_ in (-1,1)]); x0=a*(e_+LW/2-.06); realrail(f'{i_}.rle',f(x0,-W/2+.05),f(x0,W/2-.05),y,y,i_,dd) if q<n-1 else [realrail(f'{i_}.rle{"lr"[b>0]}',f(x0,b*.86),f(x0,b*(W/2-.05)),y,y,i_,dd) for b in (-1,1)]
        for b in (-1,1):
            realrail(f'{i_}.rl{"lr"[b>0]}',f(a*(e_-LW/2+.05),b*(W/2-.06)),f(a*(e_+LW/2-.05),b*(W/2-.06)),y,y,i_,dd)
            if q<n-1: own=[post[-1,b],post[1,b]]; bx('beam',f'{g}.tie{q}{b}',f,0,b*(W/2+.17),y-.3,y-.05,2*e_-.3,.16,on=own,fix=own,mat=3,col=(.36,.09,.06),g=g,dist=dd,strong='steel',clear=[f'{g}.f*',f'{g}.?'])
        if q==n-1: u=a*(e_-LW/2)+.06; realrail(f'{i_}.rlin',f(u,-W/2+.05),f(u,-.05),y,y,i_,dd)      # beside the head of the last flight it's open down to the landing below
        lantern(*[f(a*e_,W/2)[0],y+2.3,f(a*e_,W/2)[1]],.24,i=1.4,d=dd); prev=i_
    p=f(-e_-LW/2+.15,0); q_=f(-e_-LW/2-1.2-.45,0); ramp(f'{g}.way',p,q_,y1,y1,1.6,[prev,to],dd,clear=[post[-1,-1],post[-1,1],f'{g}.*.rl*'],pin=[prev]); print('way',name+': flights',n,'from',round(y0,2),'to',round(y1,2))
def cloudstair():
    """on foot from the Kite Roofs' street up to the bridge in the clouds, 17 m, north of the bridge"""
    if 'u.cloudbridge' not in IX: return
    br=P[IX['u.cloudbridge']]; on=[q for q in P if q['id'].startswith('u.kite row') and abs(q['c'][0]-170.3)<8 and -141.<q['c'][2]<-124.]; f=F(171.4,br['c'][2]-br['size'][2]/2,90.); foldstair('u.cloudstair',f,_top(on[0]),_top(br),6,on,19,'u.cloudbridge',0.,'cloud'); note('stair to the bridge in the clouds',f,_top(on[0]))
def streetstairs():
    """two streets of the upper walls hang 6 and 8 m over the city's ground with no way up: a folding stair in front of each"""
    ins=lambda q,p:(lambda dx,dz,a:abs(dx*math.cos(a)-dz*math.sin(a))<q['size'][0]/2+.1 and abs(dx*math.sin(a)+dz*math.cos(a))<q['size'][2]/2-.1)(p[0]-q['c'][0],p[1]-q['c'][2],math.radians(q['yaw']))
    for row,n in (('u.E3c4.0.',4),('u.E3a2.0.',2)):
        S_=[q for q in P if q['id'].startswith(row) and q['id'].endswith('.street')]; best=None; no=collections.Counter()
        for q in S_:
            sh=IX.get(q['id'][:-6]+'shops')
            if sh is None: continue
            y=_top(q); yw=q['yaw']; f0=F(q['c'][0],q['c'][2],yw); out=1 if (P[sh]['c'][0]-f0.x)*-f0.tz+(P[sh]['c'][2]-f0.z)*f0.tx>0 else -1; h=y/n; run=(math.ceil(h/.178-1e-6)-1)*.27; L=run+3.
            for u in np.arange(-q['size'][0]/2,q['size'][0]/2+.1,.4):
                f=F(*f0(u,-out*q['size'][2]/2),yw+(90 if out>0 else -90)); m=f.by(1.2+L/2,0); pts=[m(a,b) for a in (-L/2,0,L/2) for b in (-1.7,0,1.7)]; g_=[float(ground(*p)) for p in pts]
                bad='ground %.1f'%(max(g_)-min(g_)) if max(g_)-min(g_)>.5 else 'end of the street' if not all(any(ins(t_,f(-.5,e*.85)) for t_ in S_) for e in (-1,1)) else hit(f,-1.9,-.2,-.9,.9,y+.1,y+2.2,pad=0.,keeps=False) or hit(m,-L/2-.1,L/2+.1,-1.9,1.9,max(g_)+.3,y+2.3,pad=0.,keeps=False)
                if bad: no[bad]+=1; continue
                Z_=[t for t in P if t['id'].startswith('zero.') and abs(_top(t)-max(g_))<.4 and math.hypot(t['c'][0]-m.x,t['c'][2]-m.z)<L/2+9]; in_=[any(ins(t,m(a*(L/2+.2),b*1.85)) for t in Z_) for a in (-1,-.5,0,.5,1) for b in (-1,0,1)]; half=any(in_) and not all(in_)      # wholly on the street's slab, or wholly beside it: its own pad may not stand in the slab
                c=abs(u)+4*(max(g_)-min(g_))+20*half; best=min(best or (9e9,),(c,q['id'],f,m,L,max(g_),y),key=lambda t:t[0])
        if best and best[0]>19: print('street stair',row,'half on a slab, cost',round(best[0],1))
        if best is None: print('WAY street',row,'no room for a stair',no.most_common(6)); continue
        _,id,f,m,L,g_,y=best; nm='u.streetstair.'+row[2:6]; on=[q for q in P if q['id'].startswith('zero.') and abs(_top(q)-g_)<.4 and math.hypot(q['c'][0]-m.x,q['c'][2]-m.z)<L/2+7]
        if not all(any(ins(q,m(a*(L/2-.75),b*1.57)) for q in on) for a in (-1,1) for b in (-1,1)): b_=bx('foundation',nm+'.pad',m,0,0,g_-2.2,g_+.1,L+.4,3.7,on=['rock'],mat=0,col=(.42,.40,.37),g=nm,dist=19,walk=True); on=[P[IX[b_]]]
        foldstair(nm,f,_top(on[0]),y,n,on,19,id,0.,'street '+row[2:6]); _A.clear()
def ledgepath():
    """91 homes at the end of a ledge that is 1.2 m wide at one house's corner: a concrete path before that house, 2.5 m wide, let into the ledge and bolted to it"""
    i=IX.get('u.W4h1l1')
    if i is None: return
    q=P[i]; f=F(q['c'][0],q['c'][2],q['yaw']); D=q['size'][2]; y=75.; us=[u for u in np.arange(-9.,9.1,.5) if float(ground(*f(u,-D/2-.5)))>y-.6 and float(ground(*f(u,-D/2-2.6)))<y-.6]
    if not us: print('WAY ledge path: the ledge is wide enough'); return
    a,b=min(us)-.8,max(us)+.8; n=max(1,round((b-a)/4.)); L=(b-a)/n
    for j in range(n):
        g=f.by(a+L*(j+.5),-D/2-1.45); bx('slab',f'u.ledgepath{j}',g,0,0,y-.45,y+.02,L-.02,2.5,on='rock',mat=2,col=PAVE,g=f'u.ledgepath{j}',dist=18,walk=True,cliff=('W',sW(g(0,0)[1])),strong='steel',clear=['u.W4h1l1*'])
        realrail(f'u.ledgepath{j}.rl',g(-L/2+.05,-1.18),g(L/2-.05,-1.18),y,y,f'u.ledgepath{j}',18)
    print('way ledge path before u.W4h1l1:',round(b-a,1),'m')
def goldstep():
    """91 floors stand behind the last landing of the stair u.clW33s: it ends in a shop's wall on Gold Street. A plate before the shop's corner, on a block set on the slope, leads round it into the gap for the view, and so on to the street. The shop stays"""
    i,j=IX.get('u.clW33s.15'),IX.get('u.goldlip15')
    if i is None or j is None: return
    q,s=P[i],P[j]; y=75.; front=s['c'][0]+s['size'][2]/2; side=s['c'][2]-s['size'][0]/2; z1=q['c'][2]-q['size'][0]/2+.03; z0=z1-2.1; x1=front+1.55; x0=front-1.2
    if not(z0+1.1<side<z1 and x1>front+1.2): print('WAY gold step: the shop or the landing stands elsewhere now'); return
    id='u.goldstep'; f=F((x0+x1)/2,(z0+z1)/2,q['yaw']); g=F(front-.2,(z0+z1)/2,q['yaw'])
    bx('foundation',id+'.pad',g,0,0,71.3,y-.45,1.9,1.4,on='rock',col=CONC,g=id,dist=18)
    bx('slab',id,f,0,0,y-.45,y,2.1,x1-x0,on=[id+'.pad'],mat=2,col=PAVE,g=id,dist=18,walk=True,strong='steel',clear=['u.clW33s*','u.goldlip15*'])
    realrail(id+'.rl0',(x1-.08,z0+.06),(x1-.08,z1-.1),y,y,id,18); realrail(id+'.rl1',(x1-.08,z0+.06),(front+.1,z0+.06),y,y,id,18)
    print('way gold step: past the corner of u.goldlip15, free before its wall',round(x1-front,2),'m')
def studio_in():
    """M13, M19: Shing's studio over Goodnight Bridge: a steel stair from the bridge's street up to the west porch, the door, and behind it the great empty hall, 62 x 16 m and 11 m high"""
    if 'u.studio.stage' not in IX: return
    q=P[IX['u.studio.stage']]; L,H,D=q['size']; y=q['c'][1]-H/2; fl=P[IX['u.studio.floor0']]; x0=fl['c'][0]-fl['size'][0]/2; zc=fl['c'][2]; on=[p for p in P if p['id'].startswith('arch.deck') and x0-14<p['c'][0]+p['size'][0]/2 and p['c'][0]-p['size'][0]/2<x0]
    cave('u.studio.stage',[(-L/2+.4,L/2-.4,-D/2+.4,D/2-.4,y,y+H-.6),(-L/2,-L/2+.5,-1.15,1.15,y,y+2.5)]); WALK.append((q['c'][0],y,zc,L/2-.6,D/2-.6,0.,17,'u.studio.hall'))
    f=F(x0,zc-1.8,180.); foldstair('u.studiostair',f,_top(on[0]),_top(fl),4,on,17,'u.studio.floor0',0.,'studio')
    g=F(q['c'][0],zc,0.); db(g,L/2-3.,0,y,y+.9,5.,11.,11,WOOD,dist=17); db(g,L/2-.7,0,y+2.2,y+8.2,.3,10.5,4,(1.,.42,.10),dist=17,seed=13)      # the stage at the far end, and its screen
    for u in (-24,-12,0,12,24): [lamp(g(u,v)[0],y+7.5,g(u,v)[1],(1.,.72,.40),4.,17,16.) for v in (-5,5)]
    for u in (3.,8.): [db(g,u+i*.8,v,y,y+.45,.5,3.4,11,(.40,.09,.06),dist=17) for v in (-3.4,3.4) for i in range(5)]      # benches, with an aisle down the middle
    note('the studio, its door',f.by(0,0),_top(fl))
def carpplates():
    """between two of the Carp's decks, which stand a few degrees apart, an open wedge is left beside the pier: a loose steel plate over it on every floor, so that one gets past the pier"""
    n=0
    for i in range(4):
        for r in range(1,5):
            a,b=(P[IX[x]] if x in IX else None for x in (f'u.carp.{i}.{r}.street',f'u.carp.{i+1}.{r}.street'))
            if not a or not b or abs(_top(a)-_top(b))>.03: continue
            fa,fb=(F(q['c'][0],q['c'][2],q['yaw']) for q in (a,b)); y=_top(a); m=fa(a['size'][0]/2,0),fb(-b['size'][0]/2,0); bk=(math.sin(math.radians(a['yaw'])),math.cos(math.radians(a['yaw']))); s_=1 if (P[IX[f'u.carp.{i}.{r}.floor']]['c'][0]-fa.x)*-fa.tz+(P[IX[f'u.carp.{i}.{r}.floor']]['c'][2]-fa.z)*fa.tx>0 else -1
            for v in np.arange(1.2,6.1,.4):                  # from the pier back: the first place where it is free on both sides
                p,q=fa(a['size'][0]/2,s_*v),fb(-b['size'][0]/2,s_*v); f=F((p[0]+q[0])/2,(p[1]+q[1])/2,math.degrees(math.atan2(-(q[1]-p[1]),q[0]-p[0])) if math.dist(p,q)>.3 else (a['yaw']+b['yaw'])/2); L=math.dist(p,q)+1.2
                if hit(f,-L/2-.5,L/2+.5,-.65,.65,y+.2,y+2.1) or not all(any(inside_(o,*f(e*(L/2-.2),0.)) for o in P if o['kind']=='slab' and o['id'].startswith('u.carp.') and abs(_top(o)-y)<.03) for e in (-1,1)): continue
                on=[next(o['id'] for o in P if o['kind']=='slab' and o['id'].startswith('u.carp.') and abs(_top(o)-y)<.03 and inside_(o,*f(e*(L/2-.2),0.))) for e in (-1,1)]
                if on[0]!=on[1]: bx('slab',f'u.carpplate{i}{r}',f,0,0,y,y+.05,L,1.3,on=on,pin=on[:1],mat=3,col=(.30,.30,.29),g=f'u.carpplate{i}{r}',dist=18,walk=True,strong='steel'); n+=1
                break
    print('way carp: plates between its decks',n)
def inside_(q,x,z):
    g=math.radians(q['yaw']); dx,dz=x-q['c'][0],z-q['c'][2]; return abs(dx*math.cos(g)-dz*math.sin(g))<q['size'][0]/2 and abs(dx*math.sin(g)+dz*math.cos(g))<q['size'][2]/2
def ways_late():
    cloudstair(); _A.clear(); studio_in(); _A.clear(); streetstairs(); _A.clear(); ledgepath(); _A.clear(); goldstep(); _A.clear()
    """the same, on to the landings of the wall stairs: those are only built in the skeleton's last step"""
    sl=lambda pre,y0,y1:[q for q in P if q['kind']=='slab' and not q.get('ends3') and any(q['id'].startswith(p) for p in pre) and y0<=_top(q)<=y1]
    goldhead()
    print('way gold: a passage through',GOLDPASS) if GOLDPASS else print('WAY gold: no passage')
    for i,(y0,y1) in enumerate(((17.5,20.5),(35.5,38.5))): link(f'carp{i}',sl(('u.carp.0.',),y0,y1),sl(('rise.Wbowl3',),y0,y1),1.4)
    carpplates()
    link('carp3',sl(('u.carp.0.3.',),55.5,57.),sl(('rise.Wbowl3',),55.5,57.),1.4)
    link('carp2',sl(('u.carp.0.4.','u.carp.1.4.','u.carp.2.4.'),64.5,67.5),sl(('rise.Wbowl3.',),62.,69.),1.4) or link('carp2',sl(('u.carp.',),64.5,67.5),sl(('rise.Wbowl3.','u.'),60.,71.),1.2,far=20.)
    link('seven',sl(('u.sevenstair.',),52.,53.),sl(('u.seven0.floor','u.seven6.floor'),52.,53.),1.4,dd=17)      # from the head of its stair on to the gallery
    link('w5',sl(('u.W5j0.1.0.street',),167.5,169.5),sl(('u.laststair.f1.0',),168.,170.),1.4)
    link('engine',sl(('u.engine row12','u.engine row13'),199.,201.),sl(('u.laststair.f4.land',),202.,204.),1.4,loose=True)      # from the highest street up to the last house's fourth storey, and by its own stair to the roof
    link('ledge',sl(('u.ledgeN',),55.,57.5),sl(('rise.Wbowl3.',),52.,61.),1.2,dd=18)
    if 'u.carp.4.top' not in IX or 'u.goldS15' not in IX: return      # only some parts are being built
    q=P[IX['u.carp.4.top']]; r=P[IX['u.goldS15']]; pt=lambda q,u,v:F(q['c'][0],q['c'][2],q['yaw'])(u*q['size'][0]/2,v*q['size'][2]/2); A_=pt(q,1.,-1.+2*2.2/q['size'][2]); C_=pt(r,-.72,-1.); v=((C_[0]-A_[0])/math.dist(A_,C_),(C_[1]-A_[1])/math.dist(A_,C_)); ramp('u.way.carptop',(A_[0]-v[0]*.7,A_[1]-v[1]*.7),(C_[0]+v[0]*.5,C_[1]+v[1]*.5),75.,75.08,1.6,['u.carp.4.top','u.goldS15'],18,[f'u.carp.{i}*' for i in range(4)]+['u.carp.4.4.*','u.goldS14','u.carphall*'],pin=['u.carp.4.top']); print('way carptop',round(math.dist(A_,C_),1),'m')      # from the Carp's terrace round the corner of its hall to Gold Street
    link('beach',sl(('u.beach.ledge',),111.5,113.5),sl(('rise.Wgorge4.',),109.,117.),1.4)
if part('places'):
    _fin_l=K.finish
    def _after_l(): _fin_l(); begin('upper'); _A.clear(); ways_late(); _A.clear(); rowlinks(); _A.clear(); streetlinks(); _A.clear(); openings(); clearways(); begin('skeleton')
    K.finish=_after_l
