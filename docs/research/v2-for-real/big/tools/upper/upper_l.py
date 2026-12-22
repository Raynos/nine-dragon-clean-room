# ================================================================================================ 11b. places the missions ask for by name and nobody had drawn: the seven doors, the water main, Zhen's roof (that one is in upper_b.py), the records hall (upper_i.py)
def seven_doors():
    """side story 1: seven homes in a row on the east wall over the night market, one plank gallery without a rail in front of all of them. Two doorways are empty: a chair stands across the gap. One door has its bolt on the outside"""
    k='E'; y=16.; w=4.4; rn=random.Random('seven'); best=None
    for m0 in np.arange(sE(70),sE(-125),2.):
        ok=0
        for i in range(8):                               # seven homes, and the stair beside them
            m=m0+(i-3.5)*w; f=on_wall(k,m,inv(k,m,y)); r_=[rock_at(f,u,y) for u in (-w/2,0,w/2)]
            ok+=max(r_)-min(r_)<1.5 and not shut_in(f,y,w,4.6) and not stairhit(f,w,8.,y-4.,y+4.,deep=.1) and not hit(f,-w/2,w/2,-4.2,-.6,(y-3.6) if i<7 else .6,y+3.6) and not taken(*f(0,-2.),2.,y-3,y+3)
        x,z=B[k].at(m0,inv(k,m0,y)); c=(ok,-abs(z+20))
        if best is None or c>best[0]: best=(c,m0)
    (ok,_),m0=best; col=(.19,.13,.08); dd=17; g='u.seven'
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
    _A.clear(); m=m0+3.5*w; n=cliffstair(g+'stair',k,m,0.,y,rn,run=3.6,rise=3.2); print('the seven doors at',best,'stair landings',n)
def water_main():
    """M19: a tank above the east rim, the pipe down the cliff on brackets, and beside the end of the great bridge a grille on every landing of the shaft behind the rock. The valve hall below -39 is the under city's"""
    k='E'; dd=17; rn=random.Random('main'); rust=(.33,.16,.09); steel=(.30,.31,.31); best=None
    for m0 in np.arange(sE(-76),sE(-112),1.5):
        c=sum(not hit(on_wall(k,m0,inv(k,m0,yy)),-1.7,1.7,-1.6,-.5,yy-1.2,yy+3.) and not stairhit(on_wall(k,m0,inv(k,m0,yy)),3.6,3.,yy-1.2,yy+3.) for yy in np.arange(5.,200.,6.)); best=max(best or (0,0),(c,m0))
    c,m=best; at=lambda y,o=1.15: (lambda p:(p[0],y,p[1]))(B[k].at(m,inv(k,m,y)-o)); n=0; f0=None
    for q,yy in enumerate(np.arange(4.,78.,7.4)):        # the shaft: he climbs it inside the rock, and through every grille comes the show
        f=on_wall(k,m,inv(k,m,yy)); f=f.by(0,min(0.,max(-1.,min(rock_at(f,u,yy+1.) for u in (-1.4,1.4)))))
        if hit(f,-1.5,1.5,-1.5,-.4,yy,yy+2.8): continue
        db(f,0,-.05,yy-.35,yy+2.9,3.4,.5,5,(.30,.29,.27),dist=dd); db(f,0,-.34,yy,yy+2.4,2.5,.12,13,(1.,.62,.26),em=.55,dist=dd); [db(f,u,-.44,yy,yy+2.4,.09,.09,3,IRON,dist=dd) for u in np.arange(-1.1,1.2,.28)]; [db(f,0,-.44,yy+h,yy+h+.09,2.5,.1,3,IRON,dist=dd) for h in (.1,1.2,2.25)]; lamp(*[f(0,-1.2)[0],yy+1.4,f(0,-1.2)[1]],(1.,.62,.26),2.6,dd); n+=1; f0=f0 or (f,yy)
    top=TOPS[k][5]; ys=list(np.arange(80.,top-1.,3.)); pts=[at(y) for y in ys]
    for a,b in zip(pts,pts[1:]): pipe(a,b,.8,rust,3)
    for a in pts[1::2]: f=on_wall(k,m,inv(k,m,a[1])); db(f,0,-.6,a[1]-.18,a[1]+.18,2.2,1.6,3,IRON,dist=dd); ball(a[0],a[1],a[2],(.93,.12,.93),(.24,.12,.08),0,3,dd)
    f=None                                               # the tank: 9 m wide, on six legs over a slab, by the edge of the highest shelf
    for v in np.arange(5.5,40.,1.5):
        g_=on_wall(k,m,edge(k,m,5)+v)
        if max(abs(g_.x),abs(g_.z))<240 and abs(float(ground(g_.x,g_.z))-top)<.7 and not hit(g_,-5,5,-5,5,top+.6,top+15) and not taken(g_.x,g_.z,5.5,top+.5,top+15): f=g_; break
    if f is None: print('WATER MAIN: no room for the tank by the edge'); return
    g='u.watertank'; bx('foundation',g+'.slab',f,0,0,top-1.6,top+.3,10.4,10.4,on='rock',col=CONC,g=g,dist=19); L=[]
    for a in (-1,1):
        for b in (-1,0,1): i=f'{g}.leg{(a+1)//2}{b+1}'; bx('column',i,f,a*3.4,b*3.4,top+.3,top+6.,.7,.7,on=[g+'.slab'],mat=0,col=rust,g=g,dist=19,strong='steel'); L.append(i)
    for a in (-1,1): bx('beam',f'{g}.bearer{(a+1)//2}',f,a*3.4,0,top+6.,top+6.8,8.6,.8,yaw=90,on=L[(a+1)//2*3:(a+1)//2*3+3],mat=0,col=rust,g=g,dist=19,strong='steel')
    bx('slab',g+'.floor',f,0,0,top+6.8,top+7.2,8.6,8.6,on=[g+'.bearer0',g+'.bearer1'],mat=3,col=steel,g=g,dist=19,strong='steel'); bx('shell',g,f,0,0,top+7.2,top+12.2,8.,8.,on=[g+'.floor'],mat=3,col=steel,em=0.,g=g,dist=19,strong='steel',rho=9.8)      # full of water
    for q in range(20): a=2*math.pi*(q+.5)/20; p=f(4.35*math.cos(a),4.35*math.sin(a)); dress((p[0],top+9.7,p[1]),(1.42,5.2,.14),f.yw+90-math.degrees(a),3,(.34,.35,.34) if q%3 else rust,dist=19)
    for a in range(4): db(f,0,0,top+12.3+a*.5,top+12.8+a*.5,8.8-a*2.1,8.8-a*2.1,3,rust,dist=19)
    e=at(top-1.,.9); c0=f(0,-4.4); pipe(pts[-1],(c0[0],top+1.4,c0[1]),.8,rust,3); pipe((c0[0],top+1.4,c0[1]),(c0[0],top+7.4,c0[1]),.8,rust,3); MINE.append((f.x,f.z,7,top,top+15)); note('water tank',f,top); note('water main, lowest grille',f0[0],f0[1]) if f0 else None; print('water main: grilles',n,'clear on',c,'of 33 heights')
