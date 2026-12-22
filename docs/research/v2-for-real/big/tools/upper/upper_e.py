# ================================================================================================ 6. the Four Towers, on the street at 80
TZ=dict(A=-124.,B=-154.,C=-186.5,D=-233.); GLASS=dict(A=(.34,.42,.46),B=(.30,.40,.42),C=(.42,.44,.46),D=(.44,.36,.24))
def rich_frame(q): z=TZ[q]; return on_wall('E',sE(z),edge('E',sE(z),3)+23.2)
def glass_face(f,w,y0,y1,rn,dd,trim,service=False):
    """a rich face is calm, never blank: plant floors, stacks of balconies, a bay of rooms pushed out, a window cradle. The side away from the valley is the servants': stairs, pipes, cold boxes, washing"""
    st=3.8; n=int((y1-y0)/st)
    if n<2: return
    for q in range(3+rn.randrange(2),n-1,rn.choice((5,6,7))): y=y0+q*st; db(f,0,-.3,y,y+1.5,w-2.4,.4,3,(.20,.20,.20),t=3,p=(.5,0),dist=dd); db(f,0,-.2,y,y+1.5,w-2.4,.2,0,(.10,.10,.10),dist=dd)
    if service:
        u=rn.choice((-1,1))*(w/2-3.6)
        for q in range(n):
            y=y0+q*st; e=1 if q%2 else -1; db(f,u,-1.1,y-.16,y,5.,1.9,0,(.42,.41,.39),dist=dd); rail(f,u-2.5,u+2.5,-2.,y,dd)
            for s in range(7): db(f,u+e*(-2.+4.*(s+.5)/7),-1.5,y+st*s/7,y+st*(s+1)/7-.1,.62,.8,3,(.24,.23,.22),dist=dd)
            [db(f,-u*.35+a*1.1,-.35,y+.4,y+1.2,.9,.6,0,(.52,.52,.49),dist=dd) for a in range(-2,3) if rn.random()<.7]; rn.random()<.35 and wash(f,-u*.9,y+.6,-1.,f.yw,dd,rn); q%3==0 and lamp(*[f(u,-2.6)[0],y+2.6,f(u,-2.6)[1]],i=2.4,d=dd)
        for a in (-1.6,-.9,1.5): x,z=f(-u*.05+a,-.25); pipe((x,y0,z),(x,y1,z),rn.uniform(.1,.24),rn.choice(((.34,.33,.31),(.30,.13,.08),(.16,.26,.30))),3)
        return
    for u in rn.sample([-w*.36,-w*.12,w*.12,w*.36],2):           # balconies, one over the other, a few turned into rooms
        a,b=sorted((rn.randrange(0,n),rn.randrange(0,n))); a,b=(a,max(b,min(n,a+4)))
        for q in range(a,b):
            y=y0+q*st; bw=3.9; db(f,u,-.95,y-.2,y,bw,1.7,0,trim,dist=dd); r=rn.random()
            if r<.16: db(f,u,-.9,y,y+st-.5,bw-.2,1.5,9,(.5,.42,.3),em=.8,dist=dd,seed=rn.randrange(999))
            else: db(f,u,-1.75,y,y+1.05,bw,.07,3,(.30,.38,.40),t=3,p=(1.2,0),dist=dd); r<.55 and ball(*[f(u+rn.uniform(-1,1),-1.2)[0],y+.6,f(u,-1.2)[1]],(rn.uniform(.4,.9),.5,.4),(.05,.13,.04),0,6,dd); .55<r<.7 and db(f,u,-1.1,y+2.7,y+2.8,bw,2.2,14,rn.choice(((.55,.50,.42),(.12,.20,.24),(.44,.10,.08))),dist=dd); r>.86 and lamp(*[f(u,-1.4)[0],y+2.4,f(u,-1.4)[1]],i=2.2,d=dd)
    if n>=6 and w>18: u=rn.uniform(-.22,.22)*w; a=rn.randrange(1,n-4); k=rn.choice((3,4)); y=y0+a*st; db(f,u,-.75,y,y+k*st,6.4,1.4,9,(.46,.42,.36),em=.6,dist=dd,seed=rn.randrange(999)); db(f,u,-.75,y+k*st,y+k*st+.3,7.,1.8,0,trim,dist=dd); db(f,u,-.75,y-.3,y,7.,1.8,0,trim,dist=dd); [ball(*[f(u+c,-1.)[0],y+k*st+.8,f(u+c,-1.)[1]],(.8,.7,.6),(.05,.13,.04),0,6,dd) for c in (-2.4,-.8,.8,2.4)]
    if n>=8 and rn.random()<.7: u=rn.uniform(-.3,.3)*w; y=y0+rn.uniform(.25,.7)*(y1-y0); db(f,u,-1.,y,y+1.1,5.,.8,3,(.55,.40,.10),dist=dd); [pipe((*f(u+c,-1.)[:1],y+1,f(u+c,-1.)[1]),(*f(u+c,-1.)[:1],y1+1.2,f(u+c,-1.)[1]),.035,(.1,.1,.1)) for c in (-2.2,2.2)]; person(*[f(u,-1.)[0],y+.1,f(u,-1.)[1]],rn)
def stage(id,f,u,v,y0,y1,L,D,on,g,col,lit=.5,fins=True,trim=(.55,.52,.46),dd=20,strong='mega'):
    bx('shell',id,f,u,v,y0,y1,L,D,on=on,mat=9,col=col,em=lit,g=g,dist=dd,strong=strong); 
    for a,b_ in ((-1,-1),(1,-1),(1,1),(-1,1)): db(f,u+a*(L/2-.3),v+b_*(D/2-.3),y0,y1,1.5,1.5,0,trim,dist=dd)
    for e in (-1,1):
        for q in range(1,int(L/4.4)): db(f,u-L/2+q*L/int(L/4.4),v+e*(D/2+.12),y0,y1,.32,.5,0,trim,dist=dd)
        for q in range(1,int(D/4.4)): db(f,u+e*(L/2+.12),v-D/2+q*D/int(D/4.4),y0,y1,.5,.32,0,trim,dist=dd)
    db(f,u,v,y1-.9,y1+.2,L+.9,D+.9,0,trim,dist=dd)
    for sd,(w,off) in enumerate(((L,D/2),(D,L/2),(L,D/2),(D,L/2))): glass_face(f.by(u,v,90*sd).by(0,-off),w,y0,y1,random.Random(f'{id}{sd}'),dd,trim,service=sd==2)
def open_floor(id,f,u,v,y0,h,L,D,on,g,n=3,trees=3,dd=20,rn=random):
    """a floor left open to the wind: columns, a garden, and light under the ceiling"""
    ids=[]
    for i in range(n):
        for j in range(n):
            if 0<i<n-1 and 0<j<n-1: continue
            ids.append(bx('column',f'{id}.{i}{j}',f,u+(i/(n-1)-.5)*(L-2.4),v+(j/(n-1)-.5)*(D-2.4),y0,y0+h,1.7,1.7,on=on,col=(.60,.57,.52),g=g,dist=dd))
    db(f,u,v,y0+h-.3,y0+h-.12,L-3,D-3,13,(1.,.80,.50),em=.9,dist=dd); db(f,u,v,y0,y0+.4,L-1.,D-1.,6,(.07,.15,.05),dist=dd)
    ids.append(bx('shell',id+'.core',f,u,v,y0,y0+h,L*.8,D*.8,on=on,mat=0,col=(.42,.41,.40),g=g,dist=dd,strong='mega'))                # the lifts and stairs: this is what holds the tower above
    for _ in range(trees): x,z=f(u+rn.uniform(-.4,.4)*L,v+rn.choice((-1,1))*rn.uniform(.32,.45)*D); ball(x,y0+2.2,z,(1.7,1.6,1.7),(.05,.10,.035),0,6,dd)
    for e in (-1,1): lamp(*[f(u,v+e*(D/2+1))[0],y0+h-1,f(u,v+e*(D/2+1))[1]],(1.,.75,.45),6,dd,18.)
    return ids
@paid
def rich_shops(f,w,D,g,dd):
    """glass shops in the lobby's front, 2.2 m deep, on Tower Road"""
    rn=random.Random(g+'shops'); b=life.Bay(lambda u,d:f(u,d-D/2-.4),80.6,f.yw,dd,rn); rich_front(b,w,2.6,[o for o in openings(w,rn,4.4,5.4) if abs(sum(o)/2)>1.6],rn)
def rich_foot(q,f,g,L=26.,D=26.,dd=20):
    """legs sunk 44 m, below the line from the foot of the cliff; the raft; a tall lobby behind glass"""
    for a in (-1,0,1):
        for b_ in (-1,0,1): caisson(f'{g}.leg{a}{b_}',f,a*(L/2-2.4),b_*(D/2-2.4),77.3,3.4,42.3 if b_<1 else 18.3,g=g,dist=dd)      # the raft lies on their heads. Beside it they would share an upright seam with joints at two heights, and the tester reads that too stiff
    bx('foundation',f'{g}.raft',f,0,0,77.5,80.6,L+1,D+1,on='rock',col=(.40,.39,.37),g=g,dist=dd)
    for q in range(3): bx('foundation',f'{g}.step{q}',f,0,-(D+1)/2-1.05+.4*q+.05,79.,80.15+.15*q,L+1,.4,on='rock',col=(.46,.45,.42),g=f'{g}.step{q}',dist=dd,walk=True)      # the raft stands 0.6 m over the road: three steps, as long as the house
    ids=[bx('column',f'{g}.lob{a}{b_}',f,(a/3-.5)*(L-(4.6 if g=='u.richA' and (a,b_)==(0,3) else 2.6)),(b_/3-.5)*(D-(4.6 if g=='u.richA' and (a,b_)==(0,3) else 2.6)),80.6,90.,2.,2.,on=[f'{g}.raft'],col=(.58,.55,.50),g=g,dist=dd) for a in range(4) for b_ in range(4) if a in (0,3) or b_ in (0,3)]+[bx('shell',f'{g}.lobcore',f,0,0,80.6,90.,L*.69,D*.69,on=[f'{g}.raft'],mat=0,col=(.58,.55,.50),g=g,dist=dd,strong='mega')]; db(f,0,0,84.,89.8,L-4.4,D-4.4,9,(.5,.42,.3),em=1.,dist=dd); db(f,0,1.15,80.6,84.,L-4.4,D-6.7,9,(.5,.42,.3),em=1.,dist=dd); rich_shops(f,L-4.6,D,g,dd); db(f,0,-D/2-1.2,85.2,85.7,9.,4.,3,(.5,.38,.16),dist=dd); [lamp(*[f(u,-D/2-3)[0],84.6,f(u,-D/2-3)[1]],(1.,.78,.5),6,dd) for u in (-7,0,7)]
    return ids
def four_towers():
    rn=random.Random('rich'); dd=20
    # A: the ballroom tower. A shaft, a flare, a round floor 34 m across behind glass, and a smaller tower standing over it on a ring of eight columns
    f=rich_frame('A'); g='u.richA'; o=rich_foot('A',f,g); c=GLASS['A']; stage(g+'.s0',f,0,0,90.,118.,26.,26.,o,g,c); o=open_floor(g+'.o1',f,0,0,118.,5.2,24.,24.,[g+'.s0'],g,4,4,dd,rn); stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c); BY=162.; x0,z0=f(0,0)
    for q,(r,y0,y1) in enumerate(((13.2,150.,153.),(14.7,153.,156.),(16.2,156.,159.),(17.6,159.,BY))):
        n=16
        for i in range(n): a=2*math.pi*(i+.5)/n; ri=3.; L=2*r*math.tan(math.pi/n)*1.002; add('slab',f'{g}.fl{q}.{i}',(x0+math.cos(a)*(r+ri)/2,(y0+y1)/2,z0+math.sin(a)*(r+ri)/2),(L,y1-y0,r-ri),90-math.degrees(a),on=[f'{g}.fl{q-1}.{i}' if q else g+'.s1',f'{g}.core0.{q}'],mat=0,col=(.60,.57,.52),g=g,dist=dd,walk=q==3)
    for q in range(4): add('column',f'{g}.core0.{q}',(x0,151.5+3.*q,z0),(6.4,3.,6.4),f.yw,on=[f'{g}.core0.{q-1}' if q else g+'.s1'],col=CONC,g=g,dist=dd)      # storey by storey, with its joints level with the floors' round it
    BH=9.5
    for i in range(8): a=2*math.pi*(i+.5)/8; add('column',f'{g}.ring{i}',(x0+11.2*math.cos(a),BY+BH/2,z0+11.2*math.sin(a)),(1.5,BH,1.5),-math.degrees(a),on=[f'{g}.fl3.{2*i}',f'{g}.fl3.{(2*i+1)}'],col=(.72,.58,.30),g=g,dist=dd); pipe((x0+11.2*math.cos(a),BY,z0+11.2*math.sin(a)),(x0+11.2*math.cos(a),BY+BH,z0+11.2*math.sin(a)),1.05,(.70,.55,.26))
    add('column',g+'.core1',(x0,BY+BH/2,z0),(5.4,BH,5.4),f.yw,on=[g+'.core0.3'],mat=11,col=(.40,.10,.06),em=.8,g=g,dist=dd)
    for i in range(16): a=2*math.pi*(i+.5)/16; L=2*17.6*math.tan(math.pi/16); add('slab',f'{g}.lid.{i}',(x0+math.cos(a)*10.3,BY+BH+.7,z0+math.sin(a)*10.3),(L,1.4,14.6),90-math.degrees(a),on=[f'{g}.ring{i//2}',g+'.core1'],mat=0,col=(.62,.58,.50),g=g,dist=dd,strong='steel'); dress((x0+math.cos(a)*17.3,BY+BH/2,z0+math.sin(a)*17.3),(L*.99,BH,.16),90-math.degrees(a),3,(.42,.33,.16),t=3,p=(3.2,2.4),dist=dd); dress((x0+math.cos(a)*17.9,BY+BH+1.5,z0+math.sin(a)*17.9),(L+.2,.35,.5),90-math.degrees(a),13,(1.,.70,.30),em=2.2,dist=dd); dress((x0+math.cos(a)*17.9,BY-.3,z0+math.sin(a)*17.9),(L+.2,.35,.5),90-math.degrees(a),13,(1.,.70,.30),em=2.2,dist=dd)
    for i in range(20): a=6.283*i/20; ball(x0+4.6*math.cos(a),BY+BH-1.6-.5*(i%2),z0+4.6*math.sin(a),.34,(1.,.82,.45),3.2,dist=dd); 
    for i in range(8): a=6.283*i/8; lamp(x0+8*math.cos(a),BY+6,z0+8*math.sin(a),(1.,.74,.36),13,dd,26.)
    for i in range(46): a=rn.uniform(0,6.283); r=rn.uniform(6,16); person(x0+r*math.cos(a),BY,z0+r*math.sin(a),rn,rn.choice(((.5,.08,.10),(.08,.08,.10),(.75,.68,.5),(.10,.22,.32),(.32,.12,.3))),False)
    yb=BY+BH+1.4; stage(g+'.s2',f,0,0,yb,196.,19.,19.,[f'{g}.lid.{i}' for i in range(16)]+[],g,c,strong='steel'); bx('slab',g+'.roof',f,0,0,196.,196.6,20.4,20.4,on=[g+'.s2'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(7,x0,z0,196.6,f.yw+155,on=[g+'.roof'],r=9.6,mast=22,dist=dd)
    # B: three steps with a garden on each
    f=rich_frame('B'); g='u.richB'; o=rich_foot('B',f,g,24.,26.); c=GLASS['B']; stage(g+'.s0',f,0,0,90.,132.,24.,26.,o,g,c,.42); stage(g+'.s1',f,0,2.6,132.,166.,24.,20.8,[g+'.s0'],g,c,.42); o=open_floor(g+'.o1',f,0,4.,166.,5.6,22.,17.5,[g+'.s1'],g,3,3,dd,rn); stage(g+'.s2',f,0,4.,171.6,203.,20.,17.,o,g,c,.42)
    for y,v,L in ((132.2,-10.4,22.),(166.2,-6.4,22.)): [ball(*[f(u,v+rn.uniform(-1,1))[0],y+1.4,f(u,v)[1]],(1.6,1.8,1.6),(.05,.11,.04),0,6,dd) for u in np.linspace(-L/2+2,L/2-2,7)]; rail(f,-L/2,L/2,v-2.2,y,dd); lamp(*[f(0,v)[0],y+3,f(0,v)[1]],(1.,.75,.45),6,dd)
    bx('slab',g+'.roof',f,0,4.,203.,203.6,21.,18.,on=[g+'.s2'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(8,*f(0,4.),203.6,f.yw+160,on=[g+'.roof'],r=9.6,mast=20,dist=dd)
    # C: two thin slabs with air between them, tied by a core and by three bridges of rooms
    f=rich_frame('C'); g='u.richC'; o=rich_foot('C',f,g); c=GLASS['C']; stage(g+'.s0',f,0,0,90.,104.,26.,26.,o,g,c)
    stage(g+'.front',f,0,-7.9,104.,190.,26.,10.2,[g+'.s0'],g,c,.55); stage(g+'.rear',f,0,7.9,104.,190.,26.,10.2,[g+'.s0'],g,c,.38); stage(g+'.top',f,0,7.9,190.,207.,26.,10.2,[g+'.rear'],g,c,.38); bx('shell',g+'.core',f,0,0,104.,190.,8.,5.66,on=[g+'.s0'],mat=0,col=(.42,.41,.40),g=g,dist=dd,strong='mega')
    for y in (122.,146.,171.): [bx('shell',f'{g}.link{int(y)}.{e}',f,e*8.5,0,y,y+7.6,8.8,5.66,on=[g+'.front',g+'.rear'],mat=9,col=(.5,.36,.2),em=1.,g=g,dist=dd,strong='steel') for e in (-1,1)]
    bx('slab',g+'.deck',f,0,-7.9,190.,190.6,27.,11.4,on=[g+'.front'],mat=2,col=PAVE,g=g,dist=dd,walk=True); db(f,-4,-7.9,190.6,190.9,12,5,7,(.02,.10,.14),dist=dd); rail(f,-13,13,-13.4,190.6,dd); bx('slab',g+'.roof',f,0,7.9,207.,207.6,27.,11.4,on=[g+'.top'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(9,*f(0,7.9),207.6,f.yw+165,on=[g+'.roof'],r=9.6,mast=19,dist=dd)
    # D: Mr Tse's. Four storeys of steps inwards, a great cross brace on each face, a gold lantern on top
    f=rich_frame('D'); g='u.richD'; o=rich_foot('D',f,g); c=GLASS['D']; y=90.; 
    for q,(w,h) in enumerate(((26.,34.),(23.4,31.),(20.6,28.),(17.6,20.))):
        stage(f'{g}.s{q}',f,0,0,y,y+h,w,w,o,g,c,.6,trim=(.52,.40,.18)); o=[f'{g}.s{q}']
        for sd in range(4):
            fs=f.by(0,0,90*sd); 
            for a,b_ in ((-1,1),(1,-1)): p=fs(a*(w/2-.4),-w/2-.45); r_=fs(b_*(w/2-.4),-w/2-.45); pipe((p[0],y+.6,p[1]),(r_[0],y+h-.6,r_[1]),.42,(.58,.44,.18))
        y+=h
        if q<3: [ball(*[f(a*(w/2-1.),b_*(w/2-1.))[0],y+.8,f(a*(w/2-1.),b_*(w/2-1.))[1]],(1.1,1.4,1.1),(.05,.11,.04),0,6,dd) for a,b_ in ((-1,-1),(1,-1),(1,1),(-1,1))]
    bx('slab',g+'.roof',f,0,0,y,y+.6,18.6,18.6,on=o,mat=2,col=PAVE,g=g,dist=dd,walk=True); db(f,0,0,y+.8,y+2.6,19.4,19.4,13,(1.,.68,.24),em=1.9,dist=dd); db(f,0,0,y+.6,y+2.8,18.6,18.6,0,(.4,.3,.14),dist=dd); engine(10,*f(0,0),y+.6,f.yw+170,on=[g+'.roof'],r=9.6,mast=18,dist=dd)
    for q in 'ABCD': f=rich_frame(q); MINE.append((f.x,f.z,14.5 if q!='A' else 15.5,79,250))
    # the crowded homes in the gaps between them: rooms that never see the sun
    Q=[(-111.8+.0,-112.4)]+[(-139.2,-141.5),(-166.8,-177.4),(-204.6,-215.4)]
    for q,(za,zb) in enumerate(Q[1:]):
        w=abs(za-zb)-.8; s=sE((za+zb)/2); e=edge('E',s,3)+9.9
        if w<4: w=1.9; continue
        f=on_wall('E',s,e); house(f'u.gap{q}a',f,w,13.,80.,(14,10,16)[q],dist=dd,rn=random.Random(f'gap{q}'),kind='new',lit=.6,fh=2.9,strong='rc'); f=on_wall('E',s,e+13.2); house(f'u.gap{q}b',f,w,11.,80.,(18,15,19)[q],dist=dd,rn=random.Random(f'gapb{q}'),kind='new',lit=.6,fh=2.9,strong='rc',shop=False)
        MINE.append((*f(0,0),w/2+7,80,140))
if part('rich'): four_towers()
# ================================================================================================ 7. Kite Roofs and the Cloud Gardens, on the shelf at 145
KR=None
def kites():
    global KR
    k='E'; rn=random.Random('kites'); dd=21; tiles=((.16,.19,.20),(.22,.13,.10),(.13,.17,.15),(.25,.20,.16))
    # the great court: a low row with the long ridge on it, a yard 12 m wide with a market floor six metres up, and a tall row behind
    z0,z1=-244.,-181.; n=7; W_=(z1-z0)/n; wd=lambda s,d,b=B[k]:min(1.,math.dist(b.at(s-1,d),b.at(s+1,d))/2)*W_
    for i in range(n):
        z=z0+(i+.5)*W_; s=sE(z); e=edge(k,s,4); Wf,Wy=wd(s,e+8.6),wd(s,e+24.7); f=on_wall(k,s,e+8.6); id=f'u.kite{i}'; n_p=len(P); bx('foundation',id+'.legs',f,0,5.,112.,145.1,Wf-.02,(9.8 if i in (1,2,3,4) else 6.),on='rock',col=CONC,g=id,dist=dd); op_=i in (1,2,3,4)                                   # the gap between the third and the fourth tower is just here: 20 m of open sky and valley
        if op_:
            fin=[]
            for e_ in (-1,1):
                if (i,e_) in ((1,1),(4,-1)): fin+=[bx('wall',f'{id}.fin{e_}{q}',f,e_*(Wf/2-.85),v,145.1,152.1,4.,1.2,yaw=90,on=[id+'.legs'],col=(.42,.38,.32),g=id,dist=dd) for q,v in enumerate((2.,8.))]          # thick at the two ends of the opening, only posts in between
                else: fin+=[bx('column',f'{id}.fin{e_}{q}',f,e_*(Wf/2-.65),v,145.1,152.1,.9,1.3,on=[id+'.legs'],col=(.42,.38,.32),g=id,dist=dd) for q,v in enumerate((.9,5.,9.1))]
            bx('slab',id+'.over',f,0,5.,152.1,153.85,Wf-.02,10.,on=fin,col=(.42,.38,.32),g=id,dist=dd); house(id,f,Wf-.02,10.,153.85,5,on=[id+'.over'],dist=dd,rn=random.Random(id),kind='new',lit=.6,fh=2.95,top='none',strong='rc',back=True,dens=1.2,shop=False)
        else: house(id,f,Wf-.02,10.,145.,8,on=[id+'.legs'],dist=dd,rn=random.Random(id),kind='new',lit=.6,fh=2.95,top='none',strong='rc',back=True,dens=1.2)
        Y=145+8*2.95+.5
        for q_ in P[n_p:]: q_['g']='u.kiterow'                 # one long building with shared walls between the houses: seven thin ones side by side blew over
        pitch(f,0,5.,Y,Wf+.05,11.6,3.8,dd,tiles[0],8,False); db(f,0,5.,Y+3.6,Y+4.05,Wf,3.,3,(.24,.12,.08),dist=dd); WALK.append((*[f(0,5)[0],Y+4.05,f(0,5)[1]],Wf/2,1.5,f.yw,dd,id+'.ridge')); MINE.append((*f(0,5),7,145,175))
        if i%7 in (1,2,3,4,5,6): a=f(-Wf/2,5.); pipe((a[0],Y+4,a[1]),(a[0],Y+7.4,a[1]),.11,(.5,.08,.05)); lantern(a[0],Y+7.5,a[1],.3,i=1.8,d=dd)
        if i in(2,5): db(f,2,7.,Y+1.5,Y+6.4,1.3,1.1,0,(.30,.15,.11),dist=dd)
        g=on_wall(k,s,e+30.8); nf=min((12,13,11,13,12,14,11)[i],int(wd(s,e+42)*2.1)); n_p=len(P); bx('foundation',f'u.tall{i}.foot',g,0,6.,139.,145.1,wd(s,e+42)-.02,13.,on='rock',col=CONC,g=f'u.tall{i}',dist=dd); house(f'u.tall{i}',g,wd(s,e+42)-.02,12.,145.,nf,on=[f'u.tall{i}.foot'],dist=dd,rn=random.Random(f'tall{i}'),kind='new',lit=.6,fh=2.9,strong='rc',back=True,dens=1.2,shop=True); MINE.append((*g(0,5),7,145,145+nf*3))
        for q_ in P[n_p:]: q_['g']='u.tallrow'
        m=on_wall(k,s,e+18.6); MINE.append((*m(0,6.1),6.5,145,152)); id=f'u.yard{i}'                                 # the market floor across the yard, on its own columns
        if i in (5,):                                       # over the rest there is only sky
            for a in (-1,1):
                for v in (1.4,6.1,10.8): (bx('foundation',f'{id}.pad{a}{int(v)}',m,a*(Wy/2-1.2),v,143.,145.,2.,2.,on='rock',col=CONC,g=id,dist=dd),bx('column',f'{id}.c{a}{int(v)}',m,a*(Wy/2-1.2),v,145.,150.2,.6,.6,on=[f'{id}.pad{a}{int(v)}'],col=OLD,g=id,dist=dd))
                bx('beam',f'{id}.b{a}',m,a*(Wy/2-1.2),6.1,150.2,150.9,11.6,.5,yaw=90,on=[f'{id}.c{a}{int(v)}' for v in (1.4,6.1,10.8)],col=OLD,g=id,dist=dd,strong='steel')
            bx('slab',id,m,0,6.1,150.9,151.25,Wy-.6,11.9,on=[f'{id}.b-1',f'{id}.b1'],mat=2,col=PAVE,g=id,dist=dd,walk=True); [ (db(m,u,v,151.2,153.7,2.6,1.8,8,WOOD,p=(1.3,),dist=dd,seed=i*5+int(v)),db(m,u,v,153.8,153.95,3.6,3.,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06),(.14,.24,.15))),em=.15,dist=dd),lamp(*[m(u,v)[0],154.4,m(u,v)[1]],i=4,d=dd)) for u,v in ((-2,3),(2,9))]; people(m,-Wy/2,Wy/2,1,11,151.2,3,rn)
        n0=len(DR); patched(m,Wy+.3,-10.4 if op_ else 0.,9.,145.05,dd,rn); patched(m,Wy+.3,9.,12.3,145.2,dd,rn)      # the yard is a market: food carts, card tables, stools, and along the open side the kite makers. The shop side is one step up
        b1=life.Bay(lambda u,d:m(u,d),145.05,m.yw,dd,rn); b2=life.Bay(lambda u,d:m(-u,12.2-d),145.2,m.yw+180,dd,rn); b1.box(0,.012,8.55,(Wy,.024,.26),12,(.015,.015,.015)); [b1.box(-Wy/2+.2+q*.34,.026,8.55,(.05,.03,.27),3,(.24,.24,.24)) for q in range(int(Wy/.34))]
        for u in (-Wy*.34,0,Wy*.34): (life.cart if rn.random()<.75 else life.table)(b2,u,1.15)
        for u in (-Wy*.2,Wy*.24): rn.choice((life.crates,life.plant,life.bucket,life.gas))(b2,u,.45); op_ or rn.choice((life.crates,life.plant,life.gas))(b1,u,.45)
        for u in np.arange(-Wy*.42,Wy*.42,1.7): rn.random()<.36 and life.body(b2,u,rn.uniform(2.2,2.7),turn=rn.uniform(0,360))
        if not op_: [(life.cart if rn.random()<.7 else life.table)(b1,u,1.15) for u in (-Wy*.34,0,Wy*.34)] if i<6 else [life.table(b1,-Wy*.3,1.),life.plant(b1,Wy*.3,.5)]
        else:
            rail(m,-Wy/2,Wy/2,-10.2,145.05,dd,(.42,.09,.05)); i==4 and kite_rack(b1,0.,-1.2,rn,min(3.4,Wy-2.2)); rn.random()<2 and life.plant(b1,Wy*.40,-9.4)
            for u in np.arange(-Wy*.4,Wy*.4,2.4): rn.random()<.55 and (life.body(b1,u,-9.5,turn=180) if rn.random()<.6 else leaning(b1,u,-9.6,0))
            x,z=m(0,-10.2)
            i==2 and kite(x,146.1,z,x-74.,206.,z+9.,rn,dd)                  # one, far up over the valley
        if i==2:                                             # the kite mender: a wide low table with one kite flat on it, paste, paper, somebody bent over it and a child who waits
            b1.box(-1.2,.66,2.6,(3.1,.05,2.3),11,(.38,.23,.11)); [b1.rod((-1.2+e,0,2.6+g),(-1.2+e,.65,2.6+g),.035,11,(.38,.23,.11)) for e in (-1.4,1.4) for g in (-1.,1.)]; paper_kite(b1,-1.3,.70,2.6,1.65,rn,flat=True); b1.rod((-.35,.69,2.3),(-.35,.80,2.3),.08,12,(.6,.58,.5)); [b1.rod((-2.2+q*.05,.70,2.1),(-1.1+q*.05,.70,2.2+q*.04),.012,11,(.62,.46,.2)) for q in range(4)]
            life.body(b1,-1.5,3.55,busy=True,turn=180); life.sitter(b1,-2.8,2.5); child(b1,-.2,3.6,215); child(b1,1.7,4.4,300); paper_kite(b1,1.45,1.05,4.6,.7,rn,turn=25); leaning(b1,3.35,1.2,0) ; life.body(b1,2.6,4.7,turn=200)
        if i==4: cards(b1,-.6,5.6); life.body(b1,2.9,3.4,turn=20)
        if i in (0,3): cards(b1,rn.uniform(-1.4,1.4),4.6)
        if i==5: life.table(b1,rn.uniform(-1.4,1.4),4.9)
        for _ in range(3): life.body(b1,rn.uniform(-Wy*.4,Wy*.4),rn.uniform(6.6,7.6),turn=rn.choice((80,100,265,280,0,180))) if i!=2 else 0
        LIFE.append((n0,len(DR)))
        for u in ((-Wy*.36,-Wy*.12,Wy*.12,Wy*.36) if i==5 else ()): lantern(*[m(u,6.)[0],149.1,m(u,6.)[1]],.36,i=3.,d=dd)
        if i in (0,1,2,3,4):                                 # strings of flags and a few lanterns across the open part
            for u in (-2.6,1.8): a_,c_=m(u,0),m(u,12.2); rope((a_[0],152.,a_[1]),(c_[0],153.,c_[1]),1.1,.012); [db(m,u,v,152.-4*1.1*(v/12.2)*(1-v/12.2)+v/12.2-.42,152.-4*1.1*(v/12.2)*(1-v/12.2)+v/12.2,.36,.02,14,rn.choice(SUN),dist=dd,yaw=90) for v in np.arange(.7,11.8,.62)]
        op_ or db(m,0,.35,146.6,148.6,2.6,.2,4,rn.choice(NEON[:5]),dist=dd,seed=i*3+400); 0
        for y in (158,164,170,176): 
            if rn.random()<.75: a,b_=m(rn.uniform(-3,3),0),m(rn.uniform(-3,3),12.); rope((a[0],y,a[1]),(b_[0],y+1,b_[1]),.8,.03); [db(m,rn.uniform(-.2,.2)+0,v,y-1.3,y-.3,.5,.05,14,rn.choice(CLOTH),90,dist=dd) for v in np.arange(2,11,.8)]
        i==5 and lamp(*[m(0,6)[0],148.5,m(0,6)[1]],(1.,.5,.2),6,dd); lamp(*[m(0,6)[0],162,m(0,6)[1]],(1.,.7,.4),5,dd)
    # the engine house at the ridge's south end, and engine 4 with the cable that crosses the whole valley
    s=sE(-175.6); f=on_wall(k,s,edge(k,s,4)+8.6); id='u.enginehouse'; bx('foundation',id+'.legs',f,0,5.,112.,145.1,7.,8.,on='rock',col=CONC,g=id,dist=dd); house(id,f,9.6,10.4,145.,8,on=[id+'.legs'],dist=dd,rn=random.Random(id),kind='old',lit=.5,fh=2.95,top='none',strong='rc',back=True); Y=145+8*2.95+.5; bx('slab',id+'.roof',f,0,5.2,Y,Y+.6,10.4,11.2,on=[id],mat=2,col=PAVE,g=id,dist=dd,walk=True); engine(4,*f(0,5.2),Y+.6,f.yw+150,on=[id+'.roof'],r=9.6,mast=17,dist=dd); MINE.append((*f(0,5),7,145,200))
    for q in sorted((P[IX[f'u.engine4.pad{q}']] for q in range(4)),key=lambda q:q['c'][0])[:2]: q['rho']=24.5+330./(q['size'][0]*q['size'][1]*q['size'][2]); q['cable']=330.      # the two cables over the valley pull 434 kN level, which presses these two feet down by 330 kN each (boltsum.py). The tester knows no level pull: the bolts of the other two are a sum by hand
    q=P[IX['u.engine4']]; q['rho']=(q.get('rho') or 10.)+72./(q['size'][0]*q['size'][1]*q['size'][2]); q['cable']=72.      # and they hang on the head with 72 kN
    a=f(0,5.2); d=on_wall('W',DOOR['s'],inv('W',DOOR['s'],DOOR['y'])-1.2)(0,0); rope((a[0],Y+15.,a[1]),(d[0],DOOR['y']+11.,d[1]),16.,.30,(.05,.05,.05),40); KR=(a,Y)
    o=(f(1.9,5.2)[0]-a[0],f(1.9,5.2)[1]-a[1]); A2=(a[0]+o[0],Y+7.2,a[1]+o[1]); D2=(d[0]+o[0],DOOR['y']+8.6,d[1]+o[1]); rope(A2,D2,13.,.13,(.05,.05,.05),40)      # the second wire, under the engine's own cable and 2 m to one side: open lift cars run on it
    dress((A2[0],A2[1],A2[2]),(1.6,1.6,.5),f.yw+90,3,(.4,.1,.06),dist=dd)
    for t in (.07,.34,.62,.90):
        x=A2[0]+(D2[0]-A2[0])*t; z=A2[2]+(D2[2]-A2[2])*t; yy=A2[1]+(D2[1]-A2[1])*t-4*13.*t*(1-t); yw=math.degrees(math.atan2(-(D2[2]-A2[2]),D2[0]-A2[0])); fc=F(x,z,yw); pipe((x,yy,z),(x,yy-2.2,z),.09,(.12,.12,.12)); dress((x,yy,z),(1.1,.4,.3),yw,3,(.3,.3,.3),dist=dd)
        db(fc,0,0,yy-4.8,yy-4.6,3.,1.9,11,(.22,.14,.08),dist=dd); db(fc,0,0,yy-2.3,yy-2.1,3.3,2.2,3,(.50,.07,.05),dist=dd); [db(fc,0,e*.92,yy-4.6,yy-3.6,3.,.06,3,(.55,.40,.10),t=3,p=(.6,0),dist=dd) for e in (-1,1)]; [db(fc,u,e*.92,yy-4.6,yy-2.3,.09,.09,0,(.5,.07,.05),dist=dd) for u in (-1.4,1.4) for e in (-1,1)]; lamp(x,yy-2.7,z,i=2.6,d=dd); person(x+.5,yy-4.6,z,rn)
    # roofs that step down to the south, no two at one height, planks between them; and the kites
    q=0; z=-169.
    while z<-34.:
        for row,(v,dp) in enumerate(((8.8,8.),(18.6,9.),(29.4,8.6),(39.4,8.))):
            w=rn.choice((7.,8.,9.,10.)); s=sE(z+4.5) if z<-60 else at_z('E',z+4.5+38); m=s; f=on_wall(k,m,edge(k,m,4)+v)
            if edge(k,m,4)+v+dp>back(k,m,4)-14 or f(0,4)[0]>203 or math.hypot(f(0,4)[0]-229,f(0,4)[1]+126)<33: continue
            cable_cut=z<-164; nf=rn.choice((2,3,3,4,5)) if row<2 else rn.choice((3,4,5,6)); nf=min(nf,4) if -139<z<-112 else nf; h=nf*2.9+.5
            if hit(f,-w/2,w/2,.1,dp,145.4,145+h+1) or taken(*f(0,dp/2),w/2,145,145+h) or any(abs(float(ground(*f(u_*w/2,v_*dp)))-145)>.6 for u_ in (-1,-.5,0,.5,1) for v_ in (.04,.35,.65,.96)): continue
            id=f'u.kr{q}'; q+=1; house(id,f,w,dp,145.,nf,dist=None,rn=random.Random(id),kind='old',fh=2.9,top='pitch',lit=.6,back=row%2==0); MINE.append((*f(0,dp/2),w/2,145,145+h))
            if row==0: pass
            if rn.random()<.12: x,zz=f(rn.uniform(-2,2),dp/2); H=rn.uniform(16,34); tx,tz=x+rn.uniform(-24,4),zz+rn.uniform(-10,10); kite(x,145+h+3,zz,tx,145+h+H,tz,rn,dd)
        z+=9.6
    for i in range(2): f=on_wall(k,sE(-232+i*31),edge(k,sE(-232+i*31),4)+13.6); x,z=f(0,0); kite(x,172.5,z,x-rn.uniform(10,34),rn.uniform(188,226),z+rn.uniform(-14,16),rn,dd)
def kite(x,y,z,x1,y1,z1,rn,dd):
    c=rn.choice(((.80,.08,.06),(.90,.55,.06),(.06,.40,.55),(.85,.80,.70),(.10,.50,.25),(.65,.10,.40))); rope((x,y,z),(x1,y1,z1),2.5,.035,(.5,.5,.45),7); s=rn.uniform(1.5,2.9); yw=rn.uniform(-40,40)+90
    for q in range(5): t=(q-2)/2.; dress((x1,y1+t*s*.9,z1),(s*2*(1-abs(t))*.95+.25,s*.48,.08),yw,14,c,dist=dd)
    p=(x1,y1-s*.9,z1)
    for q in range(5): n_=(p[0]+rn.uniform(-.7,.7),p[1]-1.,p[2]+rn.uniform(-.7,.7)); pipe(p,n_,.07,c,14); p=n_
if part('kites'): kites()
GA=dict(u=27.,v=32.,y=162.,y2=172.); 
def garden_block(name,f,nu,nv,bu,bv,lv,dd=25,stone=(.62,.60,.55),cross=()):
    """white stone arcades with a garden on the roof: solid rooms at the back that take the wind, one open row of arches in front of them"""
    N=len(lv)-1; U=[(i-nu/2)*bu for i in range(nu+1)]; V=[j*bv for j in range(nv+1)]; g=name; W_=U[-1]-U[0]+1.6; vb=(V[1]+V[-1])/2; Db=V[-1]-V[1]
    for i,u in enumerate(U): bx('foundation',f'{g}.leg{i}.0',f,u,0,lv[0]-14,lv[0]+.2,2.4,2.4,on='rock',col=CONC,g=g,dist=dd)
    bx('foundation',f'{g}.raft',f,0,vb,lv[0]-10,lv[0]+.2,W_,Db,on='rock',col=CONC,g=g,dist=dd)
    for l in range(N):
        y0,y1=lv[l],lv[l+1]; z0=y0+(.2 if not l else 0); t=1.35+.12*(N-1-l); C=lambda i:f'{g}.c{l}.{i}'; bw=(lambda i:f'{g}.c{l-1}.{i}') if l else (lambda i:f'{g}.leg{i}.0'); under=f'{g}.f{l-1}.body' if l else f'{g}.raft'; body=f'{g}.body{l}'
        bx('shell',body,f,0,vb,z0,y1-.6,W_,Db,on=[under],mat=1,col=stone,em=.5,g=g,dist=dd,strong='rc')
        bx('slab',f'{g}.f{l}.body',f,0,vb,y1-.6,y1,W_,Db,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for i,u in enumerate(U): bx('column',C(i),f,u,0,z0,y1-.6,t,t,on=[bw(i)],col=stone,g=g,dist=dd); i in cross and bx('wall',f'{g}.cross{l}.{i}',f,u,(t/2+V[1])/2,z0,y1-.6,V[1]-t/2,.9,yaw=90,on=[under if l==0 else f'{g}.cross{l-1}.{i}'],col=stone,g=g,dist=dd)
        for i in range(nu): bx('slab',f'{g}.f{l}.{i}.0',f,U[i]+bu/2,(V[1]-t/2)/2,y1-.6,y1,bu+.02,V[1]+t/2,on=[C(i),C(i+1),body],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')
        ah=min(bu*.5,(y1-y0)*.42)
        for i in range(nu): db(f,U[i]+bu/2,-.1,y1-1.6-ah,y1-.6,bu,1.1,0,stone,t=1,p=(bu/2-t/2,0,ah-.5),dist=dd); x,z=f(U[i]+bu/2,3); lamp(x,y1-3,z,(1.,.72,.42),5,dd,18.)
        ah=min(bv*.5,(y1-y0)*.42)
        for e,u in ((0,U[0]-.1),(1,U[-1]+.1)): db(f,u,V[0]+bv/2,y1-1.6-ah,y1-.6,bv,1.1,0,stone,yaw=90,t=1,p=(bv/2-t/2,0,ah-.5),dist=dd)
        db(f,0,-.9,y1-.55,y1+.0,U[-1]-U[0]+2.4,.9,0,stone,dist=dd)
    return U,V
LAWN=(.075,.17,.045)
LAWN_S,LAWN_IN=949.,6.1
def gardens():
    global LASTLAWN
    rn=random.Random('cloud'); dd=25; white=(.74,.73,.70)
    # the first garden: across the bridge from the ballroom
    s=sE(-129.4); f=on_wall('E',s,206.6-B['E'].at(s,0)[0]); U,V=garden_block('u.gardenA',f,4,4,6.6,7.2,[145.,153.,162.],dd,cross=(2,))
    db(f,-1,9.5,162.,162.35,20,16,6,LAWN,dist=dd); db(f,9.5,8,162.,162.12,4.,18,2,(.55,.53,.48),dist=dd); db(f,0,14,162.36,162.46,1.4,24,2,(.55,.53,.48),dist=dd,yaw=90)
    for u,v in ((-10,3),(-10,16),(6,4),(-3,17),(5,17)): tree(*[f(u,v)[0],162.,f(u,v)[1]],rn,1.1)
    g2=on_wall('E',s,206.6-B['E'].at(s,0)[0]+19.); garden_block('u.gardenA2',F(*f(0,21.8),f.yw),4,1,6.6,6.8,[162.,172.],dd) if 0 else None
    tea=f.by(-2.4,20.); bx('shell','u.teahouse',tea,0,3.2,162.,166.,9.,6.,on=['u.gardenA.f1.body'],mat=11,col=(.34,.12,.07),em=.9,g='u.teahouse',dist=dd,strong='rc'); pitch(tea,0,3.2,166.,11,7.,3.,dd,(.12,.17,.15)); rail(f,-13,13,-.5,162,dd,(.7,.68,.62)); rail2(f,0,28,-13.2,162,dd,(.7,.68,.62)); rail2(f,0,28,13.2,162,dd,(.7,.68,.62)); people(f,-10,10,2,20,162.,6,rn)
    # the cells: three iron doors in the lowest tier, at the foot of the garden stair
    for u in (-9.9,-3.3,9.9): (db(f,u,-.2,145,152.4,5.2,.6,0,(.36,.35,.34),dist=dd),db(f,u,-.6,145,148.2,1.5,.2,3,(.16,.17,.18),dist=dd)) if u!=-3.3 else [db(f,u+e_*1.8,-.2,145,152.4,1.6,.6,0,(.36,.35,.34),dist=dd) for e_ in (-1,1)]+[db(f,u,-.2,148.,152.4,2.,.6,0,(.36,.35,.34),dist=dd)]; lamp(*[f(u,-1.6)[0],149,f(u,-1.6)[1]],(.7,.85,1.),3,dd)
    # the bridge from the ballroom
    fa=rich_frame('A'); x0,z0=fa(0,0); a=(x0+17.4,z0); c=f(z0*-1-(-f.z),0); c=(f(0,0)[0]+7.1,z0); truss('u.cloudbridge',a,c,162.,4.4,4.4,['u.richA.fl3.0','u.gardenA.f1.body'],dist=dd); (lambda q:(q.pop('pin',0),q.pop('fix',0),q.update(on=['u.richA.fl3.0','u.cloudbridge.pier'],pin=['u.cloudbridge.pier'],clear=['u.gardenA*'],rho=2.)))(P[IX['u.cloudbridge']]); fp=F(211.,z0,90.); bx('foundation','u.cloudbridge.foot',fp,0,0,142.,145.,8.,5.,on='rock',col=CONC,g='u.cloudbridge',dist=dd); bx('wall','u.cloudbridge.pier',fp,0,0,145.,157.6,4.4,1.4,on=['u.cloudbridge.foot'],fix=['u.cloudbridge.foot'],clear=['u.gardenA*'],mat=0,col=white,g='u.cloudbridge',dist=dd); fb=F((a[0]+c[0])/2,(a[1]+c[1])/2,math.degrees(math.atan2(-(c[1]-a[1]),c[0]-a[0]))); Lb=math.dist(a,c)      # 47 m long, so its ends must be free to turn: cast into the house they tore. It stands pinned on a pier of its own on the rock, inside the open gallery of the garden's house, and lies loose on the tower's floor
    for q in range(10):
        u=-Lb/2+3+q*(Lb-6)/9; [db(fb,u,e*2.,162.,165.1,.2,.2,0,(.50,.07,.05),dist=dd) for e in (-1,1)]; db(fb,u,0,165.1,165.35,.24,4.6,0,(.50,.07,.05),dist=dd); lantern(*[fb(u,0)[0],164.5,fb(u,0)[1]],.3,i=1.8,d=dd)
        if q<9 and q%3!=1: db(fb,u+1.9,1.75,162.,162.55,2.6,.7,0,(.60,.58,.53),dist=dd); [ball(*[fb(u+1.9+k,1.75)[0],162.95,fb(u+1.9+k,1.75)[1]],(.6,.55,.45),rn.choice(((.06,.14,.05),(.40,.08,.10),(.09,.16,.05))),0,6,dd) for k in (-.8,.1,.9)]
        if q in(1,4,7): db(fb,u+1.6,-1.5,162.8,162.95,1.8,.8,11,WOOD,dist=dd); db(fb,u+1.6,-1.5,164.4,164.5,2.6,1.8,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06))),dist=dd); people(fb,u+.6,u+2.6,-.6,.8,162.,3,rn)
    for e in (-1,1): db(fb,0,e*2.,165.35,165.5,Lb-5,.24,0,(.50,.07,.05),dist=dd)
    print('ballroom bridge',round(math.dist(a,c)-9.6,1),'m')
    # the last lawn: three tiers of white arches on the lip, a lawn on the roof, a pool cut into its edge
    s=LAWN_S; e=edge('E',s,4); q0,q1=(B['E'].at(s+q,edge('E',s+q,4)) for q in (-14,14)); yw=math.degrees(math.atan2(-(q1[1]-q0[1]),q1[0]-q0[0])); ex=B['E'].at(s,e); f=F(ex[0],ex[1],yw).by(0,LAWN_IN); U,V=garden_block('u.lastlawn',f,5,3,6.8,6.2,[145.,154.,163.,172.],dd); LASTLAWN=f; Y=172.
    db(f,3.6,9.4,Y,Y+.4,26.6,18.,6,LAWN,dist=dd); db(f,-13.2,8,Y,Y+.2,6.6,19,2,(.60,.58,.53),dist=dd); db(f,-13.4,4.2,Y+.02,Y+.42,8.4,8.6,0,(.70,.69,.66),dist=dd); db(f,-13.4,4.2,Y+.3,Y+.46,7.6,7.8,7,(.02,.05,.06),dist=dd)
    for u,v in ((8,14),(15,15),(14,3)): tree(*[f(u,v)[0],Y,f(u,v)[1]],rn,1.5)
    db(f,2,18.4,Y,Y+3.4,31,.5,0,white,dist=dd); db(f,2,18.4,Y+3.4,Y+3.7,31.6,1.1,3,(.10,.14,.13),dist=dd); rail(f,-8.6,17,-.5,Y,dd,(.7,.68,.62)); [lamp(*[f(u,17)[0],Y+2.6,f(u,17)[1]],(1.,.8,.55),3.6,dd) for u in (-6,4,14)]
    # the footbridge: two metres wide, from the first garden's upper stair to the last lawn, over the cable car's roof
    c=f(U[-1]+.2,V[-1]-3.); g=on_wall('E',sE(-129.4),206.6-B['E'].at(sE(-129.4),0)[0]); a=g(-13.6,25.); st=g.by(-10.,21.); id='u.gardenstair'
    bx('shell',id+'.pier',st,0,4.2,161.4,171.,5.4,7.,on=['u.gardenA.body1'],fix=['u.gardenA.body1'],clear=['u.gardenA.f1.body'],mat=0,col=white,g=id,dist=dd,strong='rc'); bx('slab',id,st,.76,4.2,171.,171.6,5.08,8.2,on=[id+'.pier'],mat=2,col=PAVE,g=id,dist=dd,walk=True)
    v_=6.6; bx('wall',id+'.pier2',st,12.02,v_,162.,166.5,1.9,2.2,on=['u.gardenA.f1.body'],fix=['u.gardenA.f1.body'],mat=0,col=white,g=id,dist=dd); bx('slab',id+'.half',st,12.02,v_,166.5,166.8,1.9,2.2,on=[id+'.pier2'],fix=[id+'.pier2'],mat=2,col=PAVE,g=id,dist=dd,walk=True)      # two flights of 27 steps past the teahouse, a landing between them
    realflight(id+'.f1',st(12.97+7.3,v_),st(12.97,v_),162.,166.8,2.,['u.gardenA.f1.body',id+'.half'],dd,(-1,1),clear=[id+'.pier2']); realflight(id+'.f2',st(11.07,v_),st(3.3,v_),166.8,171.6,2.,[id+'.half',id],dd,(-1,1),clear=[id+'.pier',id+'.pier2'])
    # a nose of the hill stands in the straight line, 145 to 205 m high near z -106: the bridge goes round it on the valley's side and turns 24 degrees on its middle pier, where there is a small landing
    a=(229.6,a[1]); m=(227.3,(a[1]+c[1])/2-.6); un=lambda p,q:((q[0]-p[0])/math.dist(p,q),(q[1]-p[1])/math.dist(p,q)); u1,u2=un(a,m),un(m,c); a=(a[0]-u1[0]*1.65,a[1]-u1[1]*1.65)      # the bridge's end goes 0.7 m into the pier under the landing
    ub=un((0,0),(u1[0]+u2[0],u1[1]+u2[1])); hb=1.3; r_=hb+.03+1.1*abs(u1[0]*ub[1]-u1[1]*ub[0]); m1=(m[0]-u1[0]*r_,m[1]-u1[1]*r_); m2=(m[0]+u2[0]*r_,m[1]+u2[1]*r_); fm=F(m[0],m[1],math.degrees(math.atan2(-ub[1],ub[0]))); gy=float(ground(*m)); fp='u.footbridge.pier'
    bx('foundation','u.footbridge.foot',fm,0,0,gy-4,gy+1,9.,9.,on='rock',col=CONC,g=fp,dist=dd); bx('wall',fp,fm,0,0,gy+1,169.4,4.8,4.2,on=['u.footbridge.foot'],col=white,g=fp,dist=dd); bx('foundation','u.footbridge.mid',fm,0,0,169.4,171.6,2*hb,2.6,on=[fp],fix=[fp],mat=2,col=PAVE,g=fp,dist=dd,walk=True)
    truss('u.footbridge.a',a,m1,171.6,2.2,2.2,[id+'.pier',fp],dist=dd); P[IX['u.footbridge.a']].update(pin=[id+'.pier',fp],clear=[id,'u.footbridge.mid'],rho=2.8); truss('u.footbridge.b',m2,c,171.6,2.2,2.2,[fp,'u.lastlawn.f2.body'],dist=dd); P[IX['u.footbridge.b']].update(on=[fp,'u.lastlawn.body2'],pin=['u.lastlawn.body2',fp],clear=['u.lastlawn.f2.body','u.lastlawn.body2','u.footbridge.mid'],rho=2.8); print('footbridge',round(math.dist(a,m1),1),'+',round(math.dist(m2,c),1),'m, highest rock under it',round(max(float(ground(p[0]+(q[0]-p[0])*t+n*(q[1]-p[1])/math.dist(p,q)*1.3,p[1]+(q[1]-p[1])*t-n*(q[0]-p[0])/math.dist(p,q)*1.3)) for p,q in ((a,m1),(m2,c)) for t in np.linspace(0,1,60) for n in (-1,0,1))))
    for e,o in ((-1,'u.footbridge.a'),(1,'u.footbridge.b')): bx('slab',f'u.footbridge.plate{e}',fm,e*(hb+.1),0,171.6,171.65,1.1,2.2,on=['u.footbridge.mid',o],pin=['u.footbridge.mid'],mat=3,col=(.30,.30,.29),g=f'u.footbridge.plate{e}',dist=dd,walk=True,strong='steel'); realrail(f'u.footbridge.rail{e}',fm(-hb+.05,e*1.25),fm(hb-.05,e*1.25),171.6,171.6,'u.footbridge.mid',dd,(.7,.68,.62))
    # villas and walled lawns behind the kite roofs, up to the edge of the cube
    for q,(x,z,w,d,h,t) in enumerate(((219,-232,15,12,13,1),(238,-222,13,15,18,0),(221,-205,14,13,9,1),(240,-192,14,12,14,1),(222,-178,15,12,17,0),(240,-166,13,14,10,1),(221,-152,14,9,8,1),(241,-146,12,10,19,0))):
        g=F(x,z,-90+(q%3-1)*4); id=f'u.villa{q}'; bx('foundation',id+'.foot',g,0,0,142,145.8,w+1.5,d+1.5,on='rock',col=white,g=id,dist=dd); bx('shell',id,g,0,0,145.8,145.8+h,w,d,on=[id+'.foot'],mat=9 if q%2 else 1,col=white if q%2==0 else (.5,.52,.5),em=.5,g=id,dist=dd,strong='rc'); pitch(g,0,0,145.8+h,w+2.4,d+2.4,3.6,dd,(.10,.15,.14)) if t else [ball(*[g(a*w*.3,b_*d*.3)[0],145.8+h+1.2,g(a*w*.3,b_*d*.3)[1]],(1.8,1.7,1.8),(.05,.11,.04),0,6,dd) for a in (-1,1) for b_ in (-1,1)]
        db(g,0,d/2+4.5,145,145.3,w+5,7,6,LAWN,dist=dd); db(g,0,d/2+8.3,145,147.8,w+6,.4,0,white,dist=dd); db(g,0,d/2+8.3,147.8,148.1,w+6.4,1.,3,(.10,.14,.13),dist=dd); lamp(*[g(0,d/2+3)[0],148,g(0,d/2+3)[1]],(1.,.8,.55),4,dd); tree(*[g(w*.4,d/2+4)[0],145,g(w*.4,d/2+4)[1]],rn,1.2); MINE.append((x,z,max(w,d)/2+5,145,170))
    for c_ in ('u.gardenA','u.lastlawn'): pass
if part('gardens'): gardens()
# ================================================================================================ 8. the moving stairs: from the station street to the bridge's east end
def movers():
    k='E'; rn=random.Random('movers'); b=B[k]; s1=at_z('E',-104)-8.2; run=34.6; s0=s1-42.; lv=[0.,20.,40.,60.,80.]; dd=3; name='u.mover'; nb=6; w=(s1-s0)/nb
    df=lambda s:front(k,s,1.); m=(s0+s1)/2; red=(.50,.07,.05); MINE.append((*b.at(m,df(m)+6),20,0,81))
    # four blocks of homes, one on the other, each with a covered street through the storey at its top
    for i in range(nb):
        s=s0+(i+.5)*w; d0=df(s); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,.5))-d0); below=bx('foundation',f'{name}.foot{i}',f,0,dep(0)/2,-3.,.2,L,dep(0),on='rock',col=CONC,g=name,dist=dd); last=[below]
        for q in range(4):
            y=lv[q]+(.2 if not q else 0); y7,y13,y20=lv[q]+7.,lv[q]+13.6,lv[q]+20.; col=rn.choice(HOME)
            a=bx('shell',f'{name}.{q}.{i}.a',f,0,dep(y)/2,y,y7,L,dep(y),on=last,mat=1,col=col,em=.5,g=name,dist=dd,strong=('mega','mega','steel','steel')[q]); c=bx('shell',f'{name}.{q}.{i}.b',f,0,dep(y7)/2,y7,y13,L,dep(y7),on=[a],mat=1,col=rn.choice(HOME),em=.5,g=name,dist=dd,strong=('mega','mega','steel','steel')[q])
            fl=bx('slab',f'{name}.{q}.{i}.street',f,0,dep(y7)/2,y13,y13+.4,L,dep(y7),on=[c],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); D=dep(y13); r=5.
            h=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+D)/2,y13+.4,y20-.5,L,D-r,on=[fl],mat=1,col=col,em=.6,g=name,dist=dd,strong=('mega','rc','steel','steel')[q]); p=bx('shell',f'{name}.{q}.{i}.pier',f,0,.95,y13+.4,y20-.5,3.4,1.9,on=[fl],mat=0,col=CONC,g=name,dist=dd,strong='mega')
            t=bx('slab',f'{name}.{q}.{i}.over',f,0,D/2,y20-.5,y20,L,D,on=[h,p],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); last=[t]
            shopfront(f.by(0,r),h,L-.1,y13+.4,5.6,dd,rn,3.1,lift=0); g_=f.by(0,0); mess(g_,L,lv[q]+4.,y13-.3,0,dd,rn); grow(g_,L,lv[q]+4.,y13-.3,0,f.yw,dd,rn,.8)
    for q in range(4):
        up=1 if q%2==0 else -1; y0=lv[q]; n=22; a0=m-up*run/2
        for i in range(n):
            t=(i+.5)/n; s=a0+up*run*t; f=on_wall(k,s,df(s)); y=y0+20*t; L=run/n+.06; db(f,0,-1.5,y-.75,y-.1,L,2.5,2,(.22,.22,.23),dist=dd); db(f,0,-1.5,y+2.9,y+3.1,L,3.1,3,red,dist=dd); db(f,0,-2.7,y-.1,y+1.1,L,.09,13,(1.,.72,.36),em=.45,dist=dd)
            if i%4==0: db(f,0,-2.7,y+1.,y+3.,.12,.12,0,(.3,.06,.04),dist=dd); db(f,0,-.5,y-2.2,y-.7,.4,2.6,0,(.25,.24,.23),dist=dd); lamp(*[f(0,-1.6)[0],y+2.5,f(0,-1.6)[1]],(1.,.68,.34),4.6,dd)
            if i%5==2: x,z=f(0,-1.5); person(x,y,z,rn); WALK.append((x,y,z,L*2.5,1.2,f.yw,dd,f'{name}.flight{q}'))
        for t in (0,1): s=a0+up*run*t; f=on_wall(k,s,df(s)); db(f,0,-1.2,y0+20*t-.3,y0+20*t,4.,3.4,2,PAVE,dist=dd)
    # from the end of the bridge down to the street at 80. The bridge's own landing (x 170 to 176) sways in a storm, up to 0.4 m, so these steps stand on their own feet 0.55 m away. A loose steel plate, held on the steps' side only, lies over the gap and slides on the street
    g='u.bridgehead'; Y=K.ADECK
    if 'arch.deck15' in IX:
        f=F(176.55,-73.5,math.degrees(math.atan2(5.,12.4))); n=46; run=13.36; w=3.; a,c=f(.05,0),f(run,0); bx('wall',g+'.pier',f,1.25,0,77.6,85.6,2.2,w+1.,on='rock',col=CONC,g=g,dist=17); bx('wall',g+'.cap',f,.55,0,85.6,Y-.72,.8,w+1.,on=[g+'.pier'],fix=[g+'.pier'],col=CONC,g=g,dist=17); bx('foundation',g+'.foot',f,run-.5,0,78.2,80.05,1.8,w+.6,on='rock',col=CONC,g=g,dist=17)
        ea,eb=(a[0],Y-.12,a[1]),(c[0],80.05,c[1]); add('flight',g+'.flight0',tuple((p+q)/2 for p,q in zip(ea,eb)),(run,.6,w),f.yw,on=[g+'.cap',g+'.foot'],col=STONE,g=g,dist=17,ends3=(ea,eb),strong='steel',rho=13.4,pin=[g+'.cap',g+'.foot']); P[-1]['clear']=['arch.*',g+'.pier']      # nothing of it touches the bridge
        db(f,-.5,0,Y+.002,Y+.014,1.1,w-.1,3,(.30,.30,.29),dist=17)
        for q in range(n): db(f,.05+run*(q+.5)/n,0,Y-(Y-80)*(q+1)/n-.16,Y-(Y-80)*(q+1)/n,run/n+.02,w,2,STONE,dist=17)
        for e in (-1,1): p,q=f(.05,e*w/2),f(run,e*w/2); pipe((p[0],Y+1.05,p[1]),(q[0],81.05,q[1]),.05,(.36,.09,.06)); [pipe((*f(u,e*w/2)[:1],Y-(Y-80)*u/run,f(u,e*w/2)[1]),(*f(u,e*w/2)[:1],Y-(Y-80)*u/run+1.05,f(u,e*w/2)[1]),.035,(.36,.09,.06)) for u in np.arange(.1,run,1.65)]
    else:
        xs=(163.,171.5); zs=(-65.,-73.5); ids=[]
        for i,x in enumerate(xs):
            for j,z in enumerate(zs): gy=float(ground(x,z)); ids.append(add('column',f'{g}.{i}{j}',(x,(gy-1+Y-1.2)/2,z),(1.7,Y-1.2-gy+1,1.7),0,on='rock',col=CONC,g=g,dist=17))
        add('slab',g,(166.6,Y-.6,-69.4),(11.2,1.2,11.6),0,on=ids,mat=2,col=PAVE,g=g,dist=17,walk=True); n=22; yaw=0
        for i in range(n): x,z=173.+(i+.5)*.52,-73.6-(i+.5)*.12; dress((x,Y-(Y-80)*(i+1)/n-.3+.35,z),(.56,.6,4.4),12,2,STONE,dist=17)
    house('u.headhouse',F(168.5,-63.2,180),6.4,1. if 0 else 4.4,Y,3,on=[g],dist=17,strong='timber',top='pitch',lit=.8) if 0 else None
if part('movers'): movers()
