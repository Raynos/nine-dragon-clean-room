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
        bx('shell',id,f,0,(2.6-out+1.3)/2,y,y+3.1,w-.1,out+2.6-1.3,on=[id+'.floor'],mat=1,col=rn.choice(HOME),em=.7,g=id,dist=dd,strong='timber',seed=i*31)
        v=-out+1.3; o=f(0,v-.06); gone=i in(1,4); db(f,-.9,v-.06,y+.02,y+2.15,1.05,.1,9 if gone else 3,(.60,.42,.20) if gone else (rn.choice(((.30,.08,.05),(.10,.22,.26),(.12,.24,.13),(.42,.28,.08)))),em=.9 if gone else 0.,dist=dd)
        if gone: db(f,-.9,v-.4,y+.42,y+.48,.95,.4,11,WOOD,dist=dd); [db(f,-.9+a*.4,v-.4+b*.16,y,y+(.95 if b>0 else .44),.05,.05,11,WOOD,dist=dd) for a in (-1,1) for b in (-1,1)]
        if i==5: db(f,-.9,v-.14,y+1.0,y+1.08,.7,.06,3,(.62,.58,.50),dist=dd); note('gallery of the seven doors',f,y)      # Mr Fu's: the bolt is outside
        db(f,.95,v-.05,y+1.,y+2.1,1.1,.1,9,(.62,.44,.22),em=.9,dist=dd); db(f,0,v-.5,y+2.55,y+2.65,w-.3,1.2,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06))),dist=dd); lamp(*[f(.2,v-.7)[0],y+2.2,f(.2,v-.7)[1]],(1.,.66,.30),2.4,dd); db(f,0,(2.6-out+1.3)/2,y+3.1,y+3.25,w+.3,out+2.,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26))),dist=dd); i%2 and wash(f,0,y-.5,-out-.15,f.yw,dd,rn)
        MINE.append((*f(0,0),3.,y-4,y+4))
    _A.clear(); m=m0+3.5*w; n=cliffstair(g+'stair',k,m,y-32.,y,rn,run=3.4,rise=3.2); print('the seven doors at',best,'stair landings',n)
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
    q=P[IX[id]]; (x,y,z),(L,H,D)=q['c'],q['size']; B_=[(-L/2,L/2,-D/2,D/2,y-H/2,y+H/2)]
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
def floor40():
    """M18: floor 40 of the New Tower behind the one lit window: a room 5 x 8.4 m, 3.4 m high, and a corridor 1.3 m wide from the gallery round the open middle"""
    g='u.new'; i=21; N=32; q_=P[IX['u.new.9.21']] if 'u.new.9.21' in IX else None
    if q_ is None: return
    tx,tz=TOWER['drum'][:2]; f=F(q_['c'][0],q_['c'][2],q_['yaw']); dd=q_['dist']; R=34.5; y=q_['c'][1]-q_['size'][1]/2+7.6; h=3.4; sg=1. if math.hypot(f(0,1)[0]-tx,f(0,1)[1]-tz)>R else -1.
    V_=lambda a,b:tuple(sorted((sg*(a-R),sg*(b-R))))
    cave('u.new.9.21',[(-2.5,2.5,*V_(36.,44.5),y,y+h),(-.65,.65,*V_(23.9,36.),y,y+2.5)])
    for n_ in ('u.new.9.20','u.new.9.22'):                  # the slices run into each other towards the middle: a strip off each neighbour's corner, where the corridor begins
        n=P[IX[n_]]; w=F(n['c'][0],n['c'][2],n['yaw']); p=f(0,sg*(25.-R)); e=1. if math.dist(p,w(1,sg*(25.-R)))<math.dist(p,w(-1,sg*(25.-R))) else -1.; cave(n_,[(*sorted((e*3.85,e*4.6)),*V_(23.9,26.4),y,y+2.5)])
    for k in range(-1,2):                                   # the gallery at this floor, with a rail towards the open middle
        a=2*math.pi*(i+k+.5)/N; c=(tx+23.*math.cos(a),y-.175,tz+23.*math.sin(a)); yw=90-math.degrees(a); w_=2*24.*math.tan(math.pi/N); dress(c,(w_,.35,2.),yw,2,PAVE,dist=dd); WALK.append((c[0],y,c[2],w_/2,.9,yw,dd,f'u.floor40.gallery{k+1}')); r=F(tx+22.1*math.cos(a),tz+22.1*math.sin(a),yw); rail(r,-w_/2,w_/2,0,y,dd,(.45,.33,.08))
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
def link(name,A,B_,w=1.8,far=17.,dd=18):
    """a way from a slab of A to a slab of B_: level, a light steel bridge, bolted at the near end, free to slide at the far one. With a step up or down, a steel stair of 18 cm steps between the two"""
    t=nearest(A,B_)
    if t is None or t[0]>far: print('WAY',name,'too far or nothing there',t and round(t[0],1)); return
    d,a,p,b,q=t; ya,yb=_top(a),_top(b); dy=yb-ya
    ca,cb=(a['c'][0],a['c'][2]),(b['c'][0],b['c'][2]); v=(q[0]-p[0],q[1]-p[1]) if d>.3 else (cb[0]-ca[0],cb[1]-ca[1]); l=math.hypot(*v); v=(v[0]/l,v[1]/l); yw=math.degrees(math.atan2(-v[1],v[0])); id=f'u.way.{name}'
    if abs(dy)<=.3:
        p0,p1=(p[0]-v[0]*.7,p[1]-v[1]*.7),(q[0]+v[0]*.7,q[1]+v[1]*.7); L=math.dist(p0,p1); dep=max(.5,L/14); y=max(ya,yb)+dep*0+.03; c=((p0[0]+p1[0])/2,(p0[1]+p1[1])/2); f=F(*c,yw)
        add('truss',id,(c[0],y+dep/2,c[1]),(L,dep,w),yw,on=[a['id'],b['id']],fix=[a['id']],mat=22,g=id,dist=dd,walk=True); P[-1]['truss']=True; top=y+dep; db(f,0,0,top-.12,top+.02,L,w,11,(.24,.15,.09),dist=dd)
        for e,yy in ((-1,ya),(1,yb)):                      # up on to it: it lies on the street, so a few steps at each end
            n=max(1,math.ceil((top-yy)/.19)); [db(f,e*(L/2+.28*(n-1-i)+.14),0,yy,yy+(top-yy)*(i+1)/(n+0),.3,w,2,PAVE,dist=dd) for i in range(n)]
        for e in (-1,1): rail(f,-L/2,L/2,e*w/2,top,dd,(.36,.09,.06))
        lantern(*[f(0,w/2)[0],top+2.2,f(0,w/2)[1]],.24,i=1.5,d=dd)
    elif abs(dy)<=1. and d>1.5:                            # nearly level and wide: a steel ramp, held at both ends
        ea,eb=(p[0]-v[0]*.15,ya-.12,p[1]-v[1]*.15),(q[0]+v[0]*.15,yb-.12,q[1]+v[1]*.15); L=math.dist(ea,eb); c=((ea[0]+eb[0])/2,(ea[2]+eb[2])/2); f=F(*c,yw)
        add('flight',id,tuple((s+t_)/2 for s,t_ in zip(ea,eb)),(L,.5,w),yw,on=[a['id'],b['id']],col=(.24,.15,.09),g=id,dist=dd,ends3=(ea,eb),strong='steel',rho=9.,pin=[a['id']]); WALK.append((c[0],(ya+yb)/2,c[1],L/2,w/2,yw,dd,id))
        for e in (-1,1): u0_,u1_=f(-L/2,e*w/2),f(L/2,e*w/2); pipe((u0_[0],ya+1.,u0_[1]),(u1_[0],yb+1.,u1_[1]),.05,(.36,.09,.06))
    else:
        lo,hi,s_=(p,q,1) if dy>0 else (q,p,-1); H=abs(dy); y0=min(ya,yb); run=H/.18*.28; e1=hi; e0=(hi[0]-v[0]*s_*run,hi[1]-v[1]*s_*run); c=((e0[0]+e1[0])/2,(e0[1]+e1[1])/2); f=F(*c,yw+(0 if s_>0 else 180)); n=max(2,round(H/.18)); gap_=d-run
        for i in range(n): db(f,-run/2+run*(i+.5)/n,0,y0+H*(i+1)/n-(.2 if H>1.6 else H*(i+1)/n),y0+H*(i+1)/n,run/n+.02,w,2,PAVE,dist=dd)
        for e in (-1,1): u=F(*c,f.yw); a_,b2=u(-run/2,e*w/2),u(run/2,e*w/2); pipe((a_[0],y0-.1,a_[1]),(b2[0],y0+H-.1,b2[1]),.12,(.36,.09,.06)); pipe((a_[0],y0+1.,a_[1]),(b2[0],y0+H+1.,b2[1]),.05,(.36,.09,.06))
        if d>.3 and H>1.6: ea,eb=(e0[0],y0-.12,e0[1]),(e1[0]+v[0]*s_*.15,y0+H-.12,e1[1]+v[1]*s_*.15); add('flight',id,tuple((s+t_)/2 for s,t_ in zip(ea,eb)),(run,.4,w),f.yw,on=[a['id'],b['id']],col=STONE,g=id,dist=dd,ends3=(ea,eb),strong='steel',rho=9.,pin=[(a if s_<0 else b)['id']])
        if gap_>.1: m_=(lo[0]+v[0]*s_*gap_/2,lo[1]+v[1]*s_*gap_/2); g_=F(*m_,yw); ok=abs(float(ground(*m_))-y0)<.6; (db(g_,0,0,y0-.25,y0+.01,gap_+1.2,w,2,PAVE,dist=dd) if ok else bx('slab',id+'.deck',g_,0,0,y0,y0+.18,gap_+1.4,w,on=[(a if s_>0 else b)['id']],fix=[(a if s_>0 else b)['id']],strong='steel',mat=2,col=PAVE,g=id+'.deck',dist=dd,walk=True))
    print('way',name,a['id'],'to',b['id'],'%.1f m along, %.1f up'%(d,dy))
def ways():
    sl=lambda pre,y0,y1:[q for q in P if q['kind']=='slab' and not q.get('ends3') and any(q['id'].startswith(p) for p in pre) and y0<=_top(q)<=y1]
    for i,(y0,y1) in enumerate(((17.5,20.5),(35.5,38.5))): link(f'carp{i}',sl(('u.carp.0.',),y0,y1),sl(('rise.Wbowl3',),y0,y1),2.2)
    V=globals().get('VROWS')
    if V:                                                    # the village's own stair: every second landing is a row
        k,s0,rows,first=V; ys=[y for a,b in zip(rows,rows[1:]) for y in ((a+b)/2,b)]; ys+=[(ys[-1]+150.07)/2,150.07]; m=s0-6.; n=cliffstair('u.vstair',k,m,rows[0],ys[-1],random.Random('vstair'),run=4.2,ys=ys); vplanks(k,rows[0],m-3.4,first.get(rows[0],s0)); r=0
        for q in range(1,n,2):
            y=ys[q]
            if y in first and first[y]-(m+2.1+1.25)<34.: vplanks(k,y,m+2.1+1.25,first[y]); r+=1
        print('village stair: landings',n,'of',len(ys),'rows joined to it',r)
def ways_late():
    """the same, on to the landings of the wall stairs: those are only built in the skeleton's last step"""
    sl=lambda pre,y0,y1:[q for q in P if q['kind']=='slab' and not q.get('ends3') and any(q['id'].startswith(p) for p in pre) and y0<=_top(q)<=y1]
    print('way gold: a passage through',GOLDPASS) if GOLDPASS else print('WAY gold: no passage')
    link('carp2',sl(('u.carp.0.4.street',),64.5,67.5),sl(('rise.Wbowl3.0.3.st_l3',),64.5,67.5),2.2)
    link('w5',sl(('u.W5j0.1.0.street',),167.5,169.5),sl(('u.laststair.f1.0',),168.,170.),2.4)
    link('engine',sl(('u.engine row12','u.engine row13'),199.,201.),sl(('u.laststair.f4.land',),202.,204.),2.4)      # from the highest street up to the last house's fourth storey, and by its own stair to the roof
    link('beach',sl(('u.beach.ledge',),111.5,113.5),sl(('rise.Wgorge4.0.2.st_l1',),114.5,117.),1.8)
if part('places'):
    _fin_l=K.finish
    def _after_l(): _fin_l(); begin('upper'); _A.clear(); ways_late(); _A.clear(); begin('skeleton')
    K.finish=_after_l
