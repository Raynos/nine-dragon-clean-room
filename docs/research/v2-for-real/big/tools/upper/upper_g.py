# ================================================================================================ 10. the New Tower, last: a light steel ring on the Drum, 70 floors of doors, nobody home
CORE=dict(i=20,r0=36.,r1=42.,W=5.6,t=.35)                  # the New Tower's one core: in which slice, how far out, how wide
CORE_ON=os.environ.get('NEWCORE')!='0'                    # on since 22 December: the fourth drawing stood through the storm of the group "new" (nothing fell of 11,507 blocks, in big blocks). NEWCORE=0 leaves it out: slice 20 is then like the others, and floor 40 is shut
def core_floor(n): return 9.5+n*(215.-9.5)/54              # 54 floors, three to each length of the ring: the lobby is number 0, floor 40 of the story is number 29
def new_core(q,w,y0,y1,rx,cold,dd):
    """one length (11.4 m, three floors) of slice 20 with the core in it: the flats before it, behind it and beside it, and the core: four concrete walls, in them a lift and the emergency stair, 1.2 m clear. Every floor in it is held at ONE wall and 3 cm free of all others: the landing before the stair at the front wall's west pier, the lift's floor at the east wall, the half landing at the back wall. Cast from wall to wall, as in the third drawing, they tied walls together that move against each other in a storm, and broke first (22 December). w: the slice's frame at 34.5 m from the middle, v outwards"""
    g='u.new'; i,r0,r1,W,t=(CORE[k] for k in ('i','r0','r1','W','t')); on=lambda n:[f'{g}.{q-1}.{n}' if q else f'{g}.sill{i}']; H=(y1-y0)/3; hw=8.88/2; V=lambda r:r-34.5; kw=dict(mat=1,col=cold,em=.08,dist=dd,strong='steel',seed=q*41+i); steel=(.24,.23,.22)
    bx('shell',f'{g}.{q}.{i}',w,0,V((24.+r0)/2),y0,y1,2*hw,r0-24.,on=on(i),g=g,**kw); bx('shell',f'{g}.{q}.{i}b',w,0,V((r1+45.)/2),y0,y1,2*hw,45.-r1,on=on(f'{i}b'),g=g,**kw)
    for e,n in ((-1,'l'),(1,'r')): bx('shell',f'{g}.{q}.{i}{n}',w,e*(hw+W/2)/2,V((r0+r1)/2),y0,y1,hw-W/2,r1-r0,on=on(f'{i}{n}'),g=g,**kw)
    c=f'{g}.core'; up=lambda n:[f'{c}.{q-1}.{n}' if q else f'{g}.sill{i}']; con=dict(mat=0,col=CONC,g=g,dist=dd,strong='rc'); D=r1-r0; v0=V(r0)+t; v1=V(r1)-t; u0=-W/2+t; u1=W/2-t; us=u0+2.8      # inside: the stair from u0 to us, the lift from there to u1
    for e,n in ((-1,'west'),(1,'east')): bx('wall',f'{c}.{q}.{n}',w,e*(W-t)/2,V((r0+r1)/2),y0,y1,t,D,on=up(n),**con); bx('wall',f'{c}.{q}.pier{n}',w,e*(.6+W/2-t)/2,V(r0)+t/2,y0,y1,W/2-t-.6,t,on=up('pier'+n),**con)
    bx('wall',f'{c}.{q}.back',w,0,V(r1)-t/2,y0,y1,W-2*t,t,on=up('back'),**con)
    for k in range(3):
        n=3*q+k; y=y0+H*k; m=f'{c}.f{n}'; land=dict(mat=2,col=PAVE,g=g,dist=dd,strong='rc'); wl,we,wb=(f'{c}.{q}.{x}' for x in ('west','east','back')); half=y+H/2; e=.03; th=.30
        bx('beam',f'{m}.lintel',w,0,V(r0)+t/2,y+2.3,y+H-.25,1.2,t,on=[f'{c}.{q}.pierwest',f'{c}.{q}.piereast'],**con)
        bx('slab',f'{m}.land',w,(u0+us)/2,v0+.65,y-th,y,us-u0-2*e,1.3,on=[f'{c}.{q if k else q-1}.pierwest'],clear=[f'{c}.f{n-1}.lintel'],walk=True,**land) if n else None
        bx('slab',f'{m}.lift',w,(us+u1)/2,v0+(2.9+e)/2,y-th,y,u1-us,2.9-e,on=[we if k else f'{c}.{q-1}.east'],walk=True,**land) if n else None
        low=f'{m}.land' if n else f'{g}.sill{i}'
        if n<53:
            bx('slab',f'{m}.half',w,(u0+e+us)/2,v1-.65,half-th,half,us-u0-e,1.3,on=[wb],walk=True,**land); hi=f'{c}.f{n+1}.land'; a,b=v0+1.3,v1-1.3; l1,l2=u0+.7,us-.725
            walls=[f'{c}.{e}.{x}' for e in (q-1,q,q+1) if 0<=e<18 for x in ('west','east','back')]+[f'{c}.f{e}.screen' for e in (n,n+1)]
            realflight(f'{m}.a',w(l1,a),w(l1,b),y,half,1.3,[low,f'{m}.half'],dd,(-1,),fix=[low],clear=walls); realflight(f'{m}.b',w(l2,b),w(l2,a),half,y+H,1.3,[f'{m}.half',hi],dd,(-1,),fix=[f'{m}.half'],clear=walls)      # held at the foot only, free to slide at the head and 5 cm off the walls: cast at both ends the flights were struts between the storeys and tore their landings off (22 December)
        st=f'{m}.lift' if n else low; bx('wall',f'{m}.screen',w,us+.08,(v0+1.35+v1-.05)/2,y,y+H-.36,.1,v1-v0-1.4,on=[st],fix=[st],clear=[wb,f'{m}.half',f'{m}.land'],mat=0,col=(.42,.44,.40),g=g,dist=dd,strong='steel',rho=7.)      # a light wall between the stair and the lift. It is held by the lift's floor alone and touches neither walls nor landings
        db(w,(us+u1)/2,v0+2.95,y,y+2.3,1.3,.08,3,(.52,.50,.46),dist=dd); db(w,(us+u1)/2,v0+2.9,y+.02,y+2.15,.03,.08,3,(.08,.08,.08),dist=dd); db(w,(us+u1)/2,v0+3.,y,y+H-.3,u1-us,.06,0,(.42,.44,.40),dist=dd)      # the lift's doors in their wall
        db(w,0,V(r0)-.03,y+2.32,y+2.5,.9,.05,3,(.10,.62,.30),em=1.6,dist=dd); p=w(u0+1.4,v0+.8); lamp(p[0],y+2.9,p[1],(.86,.95,.9),1.5,dd); p=w(u0+1.4,v1-.7); lamp(p[0],half+1.7 if n==53 else half+2.2,p[1],(.86,.95,.9),1.1,dd) if n<53 else None
def new_tower():
    """Its bones are the ones that were tested with the Drum: 32 short walls and 32 posts at the road, a solid ring from +5 to +9.5, then steel slices.
    Two of the walls are left out, one on each side, and the road runs through there."""
    tx,tz=TOWER['drum'][:2]; N=32; dd=24; g='u.new'; road=(0,16); sill0,sill1,top=5.,9.5,215.; lifts=18; H=(top-sill1)/lifts; pale=(.66,.62,.54)
    def ring(r0,r1,y0,y1,i,wd=None,edge=False): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return (tx+math.cos(a)*rm,(y0+y1)/2,tz+math.sin(a)*rm),(wd or 2*r1*math.tan(math.pi/N)*1.002,y1-y0,r1-r0),90-math.degrees(a)
    crown=lambda i:lifts-int(round(4*(.5-.5*math.cos(2*math.pi*(i-21)/N))**1.5))                 # the top steps down round the ring like a stair, highest to the north-west where the start sees it
    for i in range(N):
        dk=[f'drum.deck{(i-1)%N}',f'drum.deck{i}']
        near=min(abs((i-r+16)%32-16) for r in road)                          # a wall the whole 21 m deep under every slice joint, so that the Drum's ring is pressed evenly from its inner edge to its outer one. The two beside each road are thicker
        if i not in road: c,s,yw=ring(24.3,44.9,0,sill0,i,4.2 if near==1 else 3.6,True); add('wall',f'{g}.foot{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
        else: c,s,yw=ring(24.3,26.7,0,sill0,i,2.4,True); add('column',f'{g}.foot{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
    for i in range(N): c,s,yw=ring(24.,45.,sill0,sill1,i); add('beam',f'{g}.sill{i}',c,s,yw,on=[f'{g}.foot{i}',f'{g}.foot{(i+1)%N}'],col=(.46,.47,.47),g=g,dist=dd); c,s,yw=ring(45.,45.25,sill1-1.3,sill1-.5,i); dress(c,s,yw,13,(1.,.80,.54),em=.6,dist=dd); (i%3==0) and lamp(tx+math.cos(2*math.pi*(i+.5)/N)*36,4.,tz+math.sin(2*math.pi*(i+.5)/N)*36,(1.,.80,.54),7,dd,22.)
    for i in range(N):
        pr=f'{g}.sill{i}'; a=2*math.pi*(i+.5)/N; ca,sa=math.cos(a),math.sin(a); e=2*math.pi*i/N; n=crown(i)
        for q in range(n):
            y0,y1=sill1+H*q,sill1+H*(q+1); c,s,yw=ring(24.,45.,y0,y1,i)
            rx=random.Random(f'nf{i}.{q}')
            if CORE_ON and i==CORE['i']: w=F(tx+ca*34.5,tz+sa*34.5,yw); w=w if (w(0,1)[0]-w.x)*ca+(w(0,1)[1]-w.z)*sa>0 else w.by(0,0,180); new_core(q,w,y0,y1,rx,pale,dd)
            else: pr=add('shell',f'{g}.{q}.{i}',c,s,yw,on=[pr],mat=1,col=pale,em=.08,g=g,dist=dd,strong='steel',seed=q*41+i)      # tested with the tester's own weight for a steel house, 3.0, crowd on top. The sum gives 2.4 kN for each cubic metre: deck 2.5, frame 1, walls and floor 1, front .5, full crowd 4, over 3.8 m a storey
            for k in range(3): c,s,y_=ring(45.,45.3,y0+H/3*k-.15,y0+H/3*k+.15,i); dress(c,s,y_,0,(.74,.70,.62),dist=dd)      # finished, furnished and all alike since before the game begins: one floor like the next. No neon, no washing, no awning, no hut, no crane: nobody lives here
        t=sill1+H*n; dress((tx+math.cos(e)*45.35,(sill1+t)/2,tz+math.sin(e)*45.35),(1.1,t-sill1,1.5),90-math.degrees(e),0,(.74,.70,.62),dist=dd); c,s,y_=ring(44.4,45.4,t,t+1.2,i); dress(c,s,y_,0,(.74,.70,.62),dist=dd); WALK.append((tx+ca*34.5,t,tz+sa*34.5,3.3,10.,yw,dd,f'{g}.top{i}'))
        if i%4==1: ball(tx+ca*44,t+1.6,tz+sa*44,.4,(1.,.1,.06),3.,dist=dd); lamp(tx+ca*44,t+2,tz+sa*44,(1.,.12,.06),3.,dd)
        # inside: a gallery on every floor, and doors behind it. Drawn as one screen for each lift
        for q in range(n):
            for k in range(3):
                y=sill1+H*q+H/3*k
                if q or k: c,s,y_=ring(22.6,24.,y-.35,y,i); (q==9 and k==2 and 20<=i<=22) or (dress(c,s,y_,2,PAVE,dist=dd),(lambda c,s,y_:dress(c,s,y_,3,(.12,.11,.10),t=3,p=(1.7,0),dist=dd))(*ring(22.6,22.7,y,y+1.1,i)))      # three floors to a length, as high as the ones in its face; on floor 40 three of them are real pieces
    a=2*math.pi*(21.5)/N; y=121.                          # floor 40: the one lit window, seen from the start
    for i in range(20,24): c,s,yw=ring(45.,45.7,y-.2,y+2.9,i); dress(c,s,yw,13,(1.,.76,.42),em=1.5 if i==21 else .55,dist=dd); b=2*math.pi*(i+.5)/N; lamp(tx+math.cos(b)*48,y+1,tz+math.sin(b)*48,(1.,.72,.38),9 if i==21 else 4,dd,18.)
if part('new'): new_tower()
