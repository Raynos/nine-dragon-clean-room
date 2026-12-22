"""THE GREAT BRIDGES: the railway on its tall legs, the high bridges, the three spur bridges, the great arch and its span to the Gauge.
skeleton.py calls each part from the place where it always stood, so the order of the pieces and the dice do not change. fr holds, for each pair of legs, the name of the beam under a deck: fr[x](height, depth)."""
from kit import *
# ==== the railway at +28, on one line of tall legs with the cross street at -39, straight over the open Lantern =======
def anchor_head(xy,n,at):
    """a strand anchor's plate and cap, on the face of the cliff at this height; n: the way out of the rock, at(d): the point d metres out"""
    y=xy[1]; d=next((d for d in np.arange(0,25,.1) if float(ground(*at(d)))<y),None)
    if d is None: return 0
    x,z=at(d+.05); a,b=at(d+.1),at(d+.42); dress((x,y,z),(.62,.62,.16),math.degrees(math.atan2(n[0],n[1])),3,(.20,.11,.07)); DR.append((2,(a[0],y,a[1]),(b[0],y,b[1]),.15,3,(.30,.29,.27),0,(),where(x,y,z),None)); return 1
LZ=TZ-4.7; RAIL=28.; CROSS=-39.                                                                          # the line's z, the train's height, the street's height
def legs_frame(name,x,z,decks,half=7.6,yaw=90.,base=None,on=None,t=3.2,jamb={},cast=False):
    """two tall legs side by side with a beam under every deck; decks = (top of deck, depth of its lattice), jamb = {leg: (up to which height its first length is thicker, by how much on each side)}.
    cast: the legs are cast in lengths that end at the middle of every beam between them, so each beam lies on the length below and the next is cast on top of it. A beam that met a length halfway up was held by one side face only: under the cross streets it sheared off there (192% and 177% in 3 m blocks). The beams that carry a street are 0.5 m lower and 3.6 m wide, room for the shoes of two spans"""
    top=max(y-d for y,d in decks)-2.6; a=math.radians(yaw); ux,uz=math.cos(a),-math.sin(a); tops=[]
    lo=max(float(ground(x+ux*q*half,z+uz*q*half)) for q in (-1,1)) if base is None else base
    ys=sorted([y-d for y,d in decks]); extra=[y for y in np.arange(lo+34,ys[0]-20,36)]; mid={y:y-1.3-(.5 if cast and y in ys[:-1] else 0.) for y in ys+extra}
    for q in (-1,1):
        px,pz=x+ux*q*half,z+uz*q*half; g0=base if base is not None else float(min(ground(px+u,pz+v) for u in (-1.5,1.5) for v in (-1.5,1.5))); o=on or 'rock'; H=top-g0; n=max(1,math.ceil(H/22)); f0=t+H/75; o=on(px,pz) if callable(on) else o
        if base is None: o=add('foundation',f'{name}.foot{q}',(px,g0,pz),(f0+3,4.,f0+3),yaw,on='rock',col=CONC,g=name)
        b0=g0+(2. if base is None else 0)
        if cast:
            ends=sorted({b0,top,*([jamb[q][0]] if q in jamb else []),*(m for y,m in mid.items() if y!=ys[-1])}); ends=[e0+(e1-e0)*k/m for e0,e1 in zip(ends,ends[1:]) for m in [1 if q in jamb and e0==b0 else math.ceil((e1-e0)/22)] for k in range(m)]+[top]
            for i,(h0,h1) in enumerate(zip(ends,ends[1:])): f=f0+(t-f0)*((h0+h1)/2-b0)/(top-b0)+(2*jamb[q][1] if q in jamb and h1<=jamb[q][0] else 0); o=add('column',f'{name}.leg{q}.{i}',(px,(h0+h1)/2,pz),(f,h1-h0,f),yaw,on=[o],col=CONC,g=name)
        else:
          for i in range(n): h0,h1=b0+(top-b0)*i/n,b0+(top-b0)*(i+1)/n; f=f0+(t-f0)*(i+.5)/n; yj,dj=jamb.get(q,(h1,0.)); h0,h1,f=(h0,yj,f+2*dj) if i==0 else (yj,h1,f) if i==1 and q in jamb else (h0,h1,f); o=add('column',f'{name}.leg{q}.{i}',(px,(h0+h1)/2,pz),(f,h1-h0,f),yaw,on=[o],col=CONC,g=name)
        tops.append(o)
    for y in ys+extra: add('beam',f'{name}.beam{int(round(y))}',(x,mid[y],z),(2*half+3.4,2.6,t+.4 if y==ys[-1] or cast and y in ys else min(2.6,t)),yaw,on=tops,col=(.17,.10,.08),g=name,strong='steel')      # the top one lies on the legs and is wider, for two spans meet on it. Steel: the pair of legs bends as one frame in the wind, and concrete beams of this size broke at up to 2.9 times what they bear
    return lambda y,d: f'{name}.beam{int(round(y-d))}'
RD,CD=6.,4.6; legsW=[-95.,-146.,-179.]; legsE=[95.,146.,186.]; LOWW,LOWE=-90.,-110.
fr={}
def railway(LAN):
    boxing_hall()
    for sg,xs,yl in ((-1,legsW,LOWW),(1,legsE,LOWE)):
        for q,x in enumerate(xs): fr[x]=legs_frame(f'line.{"W" if sg<0 else "E"}{q+1}',x,LZ,[(RAIL,RD)]+([(CROSS,CD),(yl,CD)] if q==0 else []),jamb={-1:(-160.,.5)} if x==legsW[0] else {},cast=True); keep(f'line legs {x:g}',x-4,x+4,-190,RAIL+7,LZ-11,LZ+11)
    rimx=48.1; hz=6.6                                                                                         # feet of the legs that stand on the Lantern's wall
    for sg,nm in ((-1,'W'),(1,'E')):
        x=TX+sg*rimx; foot={q:f'lantern.7.{sector(LAN,x,LZ+q*hz)}' for q in (-1,1)}
        for q in (-1,1): add('foundation',f'line.rim{nm}.shoe{q}',(x,-35.2,LZ+q*hz),(3.6,2.4,4.2),0,on=[foot[q]],col=(.17,.10,.08),g=f'line.rim{nm}',strong='steel',fix=[foot[q]])      # one shoe of cast steel on top of the tower's wall takes the leg and the leaning leg together
        fr[x]=legs_frame(f'line.rim{nm}',x,LZ,[(RAIL,RD)],half=hz,base=-34.,on=lambda px,pz:f'line.rim{nm}.shoe{1 if pz>LZ else -1}',t=2.4)
        for q in (-1,1):
            a=(x,-35.,LZ+q*hz); b_=(TX+sg*17.,RAIL-RD-1.2,LZ+q*3.4); L=math.dist(a,b_); add('raker',f'line.raker{nm}{q}',((a[0]+b_[0])/2,(a[1]+b_[1])/2,(a[2]+b_[2])/2),(L,2.4,2.4),0,on=[f'line.rim{nm}.shoe{q}'],col=(.30,.10,.07),g='line.rakers',ends3=(a,b_),fix=[f'line.rim{nm}.shoe{q}'],clear=['lantern.*',f'line.rim{nm}.leg*'])
        fr[TX+sg*17.]=(lambda nm:(lambda y,d:f'line.head{nm}'))(nm); add('beam',f'line.head{nm}',(TX+sg*17.,RAIL-RD-1.1,LZ),(9.6,2.2,2.2),90,on=[f'line.raker{nm}-1',f'line.raker{nm}1'],col=(.17,.10,.08),g='line.rakers',strong='steel',pin=['rail.4','rail.5'] if sg<0 else ['rail.5','rail.6'])      # bolted to the track: the two pairs of leaning legs push against each other through it, and not outwards on the tower
    xw=min(x for x in np.arange(-250,-150,1.) if all(float(ground(q,LZ))<RAIL+3 for q in np.arange(x,-150,1.))); xe=max(x for x in np.arange(150,250,1.) if all(float(ground(q,LZ))<RAIL+3 for q in np.arange(150,x,1.)))
    # the first and the last span run 3.5 m on into the rock, each cast to a block of concrete let into it and bolted down. There the rock takes the wind that blows along the track: 4.0 MN. A plain bearing slid, and the tall legs leant on the short ones next to the rock, W3 and E3, until those tipped
    for nm,x,sg in (('W',xw,-1),('E',xe,1)):
        e=(x+sg*5.3,RAIL-RD-1.25,LZ); add('foundation',f'line.end{nm}',e,(7.,2.5,9.),0,on='rock',col=CONC,g=f'line.end{nm}',anchor=True); P[-1]['bars']=24; fr[x+sg*3.5]=(lambda n_:(lambda y,d:n_))(f'line.end{nm}')      # 24 bars of 32 mm, 3 m deep: sum in SKELETON.md. Their heads show in a row on each side of the track
        for i in range(24): dress((e[0]-3.2+.58*(i//2),RAIL-RD+.06,LZ+(4.25 if i%2 else -4.25)),(.22,.12,.22),0,2,(.17,.10,.08))
    RAILX=[xw-3.5,-179.,-146.,-95.,TX-rimx,TX-17.,TX+17.,TX+rimx,95.,146.,186.,xe+3.5]
    for i,(a,b_) in enumerate(zip(RAILX,RAILX[1:])): truss(f'rail.{i}',(a,LZ),(b_,LZ),RAIL,8.,RD,[fr[q](RAIL,RD) if q in fr else 'rock' for q in (a,b_)],train=True); P[IX[f'rail.{i}']]['street']='rail'; SPANS.append((f'rail.{i}',RAIL,round(b_-a,1)))
    # a gap between two spans over a pair of legs. Joined, they were one long beam on two bearings 1.8 m apart, and one was pressed while the other tore up, at 8 to 12 times its strength. Only over the start tower the track goes through: there it holds the leaning legs together
    for i in (0,1,2,3,6,7,8,9): P[IX[f'rail.{i}']].setdefault('clear',[]).append(f'rail.{i+1}')
    for i in (0,1,2,3,7,8,9,10): P[IX[f'rail.{i}']]['rho']=round(1.1+24.5*.2/RD,2)      # the steel and the bed of the track, 20 cm of concrete, inside the .5 m that is drawn. In bare steel the empty spans were so light that the storm tipped them on their bearings
    P[IX['rail.0']].setdefault('fix',[]).append('line.endW'); P[IX['rail.10']].setdefault('fix',[]).append('line.endE')
    for nm,a_,b_ in (('W3',0,1),('W2',1,2),('W1',2,3),('E3',10,9),('E2',9,8),('E1',8,7),('W0',3,4),('E0',7,6)):      # under each end of a span two cast shoes, far apart. One is a hinge, the other a short post with a hinge at both ends: it slides along the track and holds down. So the span can neither roll nor pull the shoes apart when the side wind bends it, and its end can tilt (a flat sliding shoe took 96%). The hinge ends short of the span's middle line: it reached 0.2 m past it, and in small blocks that strip took two to four times what it bears. W0 and E0 are the pairs of legs on the main tower's rim: flat on their beams the spans tore off them. Held there too, the track gives W2, W3, E2 and E3 more of the wind along it, so their hinges are longer (91% at 1.75 m)
        x={'W3':-179.,'W2':-146.,'W1':-95.,'E3':186.,'E2':146.,'E1':95.,'W0':TX-rimx,'E0':TX+rimx}[nm]; long=nm[1] in '23'; B=P[IX[fr[x](RAIL,RD)]]; B['size']=(B['size'][0],B['size'][1]-.5,4.2 if long else 3.6); B['c']=(B['c'][0],B['c'][1]-.25,B['c'][2]); sg=-1 if nm[0]=='W' else 1
        for r,dx in ((a_,sg*.9),(b_,-sg*.9)):
            for q in (-1,1): add('foundation',f'line.shoe{nm}.{r}.{q}',(x+dx*(1.05/.9 if long and q<0 else 1),RAIL-RD-.25,LZ+(-2.025 if q<0 else 2.4)),(2.05 if long else 1.75,.5,3.95) if q<0 else (.6,.5,1.8),0,on=[B['id']],col=(.17,.10,.08),g=f'line.shoe{nm}.{r}.{q}',strong='steel',**{'fix' if q<0 else 'pin':[B['id']]})
            R_=P[IX[f'rail.{r}']]; R_['on']=[f'line.shoe{nm}.{r}.{q}' for q in (-1,1)]+[o for o in R_['on'] if o!=B['id']]; R_.setdefault('pin',[]).extend(f'line.shoe{nm}.{r}.{q}' for q in (-1,1))
    for n in ('W1','W2','E1'):      # their feet go 3 m deeper into the rock: 4 m sheared under the tall legs in small blocks (147%)
        for q in (-1,1): F_=P[IX[f'line.{n}.foot{q}']]; F_['size']=(F_['size'][0],F_['size'][1]+3.,F_['size'][2]); F_['c']=(F_['c'][0],F_['c'][1]-1.5,F_['c'][2])
    F_=P[IX['line.W2.foot-1']]; F_['c']=(F_['c'][0]-.8,F_['c'][1],F_['c'][2]-.8)      # its south-east corner hung over the cliff, 9% of it. The leg stays where it is
    l=P[IX['line.W2.leg-1.0']]; b0=F_['c'][1]-F_['size'][1]/2; t0=-70.15; t1=l['c'][1]+l['size'][1]/2; F_['c']=(F_['c'][0],(b0+t0)/2,F_['c'][2]); F_['size']=(F_['size'][0],t0-b0,F_['size'][2]); l['c']=(l['c'][0],(t0+t1)/2,l['c'][2]); l['size']=(l['size'][0],t1-t0,l['size'][2])      # its top lies under the ground (-70) and the leg goes down to it: standing 0.6 m out, it left 0.5 m beside the steps to Kitchen Line's door
    # W1 stands at the corner of a cliff: one raft under both legs, wholly in the ground, cast in three parts. The leg by the edge had 162 MN in the storm on 9 x 9 m, and the rock in front of it would have had to hold together at 0.91 MPa.
    x0,x1,bed,top=-101.75,-88.25,-194.,-186.9
    for nm,z0,z1 in (('line.W1.foot1',-13.,-3.83),('line.W1.tie',-3.83,2.43),('line.W1.foot-1',2.43,11.3)):
        if nm not in IX: add('foundation',nm,(0,0,0),(1,1,1),90,on='rock',col=CONC,g='line.W1'); P[-1]['fix']=['line.W1.foot-1','line.W1.foot1']
        F_=P[IX[nm]]; F_['c']=((x0+x1)/2,(bed+top)/2,(z0+z1)/2); F_['size']=(z1-z0,top-bed,x1-x0)
    for q in (-1,1): l=P[IX[f'line.W1.leg{q}.0']]; t1=l['c'][1]+l['size'][1]/2; l['c']=(l['c'][0],(top+t1)/2,l['c'][2]); l['size']=(l['size'][0],t1-top,l['size'][2])
    for r in range(10):      # 50 strand anchors of 2 MN and 30 m in the face of the cliff below W1: with them the rock must hold together at 0.3 MPa. Only the heads show
        for x in (-93.3,-92.1,-90.9,-89.7,-88.5): anchor_head((x,-195.5-2*r),(0.,1.),lambda d,x=x:(x,6.9+d))
    for sg,x in ((-1,xw),(1,xe)): dress((x+sg*1.5,RAIL+3.5,LZ),(11.,9.,5.),90,0,CONC); dress((x-sg*1.05,RAIL+3.2,LZ),(7.,6.6,.3),90,3,(.01,.01,.012)); hole(min(x,sg*250),max(x,sg*250),RAIL,RAIL+7,LZ-3.8,LZ+3.8,(.7,.4,.2))
    keep('railway',-250,250,RAIL-7,RAIL+7,LZ-5,LZ+5)
    for x in (-22,30,-6.6): dress((x,RAIL+1.9,LZ),(15.,3.3,2.9),0,11,(.45,.44,.42),dist=3)
    for x in (146.,161.4,176.8): dress((x,RAIL+1.9,LZ),(15.,3.3,2.9),0,11,(.45,.44,.42),dist=3)
def boxing_hall():
    """Tsang's hall in the rock under Station Road, with an open stair from the pavement and three windows on the drop. Only cut, nothing is built: steps, walls, floor and rails
    are the district's own (src/districts/station-road). u runs along the road to the south, n across it to the cliff, both from the road's middle at (184.6, 27.1)"""
    ux,uz=.3834,.9236
    for u0,u1,n0,n1,y0,y1 in ((-9.,4.,-2.5,4.9,-6.2,-1.5),(-4.,9.6,5.3,7.3,-6.2,.5),(-3.9,-1.9,4.8,5.4,-6.2,-3.6),*((u-.8,u+.8,-8.,-2.4,-4.3,-2.6) for u in (-7.,-2.5,2.))):
        u,n=(u0+u1)/2,(n0+n1)/2; HOLES.append((184.6+ux*u+uz*n,(y0+y1)/2,27.1+uz*u-ux*n,(u1-u0)/2,(y1-y0)/2,(n1-n0)/2,ux,-uz))
def street_shoes(name):
    """the two spans of a street on the railway's legs, on shoes like the track's: under each end one cast shoe as a hinge and one short post with a hinge at both ends. Lying flat on the beam and end against end they pressed on its rim (over 900% in 3 m blocks). Each post stands on a plate of its own, bolted to the beam: with two blocks of the beam right under it, it could not tilt and sheared off (153%). The outer span comes in askew, its end is cut to fit: its post stands on the side where it draws back"""
    A,Z=(P[IX[f'{name}.{i}']] for i in (0,1)); B=P[IX[A['on'][1]]]; b=B['id']; bx,top,bz=B['c'][0],B['c'][1]+B['size'][1]/2,B['c'][2]; sg=-1 if bx<0 else 1; k=A['size'][2]/8; back=1 if Z['c'][2]<bz else -1; g=lambda o:f"line.shoe{b.split('.')[1]}.{name}.{o}"; st=dict(col=(.17,.10,.08),strong='steel')
    for X,o,u in ((A,0,-1),(Z,1,1)):
        h,p=f'{g(o)}.-1',f'{g(o)}.1'; x,z=bx+sg*u*1.2,bz+back*2.4*k
        f_,n_=4.*k,(.05 if u<0 else -.2*k); add('foundation',h,(bx+sg*u*.9,top+.25,bz-back*(f_+n_)/2),(1.75,.5,f_-n_),0,on=[b],fix=[b],g=h,**st); add('foundation',p+'.plate',(x,top+.1,z),(1.1,.2,1.4),0,on=[b],fix=[b],g=p+'.plate',**st); add('foundation',p,(x,top+.35,z),(1.,.3,1.),0,on=[p+'.plate'],pin=[p+'.plate'],g=p,**st)
        X['on']=[h,p,*(e for e in X['on'] if e!=b)]; X.setdefault('pin',[]).extend((h,p)); X.setdefault('clear',[]).extend([f'{name}.{1-o}',b,g(1-o)+'.*'])
    P[IX[f'{name}.1.seat1']]['cut']=[12,99,99]      # one stout block of concrete, 8 x 2.8 x 2.8 m: cut in two by the big blocks, one half took nearly all and gave (135%)
# ==== the high bridges, from the Gauge ===================================================================================
HIGH_B={}
def tower_end(X,q,w,link=False):
    """the end of a span X, w wide, on its bracket q at a tower. The tower gives a little and tilts the bracket. So the span lies on two short steel pads: on the whole depth of the bracket it leant on the rim (131%, and 245% on the shoe at its other end). A steel stop on each side: the span slides out and in with the tower, but the side wind can't push it off (without them it slid at 101%). link: where the far end sways along the span too, as the great arch does, the stops would hold it back with 8 MN; there one bar across, hinged at both ends, holds the span sideways only. Bracket and stops are one piece of cast steel: on concrete a stop sheared off (225%) when the tower gave nothing at all"""
    nm=X['id']; a=math.radians(X['yaw']); d=(math.cos(a),-math.sin(a)); n=(-d[1],d[0]); al=(q['c'][0]-X['c'][0])*n[0]+(q['c'][2]-X['c'][2])*n[1]; m=(q['c'][0]-n[0]*al,q['c'][2]-n[1]*al); o=1 if (X['c'][0]-m[0])*d[0]+(X['c'][2]-m[1])*d[1]>0 else -1      # m: where the middle of the span crosses the bracket; o: which way the span goes from there
    q['c']=(q['c'][0],q['c'][1]-.3,q['c'][2]); q['size']=(w+2.2,*q['size'][1:]); q['strong']='steel'; q['col']=(.17,.10,.08); top=q['c'][1]+q['size'][1]/2; pads=[f'{nm}.pad{e}' for e in (-1,1)]; stops=[f'{nm}.stop{e}' for e in (-1,1)]
    put=lambda id,h,size,v,out,**k: add('foundation',id,(m[0]+n[0]*v+d[0]*o*out,top+h,m[1]+n[1]*v+d[1]*o*out),size,X['yaw'],col=(.17,.10,.08),g=id,strong='steel',clear=['gauge.*'],**k)
    for e in (-1,1): put(pads[(e+1)//2],.15,(.6,.3,2.),e*(w/2-1.1),0.,on=[q['id']],fix=[q['id']])
    X['on']=[c for c in X['on'] if c!=q['id']]+pads
    if link:
        q['size']=(w+3.,*q['size'][1:]); q['c']=(q['c'][0]+n[0]*.4,q['c'][1],q['c'][2]+n[1]*.4)
        put(f'{nm}.lug',.5,(1.2,1.,1.1),w/2+1.35,.1,on=[q['id']],fix=[q['id']]); put(f'{nm}.link',.57,(1.1,.5,.8),w/2+.4,.1,on=[f'{nm}.lug'],pin=[f'{nm}.lug']); X.setdefault('pin',[]).append(f'{nm}.link')
    else:
        for e in (-1,1): put(stops[(e+1)//2],.65,(1.2,1.3,1.1),e*(w/2+.55),.2,on=[q['id']],fix=[q['id']])
        X['lean']=stops
def high_bridge(GAU,nm,k,a,px,w=6.,dep=6.):                  # from the Gauge out to a high shelf, with one pair of legs on the lip of the shelf at 0
    s_=int(a/360*24); j=min(range(1,len(GAU['TL'])),key=lambda q:abs(level(GAU,q,s_)-(71 if k=='W' else 82))); y=level(GAU,j,s_); t=2*math.pi*(s_+.5)/24; u=(math.cos(t),math.sin(t)); A=(30*u[0],-140+30*u[1]); p=(px,-140+u[1]/u[0]*px); GAU['doors'][(j,s_)]=(w/2+.1,3.6,2.2)
    fr[px]=legs_frame(f'high.{k}',px,p[1],[(y,dep)],half=6.); b=B[k]; at=lambda x:(x,-140+u[1]/u[0]*x); sg=1 if u[0]>0 else -1; yw=-math.degrees(math.atan2(u[1],u[0]))
    if k=='W': s=min(np.arange(0,b.len,.5),key=lambda s:(lambda e:abs(e[1]+140-u[1]/u[0]*e[0])+(1e6 if e[0]*u[0]<0 else 0)+.02*math.hypot(e[0],e[1]+140))(b.at(s,front(k,s,y)))); F_=landing(nm,k,s,y,8.); q_=5/math.dist(p,F_); E_=(F_[0]+(F_[0]-p[0])*q_,F_[1]+(F_[1]-p[1])*q_); on=f'land.{nm}.top'
    else:      # its end lies in the edge of the shelf on a block of concrete let into the rock and bolted down. Before, there was nothing under this end. 2.5 m deep it sheared (156%), so a steel tongue runs 4 m further below the road
        E_=at(127.5+2.5*u[0]); on=f'high.{k}.end'; e=at(127.5+2.6*u[0]+2.5); add('foundation',on,(e[0],y-dep-1.25,e[1]),(8.4,2.5,w+1.),yw,on='rock',col=CONC,g=on,anchor=True); P[-1]['bars']=24
        for q in range(24): v=-3.85+.7*(q//2); o=(w/2+.25)*(1 if q%2 else -1); dress((e[0]+u[0]*v-u[1]*o,y-dep+.06,e[1]+u[1]*v+u[0]*o),(.22,.12,.22),yw,2,(.17,.10,.08))
    truss(f'{nm}.0',A,p,y,w,dep,[f'gauge.{j-1}.{s_}',fr[px](y,dep)]); truss(f'{nm}.1',p,E_,y,w,dep,[fr[px](y,dep),on]); X=[P[IX[f'{nm}.{e}']] for e in (0,1)]; X[0]['street']=X[1]['street']=nm
    q=P[IX[f'{nm}.0.seat0']]; q['size']=(q['size'][0],3.,q['size'][2]); q['c']=(q['c'][0],q['c'][1]-.6,q['c'][2])      # the bracket on the Gauge, 3 m deep: 1.8 m sheared (110%)
    tower_end(X[0],q,w)
    if k=='W':      # the front third of the fin end lower, under a cap, and the span lies 5 m deep on that cap. Before, it hung on the face of the fin and pulled at it with 3.7 MN (179%)
        T_=P[IX[f'land.{nm}.top']]; F=P[IX[T_['on'][0]]]; a=math.radians(F['yaw']); d=(math.cos(a),-math.sin(a)); d=d if d[0]*sg<0 else (-d[0],-d[1]); bot=y-dep-1.6; f0=F['c'][1]-F['size'][1]/2; f1=F['c'][1]+F['size'][1]/2; LF=F['size'][0]; lf=LF/3; fx,fz=F['c'][0]+d[0]*LF/2,F['c'][2]+d[1]*LF/2; back=(fx-d[0]*(LF+lf)/2,fz-d[1]*(LF+lf)/2); n=int(F['id'].split('.')[-1])+1
        P[IX[f'land.{nm}.0']]['size']=(LF,P[IX[f'land.{nm}.0']]['size'][1],3.2); F['size']=(LF,bot-f0,F['size'][2]); F['c']=(F['c'][0],(f0+bot)/2,F['c'][2]); add('wall',f'land.{nm}.{n}',(back[0],(bot+f1)/2,back[1]),(LF-lf,f1-bot,6.2),F['yaw'],on=[F['id']],col=CONC,g=f'land.{nm}'); P[-1]['bars']=0; T_['size']=(T_['size'][0],T_['size'][1],LF-5.); T_['c']=(back[0]+d[0]*(lf-5)/2,T_['c'][1],back[1]+d[1]*(lf-5)/2); T_['on']=[f'land.{nm}.{n}']
        q=P[IX[f'{nm}.1.seat1']]; q.update(kind='foundation',c=(fx-d[0]*2.7,y-dep-.8,fz-d[1]*2.7),size=(5.4,1.6,w+.6),yaw=F['yaw'],on=[F['id']],fix=[F['id']],clear=[f'land.{nm}.{n}'],strong=None); X[1]['on']=[X[1]['on'][0],q['id']]; X[1]['pin']=[]
    else: add('beam',f'{nm}.1.tongue',(E_[0]+u[0]*2.02,y-1.9-(dep-1.9)/2,E_[1]+u[1]*2.02),(4.,dep-1.9,w),yw,on=[on],col=(.17,.10,.08),g=f'{nm}.1.tongue',strong='steel',fix=[on,f'{nm}.1'],clear=['u.tower road*']); X[1].setdefault('clear',[]).append('u.tower road*')
    B_=P[IX[fr[px](y,dep)]]; tw=B_['size'][2]; top=y-dep; add('beam',B_['id']+'.1',(px+sg*tw/4,top-.5-1.05,p[1]),(B_['size'][0],2.1,tw/2-.06),90,on=list(B_['on']),col=(.17,.10,.08),g=f'high.{k}',strong='steel',clear=[B_['id']])      # two beams on top of the legs, one for each span: if one goes, the other span stays up
    B_['size']=(B_['size'][0],2.1,tw/2-.06); B_['c']=(px-sg*tw/4,top-.5-1.05,p[1]); B_.setdefault('clear',[]).append(B_['id']+'.1')
    for e,o in ((0,B_['id']),(1,B_['id']+'.1')):      # each span lies there on two cast shoes, far apart: one is a hinge, the other slides along the bridge and is only half a metre long, so that the end of the span can turn on it. Towards the Gauge that one is a short post with a hinge at both ends: it slides as freely, and holds the span down when the tower leans in the wind (a flat shoe 0.9 m long lifted there: 245% on the real Gauge). So a span can neither roll nor pull at its shoes when the side wind bends it
        for q,wd,dz in ((-1,2.7,-1.65),(1,1.8,2.1)): add('foundation',f'high.{k}.shoe{e}.{q}',(px+sg*tw/4*(1 if e else -1),top-.25,p[1]+dz),(tw/2-.05 if q<0 else .5,.5,wd),0,on=[o],col=(.17,.10,.08),g=f'high.{k}.shoe{e}.{q}',strong='steel',clear=[B_['id'] if e else B_['id']+'.1'],**({'pin':[o]} if q>0 and not e else {'fix':[o]}))
        X[e]['on']=[f'high.{k}.shoe{e}.{q}' for q in (-1,1)]+[c for c in X[e]['on'] if c!=B_['id']]; X[e]['pin']=[f'high.{k}.shoe{e}.-1']+([] if e else [f'high.{k}.shoe0.1']); X[e].setdefault('clear',[]).extend([f'high.{k}.shoe{1-e}.*',f'{nm}.{1-e}'])      # and a gap between the two spans
        X[e]['rho']=round(1.1+24.5*.2/dep,2)      # the steel and its paving, 20 cm of concrete, inside the .5 m that is drawn. In bare steel the storm all but tipped the empty spans off their bearings (1.27 by hand, 2.1 with it)
    X[1].setdefault('fix',[]).append(f'{nm}.1.seat1' if k=='W' else on)      # the outer end is cast in: there the ground takes the wind along the bridge. At the Gauge the bridge slides, for the tower sinks
    lg=[c for c in P if c['id'].startswith(f'high.{k}.leg1.')]; b0=next(c for c in P if c['id'].startswith(f'high.{k}.beam') and c['c'][1]<top-10); y1=b0['c'][1]; y2=(y1+top-1.8)/2+1.
    for n_,yy in enumerate((y1,y2)):      # two braces between the legs, from face to face and cast in: one alone sheared (203%), and without it the pair swayed
        l=next(c for c in lg if abs(c['c'][1]-yy)<=c['size'][1]/2); on2=[l['id'],l['id'].replace('.leg1.','.leg-1.')]
        if n_: add('beam',f'high.{k}.beam{round(yy)}',(px,yy,p[1]),(12-l['size'][0],3.2,2.8),90,on=on2,col=(.17,.10,.08),g=f'high.{k}',strong='steel',fix=on2)
        else: b0.update(size=(12-l['size'][0],3.2,2.8),on=on2,fix=on2)
    for q in (-1,1):      # 7.2 x 4 m pressed too hard on one edge (160%). The wider foot lies wholly under the ground and the leg goes down to it: standing 2 m out of it, it narrowed a lane to under 0.9 m
        f=P[IX[f'high.{k}.foot{q}']]; l=P[IX[f'high.{k}.leg{q}.0']]; g_=f['c'][1]; f['c']=(f['c'][0],g_-.85-1.7,f['c'][2]); f['size']=(9.5,3.4,9.5); t1=l['c'][1]+l['size'][1]/2; l['c']=(l['c'][0],(g_-.85+t1)/2,l['c'][2]); l['size']=(l['size'][0],t1-g_+.85,l['size'][2])
    SPANS.extend([(f'{nm}.0',round(y,1),round(math.dist(A,p),1)),(f'{nm}.1',round(y,1),round(math.dist(p,E_),1))]); HIGH_B[nm]=(A,p,E_,y); span_keep(nm,A,E_,w,y,8.); keep(f'{nm} legs',px-4,px+4,-1,y,p[1]-10,p[1]+10)
def high_bridges(GAU):
    high_bridge(GAU,'high bridge W','W',187,-102.5,dep=7.); high_bridge(GAU,'high bridge E','E',352,91.)      # the legs stand back from the cliff's edge, which is at x -95 and 81: the feet end 2.7 and 5 m behind it. At -96 a third of each foot hung out over it
# ==== the three bridges from the start hall to the Lantern ==============================================================
def spur_bridge(LAN,PL,PX,PZ,j_l,sec,y,w,cov):                        # from the Lantern's south side to the Prow, level with one of its floors
    a=2*math.pi*(sec+.5)/32; r=50+1.9*max(0,-21.4-y)/260-.1; x=TX+r*math.cos(a); z=TZ+r*math.sin(a); LAN['doors'][(j_l,sec)]=(w/2+.1,3.4,2.); i=int((x-PX[0])//10); j=PL.index(y)-1; SPANS.append((f'spur {y}',y,round(PZ[0]-1.2-z,1))); keep(f'bridge spur {y}',x-w/2,x+w/2,y-8,y+5,z,84)
    # a steel span and not a stone arch: the tower sinks under its own weight and the spur does not, and an arch between the two cannot follow. It slides at the tower and is pinned at the spur
    n=f'spur bridge {-y}'; ze=PZ[0]-1.1; truss(n,(x,z),(x,ze),y,w,2.8,(f'lantern.{j_l-1}.{sec}',f'prow.{j}.floor{i}.0'),**(dict(into=1.8,big=(2.4,1.8)) if cov else dict(into=1.)))      # under a hall and its concrete deck the seat on the tower is 1.8 m long and 2.4 m deep: from 1.4 m the bridge came off
    # at the spur it lies on a beam of its own, cast between the column on one side of the bay and the column or wall on the other, below the edge beam of the floor
    S=[q for q in P if q['id'].startswith(f'prow.{j}.') and q['kind'] in ('column','wall') and abs(q['c'][2]-PZ[0])-(q['size'][2] if q['yaw']%180==0 else q['size'][0])/2<.5 and q['c'][1]+q['size'][1]/2>y-1]; hw=lambda q:(q['size'][0] if q['yaw']%180==0 else q['size'][2])/2
    lq=max((q for q in S if q['c'][0]<x),key=lambda q:q['c'][0]+hw(q)); rq=min((q for q in S if q['c'][0]>x),key=lambda q:q['c'][0]-hw(q)); x0,x1=lq['c'][0]+hw(lq),rq['c'][0]-hw(rq)
    q=P[IX[n+'.seat1']]; q.update(c=((x0+x1)/2,y-2.8-1.,PZ[0]-.8),size=(x1-x0,2.,3.),yaw=0,cut=[12,99,99],on=[lq['id'],rq['id']],fix=[lq['id'],rq['id'],f'prow.{j}.bx*'])
    P[IX[n]]['street']=n
    if cov: L=ze-z; m=(z+ze)/2; roofed(n,x,m,y,L-.6,w-.8,-90,clear=['lantern.*','prow.*']); dress((x,y+3.9,m),(L+.6,.5,w+1.6),-90,3,TIN); dress((x,y+4.5,m),(L+.2,.7,w*.4),-90,3,TIN)
def spur_bridges(LAN,PL,PX,PZ):
    spur_bridge(LAN,PL,PX,PZ,7,7,-39,8.,False); spur_bridge(LAN,PL,PX,PZ,5,8,-72,5.,True); spur_bridge(LAN,PL,PX,PZ,2,7,-130,5.,False)
# ==== the great arch: two trussed steel ribs from rock to rock over the gorge, a street with homes on its back ==============
# The ribs follow the line of thrust for the deck, the homes and their own weight. They spring from the shelf at -70 in the west and at -58 in the east, each cast into a block of concrete in the rock.
# Each rib and the posts above it lie in one leaning plane: 7.6 m either side of the street's middle at the deck, 14.2 m at the feet. An arch 148 m high on feet 15 m apart sways; on feet 28 m apart it does not. Seen from the start the outline is the same
AZ,ADECK,ACROWN=-61.,87.75,78.; AX0,AY0,AX1,AY1=-120.5,-70.,106.,-58.; FOOTH,FOOTW=19.,12.      # how far the blocks under the feet go down from the end of the rib, and how wide each is
ARW,ABR,AXR,APR,BT,RL,RH=4.6,2.6,2.2,2.4,1.2,9.,6.      # rib width, strut side, diagonal, post, bracing between posts; length and height of the rafts under the outer posts. The houses on the street raise the side wind from 50 to 81 MN: ribs 3.6 wide with diagonals of 1.7 fell under it
APOST=[-156.,-137.,-103.5,-80.5,-57.5,-34.5,-11.5,11.5,34.5,57.5,80.5,117.5,139.,160.]      # where the posts stand. The outer ones keep clear of the edges of the cliffs, so that no foot goes far down
ADK=[-177.,*[float(x) for x in np.arange(-149.5,162,23.)],176.]                                 # the joints between the lengths of deck. The upper city counts these lengths to name what its houses stand on
AUND=ADECK-2.8; ASPLAY=6.6/(AUND+70.)
def aoff(y): return 7.6+ASPLAY*(AUND-y)                  # how far a rib or a post stands from the middle of the street, at height y
def adep(x): m=(AX0+AX1)/2; return 4.6+3.*min(1.,abs((x-m)/(AX1-m)))**1.5                                         # how deep a rib is: 4.6 m at the crown, 7.6 at the feet
# what stands on the street, kN on each metre of it, people included, by 10 m lengths from x -168: measured by the upper city on 22 December. An arch must have the shape of its load
AHOME=[417,362,314,584,328,286,1020,508,282,208,1103,358,305,561,732,738,1322,1067,644,747,445,333,401,1072,270,305,325,760,631,399,372,256]
def ahome(a,b): x=np.arange(a,b,.5)+.25; k=np.floor((x+168)/10).astype(int); return float(np.where((k>=0)&(k<len(AHOME)),np.array(AHOME)[np.clip(k,0,len(AHOME)-1)],0.).sum()*.5)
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
def foot_on(x,z,w,d,sink=.3):
    """how deep a foot of this size must go to lie wholly on the hill"""
    return min(float(ground(x+u*w/2,z+v*d/2)) for u in (-1,-.5,0,.5,1) for v in (-1,-.5,0,.5,1))-sink
def longarch(z=AZ,deck=ADECK,w=20):
    und=AUND; inn=[x for x in APOST if AX0+4<x<AX1-4]; c=dict(g='arch',dist=17); st=(.33,.085,.055); dark=(.17,.10,.08); SHOE,SOLE=4.,3.      # the shoe is 4 m high. Under it a steel sole, 3 m, covers the whole block: the thrust comes in 22 degrees off upright and pushes 119 MN sideways, too much shear for the concrete right under the shoe (57 m2, 2.1 MPa)
    ax,ay,H=thrust(AX0,AY0,AX1,AY1,ACROWN,lambda a:adep(a)*ARW*10,[(x,(lambda y,a=(APOST[k-1]+x)/2,b=(APOST[k+1]+x)/2:((b-a)*(2.8*20*5+5*20*.5)+ahome(a,b))/2+APR*APR*10*max(0,und-y))) for k,x in enumerate(APOST) if x in inn])
    Y=lambda x:float(np.interp(x,ax,ay)); nodes=sorted({AX0,AX1,*[round(a+(b-a)*k/3,2) for a,b in zip([AX0]+inn,inn+[AX1]) for k in range(3)]}); n=len(nodes)-1; at=lambda x,q:(x,Y(x),z+q*aoff(Y(x)))
    # both ribs go down to the same depth. The north one meets the cliff higher up, where the cliff is a thin edge, and goes on down in a slot cut in the rock: so the two are alike and share the wind
    for q in (-1,1):
        for f,(x,xi,sg) in enumerate(((AX0,nodes[1],-1),(AX1,nodes[-2],1))):      # the seat: a block of concrete let into the rock, set back so that the push goes down through the middle of its foot. On it stands a shoe of cast steel that takes the end of the rib: nothing of the rib runs into the concrete
            sl=abs((x-xi)/(Y(x)-Y(xi))); h=FOOTH; add('foundation',f'arch.foot{f}.{q}',(x+sg*sl*h,Y(x)-(h+SHOE+SOLE)/2,at(x,q)[2]),(2*(sl*h+4.),h-SHOE-SOLE,FOOTW),0,on='rock',col=CONC,**c); add('foundation',f'arch.sole{f}.{q}',(x+sg*sl*h,Y(x)-SHOE-SOLE/2,at(x,q)[2]),(2*(sl*h+4.),SOLE,FOOTW),0,on=[f'arch.foot{f}.{q}'],col=dark,strong='steel',**c); add('foundation',f'arch.shoe{f}.{q}',(x+sg*sl*SHOE/2,Y(x)-SHOE/2,at(x,q)[2]),(10.4,SHOE,(5.8,7.8)[f]),0,on=[f'arch.sole{f}.{q}'],col=dark,strong='steel',**c)
        for i in range(n):
            A,E_=at(nodes[i],q),at(nodes[i+1],q); a,ya,za=A; b,yb,zb=E_; L=math.dist(A,E_); d=adep((a+b)/2); end=i in (0,n-1); onn=[f'arch.shoe{int(i>0)}.{q}'] if end else [f'arch.{i-1}.{q}' if (a+b)/2<-8 else f'arch.{i+1}.{q}']
            if end:                                      # the rib runs on into its shoe until its whole end is in the steel
                e=0 if i==0 else 1; P0,Q0=(A,E_) if e==0 else (E_,A); k_=(d/2*abs(P0[0]-Q0[0])/abs(P0[1]-Q0[1])+1.3)/L; P0=tuple(p+(p-o)*k_ for p,o in zip(P0,Q0)); A,E_=(P0,Q0) if e==0 else (Q0,P0); a,ya,za=A; b,yb,zb=E_; L=math.dist(A,E_)
            add('archrib',f'arch.{i}.{q}',((a+b)/2,(ya+yb)/2,(za+zb)/2),(L,d,ARW),0,on=onn,mat=22,truss=True,strong='steel',seg=(A,E_,d,ARW),**c); l=math.hypot(b-a,yb-ya); ux,uy=(b-a)/l,(yb-ya)/l; r=d/2-.35
            T=lambda e,h,v:((a,b)[e]-uy*h*r,(ya,yb)[e]+ux*h*r,(za,zb)[e]+v*(ARW/2-.35)); tube=lambda p,s,t:DR.append((2,p,s,t,0,st,0,(),17,None))      # what is seen: four tubes, zigzag between them
            for v in (-1,1): [tube(T(0,h,v),T(1,h,v),.42) for h in (-1,1)]; m=tuple((s+t)/2 for s,t in zip(T(0,1,v),T(1,1,v))); tube(T(0,-1,v),m,.24); tube(m,T(1,-1,v),.24)
            for h in (-1,1): tube(T(0,h,-1),T(1,h,1),.2)
    for f in (0,1):      # at each end the two blocks are one: a tie of the same height is cast between them, in the rock. The side wind lifts one rib and presses the other down; in one block the two hold each other, and it can neither lift nor slide (sum: SKELETON.md)
        l,m=(P[IX[f'arch.foot{f}.{q}']] for q in (-1,1)); z0,z1=l['c'][2]+l['size'][2]/2,m['c'][2]-m['size'][2]/2; add('foundation',f'arch.tie{f}',(l['c'][0],l['c'][1],(z0+z1)/2),(l['size'][0],l['size'][1],z1-z0),0,on='rock',col=CONC,**c); P[-1]['fix']=[f'arch.foot{f}.-1',f'arch.foot{f}.1']
    for i in range(n):                                   # the ribs hold each other in the wind: one diagonal in each length, zigzag as seen from above. The four lowest at each end carry the most wind and are 2.4 m thick, the most the tester takes for a slanting member
        sg=1 if i%2 else -1; e=[(x,y,z_-s*(ARW/2-.3)) for (x,y,z_),s in ((at(nodes[i],-sg),-sg),(at(nodes[i+1],sg),sg))]; ax_=AXR+.2*(min(i,n-1-i)<4); add('raker',f'arch.diag{i}',tuple((u+v)/2 for u,v in zip(*e)),(math.dist(*e),ax_,ax_),0,on=[f'arch.{i}.{-sg}',f'arch.{i}.{sg}'],col=st,strong='steel',ends3=tuple(e),clear=['arch.foot*','arch.sole*','arch.shoe*',f'arch.diag{i-1}',f'arch.diag{i+1}'],**c)
    top={}; line_={}
    for i,x in enumerate(APOST):      # every post is cast to its foot and to the deck
        ins=AX0<=x<=AX1; j=min(range(n),key=lambda k:abs((nodes[k]+nodes[k+1])/2-x-.01))
        for q in (-1,1):
            if ins: b=Y(x)+adep(x)*.2; onn=[f'arch.{j}.{q}']      # on the rib
            else:
                b=0.
                for _ in range(6): b=foot_on(x,z+q*aoff(b),3.9,3.9)      # its foot on the hill, where the leaning plane meets it
                b-=.6; far=foot_on(x,z-q*aoff(b),3.9,3.9)-.6      # what holds the pair down in the side wind lies in the rock, out of sight: one raft under both feet, or a block under each where the ground steps
                if abs(far-b)<3: b=min(b,far); under=[f'arch.raft{i}'] if q>0 else [add('foundation',f'arch.raft{i}',(x,b-RH/2,z),(RL,RH,2*aoff(b)+4.4),0,on='rock',col=CONC,**c)]
                elif b>-50: under=[add('foundation',f'arch.raft{i}.{q}',(x,b-RH*.75,z+q*aoff(b)),(RL,RH*1.5,9.),0,on='rock',col=CONC,**c)]
                else: s_=P[IX[f'arch.sole1.{q}']]; y0=s_['c'][1]+SOLE/2; under=[add('foundation',f'arch.plinth{i}.{q}',(x,(b+y0)/2,z+q*aoff(b)),(6.,b-y0,6.),0,on=[s_['id']],col=CONC,**c)]      # this one comes down right over the arch's own east foot, and stands on it
                onn=[add('foundation',f'arch.pad{i}.{q}',(x,b+1.25,z+q*aoff(b+1.25)),(3.9,2.5,3.9),0,on=under,col=dark,strong='steel',**c)]; b+=2.2
            e=((x,b,z+q*aoff(b)),(x,und+.3,z+q*aoff(und))); line_[i,q]=e; top[i,q]=add('raker',f'arch.post{i}.{q}',tuple((u+v)/2 for u,v in zip(*e)),(math.dist(*e),APR,APR),0,on=onn,col=dark,strong='steel',ends3=e,**c)
        if und-max(line_[i,q][0][1] for q in (-1,1))>18:      # a pair of tall posts is braced across, in a zigzag from foot to street. Without it the deck, as one long girder, carried the side wind for all of them, and with one length of deck gone the whole arch came down
            lo=max(line_[i,q][0][1] for q in (-1,1))+1.5; hi=und-2.4; m=max(1,round((hi-lo)/20.)); ys=[lo+(hi-lo)*k/m for k in range(m+1)]
            for k in range(m):
                s_=1 if (k+i)%2 else -1; e=((x,ys[k],z-s_*aoff(ys[k])),(x,ys[k+1],z+s_*aoff(ys[k+1]))); add('raker',f'arch.sway{i}.{k}',tuple((u+v)/2 for u,v in zip(*e)),(math.dist(*e),BT,BT),0,on=[top[i,-s_],top[i,s_]],col=dark,strong='steel',ends3=e,clear=['arch.sway*','arch.strut*','arch.cap*','arch.brace*'],**c)
                if k: add('beam',f'arch.strut{i}.{k}',(x,ys[k],z),(BT,BT,2*aoff(ys[k])-APR+.1),0,on=[top[i,1],top[i,-1]],col=dark,strong='steel',**c)
        if ins and Y(x)>float(ground(x,z)): add('beam',f'arch.brace{i}',(x,Y(x),z),(ABR,ABR*1.4,2*aoff(Y(x))-ARW+.1),0,on=[f'arch.{j}.1',f'arch.{j}.-1'],col=dark,strong='steel',**c)
        if und-(Y(x) if ins else foot_on(x,z+7.6,6.,6.))>12: add('beam',f'arch.cap{i}',(x,und-1.2,z),(2.4,2.38,15.2-APR+.1),0,on=[top[i,1],top[i,-1]],col=dark,strong='steel',**c)
    for i,j in ((0,1),(len(APOST)-2,len(APOST)-1)):      # at each end two pairs of posts are braced along the street too: a tower on four legs, that stands without the rest
        lo=max(line_[k,q][0][1] for k in (i,j) for q in (-1,1))+1.5; hi=und-1.2; m=round((hi-lo)/20.); ys=[lo+(hi-lo)*k/m for k in range(m+1)]
        for q in (-1,1):
            for k in range(m):
                a_,b_=(i,j) if k%2 else (j,i); e=((APOST[a_],ys[k],z+q*aoff(ys[k])),(APOST[b_],ys[k+1],z+q*aoff(ys[k+1]))); add('raker',f'arch.long{i}.{q}.{k}',tuple((u+v)/2 for u,v in zip(*e)),(math.dist(*e),BT,BT),0,on=[top[a_,q],top[b_,q]],col=dark,strong='steel',ends3=e,clear=['arch.sway*','arch.strut*','arch.cap*','arch.long*','arch.tier*'],**c)
                if k: add('beam',f'arch.tier{i}.{q}.{k}',((APOST[i]+APOST[j])/2,ys[k],z+q*aoff(ys[k])),(APOST[j]-APOST[i]-APR+.1,BT,BT),0,on=[top[i,q],top[j,q]],col=dark,strong='steel',clear=['arch.sway*'],**c)
    for i,x in enumerate(ADK[1:],1):
        a=ADK[i-1]; xm=(x+a)/2; ln=x-a; under=[k for k,p in enumerate(APOST) if a-.1<=p<=x+.1]; add('slab',f'arch.deck{i}',(xm,deck-.35,z),(ln+.05,.7,w),0,on=[f'arch.girder{i}.-1',f'arch.girder{i}.1'],mat=2,col=PAVE,walk=True,strong='steel',**c)      # a thin steel plate deck. Under it two box girders over the posts, and cross beams every 4.6 m between them. All as heavy as steel is: together 279 kN on each metre, as much as the solid slab of 2.8 m had by hand
        for q in (-1,1): add('beam',f'arch.girder{i}.{q}',(xm,deck-.7-1.05,z+q*7.6),(ln+.05,2.1,2.4),0,on=[top[k,q] for k in under],col=dark,strong='steel',**c)
        m=max(1,round(ln/4.6))
        for k in range(m): add('beam',f'arch.cross{i}.{k}',(a+(k+.5)*ln/m,deck-.7-1.02,z),(.8,2.04,15.2-2.4+.1),0,on=[f'arch.girder{i}.-1',f'arch.girder{i}.1'],col=dark,strong='steel',**c)
        if AX0<xm<AX1: P[IX[f'arch.deck{i}']]['street']='arch'      # only what hangs over the gorge: half of this street is then half of the arch
        for q in (-1,1): lamp(xm-6,deck+3.3,z+q*2.6,i=4,d=17); lamp(xm+6,deck+3.3,z+q*2.6,i=4,d=17); dress((xm,deck+.55,z+q*(w/2-.1)),(ln,1.1,.1),0,3,(.12,.12,.12),t=3,p=(1.9,0),dist=17)
    # at both ends the street reaches 13 to 17 m past its last pair of posts, over the shelf, and does not touch it: it may grow, shrink and sway, and a steel plate covers the joint
    add('slab','arch.landing',(173.,deck-.35,z-12.5),(6.,.7,5.),0,on=[f'arch.deck{len(ADK)-1}','arch.bracket0','arch.bracket1'],mat=2,col=PAVE,walk=True,strong='steel',**c)
    for k,x in enumerate((171.,175.)): add('beam',f'arch.bracket{k}',(x,deck-.7-.85,z-11.85),(.8,1.7,6.2),0,on=[f'arch.girder{len(ADK)-1}.-1'],col=dark,strong='steel',**c)
    for q in (-1,1): keepo(f'the great arch, west leg {q}',-111,z+q*aoff(-35),13,6.5,0,-82,2); keepo(f'the great arch, east leg {q}',99,z+q*aoff(-25),11,6.5,0,-70,2)
    for k,xm,y0,y1 in (('W',-112.,-70.,0.),('E',102.,-58.,0.)): reserve(k,at_z(k,z),19,y0,y1)
    return Y,H
def flush(seat_,cx,cz,face,ang,more,wide,longer):
    """cast a seat flat against the outside of a round tower (middle cx, cz; the flat of its wall at this distance and angle) instead of into it, and make it deeper, wider and longer by this much: then its whole back holds, and not only its sides"""
    q=P[IX[seat_]]; n,t=(math.cos(ang),math.sin(ang)),(-math.sin(ang),math.cos(ang)); dx,dz=q['c'][0]-cx,q['c'][2]-cz; end=dx*n[0]+dz*n[1]+q['size'][2]/2+longer; al=dx*t[0]+dz*t[1]; L=end-face+.05; m=face-.05+L/2
    q['size']=(q['size'][0]+wide,q['size'][1]+more,L); q['c']=(cx+n[0]*m+t[0]*al,q['c'][1]-more/2,cz+n[1]*m+t[1]*al); q['yaw']=90-math.degrees(ang)
def hall_on_feet(nm,feet=.3):
    """stand the hall of a covered bridge on short steel feet: two under each length of wall, 0.3 m high, one near each end, reaching a little outwards. The span bends under them and the wall stays straight. Cast to the deck along its whole length a wall shears off (217%), wherever the test happens to cut the span"""
    X=P[IX[nm]]
    for q in [q for q in P if q['id'].startswith(nm+'.hall.') and q['kind']=='wall']:
        a=math.radians(q['yaw']); c,l=q['c'],q['size'][0]; y=c[1]-q['size'][1]/2; v=-(c[0]-X['c'][0])*math.sin(a)-(c[2]-X['c'][2])*math.cos(a); ids=[q['id'].replace('.hall.','.hall.foot')+f'.{m}' for m in (0,1)]
        for m in (0,1): u=(m-.5)*(l-feet-.3); add('foundation',ids[m],(c[0]+math.cos(a)*u-math.sin(a)*v*.075,y+.15,c[2]-math.sin(a)*u-math.cos(a)*v*.075),(feet,.3,.6),q['yaw'],on=[nm],col=(.17,.10,.08),g=nm,dist=q['dist'],strong='steel',fix=[nm],clear=list(q.get('clear',[])))
        q['size']=(l,q['size'][1]-.3,q['size'][2]); q['c']=(c[0],c[1]+.15,c[2]); q['on']=ids; q['fix']=ids
FREE_=('O..OOOOOOOOOO','O.OOOOO.OOO..','OOOOOO..OOO..','O...OO...O...','OOOOOOO.OOOOO','O...OO...OO..','O..OOO..OOO..','OO..OO...OO..','OO..OO...OO..','O.OOOOO.OOO..')      # rows from the foot down, 2 m apart, 1.8 m from head to head. A point: homes of the under city hang there (22 December)
def rock_anchors():
    """78 strand anchors, 2 MN and 30 m each, level into the face below the arch's east foot 1.1, whose corner stands at the cliff's edge with 267 MN in the storm. Without them the slice of rock in front of the foot must hold together at 0.46 MPa, with them at 0.29 (sum in SKELETON.md). Only their heads show"""
    f=P[IX['arch.foot1.1']]['c']; n=(-.769,.639); t=(-n[1],n[0]); done=0
    for r,row in enumerate(FREE_):
        y=-79.5-2*r
        for q,ch in enumerate(row):
            if ch!='O': continue
            u=-10.8+1.8*q; done+=anchor_head((None,y),n,lambda d: (f[0]+d*n[0]+u*t[0],f[2]+d*n[1]+u*t[1]))
    return done
def great_arch(GAU):
    global AY,ATHRUST
    AY,ATHRUST=longarch(); rock_anchors(); keep('Long Arch street',-177,176,ADECK,ADECK+5,AZ-3.2,AZ+3.2)
    j_g=next(j for j in range(1,13) if abs(level(GAU,j,6)-ADECK)<.1); GAU['doors'][(j_g,6)]=(3.,3.6,2.2); a_=2*math.pi*6.5/24; a_=(29.9*math.cos(a_),-140+29.9*math.sin(a_)),(29.9*math.cos(a_),AZ-10.)
    k_g=next(k for k,x in enumerate(ADK) if x>a_[0][0])
    truss('arch to gauge',*a_,ADECK,5.6,2.8,(f'gauge.{j_g-1}.6',f'arch.deck{k_g}'),into=1.8)      # a flat steel span: the deck of the great arch has nothing below it for a stone arch to push on
    P[IX['arch to gauge']]['street']='arch to gauge'; P[IX['arch to gauge']].setdefault('clear',[]).extend(['arch.girder*','arch.cross*'])
    q=P[IX['arch to gauge.seat1']]; q['size']=(q['size'][0],q['size'][1],q['size'][2]+2.); q['c']=(q['c'][0],q['c'][1],q['c'][2]+1.); q['on']=[f'arch.girder{k_g}.-1']; q['fix']=['arch.girder*']      # it reaches right under the girder and hangs on its whole width
    flush('arch to gauge.seat0',0.,-140.,30.,2*math.pi*6.5/24,1.6,.8,0.)
    X=P[IX['arch to gauge']]; tower_end(X,P[IX['arch to gauge.seat0']],5.6,link=True)      # and at the arch on two short shoes: one a hinge, the other a short post with a hinge at both ends, which slides and holds down. The seat hangs 0.7 m lower, on a steel block under the girder
    x,y_,z=q['c']; l,h,d_=q['size']; q['c']=(x,y_-.7,z); add('foundation','arch to gauge.hang',(x,y_+h/2-.35,-68.6),(l,.7,2.4),0,on=[q['id']],col=(.17,.10,.08),g='arch to gauge.hang',strong='steel',fix=[q['id'],'arch.girder*']); q['on']=['arch to gauge.hang']; q['fix']=['arch to gauge.hang']; P[-1].update(on=['arch.girder%d.-1'%k_g],fix=['arch.girder*'])
    for e in (-1,1): add('foundation',f'arch to gauge.shoe{e}',(x+e*(1.7 if e>0 else 1.5),y_+h/2-.35,-71.7),(2.2,.7,.9) if e<0 else (1.7,.7,.6),0,on=[q['id']],col=(.17,.10,.08),g=f'arch to gauge.shoe{e}',strong='steel',**({'fix':[q['id']]} if e<0 else {'pin':[q['id']]}))
    X['on']=[c for c in X['on'] if c!=q['id']]+['arch to gauge.shoe-1','arch to gauge.shoe1']; X['pin']=['arch to gauge.shoe-1','arch to gauge.shoe1','arch to gauge.link']
    m_=(a_[0][1]+a_[1][1])/2; roofed('arch to gauge',a_[0][0],m_,ADECK,abs(a_[1][1]-a_[0][1])-.6,4.8,-90,clear=['gauge.*']); hall_on_feet('arch to gauge'); dress((a_[0][0],ADECK+3.9,m_),(abs(a_[1][1]-a_[0][1])+.6,.5,7.2),-90,3,TIN)
