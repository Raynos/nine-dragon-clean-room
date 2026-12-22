"""THE GREAT BRIDGES: the railway on its tall legs, the high bridges, the three spur bridges, the great arch and its span to the Gauge.
skeleton.py calls each part from the place where it always stood, so the order of the pieces and the dice do not change. fr holds, for each pair of legs, the name of the beam under a deck: fr[x](height, depth)."""
from kit import *
# ==== the railway at +28, on one line of tall legs with the cross street at -39, straight over the open Lantern =======
LZ=TZ-4.7; RAIL=28.; CROSS=-39.                                                                          # the line's z, the train's height, the street's height
def legs_frame(name,x,z,decks,half=7.6,yaw=90.,base=None,on=None,t=3.2):
    """two tall legs side by side with a beam under every deck; decks = (top of deck, depth of its lattice)"""
    top=max(y-d for y,d in decks); a=math.radians(yaw); ux,uz=math.cos(a),-math.sin(a); tops=[]
    for q in (-1,1):
        px,pz=x+ux*q*half,z+uz*q*half; g0=base if base is not None else float(min(ground(px+u,pz+v) for u in (-1.5,1.5) for v in (-1.5,1.5))); o=on or 'rock'; H=top-g0; n=max(1,math.ceil(H/22)); f0=t+H/75; o=on(px,pz) if callable(on) else o
        if base is None: o=add('foundation',f'{name}.foot{q}',(px,g0,pz),(f0+3,4.,f0+3),yaw,on='rock',col=CONC,g=name)
        b0=g0+(2. if base is None else 0)
        for i in range(n): h0,h1=b0+(top-b0)*i/n,b0+(top-b0)*(i+1)/n; f=f0+(t-f0)*(i+.5)/n; o=add('column',f'{name}.leg{q}.{i}',(px,(h0+h1)/2,pz),(f,h1-h0,f),yaw,on=[o],col=CONC,g=name)
        tops.append(o)
    lo=max(float(ground(x+ux*q*half,z+uz*q*half)) for q in (-1,1)) if base is None else base
    ys=sorted([y-d for y,d in decks]); extra=[y for y in np.arange(lo+34,ys[0]-20,36)]
    for y in ys+extra: add('beam',f'{name}.beam{int(round(y))}',(x,y-1.1,z),(2*half+3.4,2.2,2.6),yaw,on=tops,col=CONC,g=name)
    return lambda y,d: f'{name}.beam{int(round(y-d))}'
RD,CD=6.,4.6; legsW=[-95.,-146.,-179.]; legsE=[95.,146.,186.]; LOWW,LOWE=-90.,-110.
fr={}
def railway(LAN):
    for sg,xs,yl in ((-1,legsW,LOWW),(1,legsE,LOWE)):
        for q,x in enumerate(xs): fr[x]=legs_frame(f'line.{"W" if sg<0 else "E"}{q+1}',x,LZ,[(RAIL,RD)]+([(CROSS,CD),(yl,CD)] if q==0 else [])); keep(f'line legs {x:g}',x-4,x+4,-190,RAIL+7,LZ-11,LZ+11)
    rimx=48.1; hz=6.6                                                                                         # feet of the legs that stand on the Lantern's wall
    for sg,nm in ((-1,'W'),(1,'E')):
        x=TX+sg*rimx; sec=16 if sg<0 else 31; fr[x]=legs_frame(f'line.rim{nm}',x,LZ,[(RAIL,RD)],half=hz,base=-39.,on=f'lantern.6.{sec}',t=2.4)
        for q in (-1,1):
            a=(x,-37.,LZ+q*hz); b_=(TX+sg*17.,RAIL-RD-1.2,LZ+q*3.4); L=math.dist(a,b_); w_=[f'lantern.{j}.{sector(LAN,x,LZ+q*hz)}' for j in (6,7)]; P[IX[f'line.rim{nm}.leg{-q}.0']]['fix']=w_; add('raker',f'line.raker{nm}{q}',((a[0]+b_[0])/2,(a[1]+b_[1])/2,(a[2]+b_[2])/2),(L,2.4,2.4),0,on=[f'line.rim{nm}.leg{-q}.0'],col=(.30,.10,.07),g='line.rakers',ends3=(a,b_),fix=[f'line.rim{nm}.leg{-q}.0',w_[1]],clear=[f'lantern.{j}.{i}.fin' for j in (6,7) for i in range(32)])      # the feet of the leg and of the leaning leg are cast into the tower's wall. legs_frame numbers its legs from south to north, so leg -q is the one beside this foot
        fr[TX+sg*17.]=(lambda nm:(lambda y,d:f'line.head{nm}'))(nm); add('beam',f'line.head{nm}',(TX+sg*17.,RAIL-RD-1.1,LZ),(9.6,2.2,2.2),90,on=[f'line.raker{nm}-1',f'line.raker{nm}1'],col=CONC,g='line.rakers',pin=['rail.4','rail.5'] if sg<0 else ['rail.5','rail.6'])      # bolted to the track: the two pairs of leaning legs push against each other through it, and not outwards on the tower
    xw=min(x for x in np.arange(-250,-150,1.) if all(float(ground(q,LZ))<RAIL+3 for q in np.arange(x,-150,1.))); xe=max(x for x in np.arange(150,250,1.) if all(float(ground(q,LZ))<RAIL+3 for q in np.arange(150,x,1.)))
    RAILX=[xw,-179.,-146.,-95.,TX-rimx,TX-17.,TX+17.,TX+rimx,95.,146.,186.,xe]
    for i,(a,b_) in enumerate(zip(RAILX,RAILX[1:])): truss(f'rail.{i}',(a,LZ),(b_,LZ),RAIL,8.,RD,[fr[q](RAIL,RD) if q in fr else 'rock' for q in (a,b_)],train=True); SPANS.append((f'rail.{i}',RAIL,round(b_-a,1)))
    for sg,x in ((-1,xw),(1,xe)): dress((x+sg*1.5,RAIL+3.5,LZ),(11.,9.,5.),90,0,CONC); dress((x-sg*1.05,RAIL+3.2,LZ),(7.,6.6,.3),90,3,(.01,.01,.012)); VOID.append((min(x,sg*250),max(x,sg*250),RAIL,RAIL+7,LZ-4,LZ+4,.7,.4,.2))
    keep('railway',-250,250,RAIL-7,RAIL+7,LZ-5,LZ+5)
    for x in (-22,30,-6.6): dress((x,RAIL+1.9,LZ),(15.,3.3,2.9),0,11,(.45,.44,.42),dist=3)
    for x in (146.,161.4,176.8): dress((x,RAIL+1.9,LZ),(15.,3.3,2.9),0,11,(.45,.44,.42),dist=3)
# ==== the high bridges, from the Gauge ===================================================================================
HIGH_B={}
def high_bridge(GAU,nm,k,a,px,w=6.,dep=6.):                  # from the Gauge out to a high shelf, with one pair of legs on the lip of the shelf at 0
    s_=int(a/360*24); j=min(range(1,len(GAU['TL'])),key=lambda q:abs(level(GAU,q,s_)-(71 if k=='W' else 82))); y=level(GAU,j,s_); t=2*math.pi*(s_+.5)/24; u=(math.cos(t),math.sin(t)); A=(30*u[0],-140+30*u[1]); p=(px,-140+u[1]/u[0]*px); GAU['doors'][(j,s_)]=(w/2+.1,3.6,2.2)
    fr[px]=legs_frame(f'high.{k}',px,p[1],[(y,dep)],half=6.); b=B[k]
    if k=='W': s=min(np.arange(0,b.len,.5),key=lambda s:(lambda e:abs(e[1]+140-u[1]/u[0]*e[0])+(1e6 if e[0]*u[0]<0 else 0)+.02*math.hypot(e[0],e[1]+140))(b.at(s,front(k,s,y)))); E_=landing(nm,k,s,y,8.); on=f'land.{nm}.top'
    else: E_=(127.5,-140+u[1]/u[0]*127.5); on='rock'
    truss(f'{nm}.0',A,p,y,w,dep,[f'gauge.{j-1}.{s_}',fr[px](y,dep)]); truss(f'{nm}.1',p,E_,y,w,dep,[fr[px](y,dep),on]); SPANS.extend([(f'{nm}.0',round(y,1),round(math.dist(A,p),1)),(f'{nm}.1',round(y,1),round(math.dist(p,E_),1))]); HIGH_B[nm]=(A,p,E_,y); span_keep(nm,A,E_,w,y,8.); keep(f'{nm} legs',px-4,px+4,-1,y,p[1]-10,p[1]+10)
def high_bridges(GAU):
    high_bridge(GAU,'high bridge W','W',187,-96.,dep=7.); high_bridge(GAU,'high bridge E','E',352,87.)
# ==== the three bridges from the start hall to the Lantern ==============================================================
def spur_bridge(LAN,PL,PX,PZ,j_l,sec,y,w,cov):                        # from the Lantern's south side to the Prow, level with one of its floors
    a=2*math.pi*(sec+.5)/32; r=50+1.9*max(0,-21.4-y)/260-.1; x=TX+r*math.cos(a); z=TZ+r*math.sin(a); LAN['doors'][(j_l,sec)]=(w/2+.1,3.4,2.); i=int((x-PX[0])//10); j=PL.index(y)-1; SPANS.append((f'spur {y}',y,round(PZ[0]-1.2-z,1))); keep(f'bridge spur {y}',x-w/2,x+w/2,y-8,y+5,z,84)
    arcbridge(f'spur bridge {-y}',(x,z),(x,PZ[0]-1.1),y,w,on=(f'lantern.{j_l-1}.{sec}',f'prow.{j}.floor{i}.0'),covered=cov,rise=5.5)
def spur_bridges(LAN,PL,PX,PZ):
    spur_bridge(LAN,PL,PX,PZ,7,7,-39,8.,False); spur_bridge(LAN,PL,PX,PZ,5,8,-72,5.,True); spur_bridge(LAN,PL,PX,PZ,2,7,-130,5.,False)
# ==== 6. the great arch: two trussed steel ribs from rock to rock over the gorge, a street with homes on its back =====
# The ribs follow the line of thrust for the deck, the homes and their own weight. They spring from the shelf at -70 in the west and at -58 in the east; the north rib meets the cliff a little sooner than the south one.
AZ,ADECK,ACROWN=-61.,87.75,78.; AX0,AY0,AX1,AY1=-122.,-70.,106.,-58.; APOST=[float(x) for x in np.arange(-172.5,162,23.)]; ARW,APW,ABR=3.6,3.,2.6     # rib width, post side, brace side
def adep(x): m=(AX0+AX1)/2; return 4.6+3.*min(1.,abs((x-m)/(AX1-m)))**1.5                                         # how deep a rib is: 4.6 m at the crown, 7.6 at the feet
def thrust(x0,y0,x1,y1,crown,own,point,n=456):
    """the shape a hanging chain takes under this load, turned over. own(x) = kN per metre along the rib, point = [(x, kN)]"""
    x=np.linspace(x0,x1,n+1); base=y0+(y1-y0)*(x-x0)/(x1-x0); dx=(x1-x0)/n; y=base+(crown-(y0+y1)/2)*4*(x-x0)*(x1-x)/(x1-x0)**2
    for _ in range(40):
        w=np.array([own(a) for a in x])*np.sqrt(1+np.gradient(y,x)**2)*dx; w[0]*=.5; w[-1]*=.5
        for px,f in point: w[int(round((px-x0)/dx))]+=f(float(np.interp(px,x,y)))
        V=np.sum(w*(x1-x))/(x1-x0)-np.cumsum(w); M=np.concatenate([[0],np.cumsum(V[:-1])*dx]); M-=np.linspace(0,M[-1],n+1); lo,hi=1e3,1e6
        for _ in range(40):
            H=math.sqrt(lo*hi); lo,hi=(H,hi) if (base+M/H).max()>crown else (lo,H)
        y=base+M/H
    return x,y,H
def longarch(z=AZ,deck=ADECK,w=20,home=40.):
    und=deck-2.8; inn=[x for x in APOST if AX0+4<x<AX1-4]; wl=(2.8*20*5+5*20+home*14)/2; ax,ay,H=thrust(AX0,AY0,AX1,AY1,ACROWN,lambda a:adep(a)*ARW*10,[(x,(lambda y:23*wl+APW*APW*10*max(0,und-y))) for x in inn])
    Y=lambda x:float(np.interp(x,ax,ay)); nodes=sorted({AX0,AX1,*[round(a+(b-a)*k/3,2) for a,b in zip([AX0]+inn,inn+[AX1]) for k in range(3)]}); n=len(nodes)-1; st=(.33,.085,.055); dark=(.17,.10,.08)
    for q in (-1,1):
        zq=z+q*7.6; alive=[i for i in range(n) if min(nodes[i]-AX0,AX1-nodes[i+1])>20 or float(ground((nodes[i]+nodes[i+1])/2,zq))<Y((nodes[i]+nodes[i+1])/2)-2]; i0,i1=min(alive),max(alive)            # the pieces that are out of the rock
        for i in range(i0,i1+1):
            a,b=nodes[i],nodes[i+1]; ya,yb=Y(a),Y(b); L=math.hypot(b-a,yb-ya); d=adep((a+b)/2); onn=[f'arch.foot0.{q}'] if i==i0 else [f'arch.foot1.{q}'] if i==i1 else [f'arch.{i-1}.{q}' if (a+b)/2<-8 else f'arch.{i+1}.{q}']
            add('archrib',f'arch.{i}.{q}',((a+b)/2,(ya+yb)/2,zq),(L,d,ARW),0,on=onn,mat=22,g='arch',dist=17,truss=True,strong='steel',seg=((a,ya,zq),(b,yb,zq),d,ARW)); ux,uy=(b-a)/L,(yb-ya)/L
            for v in (-1,1):                              # what is seen: four tubes, zigzag between them
                for h in (-1,1): DR.append((2,(a-uy*h*(d/2-.35),ya+ux*h*(d/2-.35),zq+v*(ARW/2-.35)),(b-uy*h*(d/2-.35),yb+ux*h*(d/2-.35),zq+v*(ARW/2-.35)),.42,0,st,0,(),17,None))
                DR.append((2,(a-uy*(d/2-.35),ya+ux*(d/2-.35),zq+v*(ARW/2-.35)),(b+uy*(d/2-.35),yb-ux*(d/2-.35),zq+v*(ARW/2-.35)),.24,0,st,0,(),17,None)); DR.append((2,(b-uy*(d/2-.35),yb+ux*(d/2-.35),zq+v*(ARW/2-.35)),(b+uy*(d/2-.35),yb-ux*(d/2-.35),zq+v*(ARW/2-.35)),.24,0,st,0,(),17,None))
            for h in (-1,1): DR.append((2,(a-uy*h*(d/2-.35),ya+ux*h*(d/2-.35),zq-ARW/2+.35),(b-uy*h*(d/2-.35),yb+ux*h*(d/2-.35),zq+ARW/2-.35),.2,0,st,0,(),17,None))
        for f,(i,s) in enumerate(((i0,-1),(i1,1))):       # the seat: a block of concrete along the line of thrust, 12 m into the rock, square to the push
            x=nodes[i] if s<0 else nodes[i+1]; xx=nodes[i+1] if s<0 else nodes[i]; L=math.hypot(xx-x,Y(xx)-Y(x)); u=((x-xx)/L,(Y(x)-Y(xx))/L); e=(x+u[0]*12,Y(x)+u[1]*12)
            add('archfoot',f'arch.foot{f}.{q}',((x+e[0])/2,(Y(x)+e[1])/2,zq),(12,adep(x)+3.6,ARW+3.6),0,on='rock',col=CONC,g='arch',dist=17,tilt=math.degrees(math.atan2(e[1]-Y(x),e[0]-x)) if s>0 else math.degrees(math.atan2(Y(x)-e[1],x-e[0])),seg=((x,Y(x),zq),(*e,zq),adep(x)+3.6,ARW+3.6))
    top={}
    for i,x in enumerate(APOST):
        ins=x in inn
        for q in (-1,1):
            zq=z+q*7.6; j=min(range(n),key=lambda k:abs((nodes[k]+nodes[k+1])/2-x-.01)); foot=float(ground(x,zq))-1. if ins and float(ground(x,zq))>Y(x) else None
            gs=[float(ground(x+u,zq+v)) for u in (-APW/2,APW/2) for v in (-APW/2,APW/2)]; b=(Y(x)+adep(x)*.2 if ins and foot is None else min(gs)-1.); onn=[f'arch.{j}.{q}' if f'arch.{j}.{q}' in IX else f'arch.foot{int(x>0)}.{q}'] if ins and foot is None else ['rock']
            if und-b>2: add('column',f'arch.post{i}.{q}',(x,(b+und)/2,zq),(APW,und-b,APW),0,on=onn,mat=0,col=dark,g='arch',dist=17,strong='steel'); top[i,q]=f'arch.post{i}.{q}'
            else: top[i,q]='rock' if onn==['rock'] else onn[0]
        if ins and Y(x)>float(ground(x,z)): add('beam',f'arch.brace{i}',(x,Y(x),z),(ABR,ABR*1.4,15.2-ARW+.1),0,on=[top[i,1],top[i,-1]] if Y(x)<60 else [f'arch.{j}.1',f'arch.{j}.-1'],col=dark,g='arch',dist=17,strong='steel')
        if und-(Y(x) if ins else float(ground(x,z)))>12: add('beam',f'arch.cap{i}',(x,und-1.2,z),(2.4,2.38,15.2-APW+.1),0,on=[top[i,1],top[i,-1]],col=dark,g='arch',dist=17,strong='steel')
        if i:
            xm=(x+APOST[i-1])/2; add('slab',f'arch.deck{i}',(xm,deck-1.4,z),(23.05,2.8,w),0,on=sorted({top[k,q] for k in (i-1,i) for q in (-1,1)}),mat=2,col=PAVE,g='arch',dist=17,walk=True,strong='steel',rho=5.)
            for q in (-1,1): lamp(xm-6,deck+3.3,z+q*2.6,i=4,d=17); lamp(xm+6,deck+3.3,z+q*2.6,i=4,d=17); dress((xm,deck+.55,z+q*(w/2-.1)),(23,1.1,.1),0,3,(.12,.12,.12),t=3,p=(1.9,0),dist=17)
    for q in (-1,1): keepo(f'the great arch, west leg {q}',-111,z+q*7.6,13,4.5,0,-82,2); keepo(f'the great arch, east leg {q}',99,z+q*7.6,11,4.5,0,-70,2)
    for k,xm,y0,y1 in (('W',-112.,-70.,0.),('E',102.,-58.,0.)): reserve(k,at_z(k,z),16,y0,y1)
    return Y,H
def great_arch(GAU):
    global AY,ATHRUST
    AY,ATHRUST=longarch(); keep('Long Arch street',-172,161,ADECK,ADECK+5,AZ-3.2,AZ+3.2)
    j_g=next(j for j in range(1,13) if abs(level(GAU,j,6)-ADECK)<.1); GAU['doors'][(j_g,6)]=(3.,3.6,2.2); a_=2*math.pi*6.5/24; a_=(29.9*math.cos(a_),-140+29.9*math.sin(a_)),(29.9*math.cos(a_),AZ-10.)
    truss('arch to gauge',*a_,ADECK,5.6,2.8,(f'gauge.{j_g-1}.6','arch.deck8'),into=1.8)      # a flat steel span: the deck of the great arch has nothing below it for a stone arch to push on
    m_=(a_[0][1]+a_[1][1])/2; add('shell','arch to gauge.hall',(a_[0][0],ADECK+1.8,m_),(abs(a_[1][1]-a_[0][1])-.6,3.6,4.8),-90,on=['arch to gauge'],mat=11,col=WOOD,g='arch to gauge',strong='timber',fix=['arch to gauge'],clear=['gauge.*']); dress((a_[0][0],ADECK+3.9,m_),(abs(a_[1][1]-a_[0][1])+.6,.5,7.2),-90,3,TIN)
