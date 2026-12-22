GOLDPASS=[]
def goldlane(a,b,d):
    """the lane between two restaurants of the Gold Street, on to the stairs of the gorge: a lit sign over its mouth and one lantern after the other, so one sees from the street that it leads on"""
    g=F((a.x+b.x)/2,(a.z+b.z)/2,(a.yw+b.yw)/2); W=math.dist((a.x,a.z),(b.x,b.z)); print('gold lane: at the mouth',round(W,2),'m between the lots, at',[round(v,1) for v in g(0,d/2)])
    db(g,0,-.25,78.6,79.5,W+.5,.22,4,(1.,.62,.16),em=1.6,dist=18,seed=404); db(g,0,-.1,79.5,79.68,W+1.,.9,3,(.12,.17,.14),dist=18)
    for i in range(4): v=.9+i*(d-1.4)/3; e=(-1)**i; lantern(g(e*(W/2-.1),v)[0],78.1,g(e*(W/2-.1),v)[1],.26,i=1.8,d=18)
    p=[g(u,v) for u in (-1.,1.) for v in (-1.,d+1.5)]; keep('gold lane',min(q[0] for q in p),max(q[0] for q in p),75.1,78.,min(q[1] for q in p),max(q[1] for q in p))
# ================================================================================================ 3. the west: Gold Street, the Carp, the warm duct, the beach, Hanging Village
GOLD=[(.46,.13,.07),(.40,.10,.06),(.33,.17,.08),(.50,.38,.24),(.42,.33,.22),(.30,.24,.20)]
def gold_street():
    """a street of restaurants at 75. Shops of two storeys stand on the lip and carry a second pavement on their roofs; tall gold rooms face them; the village hangs over both"""
    k='W'; s=sW(-240); s1=sW(-74); rn=random.Random('gold'); q=0
    while s<s1:                                          # the row on the lip: light, two storeys, a walk on top
        w=rn.choice((6.,7.5,9.)); m=s+w/2; f=on_wall(k,m,edge(k,m,3)+1.); gap=q%5==4
        if q>200 or q and s==was: sys.exit(f'the row on the Gold Street does not move on, at u.goldlip{q}, s {s:.0f}')
        was=s
        if gap:                                          # a gap for the view, with a tree in it and steps up to the roof walk
            rail(f,-w/2,w/2,-.4,75); x,z=f(0,3); tree(x,75,z,rn,1.3); lantern(x,79,z,d=18); [db(f,-w/2+.6+i*.3,5.6,75+i*.36,75.4+i*.36,.34,1.8,2,STONE) for i in range(int((w-1.)/.3))]; people(f,-w/2,w/2,.3,5,75,2,rn)
        elif not hit(f,-w/2,w/2,.2,7.2,75,85) and not hit(f,-w/2,w/2,.2,7.2,75.2,82.6):
            id=f'u.goldlip{q}'; b=f.by(0,7.2,180); bx('foundation',id+'.foot',f,0,3.7,57.,75.1,w-.6,5.,on='rock',col=CONC,g=id)
            if 'rise.Wgorge3' in K.STK and math.dist(f(0,3.6),(-142.9,-188.5))<3.4:      # no shop here: the wall stair's top floor lies right behind it at the same height, and this is the way through
                bx('slab',id+'.pass',f,0,3.7,75.1,75.3,w-.6,7.6,on=[id+'.foot'],mat=2,col=PAVE,g=id,walk=True,strong='steel'); GOLDPASS.append(id); [lantern(*[f(e*(w/2-.6),3.6)[0],78.,f(e*(w/2-.6),3.6)[1]],.3,i=1.8) for e in (-1,1)]; s+=w; q+=1; continue
            bx('shell',id,f,0,3.6,75,81.6,w-.1,7.2,yaw=180,on=[id+'.foot'],mat=1,col=rn.choice(HOME+GOLD),em=.6,g=id,strong='rc',seed=q*7); bx('slab',id+'.walk',f,0,3.6,81.6,82.1,w,8.4,on=[id],mat=2,col=PAVE,g=id,walk=True)
            rail(f,-w/2,w/2,-.5,82.1); rail(f,-w/2,w/2,7.7,82.1); shopfront(b,id,w-.3,75,9.,18,rn,3.,'gold'); mess(b,w,78.6,81.4,0,18,rn,'shop'); grow(f,w,75.4,81.4,0,f.yw,18,rn,1.2); mess(f,w,75.4,81.4,0,18,rn,'old',False)
            if rn.random()<.7: u=rn.uniform(-w*.2,w*.2); db(f,u,1.6,82.1,84.6,2.8,2.,8,WOOD,p=(1.4,),seed=q+50); db(f,u,1.8,84.7,84.85,3.8,3.4,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06)))); lamp(*[f(u,3)[0],84.3,f(u,3)[1]],i=3.,d=18)
            people(f,-w/2,w/2,3.,6.6,82.1,1,rn); lamp(*[f(0,6)[0],85.6,f(0,6)[1]],i=2.4,d=18)
        s+=w; q+=1
    s=sW(-240); q=0; LANE={}
    while s<s1:                                          # the restaurants: five to eight storeys, gold windows, a sign down the front
        w=rn.choice((8.,9.5,11.,13.)); full=w; cut=1.1 if q in(3,4) else 0.; w-=cut; m=s+w/2+(cut if q==4 else 0.); e=edge(k,m,3)+15.4;      # between 3 and 4 a lane runs through, 2.5 m wide: the way on to the highest roof. Both give up a metre there and get it back in depth
        f=on_wall(k,m,e); nf=rn.choice((4,5,5,6,7,8)); lim=back(k,m,3)-e
        d=min(rn.uniform(9,11.5),lim-1.); top=75+nf*3.4+.5
        if cut:
            was=d; d=min(d*(full-.2)/(w-.2),lim-1.); print('gold lane: house',q,'wide',round(w-.2,1),'deep',round(d,1),'floor',round((w-.2)*d,1),'was',round((full-.2)*was,1))
            LANE[q]=(f.by((w/2 if q==3 else -w/2),0),d)
        while nf>2 and hit(f,-w/2,w/2,.2,d,75.2,top+3): nf-=1; top=75+nf*3.4+.5
        if d>5 and not hit(f,-w/2,w/2,.2,d,75.2,top+1):
            red=rn.random()<.5; id=f'u.gold{q}'; house(id,f,w-.2,d,75,nf,fh=3.4,mat=11 if red else 1,col=rn.choice(GOLD),lit=.95,kind='shop',rn=random.Random(id),top='pitch' if red else 'roof',strong='rc',walk=3.,style='gold'); MINE.append((*f(0,d/2),max(w,d)/2,75,top))
            if red: 
                for y in np.arange(78.7,top-2,3.4): db(f,0,-.6,y-.15,y+.1,w+.6,1.5,3,(.12,.17,.14)); [lantern(*[f(u,-1.1)[0],y-.7,f(u,-1.1)[1]],.3,i=1.3,d=18) for u in np.linspace(-w*.4,w*.4,4)]
            h=rn.uniform(8,13); db(f,rn.choice((-1,1))*w*.4,-1.3,79.5,min(top-1,79.5+h),1.9,.3,4,rn.choice(((1.,.42,.10),(1.,.10,.16),(1.,.75,.2))),90,seed=q*3); [lamp(*[f(u,-2.6)[0],81.5,f(u,-2.6)[1]],(1.,.62,.24),5,18,18.) for u in (-w/4,w/4)]
            if q%2==0 and top>84 and rn.random()<.8: g=f.by(rn.uniform(-w*.3,w*.3),0); rope((*g(0,0)[:1],84.6,g(0,0)[1]),(*g(0,-7.5)[:1],83.4,g(0,-7.5)[1]),.5,.05); [lantern(*[g(0,-v)[0],83.6,g(0,-v)[1]],.34,i=1.6,d=18) for v in (1.8,3.8,5.8)]
        if q==4: goldlane(LANE[3][0],LANE[4][0],max(LANE[3][1],LANE[4][1]))
        s+=full+(0 if rn.random()<.7 else rn.uniform(1.4,2.6)); q+=1
    f=on_wall(k,sW(-110)); 
    for s in np.arange(sW(-240),s1,7.): f=on_wall(k,s,edge(k,s,3)+8.6); people(f,-3,3,2.8,3.8,75.085,1,rn)
# ---- the Carp: a red palace of five storeys on five tiers of arches, looking down the valley at the start
CARP=(sW(-14)+17.5,sW(-14)+17.5+42.5); CLV=[0.,19.,37.,56.25,66.,75.]
def arcade(name,k,j,s0,s1,lv,bay,ledge=4.5,dist=None,infill=None,col=(.40,.33,.27),back=None):
    """tiers of open arches against cliff j: piers in front, walls run back into the rock, a floor on each tier. Same names as a stack, so that the test ties it to the cliff"""
    b=B[k]; n=round((s1-s0)/bay); lo=TOPS[k][j-1]; df=lambda s:max(front(k,s,lo+1),edge(k,s,j-1)+.9); nl=len(lv)-1
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; m=(a+c)/2; A,C=b.at(a,df(a)),b.at(c,df(c)); w=math.dist(A,C); yw=math.degrees(math.atan2(-(C[1]-A[1]),C[0]-A[0])); f=F((A[0]+C[0])/2,(A[1]+C[1])/2,yw)
        for q in range(nl+1):
            y=lv[q]; D=inv(k,m,max(y,lo+.5))-df(m)+.8; un=[f'{name}.{i}.{q-1}.wall',f'{name}.{i}.{q-1}.pier'] if q else ['rock']
            if q==nl: bx('slab',f'{name}.{i}.top',f,0,D/2,y-.8,y,w+.05,D,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True,strong='steel'); break
            H=lv[q+1]-y; Dw=max(D-.45,inv(k,m,min(y+H-.8,TOPS[k][j]-.4))-df(m)+.5); pt=2.1+.18*(nl-1-q); bx('slab',f'{name}.{i}.{q}.floor',f,0,(ledge+D)/2,y-.8,y,w+.05,D-ledge,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True,strong='steel',**(dict(fix=['cliff.u_carp.0.4*']) if f'{name}.{i}.{q}'=='u.carp.0.4' else {})); bx('slab',f'{name}.{i}.{q}.street',f,0,ledge/2,y-.8,y,w+.05,ledge,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True,strong='steel')
            for e,u in (((0,-w/2),(1,w/2)) if i==n-1 else ((0,-w/2),)):
                bx('column',f'{name}.{i}.{q}.pier{e or ""}',f,u,pt*.5,y,y+H-.8,pt,pt,on=[f'{name}.{i}.{q}.street'],col=col,g=name,dist=dist); bx('wall',f'{name}.{i}.{q}.wall{e or ""}',f,u,(ledge+2.5+Dw)/2,y,y+H-.8,Dw-ledge-2.5,1.1,yaw=90,on=[f'{name}.{i}.{q}.floor'],col=col,g=name,dist=dist); bx('beam',f'{name}.{i}.{q}.lintel{e or ""}',f,u,(pt+ledge+2.6)/2,y+H-2.2,y+H-.8,ledge+2.6-pt+.2,1.1,strong='steel',yaw=90,on=[f'{name}.{i}.{q}.pier{e or ""}',f'{name}.{i}.{q}.wall{e or ""}'],col=col,g=name,dist=dist)      # over the passage, from pier to wall
                db(f,u,-.25,y,y+H-.4,pt*.7,.7,0,tuple(v*.92 for v in col),dist=dist)
            if back: bx('wall',f'{name}.{i}.{q}.back',f,0,back,y,y+H-.8,w-1.,.6,on=[f'{name}.{i}.{q}.floor'],col=col,g=name,dist=dist)      # lengthwise, one above the other: the cross walls only hold towards the hill, and the arches push along the row
            ah=min(w*.5,H*.5); cr=1.1 if w>5.5 else .7; bx('beam',f'{name}.{i}.{q}.arch',f,0,.7,y+H-.8-ah,y+H-.8,w,1.3,on=[f'{name}.{i}.{q}.pier'],col=col,arch=(w/2-pt/2,0,ah-cr),g=name,dist=dist); hs_=max(0.,w/2-pt/2); ov=math.pi/2*hs_*(ah-cr); c_=P[-1]['c']; P[-1]['raw'],P[-1]['rawj']=[dict(id=P[-1]['id'],group=name,kind='beam',mat='rc',mid=[c_[0],y+H-.8-(cr+.1)/2,c_[2]],size=[w,cr+.1,1.3],yaw=f.yw,weight=24.5*(w*ah-ov)/(w*(cr+.1)))],[]      # only the ring over the opening carries, but the whole drawn stone weighs; rail(f,-w/2+pt/2,w/2-pt/2,.35,y,dist) if q else None
            x,z=f(0,ledge*.6); lamp(x,y+min(H-2,6.),z,(1.,.52,.2),6 if q else 4,dist,20.)
            if infill: infill(f,i,q,y,H,w,D)
def carp():
    k='W'; s0,s1=CARP; rn=random.Random('carp'); mid=(s0+s1)/2; D0=front(k,mid,1.)
    def inside(f,i,q,y,H,w,D):
        if q in(0,1,2) and (D<10. or (i,q)==(0,0)): return                 # too shallow for a room
        if q in(0,1,2) and i>0: h=min(H-3.4,rn.choice((4.4,6.4,7.4))); g=f.by(0,5.5); id=f'u.carpden{i}{q}'; bx('shell',id,g,0,(D-8.6)/2,y,y+h,w-1.8,D-8.6,on=[f'u.carp.{i}.{q}.floor'],fix=[f'u.carp.{i}.{q}.floor'],mat=1,col=rn.choice(HOME),em=.55,g=id,strong='timber'); shopfront(g,id,w-2,y,H,18,rn,4.2,lift=0); grow(g,w-2,y+3.8,y+h,0,g.yw,18,rn,1.); mess(g,w-2,y+3.8,y+h,0,18,rn)
        else:                                            # kitchens and coal rooms: warm windows behind the arches
            db(f,0,12.35,y,y+H-1.2,w-1.4,.2,11,(.30,.10,.05),em=.7); x,z=f(0,6); lamp(x,y+3,z,(1.,.45,.12),9,18,22.)
    arcade('u.carp',k,3,s0,s1,CLV,8.5,infill=inside,dist=18,back=12.85)
    f=on_wall(k,mid,D0); W_=s1-s0; Y=75.; RD_=(.44,.06,.04); tops=[f'u.carp.{i}.top' for i in range(5)]; dep=edge(k,mid,3)-D0+15.
    o=tops+['rock']; f0=f
    for q,(w,v0,v1,h) in enumerate(((W_-3,2.2,dep,8.4),(W_-9,4.4,dep-3,7.4),(W_-17,6.8,dep-6.5,6.6))):
        f=f0.by(1.45,0) if q==0 else f0; w-=2.9*(q==0)      # its lowest storey gives way to the fins of the wall stair on the south side
        id=f'u.carphall.{q}'; bx('shell',id,f,0,(v0+v1)/2,Y,Y+h,w,v1-v0,on=o,mat=11,col=RD_,em=1.,g='u.carphall',dist=18,strong='rc'); 
        for y in ([Y+h*.5] if q<2 else [])+[Y+h]:
            last=y==Y+h
            if last: bx('slab',id+'.eave',f,0,(v0+v1)/2,Y+h,Y+h+.7,w+3.,v1-v0+3.,on=[id],mat=3,col=(.09,.15,.13),g='u.carphall',dist=18)
            for e in range(4): db(f,0,(v0+v1)/2,y+(.7 if last else 0)+e*.32,y+(.7 if last else 0)+(e+1)*.32,w+(3.2 if last else 2.2)-e*1.1,v1-v0+(3.2 if last else 2.2)-e*1.1,3,(.09,.15,.13) if e%2 else (.12,.19,.16),dist=18)
            for u in np.linspace(-w/2,w/2,int(w/2.6)): lantern(*[f(u,v0-1.3)[0],y-.8,f(u,v0-1.3)[1]],.36,(1.,.42,.08),1.6,18)
            for e in (-1,1): db(f,e*(w/2+1.5),v0-1.2,y+.5,y+2.2,.5,1.8,3,(.55,.36,.08),dist=18); db(f,e*(w/2+1.7),v0-1.7,y+1.7,y+2.9,.4,.6,3,(.60,.40,.10),dist=18)
        for u in np.linspace(-w/2+.4,w/2-.4,int(w/4.2)+1): a=f(u,v0-.35); pipe((a[0],Y,a[1]),(a[0],Y+h,a[1]),.34,(.50,.05,.03)); 
        for u in (-w*.3,0,w*.3): lamp(*[f(u,v0-3.4)[0],Y+4,f(u,v0-3.4)[1]],(1.,.60,.22),11,18,24.)
        o=[id+'.eave']; Y+=h+.7
    f=f0; pitch(f,0,(6.8+dep-6.5)/2,Y+.6,W_-18,dep-12,5.4,18,(.10,.17,.15),7); rail(f,-W_/2+1,W_/2-1,.4,75,18,(.45,.06,.04))
    gx=f.by(0,1.6); Yc=Y-3.2                              # the sign: one great gold carp
    for u,h,sx,sy,c in ((0,0,5.2,1.9,(1.,.55,.08)),(-1.6,.2,3.2,1.7,(1.,.70,.16)),(5.6,1.5,1.9,1.,(1.,.45,.05)),(5.6,-1.4,1.9,.9,(1.,.45,.05)),(.6,2.,1.9,.8,(1.,.42,.05))): x,z=gx(u,0); DR.append((4,(x,Yc+h,z),(sx*.8,sy*.8,sx*.8),0,13,c,1.5,(),18,None)) if False else db(gx,u,0,Yc+h-sy*.72,Yc+h+sy*.72,sx*1.5,.5,13,c,em=1.7,dist=18)
    ball(*[gx(-3.6,-.4)[0],Yc+.6,gx(-3.6,-.4)[1]],.36,(.04,.03,.03),0,0,18); lamp(*[gx(0,-4)[0],Yc,gx(0,-4)[1]],(1.,.6,.15),16,18,34.)
    people(f,-W_/2+2,W_/2-2,.8,1.9,75,14,rn); MINE.append((*f(0,dep/2),24,60,112))
# ---- the freezing ledge under the arches, and the warm steel duct that leaves it and climbs to the beach
LEDGE=56.25; DOOR=dict(s=sW(-208),y=112.5)
def tube(pts,r,col,seams=True):
    for a,c in zip(pts,pts[1:]):
        pipe(a,c,r,col,3); L=math.dist(a,c); n=max(1,int(L/6))
        for q in range(n+1): t=q/n; m=[a[i]+(c[i]-a[i])*t for i in range(3)]; d=[(c[i]-a[i])/L*.18 for i in range(3)]; pipe([m[i]-d[i] for i in range(3)],[m[i]+d[i] for i in range(3)],r+.13,(.16,.10,.07),3)
        if seams and L>8: m=[a[i]+(c[i]-a[i])*.5 for i in range(3)]; lamp(m[0],m[1]-r-1,m[2],(1.,.45,.15),3.5,18,14.)
    for q in pts[1:-1]: ball(*q,r+.16,col,0,3)
def ledge_and_duct():
    k='W'; b=B[k]; rn=random.Random('duct'); strip=[(s_,w_) for k_,s_,w_,y0,y1 in STRIP if k_=='W' and abs(w_-7.5)<.1]; sb=at_z('W',-30)
    def ledge(s0,s1,y,name,w=1.5,rails=False):
        n=max(1,round((s1-s0)/3.)); 
        for i in range(n):
            m=s0+(s1-s0)*(i+.5)/n; f=on_wall(k,m,inv(k,m,y)-w)
            if stairhit(f,(s1-s0)/n,w+1.8,y-.45,y,0,(w+1.8)/2): continue                 # here the ledge comes out on a street of the stair
            bx('slab',f'{name}{i}',f,0,(w+1.8)/2,y-.8,y,(s1-s0)/n+.05,w+1.8,on='rock',mat=5,col=STONE,g=f'{name}{i}',walk=True,cliff=(k,m),clear=['u.carp*']); db(f,-1,w*.5,y-1.5,y-.4,.35,w*.9,0,(.2,.2,.2))
            rope((*f(-1.5,w-.25)[:1],y+1.1,f(-1.5,w-.25)[1]),(*f(1.5,w-.25)[:1],y+1.1,f(1.5,w-.25)[1]),.12,.03,(.35,.25,.1),3)
    ledge(sb+7.6,CARP[0]-.15,LEDGE,'u.ledge'); ledge(sb-44,sb-10.2,LEDGE,'u.ledgeN')      # the stair's own heel stands in the last 2.6 m
    P_=lambda s,y,out=1.1: (lambda q:(q[0],y,q[1]))(b.at(s,inv(k,s,y)-out)); r=.95; rust=(.36,.17,.09)
    s=sb-22; up=[P_(s,LEDGE+1.6,-2),P_(s,LEDGE+1.6,1.4),P_(s-17,72.5,1.4)]; sx=s-19.; lip=edge(k,sx,3); bk=back(k,sx,3)
    q0=b.at(sx,lip-1.4); q1=b.at(sx,lip+.6); q2=b.at(sx,bk-1.4); up+=[(q0[0],73.,q0[1]),(q0[0],99.4,q0[1]),(q2[0],99.4,q2[1])]
    s_=sx; y=99.4
    sv=at_z(k,-126.9); round_=lambda t:1.5+2.9*max(0.,min(1.,(13.-abs(t-sv))/6.))      # where the village's stair goes up the cliff the duct passes in front of it, 4.4 m out, on longer brackets
    for ds,dy in ((-16,3.),(-30,1.),(-34,5.2)):
        n_=max(1,round(abs(ds)/4.)); [up.append(P_(s_+ds*i/n_,y+dy*i/n_,round_(s_+ds*i/n_))) for i in range(1,n_+1)]; s_+=ds; y+=dy
    up.append(P_(s_-14,y+.6,1.5)); up.append(P_(s_-14,y+.6,-6)); tube(up,r,rust)
    for a,c in zip(up[6:],up[7:]):                       # brackets to the rock
        for t in np.arange(.1,1,.12 if math.dist(a,c)>9 else .9): m=[a[i]+(c[i]-a[i])*t for i in range(3)]; dress((m[0],m[1]-1.15,m[2]),(.3,.35,3. if math.dist(a,c)>9 else 5.6),b.yaw(s_),0,(.14,.14,.14),dist=18)
    for t in np.arange(.12,1,.16): x,z=[q0[i]+(q2[i]-q0[i])*t for i in (0,1)]; pipe((x,75.,z),(x,98.5,z),.16,(.2,.12,.08)) if t<.14 or t>.85 else None
    for a in up[1:4]: ball(a[0],a[1]-2.2,a[2],(.5,.25,.5),(.85,.80,.68),.25,13,18)          # white sand at the seams
    return up
# ---- the beach: a sealed hall in the west rock, behind a steel door in a bare wall
BEACH=dict(w=38.,d0=9.,d1=57.,y=112.5,spring=119.,crown=137.)
def beach():
    k='W'; s0,y=DOOR['s'],DOOR['y']; dd=18; b=B[k]; dr=inv(k,s0,y); f=on_wall(k,s0,dr); Q=BEACH; w,d0,d1=Q['w'],Q['d0'],Q['d1']; g='u.beach'; fc=f.by(-6.,0)      # f: v=0 is the rock face; the hall lies a little south of the door... u is along the wall
    # the bare wall outside, its ledge, the door
    for q in range(3): bx('wall',f'{g}wall.{q}',f,0,.55,y-6+q*9.,y+3+q*9.,25.,3.1,on='rock' if q==0 else [f'{g}wall.{q-1}'],col=(.33,.33,.335),g=g+'wall',dist=dd,cliff=(k,s0))
    for i in range(2,6): bx('slab',f'{g}.ledge{i}',f,-12.5+5*i-(.8 if i==5 else 0),-1.1,y-1.2,y,5. if i<5 else 3.4,4.8,on='rock',mat=2,col=STONE,g=f'{g}.ledge{i}',dist=dd,walk=True,cliff=(k,s0-12.5+5*i))
    [db(f,u,-2.6,y-3.4,y-.5,.7,2.6,0,CONC,dist=dd) for u in np.arange(-4,13,4)]; rail(f,-5,15,-4.2,y,dd)
    db(f,0,-1.1,y,y+6.6,5.6,.35,3,(.20,.21,.22),dist=dd); db(f,0,-1.3,y+.2,y+6.,4.6,.3,3,(.42,.44,.46),dist=dd); [db(f,u,-1.5,y+.4,y+5.8,.18,.2,3,(.2,.2,.2),dist=dd) for u in (-2,-1,0,1,2)]; [db(f,0,-1.5,yy,yy+.2,4.4,.2,3,(.2,.2,.2),dist=dd) for yy in (y+1.4,y+3.1,y+4.8)]
    db(f,0,-1.2,y+8.,y+10.,9.,.3,4,(.55,.85,1.),dist=dd,seed=7); lamp(*[f(0,-4)[0],y+7.5,f(0,-4)[1]],(.6,.85,1.),8,dd,20.); [lamp(*[f(u,-3)[0],y+4,f(u,-3)[1]],(1.,.25,.1),3,dd) for u in (-9,9)]
    # the hall in the rock: a concrete floor on rock, side walls, a barrel of ribs every 4 m with thin shells between, and the end walls
    SKEW=6.63; n=12; h0=Q['spring']; cr=Q['crown']; R0=w/2; L=(d1-d0)/n; sky=(.30,.56,.80)
    bx('slab',g+'.floor',f,0,(d0+d1)/2,y-1.,y-.4,w-.2,d1-d0,on='rock',col=CONC,g=g,dist=dd)      # poured on the rock, so it carries only itself
    for e in (-1,1): bx('foundation',f'{g}.side{e}',f,e*(R0+.6),(d0+d1)/2,y-3,h0,1.2,d1-d0+2,on='rock',mat=0,col=CONC,g=g,dist=dd); bx('foundation',f'{g}.skew{e}',f,e*(R0+2.7),(d0+d1)/2,h0+SKEW-2.6,h0+SKEW+2.4,3.,d1-d0+2,on='rock',mat=0,col=CONC,g=g,dist=dd)      # the seat cast into the rock, where the push of the roof goes in
    for i in range(n):
        v=d0+L*(i+.5); a=f(-R0-1.2,v); c=f(R0+1.2,v); rise=cr-h0-.9; add('arch',f'{g}.rib{i}',((a[0]+c[0])/2,h0+(rise+2.3)/2,(a[1]+c[1])/2),(w+2.4,rise+2.3,L*.98),f.yw,on=[f'{g}.skew-1',f'{g}.skew1'],mat=0,col=CONC,arch=(R0,0,rise),g=g,dist=dd,ends=(a,c),rise=rise,ay=h0)
    N_=22                                                  # the painted sky on the inside
    for i in range(N_):
        t0,t1=math.pi*i/N_,math.pi*(i+1)/N_; t=(t0+t1)/2; ry=cr-h0-1.2; u,yy=-(R0-.35)*math.cos(t),h0+ry*math.sin(t); a0=(-(R0-.35)*math.cos(t0),h0+ry*math.sin(t0)); a1=(-(R0-.35)*math.cos(t1),h0+ry*math.sin(t1))
        hi=max(a0[1],a1[1]); lo=min(a0[1],a1[1]); wd=abs(a1[0]-a0[0]); s=math.sin(t); db(f,u,(d0+d1)/2,lo-.12,hi+.12,wd+.24,d1-d0,13,(.26+.22*(1-s),.50+.16*(1-s),.84),em=.36,dist=dd)
    for e in (-1,1): db(f,e*(R0-.2),(d0+d1)/2,y-.4,h0+.4,.3,d1-d0,13,(.52,.68,.84),em=.32,dist=dd)
    for v,e in ((d0-.4,0),(d1+.4,1)):                     # end walls: the door's end is white; the far one is sky, sea and hills
        for i in range(9): t=-1+(i+.5)*2/9; hh=h0+(cr-h0-1.)*math.sqrt(1-t*t); db(f,t*R0,v,y-.4,hh,w/9+.05,.5,13,(.46,.66,.88) if e else (.86,.86,.82),em=.38 if e else .26,dist=dd) if not(e==0 and i==4) else db(f,t*R0,v,y+6.6,hh,w/9+.05,.5,13,(.86,.86,.82),em=.45,dist=dd)
    for u,r_,hh,c in ((-13,9,7.5,(.20,.38,.42)),(-3,8,5.4,(.26,.46,.46)),(8,10,9.,(.17,.34,.40)),(16,6,5.,(.24,.44,.46))): x,z=f(u,d1-.5); DR.append((4,(x,y,z),(r_,hh,.35),0,13,c,.5,(),dd,None))
    # sand, water, steps, beds, palms
    db(f,0,d0+14.5,y-.4,y,w-.6,29.,13,(.93,.82,.58),em=.12,dist=dd); [ball(*[f(u,v)[0],y-.1,f(u,v)[1]],(3.2,.34,2.6),(.93,.82,.58),.12,13,dd) for u,v in ((-12,16),(9,20),(-3,25),(14,31),(-14,30),(4,13))]
    db(f,0,d0+39.,y-.35,y-.12,w-.6,18.,13,(.10,.62,.68),em=.55,dist=dd); [db(f,rng*1.,d0+29.6+.5*(i%2),y-.2,y-.05,w/7,.7,13,(.95,.98,1.),em=.7,dist=dd) for i,rng in enumerate(np.linspace(-w/2+3,w/2-3,7))]
    for q in range(6): db(f,0,d0+.6+q*.45,y,y+.22*(6-q),7.4,.5,0,(.86,.85,.80),dist=dd)
    for r_ in range(4):
        for c_ in range(10): u=-15.3+c_*3.4; v=d0+9.+r_*4.2; db(f,u,v,y+.35,y+.5,.75,2.,14,(.92,.91,.88),dist=dd); db(f,u,v+.9,y+.5,y+1.05,.75,.14,14,(.92,.91,.88),dist=dd); db(f,u,v-.2,y+.5,y+.62,.6,.7,14,((.80,.25,.18),(.20,.45,.65),(.90,.70,.22))[(r_+c_)%3],dist=dd)
    for u,v,h in ((-15,12,8.5),(15.6,13,9.5),(-16.4,24,7.),(16,26,8),(-9.5,6.2,6.5),(10,6,7.)):
        x,z=f(u,v+d0-4); p0=(x,y-.3,z)
        for q in range(4): p1=(x+.25*q*q*.3,y+h*(q+1)/4,z+.1*q); pipe(p0,p1,.24-.03*q,(.34,.24,.15)); p0=p1
        for a in np.linspace(0,6.283,10)[:-1]: c1=(p0[0]+1.5*math.cos(a),p0[1]+.7,p0[2]+1.5*math.sin(a)); c2=(p0[0]+3.1*math.cos(a),p0[1]-.7,p0[2]+3.1*math.sin(a)); pipe(p0,c1,.17,(.10,.30,.09)); pipe(c1,c2,.13,(.12,.34,.10))
    x,z=f(12.5,d0+27.6); [pipe((x+a*.8,y,z+c*.8),(x+a*.4,y+3.4,z+c*.4),.07,(.9,.9,.88)) for a in (-1,1) for c in (-1,1)]; dress((x,y+3.5,z),(1.4,.16,1.4),f.yw,0,(.85,.2,.12),dist=dd); person(x,y+3.6,z,random.Random(4),(.8,.2,.1))
    # the lamp: ONE lamp as big as a house, on four black chains. They run over wheels under the roof, along it and down the wall to one iron hand wheel at the edge of the water, which lets the lamp down to the sand
    x,z=f(0,d0+22.); yl=y+13.4; blk=(.07,.065,.06); ball(x,yl,z,(4.3,3.3,4.3),(1.,.86,.55),3.6,13,dd); fl=F(x,z,f.yw)
    for yy,r_,t_ in ((0.,4.42,.16),(1.7,3.8,.10),(-1.7,3.8,.10)):
        for q in range(24): a0,a1=2*math.pi*q/24,2*math.pi*(q+1)/24; pipe((x+r_*math.cos(a0),yl+yy,z+r_*math.sin(a0)),(x+r_*math.cos(a1),yl+yy,z+r_*math.sin(a1)),t_,blk)
    for q in range(8):                                    # the iron cage: eight ribs over the glass
        a=2*math.pi*q/8; P_=[(x+4.42*math.cos(t)*math.cos(a),yl+3.42*math.sin(t),z+4.42*math.cos(t)*math.sin(a)) for t in np.linspace(-1.45,1.45,9)]; [pipe(p,q_,.09,blk) for p,q_ in zip(P_,P_[1:])]
    bx('beam',g+'.lamp',fl,0,0,yl+3.3,yl+3.9,5.4,5.4,on=[f'{g}.rib5'],mat=0,col=blk,g=g,dist=dd); hw=f(R0-.75,d0+29.4)
    for n_,a in enumerate((45,135,225,315)):
        u,v=2.5*math.copysign(1,math.cos(math.radians(a))),1.5*math.copysign(1,math.sin(math.radians(a))); xb,zb=f(u,d0+22.+v); yc=h0+(cr-h0-1.)*math.sqrt(1-(u/R0)**2); add('raker',f'{g}.chain{a}',(xb,(yl+3.6+yc+1.3)/2,zb),(yc+1.3-yl-3.6,.36,.36),0,on=[f'{g}.rib5',f'{g}.lamp'],col=blk,g=g,dist=dd,ends3=((xb,yl+3.6,zb),(xb+.02,yc+1.3,zb))); P[-1]['on']=[f'{g}.rib5']; P[IX[g+'.lamp']]['on']=[f'{g}.chain{a_}' for a_ in (45,135,225,315)]      # it hangs, on purpose
       
        [ball(xb,yl+4.1+(yc-yl-4.3)*t,zb,(.26,.34,.26),blk,0,3,dd) for t in np.linspace(.0,1.,8)]; dress((xb,yc-.35,zb),(.35,1.1,1.1),f.yw,3,(.16,.14,.12),dist=dd)
        w0=(u,d0+22.+v); w1=(u,d0+28.6+n_*.5); P_=[(*w0,yc-1.2),(*w1,yc-1.2)]+[(u_,w1[1],h0+(cr-h0-3.8)*math.sqrt(max(0,1-(u_/(R0-.9))**2))) for u_ in np.linspace(u+1.6,R0-1.3,12)]+[(R0-1.2,w1[1],y+2.4)]
        for p,q_ in zip(P_,P_[1:]): a_,c_=f(p[0],p[1]),f(q_[0],q_[1]); pipe((a_[0],p[2],a_[1]),(c_[0],q_[2],c_[1]),.13,blk)
    ff=F(*f(R0-1.7,d0+29.4),f.yw+90)                      # the hand wheel, as tall as a man, on an iron drum
    for q in range(16): a0,a1=2*math.pi*q/16,2*math.pi*(q+1)/16; p,q_=ff(math.cos(a0),0),ff(math.cos(a1),0); pipe((p[0],y+1.5+math.sin(a0),p[1]),(q_[0],y+1.5+math.sin(a1),q_[1]),.08,(.30,.10,.06)); q%4==0 and pipe((p[0],y+1.5+math.sin(a0),p[1]),(ff.x,y+1.5,ff.z),.06,(.30,.10,.06))
    dress((*f(R0-1.,d0+29.4)[:1],y+1.4,f(R0-1.,d0+29.4)[1]),(1.3,1.5,2.6),f.yw,3,(.12,.11,.10),dist=dd); MINE_LAMP=(x,yl,z)
    for u in (-9,0,9):
        for v in (8,20,32,43): lamp(*[f(u,d0+v)[0],y+11,f(u,d0+v)[1]],(1.,.84,.58),6.5,dd,30.)
    c0,c1=f(-R0,d0),f(R0,d1); VOID.append((min(c0[0],c1[0]),max(c0[0],c1[0]),y,cr-1,min(c0[1],c1[1]),max(c0[1],c1[1]),1.,.86,.55)); WALK.append((*[f(0,(d0+d1)/2)[0],y,f(0,(d0+d1)/2)[1]],w/2,(d1-d0)/2,f.yw,dd,g+'.sand'))
if part('carp'): carp()
if part('duct'): DUCT=ledge_and_duct()
if part('beach'): beach()
