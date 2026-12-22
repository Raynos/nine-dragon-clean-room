"""THE FROZEN SKELETON: towers, dam, spur hall, great bridges, railway, streets at 0, wall stairs, cable car, and the space kept for others.
Nothing here changes unless its owner changes it. Import it, never edit it. Numbers other files may need are in the names in capitals."""
import os
from kit import *
begin('skeleton'); W,S,E=B['W'],B['S'],B['E']
sn=lambda i,n,ph=0: math.sin(2*math.pi*(i+.5)/n+ph)
# ==== 1. five hollow towers: middle, levels, rim =======================================================================
LAN=hollow_new('lantern',[-186,-150,-130,-110,-90,-72,-54,-39],lambda i:-36.4,32,8.,5.6,tw=3.4,first=1,low=6,bare=(24,),baseways=(),windows=(2,3,5,9,10,13,14,18,19,21,26,27,29),hue=(1.,.42,.10),signs={4:(-110,),12:(-120,-60),19:(-150,),27:(-140,-70)},core=32.3)
GAU=hollow_new('gauge',[-186]+[82-23*q for q in range(11,-1,-1)],lambda i:106.+23*i/24,24,6.,4.8,tw=2.8,helix=23.,first=1,bare=(17,),baseways=(1,13),portal=2.6,windows=(2,3,7,9,13,14,18,20,21),hue=(1.,.12,.55),signs={8:(-150,-70),4:(-130,20),13:(-150,),20:(-140,-60)},fin=(1.8,1.1),tie=(1.4,2.2),belts=(-178.,),freeledge=True)
WEL=hollow_new('well',[-186,-168,-150,-130,-108,-86],lambda i:-62.,24,6.,4.8,tw=2.8,first=1,bare=(6,),baseways=(2,3,14,15),fill=.92,windows=(0,4,5,9,11,16,18,22),hue=(.06,.92,.78),signs={21:(-140,),19:(-150,-100),10:(-140,),1:(-120,)})
DRU=hollow_new('drum',[-186,-147,-124,-100,-80,-54,-28],lambda i:-5.5,32,11.2,6.4,tw=3.4,first=1,bare=(8,),baseways=(10,11,26),fill=.92,windows=(2,3,9,12,13,14,18,20,23,27,29),hue=(1.,.86,.55),signs={19:(-140,-70),24:(-130,),5:(-150,),14:(-60,)},fin=(2.4,2.0),tie=(2.0,4.0),belts=(-166.5,))
# ==== 2. the dam across the head of the gorge; the lake behind it stands at -4 =========================================
def arcpts(x0,z0,x1,z1,sag,n=60): q=np.linspace(0,1,n); return [(x0+(x1-x0)*t,z0+(z1-z0)*t-4*sag*t*(1-t)) for t in q]
DB=Bank('D',arcpts(96,-190,-108,-190,34),sm=0); DLEAN=.05; dface=lambda s,y:(y-FLOOR)*DLEAN              # DB: the dam's downstream face, as a wall like the others
nd=26; tiers=[-186,-155,-124,-93,-62,-31,0]
for j in range(len(tiers)-1):
    y0,y1=tiers[j],tiers[j+1]; th=26-15*(y0-FLOOR)/155
    for i in range(nd):
        a,c=DB.len*i/nd,DB.len*(i+1)/nd; d=dface(0,(y0+y1)/2); A=DB.at(a,d+th/2); C=DB.at(c,d+th/2); L=math.hypot(C[0]-A[0],C[1]-A[1]); x,z=(A[0]+C[0])/2,(A[1]+C[1])/2; g_=min(float(ground(*DB.at(q,d))) for q in (a,(a+c)/2,c))
        if g_>y1-1: continue
        add('wall',f'dam.{i}.{j}',(x,(y0+y1)/2,z),(L*1.03,y1-y0,th),math.degrees(math.atan2(-(C[1]-A[1]),C[0]-A[0])),on=['rock'] if g_>y0-2 or f'dam.{i}.{j-1}' not in IX else [f'dam.{i}.{j-1}'],col=CONC,g='dam',dist=7,walk=j==len(tiers)-2,lean=[f'dam.{i-1}.{q}' for q in range(j-1,j+2) if f'dam.{i-1}.{q}' in IX] if i in (3,23) else [])      # a contraction joint where the hill steps up under the dam: the two sides press on each other, and each settles by itself
# the arch pushes on the hill at both ends. A block of concrete inside the rock spreads that push until the rock carries it at 5 MPa or less. None of it shows
DEND=[]
for j in range(len(tiers)-1):
    y0,y1=tiers[j],tiers[j+1]; th=26-15*(y0-FLOOR)/155; have=[i for i in range(nd) if f'dam.{i}.{j}' in IX]; push=9.81*(-4-y0)*170.; wide=max(th,push/4600.)
    for nm,i,sg in (('E',have[0],-1),('W',have[-1],1)):
        q=P[IX[f'dam.{i}.{j}']]; a0=DB.len*(i+(sg>0))/nd; d=dface(0,(y0+y1)/2)+th/2; A=DB.at(a0,d); A_=DB.at(a0-sg*2,d); l=math.dist(A,A_); ux,uz=(A[0]-A_[0])/l,(A[1]-A_[1])/l; dp=max(6.,(wide-th)/2*1.2); lead=8. if j<3 else 0.      # low down the hill leans back, so there the block widens only 8 m inside it
        for k_,(m0,m1,f1) in enumerate((*([(0.,lead,0.)] if lead else []),(lead,lead+dp/2,.5),(lead+dp/2,lead+dp,1.))):      # in steps, the last as wide as the rock needs
            w_=th+(wide-th)*f1; l_=m1-m0; m_=(m0+m1)/2; x,z=A[0]+ux*m_,A[1]+uz*m_; DEND.append((nm,j,k_,x,z,w_,l_,ux,uz,y0,y1,push/w_)); add('wall',f'dam.end{nm}.{j}.{k_}',(x,(y0+y1)/2,z),(l_+.05,y1-y0,w_),math.degrees(math.atan2(-uz,ux)),on='rock' if j==0 else [f'dam.end{nm}.{j-1}.{k_}'],col=CONC,g='dam.end',dist=7,lean=[f'dam.{i_}.{e}' for i_ in (i-1,i,i+1) for e in range(j-1,j+2) if f'dam.{i_}.{e}' in IX])
dress((0,-6,-244),(330,4,20),0,7,(.01,.02,.02)); keep('dam crest street',-92,92,0,5,-236,-200)
# ==== 3. the railway at +28 and the cross street at -39, on one line of tall legs, straight over the open Lantern =======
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
lw,le=at_z('W',LZ),at_z('E',LZ); fr={}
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
xl=landing('cross W','W',lw,CROSS,8.); xr=landing('cross E','E',le,CROSS,8.); yl=landing('low W','W',lw,LOWW,7.); yr=landing('low E','E',le,LOWE,7.); ro=TX-TX+50.2
def deck_line(name,pts,y,w,ons):
    for i,(a,b_) in enumerate(zip(pts,pts[1:])): truss(f'{name}.{i}',a,b_,y,w,CD,[ons[i],ons[i+1]]); SPANS.append((f'{name}.{i}',y,round(math.dist(a,b_),1)))
deck_line('cross W',[(TX-ro,LZ),(-95.,LZ),xl],CROSS,8.,['lantern.6.16',fr[-95.](CROSS,CD),'land.cross W.top']); deck_line('cross E',[(TX+ro,LZ),(95.,LZ),xr],CROSS,8.,['lantern.6.31',fr[95.](CROSS,CD),'land.cross E.top'])
deck_line('low W',[(TX-ro-.6,LZ),(-95.,LZ),yl],LOWW,6.4,['lantern.3.16',fr[-95.](LOWW,CD),'land.low W.top']); deck_line('low E',[(TX+ro+.6,LZ),(95.,LZ),yr],LOWE,6.4,['lantern.2.31',fr[95.](LOWE,CD),'land.low E.top'])
LAN['doors'].update({(7,16):(4.2,4,2),(7,31):(4.2,4,2),(4,16):(3.3,3.6,2.4),(3,31):(3.3,3.6,2.4)}); keep('cross street',-150,150,CROSS-6,CROSS+6,LZ-5,LZ+5)
# ==== 4. bridges from tower to wall ====================================================================================
for a,k,y,c in ((214,'W',-150,1),(224,'W',-110,0),(332,'E',-150,1),(318,'E',-72,0),(343,'E',-130,1)): hop(LAN,k,y,a,bool(c))
for a,k,y,c in ((188,'W',-137,1),(172,'W',-92,0),(200,'W',-46,1),(352,'E',-148,0),(8,'E',-102,1),(340,'E',-45,0)): hop(GAU,k,y,a,bool(c))
for a,k,y,c,f in ((187,'W',-150,0,None),(202,'W',-108,1,None),(2,'S',-130,0,-3.5),(20,'S',-86,1,-3.5)): hop(WEL,k,y,a,bool(c),face=f)
for a,k,y,c in ((8,'E',-147,1),(330,'E',-100,0),(352,'E',-54,1),(172,'S',-124,0),(190,'S',-80,1),(166,'S',-28,0)): hop(DRU,k,y,a,bool(c),flat=y==-28)
HIGH_B={}
def high_bridge(nm,k,a,px,w=6.,dep=6.):                  # from the Gauge out to a high shelf, with one pair of legs on the lip of the shelf at 0
    s_=int(a/360*24); j=min(range(1,len(GAU['TL'])),key=lambda q:abs(level(GAU,q,s_)-(71 if k=='W' else 82))); y=level(GAU,j,s_); t=2*math.pi*(s_+.5)/24; u=(math.cos(t),math.sin(t)); A=(30*u[0],-140+30*u[1]); p=(px,-140+u[1]/u[0]*px); GAU['doors'][(j,s_)]=(w/2+.1,3.6,2.2)
    fr[px]=legs_frame(f'high.{k}',px,p[1],[(y,dep)],half=6.); b=B[k]
    if k=='W': s=min(np.arange(0,b.len,.5),key=lambda s:(lambda e:abs(e[1]+140-u[1]/u[0]*e[0])+(1e6 if e[0]*u[0]<0 else 0)+.02*math.hypot(e[0],e[1]+140))(b.at(s,front(k,s,y)))); E_=landing(nm,k,s,y,8.); on=f'land.{nm}.top'
    else: E_=(127.5,-140+u[1]/u[0]*127.5); on='rock'
    truss(f'{nm}.0',A,p,y,w,dep,[f'gauge.{j-1}.{s_}',fr[px](y,dep)]); truss(f'{nm}.1',p,E_,y,w,dep,[fr[px](y,dep),on]); SPANS.extend([(f'{nm}.0',round(y,1),round(math.dist(A,p),1)),(f'{nm}.1',round(y,1),round(math.dist(p,E_),1))]); HIGH_B[nm]=(A,p,E_,y); span_keep(nm,A,E_,w,y,8.); keep(f'{nm} legs',px-4,px+4,-1,y,p[1]-10,p[1]+10)
high_bridge('high bridge W','W',187,-96.,dep=7.); high_bridge('high bridge E','E',352,87.)
# ==== 5. the Prow: ten tiers of arches from the valley floor to the start =============================================
PL=[-186,-168,-150,-130,-110,-90,-72,-54,-39,-24,0]; PX,PZ=(-29.,31.),(84.,144.)
STRESS=4500.; FLOORT=1.; TOPLOAD=lambda i,nx:35. if i in (0,nx-1) else 8.      # kPa on a column; floor thickness; what the square's houses weigh on the top floor
def box_of_arches(name,x0,x1,z0,z1,lv,bay,dist,hole=(),brace=()):
    """an arcaded hall: rows of piers under vaults, floor by floor"""
    nx=round((x1-x0)/bay); nz=round((z1-z0)/bay); bx,bz=(x1-x0)/nx,(z1-z0)/nz; g=name; N=len(lv)-1
    mid=lambda i,k:all((i-a,k-b) in hole for a in (0,1) for b in (0,1))         # nothing stands in the middle of the open court: a post there carries no floor, so it would not sink with the rest and would tear its beams
    # each column is as thick as its own share of the load asks, so that all are pressed alike and sink alike. Edge and corner columns that were as thick as the middle ones sank half as far, and tore the beams between
    # brace: solid walls from the top down to the rock, ('x' or 'z', first column, last column along it, the line it stands on). They stand IN PLACE of the columns on their line, one casting from end to end, and run through every floor; the floors are cast to their sides. They take the wind: beams and columns alone broke at a third of it.
    # A wall fitted in between columns does not work: the seam tears under plain weight, because the two do not shorten alike. A doorway in every bay on every floor
    node={}; bays={}; END=1.2; WL={}
    for w in brace: ax,a,b,l=w; [node.setdefault((q,l) if ax=='x' else (l,q),w) for q in range(a,b+1)]; [bays.setdefault((ax,q,l) if ax=='x' else (ax,l,q),w) for q in range(a,b)]
    for w in brace:                                     # where two walls meet in a corner the second one stops at the face of the first
        ax,a,b,l=w; d=bx if ax=='x' else bz; e0,e1=[END if node[(q,l) if ax=='x' else (l,q)]==w else 0. for q in (a,b)]; WL[w]=(a*d-e0,b*d+e1)
    FN={}; WT={}
    out=lambda j,*c:any(float(ground(x0+a*bx,z0+b*bz))<lv[j+1]-3. for a,b in c) or j==N-1       # is any corner clear of the hill? Floors wholly inside it are left as rock, all but the top one
    SZ={}
    for i in range(nx+1):
        for k in range(nz+1):
            F_=0.
            for j in range(N-1,-1,-1):
                th=1. if j==N-1 else FLOORT; fl=[(a,b) for a in (i-1,i) for b in (k-1,k) if 0<=a<nx and 0<=b<nz and (a,b) not in hole and out(j,(a,b),(a+1,b),(a,b+1),(a+1,b+1))]
                F_+=sum(bx*bz/4*(24.5*th+5.+(TOPLOAD(a,nx) if j==N-1 else 3.))*(1+.12*(a in (0,nx-1))+.12*(b in (0,nz-1))) for a,b in fl)+sum(bx/2*1.98*24.5 for a,b in ((i-1,k),(i+1,k),(i,k-1),(i,k+1)) if 0<=a<=nx and 0<=b<=nz)
                FN[j,i,k]=F_; t=0. if (i,k) in node else max(1.2,math.sqrt(F_/STRESS)); F_+=t*t*(lv[j+1]-lv[j])*24.5; SZ[j,i,k]=max(1.2,math.sqrt(F_/STRESS))
    for w in brace:                                     # as thick as its load asks, so that walls and columns are pressed alike and sink alike
        G_=0.
        for j in range(N-1,-1,-1): L_=WL[w][1]-WL[w][0]; f=sum(FN[j,i,k] for (i,k),v in node.items() if v==w); t=max(.9,(f+G_)/L_/STRESS); G_+=t*L_*(lv[j+1]-lv[j])*24.5; WT[w,j]=round(max(.9,(f+G_)/L_/STRESS),2)
    for j in range(N):
        y0,y1=lv[j],lv[j+1]; th=1. if j==N-1 else FLOORT; bw=1.8 if j==N-1 else 1.1; rk=lambda x,z,y1=y1:float(ground(x,z))>=y1-3.
        for i in range(nx+1):
            for k in range(nz+1):
                if mid(i,k) or (i,k) in node: continue
                x,z=x0+i*bx,z0+k*bz; t=SZ[j,i,k]; below=f'{name}.{j-1}.{i}.{k}'      # every column goes down to the same bed of rock, the back ones in sleeved shafts through the hill. So all sink alike, and nothing leans on the hill
                if not j: below=add('foundation',f'{name}.pad.{i}.{k}',(x,y0-1.5,z),(t+.8,3.,t+.8),0,on='rock',col=CONC,g=name,dist=dist)
                add('column',f'{name}.{j}.{i}.{k}',(x,(y0+y1-.02)/2,z),(t,y1-.02-y0,t),0,on=[below],col=STONE,g=g,dist=dist)
        for n_,w in enumerate(brace):
            ax,a,b,l=w; u0,u1=WL[w]; t=WT[w,j]; d=bx if ax=='x' else bz; yw=0 if ax=='x' else 90; at=lambda u:(x0+u,z0+l*bz) if ax=='x' else (x0+l*bx,z0+u); nm=f'{name}.{j}.core{n_}'; top=y1-.02 if j<N-1 else y1-th; dw,dh=3.4,4.6
            for q,(o,s_) in enumerate(((a,1),(b,-1))):      # up to the face of the other wall
                v=node[(o,l) if ax=='x' else (l,o)]
                if v!=w: u0,u1=(u0+WT[v,j]/2,u1) if s_>0 else (u0,u1-WT[v,j]/2)
            if not j: below=add('foundation',f'{name}.pad.core{n_}',(at((u0+u1)/2)[0],y0-1.5,at((u0+u1)/2)[1]),(u1-u0,3.,t+.8),yw,on='rock',col=CONC,g=name,dist=dist)
            else: below=f'{name}.{j-1}.core{n_}'
            cuts=[u0]+[v for q in range(a,b) for v in ((q+.5)*d-dw/2,(q+.5)*d+dw/2)]+[u1]; J_=[add('wall',f'{nm}.jamb{q//2}',(at((c0+c1)/2)[0],y0+dh/2,at((c0+c1)/2)[1]),(c1-c0,dh,t),yw,on=[below],col=STONE,g=g,dist=dist) for q,(c0,c1) in enumerate(zip(cuts,cuts[1:])) if q%2==0]
            add('wall',nm,(at((u0+u1)/2)[0],(y0+dh+top)/2,at((u0+u1)/2)[1]),(u1-u0,top-y0-dh,t),yw,on=J_,col=STONE,g=g,dist=dist)
        C=lambda i,k:f'{name}.{j}.core{brace.index(node[i,k])}' if (i,k) in node else f'{name}.{j}.{i}.{k}'; on=lambda *c:[q if q in IX else 'rock' for q in c]
        for i in range(nx):
            for k in range(nz+1):
                x,z=x0+(i+.5)*bx,z0+k*bz
                if not mid(i,k) and not mid(i+1,k) and ('x',i,k) not in bays: add('beam',f'{name}.{j}.bx{i}.{k}',(x,y1-th-.9,z),(bx,1.8,bw),0,on=on(C(i,k),C(i+1,k)),col=STONE,g=g,dist=dist)
                if k in (0,nz) and float(ground(x,z))<y1-4: dress((x,y1-1.-bx*.27,z),(bx,bx*.54,1.5),0,0,STONE,t=1,p=(bx/2-1.,0,bx*.46),dist=dist)
        for k in range(nz):
            for i in range(nx+1):
                x,z=x0+i*bx,z0+(k+.5)*bz
                if not mid(i,k) and not mid(i,k+1) and ('z',i,k) not in bays: add('beam',f'{name}.{j}.bz{i}.{k}',(x,y1-th-.9,z),(bz,1.8,bw),90,on=on(C(i,k),C(i,k+1)),col=STONE,g=g,dist=dist)
                if i in (0,nx) and float(ground(x,z))<y1-4: dress((x,y1-1.-bz*.27,z),(bz,bz*.54,1.5),90,0,STONE,t=1,p=(bz/2-1.,0,bz*.46),dist=dist)
        for i in range(nx):
            for k in range(nz):
                if (i,k) in hole or not out(j,(i,k),(i+1,k),(i,k+1),(i+1,k+1)): continue
                x,z=x0+(i+.5)*bx,z0+(k+.5)*bz; ex=[1.2*(i==nx-1)-1.2*(i==0),1.2*(k==nz-1)-1.2*(k==0)]; c0_,c1_,d0_,d1_=[WT[bays[b],j]/2 if b in bays and j<N-1 else 0. for b in (('z',i,k),('z',i+1,k),('x',i,k),('x',i,k+1))]      # a wall runs through the floor; the floor is cast to its side
                add('slab',f'{name}.{j}.floor{i}.{k}',(x+(ex[0]+c0_-c1_)/2,y1-th/2,z+(ex[1]+d0_-d1_)/2),(bx+abs(ex[0])-c0_-c1_,th,bz+abs(ex[1])-d0_-d1_),0,on=sorted(set(on(C(i,k),C(i+1,k),C(i,k+1),C(i+1,k+1)))),mat=2,col=PAVE,g=g,dist=dist,walk=True,clear=[f'{name}.{j+1}.{a}.{b}' for a in (i,i+1) for b in (k,k+1)])      # cast to the sides of the column that passes through it. The column above stands on the column below, never on the floor

        hx=[i for i,_ in hole]; hzz=[k for _,k in hole]; a0,a1,c0,c1=x0+min(hx)*bx,x0+(max(hx)+1)*bx,z0+min(hzz)*bz,z0+(max(hzz)+1)*bz
        for (cx,cz,l,yw) in (((a0+a1)/2,c0,a1-a0,0),((a0+a1)/2,c1,a1-a0,0),(a0,(c0+c1)/2,c1-c0,90),(a1,(c0+c1)/2,c1-c0,90)): dress((cx,y1+.55,cz),(l,1.1,.1),yw,3,(.1,.1,.1),t=3,p=(1.9,0),dist=dist)
        for q in range(3): lamp(a0+1,y1-3,c0+4+q*6,NEON[(j+q)%3],7,dist,20.); lamp(a1-1,y1-3,c0+4+q*6,NEON[(j*2+q)%3],7,dist,20.)
        for i in range(nx):                              # shops inside the arches
            for k in range(nz):
                x,z=x0+(i+.5)*bx,z0+(k+.5)*bz; rr=random.Random(f'{name}{j}{i}{k}'); H=y1-y0
                if (i,k) in hole or i in (0,nx-1) or k==0 or (j and rr.random()<.2) or max(float(ground(x+u,z+v)) for u in (-4,4) for v in (-4,4))>y0+.5: continue
                h=rr.choice((3.6,6.6,6.6)); add('shell',f'{name}.{j}.shop{i}.{k}',(x,y0+h/2,z),(bx-3.8,h,bz-3.8),0,on=[f'{name}.{j-1}.floor{i}.{k}'] if j else ['rock'],mat=1,col=rr.choice(SHED+HOME),em=.6,g=f'{name}.{j}.shop{i}.{k}',dist=dist,strong='timber'); lamp(x+bx/2,y0+5,z,i=5,d=dist); shanty(lambda u,d,x=x,z=z:(x+u,z+d),bx-4,y0+h,-(bz-4)/2,bz-4,0,dist,rr,H-h-2.5)
        for i in range(nx):
            x=x0+(i+.5)*bx; lamp(x,y0+4,z0+2.5,i=4,d=dist); dress((x,y0+1.8,z0+4.4),(bx-1.5,3.6,.3),0,8,WOOD,p=(3.4,),dist=dist,seed=i+j*9)
            if (i+j)%2: c=NEON[(i*3+j)%6]; dress((x+2,y0+7,z0+3.6),(1.4,4.4,.3),90,4,c,dist=dist,seed=i*7+j); lamp(x+2,y0+7,z0+2.6,c,5,dist)
        for k in range(nz):
            z=z0+(k+.5)*bz
            for xx,q in ((x0,1),(x1,-1)): lamp(xx+2.5*q,y0+4,z,i=4,d=dist); dress((xx+4.4*q,y0+1.8,z),(bz-1.5,3.6,.3),90,8,WOOD,p=(3.4,),dist=dist,seed=k+j*5)
        for (cx,cz,l,yw) in (((x0+x1)/2,z0-1.,x1-x0,0),(x0-1.,(z0+z1)/2,z1-z0,90),(x1+1.,(z0+z1)/2,z1-z0,90)): dress((cx,y1+.55,cz),(l,1.1,.1),yw,3,(.1,.1,.1),t=3,p=(1.9,0),dist=dist)
box_of_arches('prow',*PX,*PZ,PL,10.,4,hole=((2,2),(3,2),(2,3),(3,3)),brace=[('x',a,a+2,l) for l in (2,4) for a in (0,4)]+[('z',a,a+2,l) for l in (2,4) for a in (0,4)])      # eight walls, two bays long. Two and two meet in the corners of the court, so they make four angles, which cannot twist
# ---- the tongue: old worn stone over the drop, where the game starts. It narrows and steps down to its point. The west side and the point have no rail: that is where the fall and the tower's mouth are
TREAD=[(82.9,81.0,-11.7,-6.2),(81.0,79.1,-11.3,-6.6),(79.1,77.2,-10.6,-7.0),(77.2,75.4,-9.75,-7.3),(75.4,73.6,-9.7,-7.6)]      # z south, z north, x west, x east; each 20 cm lower than the one before
START=(-9.1,.9,75.6)                                    # the player's eye: two metres back from the point, 65 cm from the west edge
rt=random.Random('tongue'); LAMPGLASS=(1.,.42,.14)
for i,(z1,z0,xa,xb) in enumerate(TREAD):
    y=-.2*(i+1); add('slab',f'prow.tongue{i}',((xa+xb)/2,y-.55,(z0+z1)/2-(.15 if i else 0)),(xb-xa,1.1,z1-z0+(.3 if i else 0)),0,on=['prow.9.floor1.0','prow.9.floor2.0'] if i==0 else [f'prow.tongue{i-1}','prow.tongue.strut-1','prow.tongue.strut1'],mat=0,col=(.12,.11,.095),g='prow',dist=1,walk=True)
    z=z1
    while z>z0+.2:                                       # flagstones, no two alike, a few sunk or missing
        d=min(rt.uniform(.5,.75),z-z0); x=xa
        while x<xb-.1:
            w=min(rt.uniform(.45,1.15),xb-x); w=xb-x if xb-x-w<.25 else w; f=rt.uniform(.75,1.25)*(1.18 if abs(x+w/2-(xa+xb)/2)<.6 else .86)
            if rt.random()>.06: dress((x+w/2,y+rt.uniform(.0,.022),z-d/2),(w-.035,.05,d-.035),rt.uniform(-.8,.8),0,(.060*f,.056*f,.050*f),dist=1)
            x+=w
        z-=d
    if i<4:
        for q in range(3):                               # low kerb stones along the east side, knee high at most, worn round; two are gone
            if (i,q) in ((1,1),(3,2)): continue
            zz=z1-(q+.5)*(z1-z0)/3; dress((xb-.16,y+.15,zz),(.30,rt.uniform(.24,.34),(z1-z0)/3-.05),rt.uniform(-2,2),0,(.17,.16,.14),dist=1)
    if i<2: dress((xa+.16,y+.14,(z0+z1)/2),(.30,.28,z1-z0-.1),0,0,(.17,.16,.14),dist=1)
for q,x in ((-1,-9.5),(1,-7.8)): DR.append((4,(x,-.93,73.84),(.09,.16,.09),0,0,(.085,.078,.066),0,(),1,None)); DR.append((2,(x,-1.02,73.84),(x,-.86,73.84),.10,0,(.085,.078,.066),0,(),1,None))      # two worn mooring stones at the point
DR.append((2,(-9.5,-.84,73.84),(-7.8,-.85,73.84),.016,12,(.25,.17,.09),0,(),1,None))                                             # and one slack rope between them, at the shin
add('beam','prow.tongue.corbel',(-8.95,-14.05,83.45),(4.4,2.6,1.6),0,on=[next(q for q in ('prow.9.2.0','prow.9.core4') if q in IX)],col=STONE,g='prow',dist=1)      # the seat of both struts, cast round the front column
for q in (-1,1): a,b_=(TREAD[0][2]+1.4 if q<0 else TREAD[0][3]-1.4,-13.,83.4),(-9.3 if q<0 else -8.,-2.0,75.2); add('raker',f'prow.tongue.strut{q}',tuple((u+v)/2 for u,v in zip(a,b_)),(math.dist(a,b_),1.1,1.1),0,on=['prow.tongue.corbel'],col=STONE,g='prow',dist=1,ends3=(a,b_))
# lived in: washing on a bamboo pole over the drop, a bowl and a kettle, a broom, moss, somebody eating with their feet over the edge
pole=((-7.5,-.35,77.0),(-3.9,1.05,73.2)); DR.append((2,*pole,.035,12,(.34,.27,.12),0,(),1,None))
for t,wd,hh,cc in ((.30,.62,.95,(.42,.40,.36)),(.50,.55,.70,(.30,.07,.05)),(.68,.70,1.15,(.10,.17,.22)),(.86,.5,.8,(.45,.33,.12))): px_,py_,pz_=(pole[0][k]+(pole[1][k]-pole[0][k])*t for k in range(3)); dress((px_,py_-hh/2-.03,pz_),(wd,hh,.03),47+rt.uniform(-9,9),12,cc,dist=1)
def small_lamp(x,y,z,i=.5): DR.append((4,(x,y,z),(.085,.12,.085),0,13,LAMPGLASS,1.1,(),1,None)); lamp(x,y-.05,z,(1.,.45,.16),i,1,7.)
small_lamp(-4.05,.78,73.35); small_lamp(-6.35,1.75,81.2); DR.append((2,(-6.35,-.4,81.2),(-6.35,2.0,81.2),.035,12,(.06,.05,.045),0,(),1,None)); small_lamp(-11.55,1.75,82.2); DR.append((2,(-11.55,-.2,82.2),(-11.55,2.0,82.2),.035,12,(.06,.05,.045),0,(),1,None))
sx,sz=-3.6,83.2                                         # sits on the edge of the square east of the tongue, out of the first view
for c_,s_,k_ in (((sx,.38,sz),(.40,.62,.26),(.10,.13,.17)),((sx-.02,.14,sz-.32),(.34,.17,.55),(.05,.05,.06)),((sx,-.25,sz-.98),(.30,.75,.16),(.05,.05,.06))): dress(c_,s_,8,12,k_,dist=1)
DR.append((4,(sx,.83,sz),(.10,.13,.11),0,12,(.05,.04,.04),0,(),1,None)); DR.append((4,(sx-.45,.05,sz+.05),(.09,.05,.09),0,12,(.55,.52,.45),0,(),1,None)); DR.append((4,(sx-.62,.10,sz+.42),(.12,.10,.12),0,12,(.08,.08,.085),0,(),1,None))
DR.append((2,(-9.05,-.78,77.05),(-10.05,-.55,78.6),.018,12,(.30,.22,.10),0,(),1,None)); dress((-8.98,-.76,76.92),(.34,.06,.24),33,12,(.36,.27,.12),dist=1)       # the broom, put down
for q in range(26): zz=rt.uniform(74,82.6); i=min(4,int((82.9-zz)/1.9)); xx=TREAD[i][2]+rt.uniform(.03,.3) if rt.random()<.6 else TREAD[i][3]-rt.uniform(.03,.4); dress((xx,-.2*(i+1)+.03,zz),(rt.uniform(.08,.35),.03,rt.uniform(.08,.4)),rt.uniform(0,90),6,(.05,.075,.03),dist=1)
keep('the tongue',-13,-4,-14,8,72,86)
def spur_bridge(j_l,sec,y,w,cov):                        # from the Lantern's south side to the Prow, level with one of its floors
    a=2*math.pi*(sec+.5)/32; r=50+1.9*max(0,-21.4-y)/260-.1; x=TX+r*math.cos(a); z=TZ+r*math.sin(a); LAN['doors'][(j_l,sec)]=(w/2+.1,3.4,2.); i=int((x-PX[0])//10); j=PL.index(y)-1; SPANS.append((f'spur {y}',y,round(PZ[0]-1.2-z,1))); keep(f'bridge spur {y}',x-w/2,x+w/2,y-8,y+5,z,84)
    arcbridge(f'spur bridge {-y}',(x,z),(x,PZ[0]-1.1),y,w,on=(f'lantern.{j_l-1}.{sec}',f'prow.{j}.floor{i}.0'),covered=cov,rise=5.5)
spur_bridge(7,7,-39,8.,False); spur_bridge(5,8,-72,5.,True); spur_bridge(2,7,-130,5.,False)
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
            xm=(x+APOST[i-1])/2; add('slab',f'arch.deck{i}',(xm,deck-1.4,z),(23.05,2.8,w),0,on=[*{top[k,q] for k in (i-1,i) for q in (-1,1)}],mat=2,col=PAVE,g='arch',dist=17,walk=True,strong='steel',rho=5.)
            for q in (-1,1): lamp(xm-6,deck+3.3,z+q*2.6,i=4,d=17); lamp(xm+6,deck+3.3,z+q*2.6,i=4,d=17); dress((xm,deck+.55,z+q*(w/2-.1)),(23,1.1,.1),0,3,(.12,.12,.12),t=3,p=(1.9,0),dist=17)
    for q in (-1,1): keepo(f'the great arch, west leg {q}',-111,z+q*7.6,13,4.5,0,-82,2); keepo(f'the great arch, east leg {q}',99,z+q*7.6,11,4.5,0,-70,2)
    for k,xm,y0,y1 in (('W',-112.,-70.,0.),('E',102.,-58.,0.)): reserve(k,at_z(k,z),16,y0,y1)
    return Y,H
AY,ATHRUST=longarch(); keep('Long Arch street',-172,161,ADECK,ADECK+5,AZ-3.2,AZ+3.2)
j_g=next(j for j in range(1,13) if abs(level(GAU,j,6)-ADECK)<.1); GAU['doors'][(j_g,6)]=(3.,3.6,2.2); a_=2*math.pi*6.5/24; a_=(29.9*math.cos(a_),-140+29.9*math.sin(a_)),(29.9*math.cos(a_),AZ-10.)
truss('arch to gauge',*a_,ADECK,5.6,2.8,(f'gauge.{j_g-1}.6','arch.deck8'),into=1.8)      # a flat steel span: the deck of the great arch has nothing below it for a stone arch to push on
m_=(a_[0][1]+a_[1][1])/2; add('shell','arch to gauge.hall',(a_[0][0],ADECK+1.8,m_),(abs(a_[1][1]-a_[0][1])-.6,3.6,4.8),-90,on=['arch to gauge'],mat=11,col=WOOD,g='arch to gauge',strong='timber',fix=['arch to gauge'],clear=['gauge.*']); dress((a_[0][0],ADECK+3.9,m_),(abs(a_[1][1]-a_[0][1])+.6,.5,7.2),-90,3,TIN)
# ==== 7. the roads at 0: from the start west over the Well's open mouth, and east through the Drum ======================
RZ=142.; wx,wz,wr,_=TOWER['well']; ch=math.sqrt((wr-1.6)**2-(RZ-wz)**2); ss=at_z('S',RZ,-46); e1=landing('road SW','S',ss,0,8.); e2=landing('road W','W',at_z('W',RZ),0,8.)
for nm,x in (('E',wx+ch),('W',wx-ch)):      # the two legs stand along the wall of the tower, which runs askew under the road here
    ph=math.atan2(RZ-wz,x-wx); fr[x]=legs_frame(f'road.rim{nm}',x-.25*math.cos(ph),RZ-.25*math.sin(ph),[(0.,5.)],half=4.7,yaw=math.degrees(math.atan2(-math.cos(ph),-math.sin(ph))),base=-62.,on=lambda px,pz:f'well.5.{sector(WEL,px,pz)}',t=2.)
    for q in (-1,1): P[IX[f'road.rim{nm}.leg{q}.0']]['fix']=['well.5.*']
RP=[e1,(wx+ch,RZ),(wx-ch,RZ),e2]; RO=['land.road SW.top',fr[wx+ch](0,5.),fr[wx-ch](0,5.),'land.road W.top']
for i,(a,b_) in enumerate(zip(RP,RP[1:])): truss(f'west road.{i}',a,b_,0.,8.,5.,RO[i:i+2]); SPANS.append((f'west road.{i}',0,round(math.dist(a,b_),1)))
for i in (0,1): P[IX[f'west road.{i}']]['fix']=[f'west road.{i+1}']      # one length of steel from cliff to cliff
for i,o in ((0,['road.rimE.beam-5']),(1,['road.rimE.beam-5','road.rimW.beam-5']),(2,['road.rimW.beam-5'])): P[IX[f'west road.{i}']]['pin']=[*(P[IX[f'west road.{i}']].get('pin') or []),*o]
ES=[]
for nm,k,sg,zz in (('road SE','S',-1,135.5),('road E','E',1,135.5)):        # on to the Drum's top, round the New Tower's open ground floor, and off again
    s=at_z(k,zz,46) if k=='S' else at_z(k,zz); e=landing(nm,k,s,0,8.); a=(120+sg*46.,e[1]); truss(nm,a,e,0.,8.,5.,[f'drum.deck{16 if sg<0 else 31}',f'land.{nm}.top']); SPANS.append((nm,0,round(math.dist(a,e),1))); span_keep(nm,a,e,8.,0.,6.); keep('west road',-215,-44,-6,6,RZ-5,RZ+5)
if 'land.drum E-54.top' in IX:
    for n_ in ('land.drum E-54.top',): P[IX[n_]]['fix']=['land.road E.*']
    for n_ in ('drum E-54','drum E-54.arch'): P[IX[n_]]['clear']=[*(P[IX[n_]].get('clear') or []),'land.road E.*']
# ---- the street at 0 along both walls, joined over the dam: one horseshoe
def zero_street(k,s0,s1,off,w=8.,step=8.):
    b=B[k]; n=int((s1-s0)/step); ids=[]
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; pa,pc=(b.at(s,edge(k,s,2)+off(s)+w/2) for s in (a,c)); L=math.dist(pa,pc); m=((pa[0]+pc[0])/2,(pa[1]+pc[1])/2)
        if max(abs(m[0]),abs(m[1]))>249: continue
        yw=math.degrees(math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0])); add('slab',f'zero.{k}{i}',(m[0],-.35,m[1]),(L+1.2,.9,w),yw,on='rock',mat=2,col=PAVE,g=f'zero.{k}{i}',walk=True); keep(f'0 m street {k}{i}',min(pa[0],pc[0])-w/2,max(pa[0],pc[0])+w/2,-.3,5.,min(pa[1],pc[1])-w/2,max(pa[1],pc[1])+w/2)
        if i%2: lamp(m[0],4.2,m[1],i=3.4)
offs=lambda k:(lambda s:1.+11.*math.exp(-((B[k].at(s,0)[1]-AZ)/26.)**4)+11.*math.exp(-((B[k].at(s,0)[1]+150.)/24.)**4))      # it steps back behind the feet of the Long Arch and of the high bridges
sw0,sw1=at_z('W',-214),at_z('W',250); zero_street('W',sw0,sw1,offs('W')); se0,se1=at_z('E',250),at_z('E',-214); zero_street('E',se0,se1,offs('E'))
for i,z in enumerate(np.arange(150,246,12)): add('slab',f'ridge.{i}',(1,-.4,z+6),(12,1.,12.1),0,on='rock',mat=2,col=PAVE,g=f'ridge.{i}',dist=1,walk=True); lamp(-3,4,z+6,i=3.5,d=1)
keep('south ridge street',-5,7,0,5,150,250)
GATES=dict(north=(0,0,-240),south=(1,0,250),west=(-250,0,-14),east=(250,0,-14))
for sg,k in ((-1,'W'),(1,'E')):                          # the west and east gates: road tunnels behind the 0 m street
    s=at_z(k,-14); d=back(k,s,2); a=B[k].at(s,d-1.2); yw=B[k].yaw(s); dress((a[0],5.5,a[1]),(15.,12.,3.),yw,0,STONE); dress((a[0],4.6,a[1]),(9.,8.4,3.2),yw,3,(.012,.012,.014)); [lamp(a[0]-sg*3,7,a[1]+q,(1.,.7,.4),7,2 if k=='W' else 3) for q in (-5,5)]; VOID.append((min(a[0],sg*250),max(a[0],sg*250),0,9,-19,-9,.7,.4,.2)); keep(f'{k} gate',min(a[0],a[0]-sg*18),max(a[0],a[0]-sg*18),0,12,a[1]-9,a[1]+9); GATES['west' if k=='W' else 'east']=(round(a[0]),0,round(a[1])); reserve(k,s,11.,0.,30.)
# ==== 8. stairs and lifts up the walls: six strips, 13 m wide, that join every street from the bottom to the top ========
LAST={'Ebowl':5}                             # the east bowl stair ends at +145: the garden stair of the upper city carries on from there
SHIFT={'Wbowl4':-3.25,'Egorge5':3.25,'Ebowl2':66.}      # where the hill stops short behind a stair, that stack stands this many metres further along the wall
RISERS=[('W gorge','W',-186),('W bowl','W',-30),('W arm','W',186),('E gorge','E',-104),('E bowl','E',34),('E arm','E',176)]
for nm,k,z in RISERS:
    s0_=s=at_z(k,z); nm=nm.replace(' ',''); los=[TOPS[k][j-1] if j else FLOOR for j in range(len(TOPS[k]))]
    hangs=[bool(j) and float(ground(*B[k].at(s,front(k,s,lo+1)+1.)))<lo-3. for j,lo in enumerate(los)]      # the cliff is sheer here: there is no step in the hill, so this stack stands on the one below
    for j,t in enumerate(TOPS[k]):
        lo=los[j]
        if j>=LAST.get(nm,99): break
        if max(abs(v) for v in B[k].at(s,edge(k,s,j)+2))>248: continue
        root=root if hangs[j] else f'rise.{nm}{j}'      # stacks that stand on one another are one building
        n=max(1,round((t-lo)/18)); lv_=[lo+(t-lo)*q/n for q in range(n+1)]
        s=s0_+SHIFT.get(f'{nm}{j}',0.)
        reserve(k,s,7.5,lo if j else -250,t+8 if s!=s0_ or j+1<LAST.get(nm,99)<99 or j+1==LAST.get(nm) else 250 if j+1==len(TOPS[k]) else t+8)
        up=front(k,s,t+1)-front(k,s,lo+1) if j+1<len(los) and hangs[j+1] else 9.
        stack(f'rise.{nm}{j}',B[k],s-6.5,s+6.5,[lo+(t-lo)*q/n for q in range(n+1)],lambda q,k=k,lo=lo:front(k,q,lo+1),lambda q,y,k=k,lo=lo:inv(k,q,max(y,lo+.5)),bay=6.5,style=lambda i,j_:'B' if i==0 else 'L',shopw=0,crown=1.3,lining=.6,first_on=(lambda i,m=f'rise.{nm}{j-1}':f'{m}.{i}.top') if hangs[j] else 'rock',grp=root,posts=max(2.8,up-.1) if up<4.9 else None)
# ==== 9. the cable car ================================================================================================
sc=at_z('E',-22); cA=B['E'].at(sc,edge('E',sc,4)+9); CABLE=((cA[0],152.,cA[1]),(-26.,5.,163.))
for q in (-2,2):
    pr=None
    for t in np.linspace(0,1,21):
        x,y,z=(CABLE[0][i]+(CABLE[1][i]-CABLE[0][i])*t for i in range(3)); y-=26*4*t*(1-t)*.5; c=(x+q,y+4,z)
        if pr: DR.append((2,pr,c,.09,0,(.05,.05,.05),0,(),0,None))
        pr=c
        if abs(t-(.36 if q<0 else .64))<.02: dress((x+q,y+1.2,z),(4.4,2.8,2.6),30,11,(.5,.06,.05))
for nm,(x,y,z),g0 in (('cable top',CABLE[0],145.),('cable foot',CABLE[1],0.)):
    for u in (-4,4):
        for v in (-4,4): add('column',f'{nm}.{u}.{v}',(x+u,(g0-1+y)/2,z+v),(1.,y-g0+1,1.),0,on='rock',col=CONC,g=nm)
    add('slab',f'{nm}.floor',(x,y+.4,z),(11,.8,11),0,on=[f'{nm}.-4.-4',f'{nm}.4.4',f'{nm}.-4.4',f'{nm}.4.-4'],mat=2,col=PAVE,g=nm,walk=True); add('shell',f'{nm}.house',(x,y+5.4,z),(9.5,9.2,9.5),0,on=[f'{nm}.floor'],mat=11,col=RED,em=.5,g=nm,strong='steel'); lamp(x,y+4,z+6,i=6)
keep('cable foot',-32,-20,0,16,157,169); keep('cable top',cA[0]-6,cA[0]+6,145,163,cA[1]-6,cA[1]+6)
# ==== 10. the old block that falls at level 6: on its own feet, with a gap all round ===================================
sl=at_z('E',58); dl=(edge('E',sl,1)+back('E',sl,1))/2+1.; LUCKY=(*B['E'].at(sl,dl),B['E'].yaw(sl))
def RD():                                                # one back corner cuts into the cliff, so it is given its own foot at -58
    c=dict(yaw=LUCKY[2],g='Red Door block',dist=15); add('foundation','Red Door block.raft',(LUCKY[0],-58.5,LUCKY[1]),(24.6,3.,14.6),on='rock',col=CONC,**c); add('shell','Red Door block',(LUCKY[0],-32.5,LUCKY[1]),(24,49,14),on='Red Door block.raft',mat=1,col=(.40,.20,.15),em=.45,strong='rc',**c)
if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'under.py')): RD()              # a stand-in: the under city builds the real one, same place and size
reserve('E',sl,16,-125,0); keepo('Red Door block and its gap',LUCKY[0],LUCKY[1],16,19,LUCKY[2],-58,0)       # 4 m clear at each end, 12 m in front and behind
reserve('W',(at_z('W',-42)+at_z('W',-122))/2,abs(at_z('W',-42)-at_z('W',-122))/2,75.5,150.); BARE=('W',-122.,-42.,75.,150.)       # the bare cliff that faces the start
# ==== 11. under the valley floor: what is kept for the First Station and the buried river ==============================
HALL=dict(long=(-70.,-36.,-246.,-203.,-175.,-45.),round=(TX,TZ,30.,-246.,-198.),shaft=(TX,TZ,14.,-198.,-150.))            # x, y, z edges; middle, radius, y edges; the same
VOID+=[(-70,-36,-246,-203,-175,-45,.95,.70,.30),(TX-30,TX+30,-246,-198,TZ-30,TZ+30,.95,.70,.30),(TX-14,TX+14,-198,-152,TZ-14,TZ+14,.5,.35,.2)]
for i in range(16): a=2*math.pi*(i+.5)/16; add('column',f'lantern.still{i}',(TX+19*math.cos(a),-200.,TZ+19*math.sin(a)),(3.2,92.,3.2),math.degrees(-a),on='rock',col=STONE,g='lantern',dist=6)
def flat_ring(name,r0,r1,y0,y1,n,on,d):
    for i in range(n): a=2*math.pi*(i+.5)/n; L=2*r1*math.tan(math.pi/n)*1.002; add('slab',f'{name}{i}',(TX+math.cos(a)*(r0+r1)/2,(y0+y1)/2,TZ+math.sin(a)*(r0+r1)/2),(L,y1-y0,r1-r0),90-math.degrees(a),on=on(i),mat=2,col=PAVE,g='lantern',dist=d)
flat_ring('lantern.brace',14.,33.2,-200,-198,16,lambda i:[f'lantern.still{i}','rock'],6); flat_ring('lantern.vault.in',14.,21.,-154,-150,16,lambda i:[f'lantern.still{i}'],5); flat_ring('lantern.vault.out',21.,50-3.4-8.+.1,-154,-150,32,lambda i:[f'lantern.still{i//2}',f'lantern.0.{i}.fin'],5)
for q in range(-4,5): h=math.sqrt(14.4**2-(q*3.1)**2); [dress((TX+(q*3.1 if v else 0),-150.5,TZ+(0 if v else q*3.1)),(2*h,1.,.35),90 if v else 0,3,(.09,.08,.07),dist=6) for v in (0,1)]
dress((TX,-150.9,TZ),(20,.1,20),0,7,(.012,.02,.022),dist=6); WALK.append((TX,-150,TZ,30,30,0,5,'lantern.market')); keep('the Lantern: open middle',TX-14,TX+14,-246,250,TZ-14,TZ+14)
cap('the station hall is under here: six storeys at most',-70,-36,-175,-45,FLOOR+19)
for T_,a0,a1 in ((GAU,128,238),(LAN,170,275)):           # on the side by the station hall the towers' feet go on down, so that they do not push on it
    rb=T_['Ro']-T_['tw']; n=T_['n']
    for i in range(n):
        a=360*(i+.5)/n
        if a0<a<a1: t=math.radians(a); r0,r1=rb-T_['hd'],T_['Ro']+2.2; rm=(r0+r1)/2; add('foundation',f"{T_['name']}.deep{i}",(T_['x']+rm*math.cos(t),-216.2,T_['z']+rm*math.sin(t)),(2*r1*math.tan(math.pi/n),59.6,r1-r0),90-a,on='rock',col=CONC,g=f"{T_['name']}.deep",dist=6)
GATE=(-101.,-186.,24.); keep('the gate and its stair',-108,-94,-240,-176,12,70)                                       # the great steel gate at the lip, and the stair behind it down to the buried river
STEP=[(-94-STAIRW/2-.0,FLOOR-(z-16)*54/58.,z) for z in range(16,75,2)]
def strip(pts,w,name,y,mat=7,col=(.012,.02,.024)):
    for a,b_ in zip(pts,pts[1:]): L=math.dist(a,b_); dress(((a[0]+b_[0])/2,y,(a[1]+b_[1])/2),(L+3,.6,w),math.degrees(math.atan2(-(b_[1]-a[1]),b_[0]-a[0])),mat,col)
strip(RIVER,15.4,'river',-187.6); strip(GORGE,27.4,'buried river',-238.6)
FALL=(-80.,11.); 
for q in range(9): dress((-80+(q-4)*1.72,-213.,11.9+.25*(q%3)),(1.5,53.,.5),0,13,(.50,.62,.66),em=.42+.12*(q%2),dist=10)                          # the fall
for y in (-190,-205,-222,-236): lamp(-80,y,17,(.55,.85,1.),13,10,34.)
for q in range(14): DR.append((4,(-80+R.uniform(-9,9),-238+R.uniform(0,5),14+R.uniform(0,8)),(R.uniform(2,4),R.uniform(1.5,3),R.uniform(2,4)),0,13,(.55,.65,.68),.25,(),10,None))
lamp(-84,-183,8,(.6,.85,1.),8,10,26.); lamp(-76,-183,8,(.6,.85,1.),8,10,26.)
keep('the open mouth of the buried river',-94,-66,-240,-20,12,MOUTH)
keep('view from the start to the fall and into the main tower',-94,50,-180,-46,50,83); keep('view from the start, upper part',-94,50,-34,60,50,72)
keep('the New Tower: its foot on the Drum',75,165,0,217,95,185)
SIGHTS=[('the start, looking north',START,(TX,-60.,TZ)),('the start, looking down to the fall',START,(-80.,-200.,12.)),('the start, looking up',START,(60.,150.,-170.))]
# ==== 12. the last step: the towers, once every door is known ==========================================================
def finish():
    begin('skeleton')
    for T_ in (LAN,GAU,WEL,DRU):
        n0=(len(P),len(DR),len(LAMP),len(WALK)); hollow_build(T_)
        if T_ is GAU:                                    # below 0 the Gauge goes dark with Riverside
            for q in P[n0[0]:]: q['dist']=10 if q['c'][1]<0 else 23
            DR[n0[1]:]=[(*d[:8],(10 if d[1][1]<0 else 23),d[9]) for d in DR[n0[1]:]]; LAMP[n0[2]:]=[(*l[:6],(10 if l[1]<0 else 23),l[7]) for l in LAMP[n0[2]:]]; WALK[n0[3]:]=[(*w[:6],(10 if w[1]<0 else 23),w[7]) for w in WALK[n0[3]:]]
    for i in range(32):                                  # a stepped bracket on every inside wall carries the rim out to the edge of the open middle, where the New Tower's inner posts stand
        for q,(r_,y0_,y1_) in enumerate(((28.4,-22.,-16.5),(26.2,-16.5,-11.),(24.05,-11.,-5.5))): c,s,yw=DRU['ring'](r_,DRU['rc']+.3,y0_,y1_,i,2.8,True); add('wall',f'drum.crown{i}.{q}',c,s,yw,on=[f'drum.6.{i}.fin'],col=CONC,g='drum',dist=16)
    for i in range(32): c,s,yw=DRU['ring'](24.,46.2,-5.5,0.,i); add('slab',f'drum.deck{i}',c,s,yw,on=[f'drum.6.{i}',f'drum.6.{i}.fin',f'drum.6.{(i+1)%32}.fin'],mat=2,col=PAVE,g='drum',dist=16,walk=True)      # a ring of concrete 5.5 m deep: the New Tower stands on it
    for T_,f in ((GAU,FLOOR),(WEL,FLOOR),(DRU,FLOOR)): add('slab',T_['name']+'.floor',(T_['x'],f-.1,T_['z']),(1.36*(T_['rc']-3),.6,1.36*(T_['rc']-3)),0,on='rock',mat=2,col=PAVE,g=T_['name']+'.floor',dist=10 if T_ is GAU else T_['d'],walk=True)
    def market(T,y,r0,r,n):
        for i in range(n): a=R.uniform(0,6.283); q=math.sqrt(R.uniform(r0*r0,r*r)); x,z=T['x']+q*math.cos(a),T['z']+q*math.sin(a); dress((x,y+1.3,z),(3.4,2.6,2.4),R.uniform(0,180),8,WOOD,p=(1.7,),dist=T['d'],seed=i); dress((x,y+2.9,z),(4.4,.14,3.6),R.uniform(0,180),14,R.choice([(.55,.04,.04),(.5,.10,.05),(.10,.18,.24)]),em=.25,dist=T['d']); lamp(x,y+3.3,z,i=6,d=T['d']); person(x+2,y,z+1)
    market(LAN,-150,17,30,40); market(GAU,FLOOR,0,16,12); market(WEL,FLOOR,0,18,18); market(DRU,FLOOR,0,26,24)
    for i in range(16):                                  # stalls and people round the Lantern's rim, seen from the start
        a=2*math.pi*(i*2+1.2)/32; x,z=TX+42*math.cos(a),TZ+42*math.sin(a)
        if abs(z-LZ)<9 or (z>40 and abs(x-6)<8): continue
        dress((x,-37.7,z),(3.6,2.6,2.6),math.degrees(-a)+90,8,WOOD,p=(1.8,),dist=5,seed=i); dress((x,-36.1,z),(4.8,.14,4.),math.degrees(-a)+90,14,[(.5,.05,.04),(.1,.2,.26),(.45,.25,.06)][i%3],em=.2,dist=5); lamp(x,-35.6,z,i=7,d=5); [person(x+R.uniform(-3,3),-39,z+R.uniform(-3,3)) for _ in range(3)]
