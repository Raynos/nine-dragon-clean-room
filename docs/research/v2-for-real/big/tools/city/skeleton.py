"""THE FROZEN SKELETON: towers, dam, spur hall, great bridges, railway, streets at 0, wall stairs, cable car, and the space kept for others.
Nothing here changes unless its owner changes it. Import it, never edit it. Numbers other files may need are in the names in capitals."""
import os
from kit import *
from bridges import *
begin('skeleton'); W,S,E=B['W'],B['S'],B['E']
sn=lambda i,n,ph=0: math.sin(2*math.pi*(i+.5)/n+ph)
# ==== 1. five hollow towers: middle, levels, rim =======================================================================
LAN=hollow_new('lantern',[-186,-150,-130,-110,-90,-72,-54,-39],lambda i:-36.4,32,8.,5.6,tw=3.4,first=1,low=6,bare=(24,),baseways=(),windows=(2,3,5,9,10,13,14,18,19,21,26,27,29),hue=(1.,.42,.10),signs={4:(-110,),12:(-120,-60),19:(-150,),27:(-140,-70)},core=32.3,crown={5:10.5,13:8.,18:12.,19:6.,20:7.5,21:12.5,24:7.,25:11.5,27:9.,28:5.5},onfloor={1:'lantern.vault.rim'},joints=(-168.,-161.,-155.5))      # joints: at the corbels under the lowest ring street, too
GAU=hollow_new('gauge',[-186]+[82-23*q for q in range(11,-1,-1)],lambda i:106.+23*i/24,24,6.,4.8,tw=2.8,helix=23.,first=1,bare=(17,),baseways=(1,13),portal=2.6,windows=(2,3,7,9,13,14,18,20,21),hue=(1.,.12,.55),signs={8:(-150,-70),4:(-130,20),13:(-150,),20:(-140,-60)},fin=(1.8,1.1),tie=(1.75,2.2),belts=(-178.,),freeledge=True)
WEL=hollow_new('well',[-186,-168,-150,-130,-108,-86],lambda i:-62.,24,6.,4.8,tw=2.8,first=1,bare=(6,),baseways=(2,3,14,15),fill=.92,windows=(0,4,5,9,11,16,18,22),hue=(.06,.92,.78),signs={21:(-140,),19:(-150,-100),10:(-140,),1:(-120,)})
DRU=hollow_new('drum',[-186,-147,-124,-100,-80,-54,-28],lambda i:-5.5,32,11.2,6.4,tw=3.4,first=1,bare=(8,),baseways=(10,11,26),fill=.92,windows=(2,3,9,12,13,14,18,20,23,27,29),hue=(1.,.86,.55),signs={19:(-140,-70),24:(-130,),5:(-150,),14:(-60,)},fin=(2.4,2.0),tie=(2.0,4.0),belts=(-166.5,),mid=True)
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
def dam_face():
    """what makes the wall read as a dam from 290 m away: ribs, galleries with lamps, stairs, two sluices where the first view meets it, stains, a few huts. Painted: the ribs would add under 2% to the weight of a block, everything else less"""
    rd=random.Random('dam'); st_=DB.len/nd; mid=lambda j:(tiers[j]+tiers[j+1])/2
    def f(s_,y,out): j=max(0,min(len(tiers)-2,next((q for q in range(len(tiers)-1) if y<tiers[q+1]),99))); x,z=DB.at(s_,dface(0,mid(j))-out); return x,y,z      # a point in front of the wall
    has=lambda s_,y:f'dam.{int(max(0,min(nd-1,s_//st_)))}.{max(0,min(len(tiers)-2,next((q for q in range(len(tiers)-1) if y<tiers[q+1]),99)))}' in IX and float(ground(*[f(s_,y,3.)[k] for k in (0,2)]))<y-3
    def b(s_,y0,y1,w,dp,mat,col,out=0.,**k):
        if y1-y0>.05 and has(s_,(y0+y1)/2): c=f(s_,(y0+y1)/2,out+dp/2-.02); dress(c,(w,y1-y0,dp),DB.yaw(s_),mat,col,dist=7,**k)
    for i in range(2,nd-1,2):                            # the ribs: they step back as they rise
        for j in range(len(tiers)-1): b(i*st_,tiers[j]+(.5 if j else 0),tiers[j+1]-(1.6 if j==len(tiers)-2 else 0),3.-.25*j,2.4-.3*j,0,(.56,.54,.50))
    n=int(DB.len/4)
    for j,y in enumerate(tiers[1:-1],1):                 # an inspection gallery at every joint, with a rail and a lamp every 12 m
        for q in range(n):
            s_=(q+.5)*DB.len/n; b(s_,y+.38,y+.5,DB.len/n+.05,1.9,3,(.16,.155,.15),out=1.2 if j<4 else .9); b(s_,y+.5,y+1.55,DB.len/n+.05,.06,3,(.20,.11,.07),out=3. if j<4 else 2.7,t=3,p=(1.3,0))
            if q%3==1 and has(s_,y+1): x,y_,z=f(s_,y+3.,2.2); dress((x,y_,z),(.5,.35,.35),DB.yaw(s_),13,(1.,.66,.30),em=2.2,dist=7); lamp(*f(s_,y+2.9,3.4),(1.,.60,.26),3.,7,16.)
    for s0,sg in ((3.3*st_,1),(9.6*st_,-1),(16.4*st_,1),(21.6*st_,-1)):      # the stairs between them, in long single flights
        for j in range(1,len(tiers)-2):
            y0,y1=tiers[j]+.5,tiers[j+1]+.5; m=22; d_=sg*(1 if j%2 else -1)
            for q in range(m): b(s0+d_*(q+.5-m/2)*.72,y0+(y1-y0)*q/m,y0+(y1-y0)*q/m+.16,.95,1.1,3,(.19,.12,.08),out=1.3)
            if has(s0,y0+3) and has(s0,y1-3): p_,q_=(f(s0+d_*e*m*.36,y,2.5) for e,y in ((-1,y0+1.1),(1,y1+1.1))); DR.append((2,p_,q_,.05,3,(.24,.12,.07),0,(),7,None))
    for s_ in (4.5*st_,19.5*st_):                        # the sluices: a concrete mouth under the crest, a rusty gate drawn half way up, and the water
        for e in (-1,1): b(s_+e*3.5,-36.,-20.,1.6,3.4,0,(.44,.43,.39))
        b(s_,-22.4,-19.6,8.8,3.8,0,(.44,.43,.39)); b(s_,-34.6,-22.4,5.4,.5,3,(.006,.007,.008)); b(s_,-28.4,-22.4,5.4,.9,3,(.26,.10,.055)); [b(s_,y,y+.35,5.4,1.15,3,(.18,.07,.04)) for y in (-28.2,-26.2,-24.2)]; b(s_,-36.,-34.6,6.4,4.6,0,(.36,.35,.32)); b(s_,-19.6,-15.8,6.,3.2,1,(.42,.20,.14),em=.5)      # on top the keeper's cabin with the winch
        for q in range(80):                              # the water falls in ropes, white where it leaves the lip, and breaks up lower down
            u=rd.gauss(0,1.5); y1=-34.6-abs(rd.gauss(0,1))*(0 if q<16 else 60); y0=max(-184.,y1-rd.uniform(24,95)); c_=rd.uniform(.68,.96); w=rd.uniform(.16,.75); y=y1
            while y>y0: h=min(rd.uniform(9,16),y-y0); b(s_+max(-2.4,min(2.4,u))*(1+(-34-y)/260),y-h,y,w,.10,0,(c_*.93,c_,c_*1.02),out=4.4-min(2.4,(-34.6-y)*.03)+rd.uniform(0,.5),em=.14); y-=h
        for q in range(34): x,y,z=f(s_+rd.gauss(0,4.),-184.+abs(rd.gauss(0,3.)),3.+abs(rd.gauss(0,2.5))); r_=rd.uniform(.6,2.3); DR.append((4,(x,y,z),(r_,r_*.7,r_),0,0,(.80,.84,.86),.04,(),7,None))
        for e in (-1,1): b(s_+e*4.6,-150.,-36.,rd.uniform(1.6,2.6),.05,0,(.10,.115,.10))      # the wall beside it is wet and dark
    for q in range(150):                                 # a hundred years of stains: dark water marks, lime, rust under the galleries
        s_=rd.uniform(2*st_,(nd-2)*st_); y1=rd.choice(tiers[2:])-(1.8 if rd.random()<.5 else rd.uniform(2,20)); l=rd.uniform(5,24); w=rd.uniform(.25,1.7); c=rd.choice(((.13,.13,.12),(.16,.155,.14),(.10,.12,.095),(.50,.49,.45),(.27,.17,.11))); b(s_,y1-l,y1,w,.05,0,c); b(s_+rd.uniform(-.4,.4),y1-l*rd.uniform(1.2,1.6),y1-l,w*.5,.045,0,c)
    for q in range(3,nd-3):                              # poured in lifts: a thin dark line every 6 m
        for y in np.arange(-180.,-4.,6.2): b((q+.5)*st_,y,y+.12,st_-.1,.05,3,(.16,.155,.145))
    for s_,y,w,h in ((6.6*st_,-61.5,9.,8.),(7.4*st_,-92.5,7.,6.),(17.6*st_,-61.5,11.,9.),(18.4*st_,-30.5,6.6,6.),(14.4*st_,-92.5,8.,7.),(20.7*st_,-92.5,9.,8.)):      # huts on the galleries, wardens' and squatters'
        if has(s_,y+2) and has(s_-w/2,y+2) and has(s_+w/2,y+2): o_=1.; at=lambda u,d,s_=s_,y=y:DB.at(s_+u,dface(0,mid(next(q for q in range(len(tiers)-1) if y+1<tiers[q+1])))-o_+d); grow(at,w,y,y+h,0.,DB.yaw(s_),7,rd,1.6,2.)
dam_face()
dress((0,-6,-244),(330,4,20),0,7,(.01,.02,.02)); keep('dam crest street',-92,92,0,5,-236,-200)
# ==== 3. the railway at +28 and the cross street at -39, on one line of tall legs, straight over the open Lantern =======
railway(LAN); lw,le=at_z('W',LZ),at_z('E',LZ)      # bridges.py
xl=landing('cross W','W',lw,CROSS,8.,t=4.4); xr=landing('cross E','E',le,CROSS,8.,t=4.4); yl=landing('low W','W',lw,LOWW,7.,t=4.4); yr=landing('low E','E',le,LOWE,7.,t=4.4); ro=TX-TX+50.2
def deck_line(name,pts,y,w,ons):
    for i,(a,b_) in enumerate(zip(pts,pts[1:])):        # the deck runs through over the trestle, which it holds upright in the storm: some 5 MN sideways go into the cliff at its end. So that seat is longer and the wall under its landing thicker than elsewhere
        truss(f'{name}.{i}',a,b_,y,w,CD,[ons[i],ons[i+1]],big=(2.8,2.2)); SPANS.append((f'{name}.{i}',y,round(math.dist(a,b_),1)))
deck_line('cross W',[(TX-ro,LZ),(-95.,LZ),xl],CROSS,8.,['lantern.6.16',fr[-95.](CROSS,CD),'land.cross W.top']); deck_line('cross E',[(TX+ro,LZ),(95.,LZ),xr],CROSS,8.,['lantern.6.31',fr[95.](CROSS,CD),'land.cross E.top'])
P[IX['cross E.1']].setdefault('clear',[]).append('way.*')      # the way beside the landing lay 12 cm deep in its end, and the test took that for a clamp
deck_line('low W',[(TX-ro-.6,LZ),(-95.,LZ),yl],LOWW,6.4,['lantern.3.16',fr[-95.](LOWW,CD),'land.low W.top']); deck_line('low E',[(TX+ro+.6,LZ),(95.,LZ),yr],LOWE,6.4,['lantern.2.31',fr[95.](LOWE,CD),'land.low E.top'])
for n_ in ('cross W','cross E','low W','low E'): street_shoes(n_)      # bridges.py
LAN['doors'].update({(7,16):(4.2,4,2),(7,31):(4.2,4,2),(4,16):(3.3,3.6,2.4),(3,31):(3.3,3.6,2.4)}); keep('cross street',-150,150,CROSS-6,CROSS+6,LZ-5,LZ+5)
# ==== 4. bridges from tower to wall ====================================================================================
for a,k,y,c in ((214,'W',-150,1),(224,'W',-110,0),(332,'E',-150,1),(318,'E',-72,0),(343,'E',-130,1)): hop(LAN,k,y,a,bool(c),flat=y==-130)      # E -130 as an arch lost its thrust when the tower swayed: a flat steel span, held at the rock and sliding at the tower
for a,k,y,c in ((188,'W',-137,1),(172,'W',-92,0),(200,'W',-46,1),(352,'E',-148,0),(8,'E',-102,1),(340,'E',-45,0)): hop(GAU,k,y,a,bool(c),flat=y in (-102,-45,-148))      # E -102 as an arch snapped (117%) when the tower swayed
for a,k,y,c,f in ((187,'W',-150,0,None),(202,'W',-108,1,None),(2,'S',-130,0,-3.5),(20,'S',-86,1,-3.5)): hop(WEL,k,y,a,bool(c),face=f)
for a,k,y,c in ((8,'E',-147,1),(330,'E',-100,0),(352,'E',-54,1),(172,'S',-124,0),(190,'S',-80,1),(166,'S',-28,0)): hop(DRU,k,y,a,bool(c),flat=True)      # all flat: the New Tower stands on the Drum and presses it down, and an arch between it and the rock is squeezed (E -54 fell, S -124 stood at 154%)
q_=P[IX['land.lantern W-150.top']]; a_=math.radians(q_['yaw']); q_['c']=(q_['c'][0]+.25*math.cos(a_),q_['c'][1],q_['c'][2]-.25*math.sin(a_)); q_['size']=(6.5,*q_['size'][1:])      # its edge ran 0.4 m into the fin of the landing at -110, was caught there and sheared at 188%: it ends 10 cm short of it
high_bridges(GAU)      # bridges.py
# ==== 5. the Prow: ten tiers of arches from the valley floor to the start =============================================
PL=[-186,-168,-150,-130,-110,-90,-72,-54,-39,-24,0]; PX,PZ=(-29.,31.),(84.,144.)
STRESS=3600.; FLOORT=1.; TIE=1.2; TOPLOAD=lambda i,nx:35. if i in (0,nx-1) else 8.      # kPa on a column; floor thickness; how much wider the beams are that tie one wall to the next; what the square's houses weigh on the top floor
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
        for j in range(N-1,-1,-1): L_=WL[w][1]-WL[w][0]; f=sum(FN[j,i,k] for (i,k),v in node.items() if v==w); t=max(1.2,(f+G_)/L_/STRESS); G_+=t*L_*(lv[j+1]-lv[j])*24.5; WT[w,j]=round(max(1.2,(f+G_)/L_/STRESS),2)
    for j in range(N):
        y0,y1=lv[j],lv[j+1]; th=1. if j==N-1 else FLOORT; bw=3.0 if j==N-1 else 1.8; rk=lambda x,z,y1=y1:float(ground(x,z))>=y1-3.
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
                for v in brace:                          # and the first ends flush with the far side of the second, so that no floor is pinched on its end
                    if v!=w and v[0]!=ax and v[3]==o and l in (v[1],v[2]) and node[(o,l) if ax=='x' else (l,o)]==w: u0,u1=(o*d-WT[v,j]/2,u1) if s_>0 else (u0,o*d+WT[v,j]/2)
            if not j: below=add('foundation',f'{name}.pad.core{n_}',(at((u0+u1)/2)[0],y0-1.5,at((u0+u1)/2)[1]),(u1-u0,3.,t+.8),yw,on='rock',col=CONC,g=name,dist=dist)
            else: below=f'{name}.{j-1}.core{n_}'
            cuts=[u0]+[v for q in range(a,b) for v in ((q+.5)*d-dw/2,(q+.5)*d+dw/2)]+[u1]; J_=[add('wall',f'{nm}.jamb{q//2}',(at((c0+c1)/2)[0],y0+dh/2,at((c0+c1)/2)[1]),(c1-c0,dh,t),yw,on=[below],col=STONE,g=g,dist=dist) for q,(c0,c1) in enumerate(zip(cuts,cuts[1:])) if q%2==0]
            for c0,c1 in list(zip(cuts,cuts[1:]))[1::2]:      # the strong frame round each doorway. Its bars (12 of 32 mm across the top) lie inside the wall, which stays one casting: as a beam of its own it draws the load to itself and shears (tried: 154% in concrete, 98% in steel). What shows is a red frame with a gold edge, 15 cm proud
                m=at((c0+c1)/2); dress((m[0],y0+dh+.6,m[1]),(c1-c0+1.2,1.2,t+.3),yw,0,(.46,.05,.035),dist=2); dress((m[0],y0+dh+.06,m[1]),(c1-c0,.1,t+.4),yw,13,(.95,.62,.18),em=1.2,dist=2)
                for u in (c0-.3,c1+.3): p=at(u); dress((p[0],y0+dh/2,p[1]),(.6,dh,t+.3),yw,0,(.46,.05,.035),dist=2)
            add('wall',nm,(at((u0+u1)/2)[0],(y0+dh+top)/2,at((u0+u1)/2)[1]),(u1-u0,top-y0-dh,t),yw,on=J_,col=STONE,g=g,dist=dist)
        C=lambda i,k:f'{name}.{j}.core{brace.index(node[i,k])}' if (i,k) in node else f'{name}.{j}.{i}.{k}'; on=lambda *c:[q if q in IX else 'rock' for q in c]
        def span(p,q,ax):                                # a beam goes from face to face of what carries it, 1 cm let in. Drawn from middle to middle, two beams met inside the column, and the tester shared one face of it between them (a quarter of the end was counted)
            f=[]
            for c,s_,a0 in ((C(*p),1,p),(C(*q),-1,q)):
                m=a0[0]*bx+x0 if ax=='x' else a0[1]*bz+z0
                if c in IX: v=P[IX[c]]; L_,_,W_=v['size']; h=(L_ if (abs(math.cos(math.radians(v.get('yaw') or 0)))>.7)==(ax=='x') else W_)/2; m=v['c'][0 if ax=='x' else 2]+s_*(h-.01)
                f.append(m)
            return (f[0]+f[1])/2,f[1]-f[0]
        for i in range(nx):
            for k in range(nz+1):
                x,z=x0+(i+.5)*bx,z0+k*bz
                if not mid(i,k) and not mid(i+1,k) and ('x',i,k) not in bays:
                    xm,lx=span((i,k),(i+1,k),'x'); add('beam',f'{name}.{j}.bx{i}.{k}',(xm,y1-th-.9,z),(lx,1.8,bw+TIE*(bool(brace) and j<N-1 and i in (nx//2-1,nx//2) and 0<k<nz)),0,on=on(C(i,k),C(i+1,k)),clear=[f'{name}.{j}.floor{a}.{b}' for a in (i-1,i+1) for b in (k-1,k)],col=STONE,g=g,dist=dist)
                if k in (0,nz) and float(ground(x,z))<y1-4: dress((x,y1-1.-bx*.27,z),(bx,bx*.54,1.5),0,0,STONE,t=1,p=(bx/2-1.,0,bx*.46),dist=dist)
        for k in range(nz):
            for i in range(nx+1):
                x,z=x0+i*bx,z0+(k+.5)*bz
                if not mid(i,k) and not mid(i,k+1) and ('z',i,k) not in bays:
                    zm,lz=span((i,k),(i,k+1),'z'); add('beam',f'{name}.{j}.bz{i}.{k}',(x,y1-th-.9,zm),(lz,1.8,bw+TIE*(bool(brace) and j<N-1 and k in (nz//2-1,nz//2) and 0<i<nx)),90,on=on(C(i,k),C(i,k+1)),clear=[f'{name}.{j}.floor{a}.{b}' for a in (i-1,i) for b in (k-1,k+1)],col=STONE,g=g,dist=dist)
                if i in (0,nx) and float(ground(x,z))<y1-4: dress((x,y1-1.-bz*.27,z),(bz,bz*.54,1.5),90,0,STONE,t=1,p=(bz/2-1.,0,bz*.46),dist=dist)
        for i in range(nx):
            for k in range(nz):
                if (i,k) in hole or not out(j,(i,k),(i+1,k),(i,k+1),(i+1,k+1)): continue
                x,z=x0+(i+.5)*bx,z0+(k+.5)*bz; ex=[1.2*(i==nx-1)-1.2*(i==0),1.2*(k==nz-1)-1.2*(k==0)]; c0_,c1_,d0_,d1_=[WT[bays[b],j]/2 if b in bays and j<N-1 else 0. for b in (('z',i,k),('z',i+1,k),('x',i,k),('x',i,k+1))]      # a wall runs through the floor; the floor is cast to its side
                add('slab',f'{name}.{j}.floor{i}.{k}',(x+(ex[0]+c0_-c1_)/2,y1-th/2,z+(ex[1]+d0_-d1_)/2),(bx+abs(ex[0])-c0_-c1_,th,bz+abs(ex[1])-d0_-d1_),0,on=sorted(set(on(C(i,k),C(i+1,k),C(i,k+1),C(i+1,k+1)))),mat=2,col=PAVE,g=g,dist=dist,walk=True,clear=[f'{name}.{j+1}.{a}.{b}' for a in (i,i+1) for b in (k,k+1)]+[f'{name}.{j}.{a}.{b}' for a in (i,i+1) for b in (k,k+1) if brace and (a==nx//2 or b==nz//2)])      # cast to the sides of the column that passes through it. The column above stands on the column below, never on the floor. Round the columns halfway between two walls there is a gap: the floor lies on the beams there, and the push from wall to wall does not go through the column

        hx=[i for i,_ in hole]; hzz=[k for _,k in hole]; a0,a1,c0,c1=x0+min(hx)*bx,x0+(max(hx)+1)*bx,z0+min(hzz)*bz,z0+(max(hzz)+1)*bz
        for (cx,cz,l,yw) in (((a0+a1)/2,c0,a1-a0,0),((a0+a1)/2,c1,a1-a0,0),(a0,(c0+c1)/2,c1-c0,90),(a1,(c0+c1)/2,c1-c0,90)): dress((cx,y1+.55,cz),(l,1.1,.1),yw,3,(.1,.1,.1),t=3,p=(1.9,0),dist=dist)
        for q in range(3): lamp(a0+1,y1-3,c0+4+q*6,NEON[(j+q)%3],7,dist,20.); lamp(a1-1,y1-3,c0+4+q*6,NEON[(j*2+q)%3],7,dist,20.)
        for i in range(nx):                              # shops inside the arches
            for k in range(nz):
                x,z=x0+(i+.5)*bx,z0+(k+.5)*bz; rr=random.Random(f'{name}{j}{i}{k}'); H=y1-y0
                if (i,k) in hole or i in (0,nx-1) or k==0 or (j and rr.random()<.2) or max(float(ground(x+u,z+v)) for u in (-4,4) for v in (-4,4))>y0+.5: continue
                h=rr.choice((3.6,6.6,6.6)); add('shell',f'{name}.{j}.shop{i}.{k}',(x,y0+h/2,z),(bx-4.2,h,bz-4.2),0,on=[f'{name}.{j-1}.floor{i}.{k}'] if j else ['rock'],mat=1,col=rr.choice(SHED+HOME),em=.6,g=f'{name}.{j}.shop{i}.{k}',dist=dist,strong='timber'); lamp(x+bx/2,y0+5,z,i=5,d=dist); shanty(lambda u,d,x=x,z=z:(x+u,z+d),bx-4.4,y0+h,-(bz-4.4)/2,bz-4.4,0,dist,rr,H-h-2.5)      # 4.2 m less than the bay: at least 0.9 m stays free between a shop and the walls beside a stair
        for i in range(nx):
            x=x0+(i+.5)*bx; lamp(x,y0+4,z0+2.5,i=4,d=dist); dress((x,y0+1.8,z0+4.4),(bx-1.5,3.6,.3),0,8,WOOD,p=(3.4,),dist=dist,seed=i+j*9)
            if (i+j)%2: c=NEON[(i*3+j)%6]; dress((x+2,y0+7,z0+3.6),(1.4,4.4,.3),90,4,c,dist=dist,seed=i*7+j); lamp(x+2,y0+7,z0+2.6,c,5,dist)
        for k in range(nz):
            z=z0+(k+.5)*bz
            for xx,q in ((x0,1),(x1,-1)): lamp(xx+2.5*q,y0+4,z,i=4,d=dist); dress((xx+4.4*q,y0+1.8,z),(bz-1.5,3.6,.3),90,8,WOOD,p=(3.4,),dist=dist,seed=k+j*5)
        for (cx,cz,l,yw) in (((x0+x1)/2,z0-1.,x1-x0,0),(x0-1.,(z0+z1)/2,z1-z0,90),(x1+1.,(z0+z1)/2,z1-z0,90)): dress((cx,y1+.55,cz),(l,1.1,.1),yw,3,(.1,.1,.1),t=3,p=(1.9,0),dist=dist)
box_of_arches('prow',*PX,*PZ,PL,10.,4,hole=((2,2),(3,2),(2,3),(3,3)),brace=[('x',a,a+2,l) for l in (2,4) for a in (0,4)]+[('z',a,a+2,l) for l in (2,4) for a in (0,4)])      # eight walls, two bays long. Two and two meet in the corners of the court, so they make four angles, which cannot twist
# ---- the tongue: old worn stone over the drop, where the game starts. It narrows and steps down to its point. A slim rail to lean on runs round the point and the east side. The west side has none: there the hook comes in, and there one falls
TREAD=[(82.9,81.0,-11.7,-6.2),(81.0,79.1,-11.3,-6.6),(79.1,77.2,-10.6,-7.0),(77.2,75.4,-9.75,-7.3),(75.4,74.4,-9.95,-7.85)]      # z south, z north, x west, x east; each 20 cm lower than the one before
START=(-9.1,.9,75.6)                                    # the player's eye: 1.2 m back from the point, so that the stone stays below the picture and the rings of the main tower lie open in front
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
IRON_=(.07,.075,.075); bar=lambda p,q,r=.022,c=IRON_: DR.append((2,p,q,r,3,c,0,(),1,None))
RP_=[(-9.85,-1.,74.5),(-8.9,-1.,74.5),(-7.95,-1.,74.5),(-7.95,-1.,75.32),(-7.42,-.8,75.5),(-7.42,-.8,77.1)]      # the rail's posts: along the point, then up the east side
for p_ in RP_: bar(p_,(p_[0],p_[1]+1.02,p_[2]),.026); dress((p_[0],p_[1]+.03,p_[2]),(.13,.06,.13),0,3,IRON_,dist=1)
for p_,q_ in zip(RP_,RP_[1:]): bar((p_[0],p_[1]+1.02,p_[2]),(q_[0],q_[1]+1.02,q_[2]),.032,(.20,.115,.055)); [bar((p_[0],p_[1]+h_,p_[2]),(q_[0],q_[1]+h_,q_[2]),.014) for h_ in (.34,.68)]      # the top bar is worn to the metal by hands
for i,(z1,z0,xa,xb) in enumerate(TREAD[1:],1):           # worn steps: a paler nosing in three stones, the middle one trodden lower
    for q in range(3): dress((xa+(q+.5)*(xb-xa)/3,-.2*i+(.004 if q==1 else .018),z1+.10),((xb-xa)/3-.03,.05,.22),rt.uniform(-.8,.8),0,(.135,.125,.108) if q==1 else (.105,.098,.085),dist=1)
for k_ in range(20): t0,t1=2*math.pi*k_/20,2*math.pi*(k_+.72)/20; bar((-9.45+.34*math.cos(t0),-.775,76.35+.34*math.sin(t0)),(-9.45+.34*math.cos(t1),-.775,76.35+.34*math.sin(t1)),.018,(.62,.46,.10))      # the hook's landing mark: a ring of worn yellow paint at the open west side
for u_ in (-.17,0.,.17): dress((-9.45+u_,-.772,76.35),(.05,.012,.42-abs(u_)),0,3,(.55,.40,.09),dist=1)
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
for q in range(90): zz=rt.uniform(74.5,82.6); i=min(4,int((82.9-zz)/1.9)); xx=TREAD[i][2]+rt.uniform(.03,.22) if rt.random()<.6 else TREAD[i][3]-rt.uniform(.03,.25); dress((xx,-.2*(i+1)+.03,zz),(rt.uniform(.03,.11),.025,rt.uniform(.03,.12)),rt.uniform(0,90),6,(.05,.075,.03),dist=1)      # moss in the joints, in small tufts
def pot(x,y,z,r_,h_,c_,leaf=True):                        # a clay pot, and what grows in it
    DR.append((2,(x,y,z),(x,y+h_,z),r_,0,c_,0,(),1,None)); DR.append((2,(x,y+h_-.03,z),(x,y+h_+.01,z),r_*1.14,0,c_,0,(),1,None))
    for k_ in range(9 if leaf else 0): t_=rt.uniform(0,6.28); q_=rt.uniform(.05,.20); DR.append((4,(x+q_*math.cos(t_),y+h_+rt.uniform(.06,.38),z+q_*math.sin(t_)),(rt.uniform(.04,.085),rt.uniform(.05,.11),rt.uniform(.04,.085)),0,6,(.06,rt.uniform(.12,.20),.045),0,(),1,None))
for x_,z_,r_,h_,c_ in ((-7.62,75.72,.15,.26,(.30,.12,.06)),(-7.60,76.10,.11,.19,(.10,.16,.17)),(-7.24,77.45,.19,.32,(.28,.11,.055)),(-7.22,77.92,.13,.22,(.36,.30,.20))): pot(x_,-.8 if z_<77.2 else -.6,z_,r_,h_,c_)
for x_,z_,c_ in ((-7.15,79.5,(.34,.035,.03)),(-7.0,80.45,(.05,.16,.20)),(-7.75,80.0,(.34,.035,.03))):      # three stools and a crate with two cups, against the east kerb: 2.9 m of the step stay free
    dress((x_,-.4+.40,z_),(.30,.035,.30),rt.uniform(-20,20),12,c_,dist=1); [bar((x_+a_*.11,-.4,z_+b__*.11),(x_+a_*.09,.0,z_+b__*.09),.014,c_) for a_ in (-1,1) for b__ in (-1,1)]
dress((-7.1,-.4+.20,79.98),(.46,.40,.40),6,11,(.26,.19,.10),dist=1); [DR.append((2,(-7.1+u_,.0,79.98),(-7.1+u_,.07,79.98),.035,0,(.50,.48,.42),0,(),1,None)) for u_ in (-.1,.11)]
bar((-7.95,.02,75.32),(-7.95,1.35,75.32),.022); bar((-7.95,1.33,75.32),(-7.70,1.33,75.32),.014); small_lamp(-7.70,1.14,75.32)      # the lamp at the corner of the rail, on its own iron arm
keep('the tongue',-13,-4,-14,8,72,86)
spur_bridges(LAN,PL,PX,PZ)      # bridges.py
for n_,x0_,x1_,y0_,*_ in [k for k in KEEP if k[0].startswith('bridge spur')]:      # the rail along the hall's front is open where a bridge comes in
    for q_ in [q for q in DR if q[0]==3 and q[1][2]==PZ[0]-1. and abs(q[1][1]-.55-y0_-8)<.1 and q[1][0]-q[2][0]/2<x0_ and q[1][0]+q[2][0]/2>x1_]:
        DR.remove(q_); a_,b_=q_[1][0]-q_[2][0]/2,q_[1][0]+q_[2][0]/2; [DR.append((3,((u+v)/2,*q_[1][1:]),(v-u,*q_[2][1:]),*q_[3:])) for u,v in ((a_,x0_),(x1_,b_))]
# ==== 6. the great arch, and its span to the Gauge ====================================================================
great_arch(GAU)      # bridges.py
# ==== 7. the roads at 0: from the start west over the Well's open mouth, and east through the Drum ======================
RZ=142.; ROADT,ROADS,ROADE=4.4,(4.4,3.),(2.8,2.)      # the fins under the roads' landings are 4.4 m thick, the seats in the west 4.4 m deep and 3 m out: the storm pushes 50 m of road sideways on each
wx,wz,wr,_=TOWER['well']; ch=math.sqrt((wr-1.6)**2-(RZ-wz)**2); ss=at_z('S',RZ,-46); e1=landing('road SW','S',ss,0,8.,t=ROADT); e2=landing('road W','W',at_z('W',RZ),0,8.,t=ROADT)
for nm,x in (('E',wx+ch),('W',wx-ch)):      # the two legs stand along the wall of the tower, which runs askew under the road here
    ph=math.atan2(RZ-wz,x-wx); fr[x]=legs_frame(f'road.rim{nm}',x-.25*math.cos(ph),RZ-.25*math.sin(ph),[(0.,5.)],half=4.7,yaw=math.degrees(math.atan2(-math.cos(ph),-math.sin(ph))),base=-62.,on=lambda px,pz:f'well.5.{sector(WEL,px,pz)}',t=2.)
    q_=P[IX[f'road.rim{nm}.beam-5']]; q_['c']=(q_['c'][0],-6.6,q_['c'][2]); q_['size']=(q_['size'][0],2.2,4.8)      # wide enough for the ends of two lengths of road, each on a bearing of its own, so that it can turn
    for q in (-1,1): l_=P[IX[f'road.rim{nm}.leg{q}.2']]; cut_=l_['c'][1]+l_['size'][1]/2+7.7; l_['c']=(l_['c'][0],l_['c'][1]-cut_/2,l_['c'][2]); l_['size']=(l_['size'][0],l_['size'][1]-cut_,l_['size'][2]); add('beam',f'road.rim{nm}.shoe{q}',(x+q*.9,-5.25,RZ),(3.2,.5,1.4),90,on=[f'road.rim{nm}.beam-5'],col=(.2,.2,.2),strong='steel',g=f'road.rim{nm}')
    for q in (-1,1): P[IX[f'road.rim{nm}.leg{q}.0']]['fix']=['well.5.*']
    q_=P[IX[f'road.rim{nm}.beam-28']]; q_['size']=(q_['size'][0],2.6,3.4)      # the tie half way down is wider than the legs, so that it holds them all round: as wide as they are it sheared off in the wind (123%)
RP=[e1,(wx+ch,RZ),(wx-ch,RZ),e2]; RO=[('land.road SW.top','road.rimE.shoe1'),('road.rimE.shoe-1','road.rimW.shoe1'),('road.rimW.shoe-1','land.road W.top')]
for i,(a,b_) in enumerate(zip(RP,RP[1:])): truss(f'west road.{i}',a,b_,0.,8.,5.,RO[i],big=ROADS); SPANS.append((f'west road.{i}',0,round(math.dist(a,b_),1)))
for i in (0,1): P[IX[f'west road.{i}']]['fix']=[f'west road.{i+1}']      # one length of steel from cliff to cliff
P[IX['west road.2']]['pin'].remove('west road.2.seat1')      # 148 m of steel grow and shrink by some 15 cm in a year: held at the start's side only, free to slide on the four bearings at the tower's rim and at the west wall. Pinned to the rim as well, it jams: the tower sinks a little and 22,900 kN push along the road
ES=[]
for nm,k,sg,zz in (('road SE','S',-1,145.2),('road E','E',1,135.5)):        # on to the Drum's top, round the New Tower's open ground floor, and off again. The south-east landing stands between those of the Drum's bridges at -80 and -124, clear of the hall's corner
    s=at_z(k,zz,46) if k=='S' else at_z(k,zz); e=landing(nm,k,s,0,8.,t=ROADT); a=(120+sg*46.,e[1]); truss(nm,a,e,0.,8.,5.,[f'drum.deck{16 if sg<0 else 31}',f'land.{nm}.top'],big=ROADE); P[IX[nm]]['street']=nm; P[IX[f'{nm}.seat0']]['fix']=['drum.deck15','drum.deck16'] if sg<0 else ['drum.deck31','drum.deck0']; SPANS.append((nm,0,round(math.dist(a,e),1))); span_keep(nm,a,e,8.,0.,6.); keep('west road',-215,-44,-6,6,RZ-5,RZ+5)
if 'land.drum E-54.top' in IX:
    for n_ in ('land.drum E-54.top',): P[IX[n_]]['fix']=['land.road E.*']
    for n_ in [q['id'] for q in P if (q['id']+'.').startswith('drum E-54.')]: P[IX[n_]]['clear']=[*(P[IX[n_]].get('clear') or []),'land.road E.*']
# ---- the street at 0 along both walls, joined over the dam: one horseshoe
def zero_street(k,s0,s1,off,w=8.,step=8.):
    b=B[k]; n=int((s1-s0)/step); ids=[]
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; pa,pc=(b.at(s,edge(k,s,2)+off(s)+w/2) for s in (a,c)); L=math.dist(pa,pc); m=((pa[0]+pc[0])/2,(pa[1]+pc[1])/2)
        if max(abs(m[0]),abs(m[1]))>249: continue
        yw=math.degrees(math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0])); add('slab',f'zero.{k}{i}',(m[0],-.35,m[1]),(L+1.2,.9,w),yw,on='rock',mat=2,col=PAVE,g=f'zero.{k}{i}',walk=True,clear=[f'zero.{k}{i-1}',f'zero.{k}{i-1}.*',f'zero.{k}{i+1}',f'zero.{k}{i+1}.*']); keep(f'0 m street {k}{i}',min(pa[0],pc[0])-w/2,max(pa[0],pc[0])+w/2,-.3,5.,min(pa[1],pc[1])-w/2,max(pa[1],pc[1])+w/2)
        if i%2: lamp(m[0],4.2,m[1],i=3.4)
def holes_in_street():
    """what stands in the street at 0 stands in a hole of its own, 5 cm wider all round: the feet of the railway and of the great arch, the ends of the dam, the landings of the roads. A slab that lay on them was held like a clamp, and sank with them"""
    big=[q for q in P if q['kind'] in ('foundation','column','wall','slab') and not q['id'].startswith(('zero.','rise.','square','stair')) and q['id'].split('.')[0] in ('line','arch','dam','land','d','high') and q['c'][1]-q['size'][1]/2<.05 and q['c'][1]+q['size'][1]/2>-.75]
    for s in [q for q in P if q['id'].startswith('zero.') and q['kind']=='slab']:
        a=math.radians(s['yaw']); ux,uz,vx,vz=math.cos(a),-math.sin(a),math.sin(a),math.cos(a); L,H,W=s['size']; x0,y0,z0=s['c']; cuts=[]
        for q in big:
            if math.hypot(q['c'][0]-x0,q['c'][2]-z0)>(L+W+q['size'][0]+q['size'][2])/2: continue
            b=math.radians(q['yaw']); c=[((q['c'][0]+e*q['size'][0]/2*math.cos(b)+f*q['size'][2]/2*math.sin(b)-x0),(q['c'][2]-e*q['size'][0]/2*math.sin(b)+f*q['size'][2]/2*math.cos(b)-z0)) for e,f in ((-1,-1),(1,-1),(1,1),(-1,1))]; c=[(x*ux+z*uz,x*vx+z*vz) for x,z in c]; e,f=zip(*c); cuts.append(c if q['kind']=='wall' else [(min(e),min(f)),(max(e),min(f)),(max(e),max(f)),(min(e),max(f))])      # round a foot the hole is square to the street; along the dam's slanting ends it follows them
        def span(poly,u0,u1):      # how far the thing reaches across the slab between u0 and u1
            v=[]
            for (a0,b0),(a1,b1) in zip(poly,poly[1:]+poly[:1]):
                for t in (0.,1.,*(((u-a0)/(a1-a0)) for u in (u0,u1) if abs(a1-a0)>1e-9)):
                    if -1e-9<=t<=1+1e-9 and u0-1e-6<=a0+(a1-a0)*t<=u1+1e-6: v.append(b0+(b1-b0)*t)
            return (min(v)-.05,max(v)+.05) if v else None
        cuts=[c for c in cuts if (lambda r:r and r[1]>-W/2 and r[0]<W/2)(span(c,-L/2-.05,L/2+.05))]
        if not cuts: continue
        us=sorted({-L/2,L/2,*(min(max(u+e,-L/2),L/2) for c in cuts for e,u in ((-.05,min(p[0] for p in c)),(.05,max(p[0] for p in c))))}); parts_=[]
        for u0,u1 in zip(us,us[1:]):
            if u1-u0<.02: continue
            askew=any(span(c,u0,u1) and len({round(p[0],2) for p in c})>2 for c in cuts); n=max(1,math.ceil((u1-u0)/.8)) if askew else 1
            for i in range(n):
                p,r=u0+(u1-u0)*i/n,u0+(u1-u0)*(i+1)/n; free=[(-W/2,W/2)]
                for c in cuts:
                    h=span(c,p,r)
                    if h: free=[g for lo,hi in free for g in ((lo,min(hi,h[0])),(max(lo,h[1]),hi)) if g[1]-g[0]>.02]
                parts_+=[[p,r,*g] for g in free]
        out=[]
        for p in parts_:      # strips of the same width side by side are one piece
            m=next((o for o in out if abs(o[1]-p[0])<1e-6 and abs(o[2]-p[2])<1e-3 and abs(o[3]-p[3])<1e-3),None)
            if m: m[1]=p[1]
            else: out.append(list(p))
        out=sorted((o for o in out if min(o[1]-o[0],o[3]-o[2])>.6),key=lambda o:-(o[1]-o[0])*(o[3]-o[2])); base=json.loads(json.dumps({k:v for k,v in s.items()}))
        for i,(p,r,lo,hi) in enumerate(out):
            q=s if not i else json.loads(json.dumps(base)); u,v=(p+r)/2,(lo+hi)/2; q['c']=type(s['c'])((x0+ux*u+vx*v,y0,z0+uz*u+vz*v)); q['size']=type(s['size'])((r-p,H,hi-lo)); q['clear']=[*base['clear'],base['id'],base['id']+'.*']
            if i: q['id']=f"{base['id']}.{i}"; IX[q['id']]=len(P); P.append(q)
        if not out: s['c']=(x0,y0-1000.,z0)      # nothing is left of it; taken away below
        w=[r for r in WALK if r[7]==base['id']]; WALK[:]=[r for r in WALK if r[7]!=base['id']]+[(q['c'][0],r[1],q['c'][2],q['size'][0]/2,q['size'][2]/2,*r[5:7],q['id']) for r in w for q in P if out and (q['id']==base['id'] or q['id'].startswith(base['id']+'.'))]
    gone=[q['id'] for q in P if q['id'].startswith('zero.') and q['c'][1]<-500]
    if gone: P[:]=[q for q in P if q['id'] not in gone]; IX.clear(); IX.update({q['id']:i for i,q in enumerate(P)})
offs=lambda k:(lambda s:1.+11.*math.exp(-((B[k].at(s,0)[1]-AZ)/26.)**4)+11.*math.exp(-((B[k].at(s,0)[1]+150.)/24.)**4))      # it steps back behind the feet of the Long Arch and of the high bridges
sw0,sw1=at_z('W',-214),at_z('W',250); zero_street('W',sw0,sw1,offs('W')); se0,se1=at_z('E',250),at_z('E',-214); zero_street('E',se0,se1,offs('E'))
for i,z in enumerate(np.arange(150,246,12)): add('slab',f'ridge.{i}',(1,-.4,z+6),(12,1.,12.1),0,on='rock',mat=2,col=PAVE,g=f'ridge.{i}',dist=1,walk=True); lamp(-3,4,z+6,i=3.5,d=1)
keep('south ridge street',-5,7,0,5,150,250)
GATES=dict(north=(0,0,-240),south=(1,0,250),west=(-243,0,178.8),east=(231,0,130))      # the west and the east gate are road tunnels, drawn in missionrooms.py. Until 22 December both stood at z -14: the hill begins 20 m further back there, in the east a wall stair stands before it, and in the west Carp's houses stand at z -29, where the tunnel was for a day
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
hole(-70,-36,-246,-203,-175,-45,(.95,.70,.30)); roundhole(TX,TZ,30.,-246,-198,(.95,.70,.30)); roundhole(TX,TZ,14.,-198,-152,(.5,.35,.2))      # the long hall is the First Station's nave: its piers, floor, walkway and roof are the under city's, d.nave
for i in range(16):                                      # the columns stand in two lengths, with the lowest ring floor lying between them
    a=2*math.pi*(i+.5)/16
    for id_,y0,y1,on_ in ((f'lantern.still{i}.low',-246.,-199.5,'rock'),(f'lantern.still{i}',-198.,-154.,[f'lantern.brace{i}'])): add('column',id_,(TX+19*math.cos(a),(y0+y1)/2,TZ+19*math.sin(a)),(3.2,y1-y0,3.2),math.degrees(-a),on=on_,col=STONE,g='lantern',dist=6)
def flat_ring(name,r0,r1,y0,y1,n,on,d):
    for i in range(n): a=2*math.pi*(i+.5)/n; L=2*r1*math.tan(math.pi/n)*1.002; add('slab',f'{name}{i}',(TX+math.cos(a)*(r0+r1)/2,(y0+y1)/2,TZ+math.sin(a)*(r0+r1)/2),(L,y1-y0,r1-r0),90-math.degrees(a),on=on(i),mat=2,col=PAVE,g='lantern',dist=d)
flat_ring('lantern.brace',14.,33.2,-199.5,-198,16,lambda i:[f'lantern.still{i}.low',f'lantern.sill{i}'],6)
for q in P[-16:]: q['g']='lantern.brace'                 # it lies on the columns and on a ledge cut in the rock, cast to neither: the columns sink 2 cm and the rock does not
flat_ring('lantern.sill.low',32.1,35.5,-246.,-202.52,16,lambda i:['rock'],6)      # the ledge goes down behind the hall's rock to the hall's floor, so that it doesn't press on the 2 m of rock in front of it
for q in P[-16:]: q['g'],q['kind'],q['mat'],q['col']='lantern.sill.low','foundation',0,CONC
flat_ring('lantern.sill',32.1,35.5,-202.5,-199.5,16,lambda i:[f'lantern.sill.low{i}'],6)
for q in P[-16:]: q['g']='lantern.sill'
flat_ring('lantern.vault.in',14.,21.,-154,-150,16,lambda i:[f'lantern.still{i}'],5); flat_ring('lantern.vault.out',21.,32.9,-154,-150,32,lambda i:[f'lantern.still{i//2}',f'lantern.vault.rim{i}'],5)
flat_ring('lantern.vault.rim',32.9,50-3.4-8.+.1,-155.5,-152.1,32,lambda i:[f'lantern.vault.corbel{i}',f'lantern.vault.corbel{(i+1)%32}'],5)      # the lowest ring street lies on this rim and has no brackets. The rim lies on a corbel on every inside wall
for i in range(32):
    a=2*math.pi*i/32
    for q,(r0,y0,y1) in enumerate(((34.4,-161.,-155.5),(36.4,-168.,-161.))): r1=38.85; add('beam',f'lantern.vault.corbel{i}'+('.low' if q else ''),(TX+math.cos(a)*(r0+r1)/2,(y0+y1)/2,TZ+math.sin(a)*(r0+r1)/2),(1.45,y1-y0,r1-r0),90-math.degrees(a),on=[f'lantern.0.{i}.fin'],col=CONC,g='lantern',dist=6)
for q in range(-4,5): h=math.sqrt(14.4**2-(q*3.1)**2); [dress((TX+(q*3.1 if v else 0),-150.5,TZ+(0 if v else q*3.1)),(2*h,1.,.35),90 if v else 0,3,(.09,.08,.07),dist=6) for v in (0,1)]
# no water here: under the grating there are 95 m of air
for i_ in range(16): a=2*math.pi*(i_+.5)/16; WALK.append((TX+math.cos(a)*23.4,-150.,TZ+math.sin(a)*23.4,14.*math.tan(math.pi/16)*1.02,9.3,90-math.degrees(a),5,'lantern.market'))      # the market's floor is a ring, 14 to 33 m from the middle
keep('the Lantern: open middle',TX-14,TX+14,-246,250,TZ-14,TZ+14)
cap('the station hall is under here: six storeys at most',-70,-36,-175,-45,FLOOR+19)
for T_,a0,a1 in ((GAU,95,265),(LAN,0,360)):              # beside a hall the towers' feet go on down to its floor, so that they do not push on it: the main tower's all round, for the round hall is right under it
    rb=T_['Ro']-T_['tw']; n=T_['n']
    for i in range(n):
        a=360*(i+.5)/n
        if a0<a<a1: t=math.radians(a); r0,r1=rb-T_['hd'],T_['Ro']+2.2; rm=(r0+r1)/2; add('foundation',f"{T_['name']}.deep{i}",(T_['x']+rm*math.cos(t),-219.,T_['z']+rm*math.sin(t)),(2*r1*math.tan(math.pi/n),54.,r1-r0),90-a,on='rock',col=CONC,g=f"{T_['name']}.deep",dist=6)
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
    if os.environ.get('STAIRS')!='0': import stairs, startstair; startstair.build(globals()); stairs.build(globals())      # the one from the tower's top ring to the start, and the stairs helper's up the walls
    for i in range(32):                                  # a stepped bracket on every inside wall carries the rim out to the edge of the open middle, where the New Tower's inner posts stand
        for q,(r_,y0_,y1_) in enumerate(((28.4,-22.,-16.5),(26.2,-16.5,-11.),(24.05,-11.,-5.5))): c,s,yw=DRU['ring'](r_,DRU['rc']+.3,y0_,y1_,i,2.8,True); add('wall',f'drum.crown{i}.{q}',c,s,yw,on=[f'drum.6.{i}.fin'],col=CONC,g='drum',dist=16)
    for i in range(32): c,s,yw=DRU['ring'](24.,46.2,-5.5,0.,i); add('slab',f'drum.deck{i}',c,s,yw,on=[f'drum.6.{i}',f'drum.6.{i}.fin',f'drum.6.{(i+1)%32}.fin'],mat=2,col=PAVE,g='drum',dist=16,walk=True,street='drum deck')      # a ring of concrete 5.5 m deep: the New Tower stands on it
    for T_,f in ((GAU,FLOOR),(WEL,FLOOR),(DRU,FLOOR)): add('slab',T_['name']+'.floor',(T_['x'],f-.1,T_['z']),(1.36*(T_['rc']-3),.6,1.36*(T_['rc']-3)),0,on='rock',mat=2,col=PAVE,g=T_['name']+'.floor',dist=10 if T_ is GAU else T_['d'],walk=True)
    def market(T,y,r0,r,n):
        for i in range(n): a=R.uniform(0,6.283); q=math.sqrt(R.uniform(r0*r0,r*r)); x,z=T['x']+q*math.cos(a),T['z']+q*math.sin(a); dress((x,y+1.3,z),(3.4,2.6,2.4),R.uniform(0,180),8,WOOD,p=(1.7,),dist=T['d'],seed=i); dress((x,y+2.9,z),(4.4,.14,3.6),R.uniform(0,180),14,R.choice([(.55,.04,.04),(.5,.10,.05),(.10,.18,.24)]),em=.25,dist=T['d']); lamp(x,y+3.3,z,i=6,d=T['d']); person(x+2,y,z+1)
    market(LAN,-150,17,30,40); market(GAU,FLOOR,0,16,12); market(WEL,FLOOR,0,18,18); market(DRU,FLOOR,0,26,24)
    for i in range(16):                                  # stalls and people round the Lantern's rim, seen from the start
        a=2*math.pi*(i*2+1.2)/32; x,z=TX+42*math.cos(a),TZ+42*math.sin(a)
        if abs(z-LZ)<9 or (z>40 and abs(x-6)<8): continue
        dress((x,-37.7,z),(3.6,2.6,2.6),math.degrees(-a)+90,8,WOOD,p=(1.8,),dist=5,seed=i); dress((x,-36.1,z),(4.8,.14,4.),math.degrees(-a)+90,14,[(.5,.05,.04),(.1,.2,.26),(.45,.25,.06)][i%3],em=.2,dist=5); lamp(x,-35.6,z,i=7,d=5); [person(x+R.uniform(-3,3),-39,z+R.uniform(-3,3)) for _ in range(3)]
    holes_in_street()
