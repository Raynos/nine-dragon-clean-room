import collections
# ================================================================================================ 4. Hanging Village: 88 houses on the bare cliff
def near_duct(x,y,z,r):
    D=globals().get('DUCT') or []
    for a,c in zip(D,D[1:]):
        L=max(.1,math.dist(a,c)); t=max(0,min(1,sum((p-q)*(w-q) for p,q,w in zip((x,y,z),a,c))/L**2)); 
        if math.dist((x,y,z),[q+(w-q)*t for q,w in zip(a,c)])<r: return True
    return False
def rock_at(f,u,y,lo=-6.,hi=9.):
    """how far behind the line v=0 the rock really reaches height y, at u along it"""
    r=rock_from(f.x+f.tx*u,f.z+f.tz*u,f.yw,y,lo,hi); return hi if r is None else r
def vplanks(k,y,a,c):
    """a steel plate with planks on it along the cliff from a to c, bolted to the rock, as far out as the verandas"""
    if c-a<1.7: a,c=(a+c)/2-.85,(a+c)/2+.85      # a plate narrower than its bolts hangs by a corner
    n=max(1,round((c-a)/2.5))
    for i in range(n):
        m=a+(c-a)*(i+.5)/n; L_=(c-a)/n+.1; f=on_wall(k,m,inv(k,m,y)); r_=max(rock_at(f,u_,y) for u_ in (-L_/2,0,L_/2)); r_=min(max(r_,0.),4.); th=.24 if L_>1.2 else .4; id=f'u.vplank{int(y)}.{int(a)}.{i}'
        bx('slab',id,f,0,(r_+1.4-2.75)/2,y-th,y,L_,r_+1.4+2.75,on='rock',strong='steel',mat=11,col=(.20,.13,.08),g=id,dist=18,walk=True,cliff=(k,m)); db(f,0,-1.6,y-1.1,y-.2,.16,1.8,0,(.12,.08,.05),dist=18); pipe((*f(-L_/2,-2.6)[:1],y+1.05,f(-L_/2,-2.6)[1]),(*f(L_/2,-2.6)[:1],y+1.05,f(L_/2,-2.6)[1]),.03,(.4,.3,.12))
VST=8.                                                    # the village's own stair stands this far before its first house (upper_l draws it)
def village(count=88):
    global VROWS
    k='W'; b=B[k]; rn=random.Random('village'); s0,s1=sW(-122)+3,sW(-42)-10; rows=tuple(round(83.4+6.25*q,2) for q in range(11)); made=0; spots=[]
    for y in rows*4:                                     # four tries at each row, each from another start: a later house fills what an earlier one could not
        s=s0+rn.uniform(0,6)
        while s<s1: w=rn.choice((4.6,5.4,6.2,7.)); m=s+w/2; t=(m-s0)/(s1-s0); c=(y-86)/53; score=abs((t-.5)*1.5+(c-.5)*.5)+.35*abs(c-.45)+rn.uniform(0,.42); spots.append((score,y,m,w)); s+=w+rn.uniform(.5,1.7)
    spots.sort(); used=[]; ZN=[]; no=collections.Counter()
    for score,y,m,w in spots:
        if made>=count: break
        d=inv(k,m,y); f=on_wall(k,m,d); r_=max(rock_at(f,u_,y-.3) for u_ in (-w/2,0,w/2))
        if r_>4.: no['cliff bends away']+=1; continue
        if r_>.5: d+=r_-.4; f=on_wall(k,m,d)             # the cliff is not flat: go back until the whole width has rock behind it
        x,z=f(0,-1)
        why='duct' if near_duct(x,y+1.6,z,4.) else 'rock in front' if shut_in(f,y,w) else 'inside the rock' if deep_in(*f(0,-.15)[:1],y,f(0,-.15)[1],2.) else 'stair' if stairhit(f,w+1.4,7.,y-1.8,y+3.4,deep=.1) else None
        if why: no[why]+=1; continue
        nf=2 if rn.random()<.08 or y>143. else 1; down=rn.random()<.3; id=f'u.v{made}'; out=2.9; dep=out+2.6; h=nf*2.8+.2; wood=rn.choice(((.24,.14,.08),(.20,.11,.06),(.30,.20,.12),(.17,.12,.09),(.28,.12,.08),(.22,.22,.20)))
        dl=5. if rn.random()<.05 or y<84. else 1.15; ok_=True                                  # its props stay clear of the roof below, and its roof of the props above
        for y_,h_,m_,w_,dl_ in ZN:
            if abs(m_-m)>(w_+w)/2+.1: continue
            if y_<y: dl=min(dl,y-.95-(y_+h_+1.1))
            elif y_==y: ok_=False
            elif y+h+1.1>y_-.95-dl_: nf=1; h=3.; ok_=ok_ and y+h+1.1<=y_-.95-dl_
        if not ok_ or dl<1.14 or hit(f,-w/2-.1,w/2+.1,-out-.2,.8,y-1.3,y+h+.3): no['over or under another' if not ok_ or dl<1.14 else 'something there']+=1; continue
        PD=[((-out+.35),dl),(-out*.45,dl*.52)] if dl>3.6 else [((-out+.35),dl)]; down=down and dl>4.
        PV={(e,q):max(rock_at(f,e*(w/2-.7)+i,y-.35-dy+.5) for i in (-.4,0,.4)) for e in (-1,1) for q,(_v,dy) in enumerate(PD)}         # how far back the rock really is, over the whole width of each prop's foot
        if max(PV.values())>3.4: no['no rock under a prop']+=1; continue                # no rock under one of its props
        ZN.append((y,h,m,w,dl)); _A.clear()
        bx('foundation',id+'.cut',f,0,1.5,y-1.2,y-.25,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=18,cliff=(k,m))                          # the ledge cut in the cliff: the back half of the house stands on it
        bx('slab',id+'.floor',f,0,(dep/2-out),y-.25,y+.05,w,dep,on=[id+'.cut'],mat=11,col=(.16,.10,.06),g=id,dist=18,walk=True,cliff=(k,m),strong='steel')
        for e in (-1,1):                                 # two braced props from the front edge back down to the rock
            for q,(v0,dy) in enumerate(PD):
                yb=y-.35-dy; sm=m+e*(w/2-.7); vr=PV[e,q]; a=f(e*(w/2-.7),vr-.22); c=f(e*(w/2-.7),v0); bx('foundation',f'{id}.pad{e}{q}',f,e*(w/2-.7),vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=18,cliff=(k,sm)); add('raker',f'{id}.prop{e}{q}',tuple((p+q_)/2 for p,q_ in zip((a[0],yb,a[1]),(c[0],y-.3,c[1]))),(math.dist((a[0],yb,a[1]),(c[0],y-.3,c[1])),.34,.34),0,on=[f'{id}.pad{e}{q}'],mat=0,col=(.14,.08,.05),g=id,dist=18,ends3=((a[0],yb,a[1]),(c[0],y-.3,c[1])),pin=[f'{id}.pad{e}{q}',id+'.floor'])
        bx('shell',id,f,0,(dep/2-out)+.77,y+.05,y+h,w-.3,dep-1.54,on=[id+'.floor'],mat=1,col=wood,em=.8,g=id,dist=18,strong='timber',seed=made*13)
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
            vplanks(k,y,a,c)
    R_=sorted(by); VROWS=(k,s0,rows,{y:min(m-w/2 for m,w in L) for y,L in by.items()}); [MINE.append((*B[k].at(s0-6.,inv(k,s0-6.,y)-1.5),4.5,y-3,y+4)) for y in np.arange(84.,150.,6.)]
    for y0,y1 in zip(R_,R_[1:]):
        for t in (.3,.62): m=s0+(s1-s0)*(t+.05*((y0*3)%3-1)); f=on_wall(k,m,inv(k,m,y0)-1.); [pipe((*f(e,0)[:1],y0,f(e,0)[1]),(*f(e,.45)[:1],y1+1.,f(e,.45)[1]),.05,(.3,.2,.1)) for e in (-.3,.3)]; [db(f,0,.1+.4*q/18,y0+(y1-y0)*q/18,y0+(y1-y0)*q/18+.07,.6,.07,0,(.3,.2,.1),dist=18) for q in range(18)]
    # the way in: a plank path 1.5 m wide that climbs from the end of Gold Street
    a0=s0-30; a1=s0-VST-6.1; n=math.ceil((rows[0]-75.6)/.178); L_=(a1-a0)/n      # it has to be up before the village's stair begins, for under that nobody can walk
    for i in range(n):
        m=a0+L_*(i+.5); y=75.6+(rows[0]-75.6)*(i+1)/n; f=on_wall(k,m,inv(k,m,y)-1.5); bx('slab',f'u.vpath{i}',f,0,1.4,y-.22,y,L_+.06,2.8,on='rock',mat=11,col=(.22,.14,.08),g=f'u.vpath{i}',dist=18,walk=i%3==0,cliff=(k,m),strong='steel'); i%9==0 and lantern(*[f(0,.3)[0],y+2.1,f(0,.3)[1]],.25,i=2.,d=18)
        if i%5==0: m2=min(a1,m+L_*5); f2=on_wall(k,m2,inv(k,m2,y)-1.5); y2=min(rows[0],y+(rows[0]-75.6)*5/n); pipe((*f(0,.1)[:1],y+1.1,f(0,.1)[1]),(*f2(0,.1)[:1],y2+1.1,f2(0,.1)[1]),.04,(.5,.4,.15)); pipe((*f(0,.1)[:1],y,f(0,.1)[1]),(*f(0,.1)[:1],y+1.1,f(0,.1)[1]),.04,(.2,.13,.08))
    # on the cliff top, back from the lip: four iron posts. Round each goes one great rope, four turns, then over the edge and down past the houses, and every leg is lashed to it
    m=(s0+s1)/2; tops=[]; iron=(.13,.11,.10); hemp=(.42,.32,.16)
    for q in range(4):
        mm=s0+(s1-s0)*(.14+.24*q); v=edge(k,mm,4)+2.2; f=on_wall(k,mm,v); n_=f'u.anchor{q}'
        while hit(f,-1.6,1.6,-.4,3.6,150.2,153.) and v<edge(k,mm,4)+9: v+=.5; f=on_wall(k,mm,v)
        gy=float(ground(*f(0,1.6))); bx('foundation',n_+'.foot',f,0,1.6,gy-3.,gy+.5,3.2,3.2,on='rock',col=CONC,g=n_,dist=18); bx('column',n_,f,0,1.6,gy+.5,gy+2.7,.8,.8,on=[n_+'.foot'],col=iron,g=n_,dist=18); c_=f(0,1.6); ball(c_[0],gy+2.7,c_[1],(.6,.3,.6),iron,0,3,18)
        # M15: each rope is wound on an iron drum lying between two cheeks, with a crank, a ratchet and a gear as tall as a man. The post behind it holds
        ax=lambda u,h,v=0.: (f(u,1.6+v)[0],gy+h,f(u,1.6+v)[1]); hub=1.55; pipe(ax(-1.35,hub,-.95),ax(1.35,hub,-.95),.52,iron)
        for e in (-1.45,1.45): db(f,e,.65,gy+.4,gy+2.5,.16,1.5,3,iron,dist=18); pipe(ax(e,.5,-.2),ax(e,2.3,-.95),.1,iron)
        for t in range(11): u=-1.15+t*.21; [pipe(ax(u,hub+.62*math.sin(2*math.pi*a/12),-.95+.62*math.cos(2*math.pi*a/12)),ax(u+.02,hub+.62*math.sin(2*math.pi*(a+1)/12),-.95+.62*math.cos(2*math.pi*(a+1)/12)),.12,hemp) for a in range(12)]
        for a in range(18): c0,c1=2*math.pi*a/18,2*math.pi*(a+1)/18; pipe(ax(1.75,hub+.86*math.sin(c0),-.95+.86*math.cos(c0)),ax(1.75,hub+.86*math.sin(c1),-.95+.86*math.cos(c1)),.09,(.24,.20,.16)); a%3==0 and pipe(ax(1.75,hub,-.95),ax(1.75,hub+.86*math.sin(c0),-.95+.86*math.cos(c0)),.05,(.24,.20,.16)); db(f,1.75,1.6-.95+.96*math.cos(c0),gy+hub+.96*math.sin(c0)-.06,gy+hub+.96*math.sin(c0)+.06,.14,.12,3,(.24,.20,.16),dist=18)
        pipe(ax(1.95,hub,-.95),ax(1.95,hub+.8,-.95),.045,(.45,.40,.34)); pipe(ax(1.95,hub+.8,-.95),ax(2.4,hub+.8,-.95),.04,(.40,.25,.12)); pipe(ax(1.75,hub-.95,-.1),ax(1.75,hub-.55,-.75),.05,(.45,.40,.34)); q==1 and note('the four rope drums',f,gy)
        L_=[]                                             # the rope's way down: over the lip, then a metre out from the rock
        for yy in [gy+1.1]+list(np.arange(min(148.6,gy-1.4),83.,-6.)): dd_=inv(k,mm,yy)-3.9 if L_ else None; p=on_wall(k,mm,dd_)(0,0) if L_ else (c_[0],c_[1]); L_.append((p[0],yy if L_ else gy+hub,p[1]))
        lip=on_wall(k,mm,edge(k,mm,4)-.35)(0,0); L_.insert(1,(lip[0],gy+.35,lip[1])); [pipe(a,b_,.27,hemp) for a,b_ in zip(L_,L_[1:])]; tops.append((mm,L_))
    n_=0
    for y,m_,w,dw in used:                                # two lashings from each house, one to each front leg
        mm,L_=min(tops,key=lambda t:abs(t[0]-m_)); a=min(L_[2:],key=lambda p:abs(p[1]-(y-1.6))); f=on_wall(k,m_,dw)
        for e in (-1,1): c_=f(e*(w/2-.4),-2.1); rope(a,(c_[0],y-1.1,c_[1]),.5,.07,hemp); n_+=1
    print('lashings to the legs',n_)
    print('village houses',made,'of',len(spots),'spots; refused:',dict(no)); return made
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
        # the open bay in front of the hall holds the great stair: two lanes side by side, up one and back the other, with a landing over the whole bay at each turn
        up=1 if l%2==0 else -1; Y1=y+H; mid=11.8; (a0,a1),(b0,b1)=((8.,mid),(mid,16.+t/2)) if up>0 else ((mid,16.+t/2),(8.,mid)); lane=lambda l:10.05 if l%2==0 else 13.55; TL=12.5
        for j,v in enumerate(U): bx('column',C(j),f,16.,v,y0,Y1 if up<0 and j==1 else Y1-.4,t,t,on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd,strong='steel')
        for j,v in enumerate(U):                         # beams across the bay. The one over the arriving flight's last steps would hit your head, so it stops at the edge beam
            if v*up==8.: u0,u1=(b0,16.-t/2) if up>0 else (8.,mid); bx('beam',f'{g}.bu{l}.{j}',f,(u0+u1)/2,v,Y1-1.3,Y1-.4,u1-u0+.04,.8,on=[f'{g}.be{l}',C(j) if up>0 else body],col=post,g=g,dist=dd,strong='steel')
            else: bx('beam',f'{g}.bu{l}.{j}',f,(8.+16.-t/2)/2,v,Y1-1.3,Y1-.4,8.-t/2+.04,.8,on=[body,C(j)],col=post,g=g,dist=dd,strong='steel')
        for j in range(4): bx('beam',f'{g}.bv{l}.{j}',f,16.,U[j]+4,Y1-1.3,Y1-.4,8.-t+.04,.8,yaw=90,on=[C(j),C(j+1)],col=post,g=g,dist=dd,strong='steel')
        e0,e1=(2,4) if up>0 else (0,2); bx('beam',f'{g}.be{l}',f,mid,up*8.,Y1-1.3,Y1-.4,15.24,.7,yaw=90,on=[f'{g}.bu{l}.{e0}',f'{g}.bu{l}.{e1}'],col=post,g=g,dist=dd,strong='steel')
        h0,h1=(8.,mid-.35) if up>0 else (mid+.35,16.-.4); bx('beam',f'{g}.bh{l}',f,(h0+h1)/2,up*(TL+.3),Y1-1.3,Y1-.4,h1-h0+.04,.6,on=[f'{g}.be{l}',body if up>0 else f'{g}.bv{l}.{3 if up>0 else 0}'],col=post,g=g,dist=dd,strong='steel')
        fl=lambda n_,u0,u1,v0,v1,on_,h_=.4:bx('slab',f'{g}.f{l}.{n_}',f,(u0+u1)/2,up*(v0+v1)/2,Y1-h_,Y1,u1-u0+.02,v1-v0+.02,on=on_,mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel'); jj=lambda j:j if up>0 else 4-j
        fl('0',8.,16.+t/2,-16.,-8.,[body,C(jj(0)),C(jj(1))]); fl('1',8.,16.+t/2,-8.,0.,[body,C(jj(1)),C(jj(2))]); fl('2',b0,b1,0.,8.,[f'{g}.be{l}',f'{g}.bu{l}.2',f'{g}.bu{l}.{jj(3)}']); fl('3',b0,b1,8.,TL,[f'{g}.be{l}',f'{g}.bu{l}.{jj(3)}']); fl('land',8.,16.+t/2,TL,16.,[body,C(jj(4)),f'{g}.bh{l}'],.5)      # thicker: f3's was at 91% at its cast ends
        side=mid+(.08 if up>0 else -.08)                 # rails round the opening the flight comes up through, 1.1 m, real pieces and not paint: along its open side and across its far end. One arrives at the fourth side; the third is the hall's wall or the drop, where the flight has its own rail
        for n_,on_,v0,v1 in (('rail0','2',0.,8.),('rail1','3',8.,TL)): bx('beam',f'{g}.f{l}.{n_}',f,side,up*(v0+v1)/2,Y1,Y1+1.1,v1-v0-.04,.1,yaw=90,on=[f'{g}.f{l}.{on_}'],fix=[f'{g}.f{l}.{on_}'],col=(.5,.10,.06),g=g,dist=dd,strong='steel',rho=6.)
        a2=min(a1,16.-t/2-.1); bx('beam',f'{g}.f{l}.rail2',f,(a0+a2)/2,up*-.08,Y1,Y1+1.1,a2-a0-.1,.1,on=[f'{g}.f{l}.1'],fix=[f'{g}.f{l}.1'],col=(.5,.10,.06),g=g,dist=dd,strong='steel',rho=6.)
        if l==nl-1: bx('beam',f'{g}.f{l}.rail3',f,7.92,up*TL/2,Y1,Y1+1.1,TL-.04,.1,yaw=90,on=[f'{g}.f{l}.body'],fix=[f'{g}.f{l}.body'],col=(.5,.10,.06),g=g,dist=dd,strong='steel',rho=6.)      # on the roof there is no wall on the hall's side either
        ul=lane(l); foot=f'{g}.f{l-1}.land' if l else f'{g}.stairfoot'
        if not l: bx('foundation',foot,f,ul,-up*13.6,147.,150.,3.6,2.2,on='rock',col=CONC,g=g,dist=dd)
        p0,p1=f(ul,-up*(TL+.15)),f(ul,up*(TL+.15)); ea,eb=(p0[0],y-.12,p0[1]),(p1[0],Y1-.12,p1[1]); add('flight',f'{g}.flight{l}',tuple((p+q_)/2 for p,q_ in zip(ea,eb)),(2*TL+.3,.6,3.2),0,on=[foot,f'{g}.f{l}.land'],col=(.36,.33,.29),g=g,dist=dd,ends3=(ea,eb),strong='steel',rho=13.4,pin=[foot,f'{g}.f{l}.land'])          # one flight in one piece, steel under stone steps
        for v in np.arange(-15.,16.,3.75): db(f,8.1,v,y,y+H-1.3,.5,.5,0,post,dist=dd)                       # dark posts on the lit walls
        for u in np.arange(-15.4,8.,3.85): db(f,u,-16.8,y,y+H-1.3,.5,.5,0,post,dist=dd)
        e=2.6 if l%2==0 else 1.7                         # eaves
        for q in range(3 if l<nl-1 else 0):              # a ring round the hall: a plate would shut the stair's own opening
            o_=17.+e-q*.65; w_=o_-16.75; c_=(.10,.14,.13) if q%2 else (.13,.18,.16)
            for s_ in (-1,1): db(f,s_*(16.75+w_/2),0,y+H-.5+q*.35,y+H-.13+q*.35,w_,2*o_,3,c_,dist=dd); db(f,0,s_*(16.75+w_/2),y+H-.5+q*.35,y+H-.13+q*.35,33.5,w_,3,c_,dist=dd)
        for u in np.linspace(-16,16,6): lantern(*[f(u,-17.-e*.6)[0],y+H-1.6,f(u,-17.-e*.6)[1]],.4,i=1.6,d=dd); lantern(*[f(17.+e*.6,u)[0],y+H-1.6,f(17.+e*.6,u)[1]],.4,i=1.6,d=dd)
        ns=round(H/.17)                                  # steps of 17 cm, the whole flight 3.2 m wide
        for q in range(ns):
            v=up*(-TL+2*TL*(q+.5)/ns); yy=y+H*(q+1)/ns; db(f,ul,v,yy-.24,yy,3.2,2*TL/ns+.05,2,STONE,dist=dd); q%12==0 and lamp(*[f(ul,v)[0],yy+2.8,f(ul,v)[1]],(1.,.55,.22),3.,dd); q%8==0 and WALK.append((*[f(ul,v)[0],yy,f(ul,v)[1]],1.6,.5,f.yw,dd,f'{g}.flight{l}'))
        for e_ in (ul-1.55,ul+1.55): p0,p1=f(e_,-up*TL),f(e_,up*TL); pipe((p0[0],y+1.,p0[1]),(p1[0],Y1+1.,p1[1]),.07,(.5,.10,.06)); [pipe((*f(e_,up*(-TL+2*TL*q/10))[:1],y+H*q/10,f(e_,up*(-TL+2*TL*q/10))[1]),(*f(e_,up*(-TL+2*TL*q/10))[:1],y+H*q/10+1.,f(e_,up*(-TL+2*TL*q/10))[1]),.05,(.5,.10,.06)) for q in range(11)]
        y+=H
    # the highest roof: a low wall, the switch house at the back, a lightning mast, one great lamp
    Y=240.; [db(f,u,v,Y,Y+.9,L,.4,0,(.42,.40,.36),yaw=yw_,dist=dd) for u,v,L,yw_ in ((0,-16.4,33,0),(0,16.4,33,0),(-16.4,0,33,90),(16.4,0,33,90))]
    g2=f.by(-9.5,8.); bx('shell','u.switchhouse',g2,0,4.,Y,Y+5.6,8.,8.,on=[f'{g}.f8.body'],mat=0,col=(.36,.31,.27),g='u.switchhouse',dist=dd,strong='rc'); pitch(g2,0,4.,Y+5.6,9.6,9.6,2.2,dd,(.13,.17,.16),4); db(g2,0,-.12,Y,Y+3.4,1.8,.3,3,(.22,.10,.06),dist=dd); ball(*[g2(0,-.4)[0],Y+4.1,g2(0,-.4)[1]],.24,(1.,.8,.4),4.); lamp(*[g2(0,-1.5)[0],Y+4.,g2(0,-1.5)[1]],(1.,.75,.4),7,dd); db(g2,2.2,-.16,Y+3.6,Y+5.,1.4,.2,13,(.95,.93,.85),em=1.,dist=dd)
    x,z=f(14,13); pipe((x,Y,z),(x,249.4,z),.12,(.35,.35,.35)); print('last stair at',round(f.x,1),round(f.z,1))
def engine(n,x,z,y,yaw,on='rock',r=10.4,mast=25.,dist=19,col=(.50,.16,.10)):
    """a wind engine: four steel legs, an iron wheel with ten blades, and a tail with its number"""
    f=F(x,z,yaw); id=f'u.engine{n}'; hub=y+mast; c=(x,hub,z)
    for q,(a,b_) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        p=f(a*3.2,b_*3.2); t=f(a*.8,b_*.8); yp=y+.2 if on=='rock' else y+1.3; 
        if on=='rock': bx('foundation',f'{id}.pad{q}',f,a*3.2,b_*3.2,y-4.,y+.4,3.1,3.1,on='rock',col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'      # the wind on the wheel pulls two feet up: each block of concrete weighs 100 t
        else:
            if not q: bx('slab',f'{id}.raft',f,0,0,y,y+1.1,9.,9.,on=on,mat=5,col=CONC,g=id,dist=dist,fix=on)                             # on a roof: one raft under all four feet, 220 t, bolted down
            bx('column',f'{id}.pad{q}',f,a*3.2,b_*3.2,y+1.1,y+1.5,2.2,2.2,on=[f'{id}.raft'],col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'
        add('raker',f'{id}.leg{q}',tuple((u+v)/2 for u,v in zip((p[0],yp,p[1]),(t[0],hub-1.,t[1]))),(mast,.8,.8),0,on=[o],col=col,g=id,dist=dist,ends3=((p[0],yp,p[1]),(t[0],hub-1.,t[1])))
    for h in range(4):
        t0,t1=h/4,(h+1)/4; w0,w1=3.2-2.4*t0,3.2-2.4*t1; y0,y1=y+.4+(mast-1.4)*t0,y+.4+(mast-1.4)*t1
        for (a,b_),(c_,d_) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): p,q_=f(a*w0,b_*w0),f(c_*w1,d_*w1); p2,q2=f(c_*w0,d_*w0),f(a*w1,b_*w1); pipe((p[0],y0,p[1]),(q_[0],y1,q_[1]),.13,col); pipe((p2[0],y0,p2[1]),(q2[0],y1,q2[1]),.13,col); pipe((q2[0],y1,q2[1]),(q_[0],y1,q_[1]),.13,col)
    bx('beam',id,f,0,.3,hub-1.,hub+1.,2.2,3.4,on=[f'{id}.leg{q}' for q in range(4)],strong='steel',mat=0,col=col,g=id,dist=dist)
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
    for n,z in ((1,-229),(2,-206),(3,-181),(5,-112),(6,-88)):      # each engine's shed, clear of every engine
        for ds in (11.5,-11.5,13.,-13.,10.4,-10.4):
            s=sW(z)+ds; q=on_wall('W',s,edge('W',s,5)+7.); x_,z_=q(0,2.5)
            if hit(q,-3.4,3.4,-.4,5.4,200.15,204) or taken(x_,z_,3.6,200,204): continue
            bx('foundation',f'u.shed{n}.base',q,0,2.5,198.4,200.1,6.6,5.6,on='rock',col=CONC,g=f'u.shed{n}',dist=19); house(f'u.shed{n}',q,6.,5.,200.1,rn.choice((1,2)),dist=19,rn=random.Random(f'shed{n}'),lit=.7,on=[f'u.shed{n}.base']); break
    # the last street: twelve front doors in facing pairs, on the way to the Last Stair
    s=sW(-196)
    for q in range(6):
        for e in (0,1):
            m=s+q*5.4; d=edge('W',m,4)+(8.2 if e else 0); f=on_wall('W',m,edge('W',m,4)+8.4) if e else None
            if e: house(f'u.lastdoor{q}',f,5.1,7.,150.,(2,3,2,3,3,2)[q],dist=19,rn=random.Random(f'ld{q}'),lit=.5,shop=False,top='pitch'); db(f,0,-.12,150,152.3,1.1,.16,3,NEON[q%6] if 0 else ((.40,.08,.05),(.08,.22,.26),(.10,.26,.14),(.45,.30,.08),(.25,.10,.24),(.12,.14,.30))[q],dist=19); lantern(*[f(1.2,-.5)[0],152.3,f(1.2,-.5)[1]],.22,i=2.,d=19)
if part('crown'): last_stair(); engine_row(); MINE.append((LS.x,LS.z,20,149,250))
