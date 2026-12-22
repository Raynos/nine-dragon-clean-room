# ================================================================================================ 13. what holds it up, in the city's own data: nothing that carries a house may live only in somebody's test runner
def _corners(q,grow=0.):
    a=math.radians(q['yaw']); c,s_=math.cos(a),math.sin(a); L,_,D=q['size']; L=L/2+grow; D=D/2+grow; return [(q['c'][0]+u*c+v*s_,q['c'][2]-u*s_+v*c) for u,v in ((-L,-D),(L,-D),(L,D),(-L,D))]
def _shared(q,o,grow=0.):
    """the part of q's plan that lies inside o's, in q's own directions: u0,u1,v0,v1 and its area"""
    a=math.radians(q['yaw']); c,s_=math.cos(a),math.sin(a); pts=[((x-q['c'][0])*c-(z-q['c'][2])*s_,(x-q['c'][0])*s_+(z-q['c'][2])*c) for x,z in _corners(o,grow)]
    for ax,sg,lim in ((0,1,q['size'][0]/2),(0,-1,q['size'][0]/2),(1,1,q['size'][2]/2),(1,-1,q['size'][2]/2)):
        out=[]
        for p,r in zip(pts,pts[1:]+pts[:1]):
            dp,dr=lim-sg*p[ax],lim-sg*r[ax]
            if dp>=0: out.append(p)
            if dp*dr<0: t=dp/(dp-dr); out.append((p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t))
        pts=out
        if len(pts)<3: return None
    A=abs(sum(p[0]*r[1]-r[0]*p[1] for p,r in zip(pts,pts[1:]+pts[:1])))/2; return min(p[0] for p in pts),max(p[0] for p in pts),min(p[1] for p in pts),max(p[1] for p in pts),A
FLAT_=('slab','foundation')
def make_room():
    """no two things may stand in one place. Where a piece of mine reaches into somebody else's, or a street or footing of mine into a house of mine, the one that carries less is cut back 20 cm clear of the other, on the side where that costs least. What cannot be cut back is named"""
    box=lambda q: q['id'].startswith('high bridge') or not (q.get('ends3') or q.get('ends') or q.get('arch') or q['kind'] in ('raker','truss','flight','arch','stair','bridge')); own=lambda q:q.get('own')=='upper'; top=lambda i:'.'.join(i.split('.')[:2]) if i.startswith('u.') else i
    A=[q for q in P if box(q)]; C=np.array([q['c'] for q in A]); H=np.array([q['size'] for q in A])/2; R_=np.hypot(H[:,0],H[:,2]); on_=collections.defaultdict(list); n=collections.Counter(); left=[]; gone=set()
    for q in P:
        for k in ('on','pin','fix'):
            for b in q.get(k) or (): on_[b].append(q['id'])
    street=lambda q:q['id'].rstrip('0123456789') in LANE_NAMES
    for i,q in enumerate(A):
        if not own(q): continue
        c=np.array(q['c']); h=np.array(q['size'])/2; near=np.flatnonzero((np.hypot(C[:,0]-c[0],C[:,2]-c[2])<R_+math.hypot(h[0],h[2]))&(abs(C[:,1]-c[1])<H[:,1]+h[1]-.03))
        for j in near:
            o=A[j]
            if j==i or o['id'] in gone or q['id'] in gone or o['id'] in (q.get('on') or ()) or q['id'] in (o.get('on') or ()): continue
            if own(o) and (top(o['id'])==top(q['id']) or not (q['kind']=='slab' and street(q) and not street(o))): continue      # among my own only the street slabs give way here
            if not own(o) and o['id'] in list(q.get('fix') or ())+list(q.get('pin') or ()): continue
            z=_shared(q,o)
            if z is None or z[4]<.03 or min(z[1]-z[0],z[3]-z[2])<.05: continue
            u0,u1,v0,v1,_=z; L,_,D=q['size']; g=.2; cuts=sorted(((min(L,max(0,b-a))*min(D,max(0,e-d)),a,b,d,e) for a,b,d,e in ((-L/2,u0-g,-D/2,D/2),(u1+g,L/2,-D/2,D/2),(-L/2,L/2,-D/2,v0-g),(-L/2,L/2,v1+g,D/2))),reverse=True); S_,a,b,d,e=cuts[0]
            if q['kind'] in FLAT_ and S_>.45*L*D and min(b-a,e-d)>1.:
                w=math.radians(q['yaw']); u,v=(a+b)/2,(d+e)/2; q['c']=type(q['c'])((q['c'][0]+u*math.cos(w)+v*math.sin(w),q['c'][1],q['c'][2]-u*math.sin(w)+v*math.cos(w))); q['size']=type(q['size'])((b-a,q['size'][1],e-d)); C[i]=q['c']; H[i]=np.array(q['size'])/2; n['cut back']+=1
            elif not on_[q['id']] and street(q): gone.add(q['id']); n['street slab left out']+=1
            else: left.append((q['id'],o['id'],round(z[4],1),round(min(z[1]-z[0],z[3]-z[2]),2)))
    P[:]=[q for q in P if q['id'] not in gone]; [IX.pop(i,None) for i in gone]
    print('made room',dict(n),'still in one place',len(left)); [print('   IN ONE PLACE',*t) for t in sorted(left,key=lambda t:-t[2])[:40]]
def gaps():
    """two buildings of mine that touch and do not name each other as what they stand on, are bolted to or hang from, have a gap between them: neither may live on the other by accident. Bolts and props never hold on to a neighbour's rock"""
    A=[q for q in P if q.get('own')=='upper' and not (q.get('ends3') or q.get('ends') or q.get('arch') or q['kind'] in ('raker','truss','flight','arch'))]; C=np.array([q['c'] for q in A]); H=np.array([q['size'] for q in A])/2; R_=np.hypot(H[:,0],H[:,2]); top=lambda i:'.'.join(i.split('.')[:2]); n=0
    said=lambda q,i:any(b==i or b[-1]=='*' and i.startswith(b[:-1]) for k in ('on','pin','fix','lean','clear') for b in q.get(k) or ())
    for i,q in enumerate(A):
        for j in np.flatnonzero((np.hypot(C[:,0]-C[i,0],C[:,2]-C[i,2])<R_+R_[i]+.2)&(abs(C[:,1]-C[i,1])<H[:,1]+H[i,1]+.12)):
            o=A[j]
            if j<=i or top(q['id'])==top(o['id']) or q.get('g')==o.get('g') or said(q,o['id']) or said(o,q['id']) or _shared(q,o,.12) is None: continue
            q['clear']=list(q.get('clear') or ())+[o['id']]; n+=1
    B_=[q for q in P if q.get('own')=='upper' and not q.get('ends3')]; Cb=np.array([q['c'] for q in B_]); Hb=np.array([q['size'] for q in B_])/2; Rb=np.hypot(Hb[:,0],Hb[:,2])
    for q in P:                                              # a walk or a link lies on the two things it names and on nothing else: beside a storey's floor it must not lean on the wall over it as well
        if not q['id'].startswith(('u.roofwalk',)) or q['kind']!='truss': continue
        near=np.flatnonzero((np.hypot(Cb[:,0]-q['c'][0],Cb[:,2]-q['c'][2])<Rb+math.hypot(q['size'][0],q['size'][2])/2+.2)&(abs(Cb[:,1]-q['c'][1])<Hb[:,1]+q['size'][1]/2+.12))
        q['clear']=list(q.get('clear') or ())+[B_[j]['id'] for j in near if B_[j]['id']!=q['id'] and B_[j]['id'] not in q['on'] and _shared(q,B_[j],.12) is not None]
    for q in P:
        if q.get('own')=='upper' and q['kind']=='raker':        # a prop holds its own house and touches no other
            near=np.flatnonzero((np.hypot(Cb[:,0]-q['c'][0],Cb[:,2]-q['c'][2])<Rb+q['size'][0]/2+.4)&(abs(Cb[:,1]-q['c'][1])<Hb[:,1]+q['size'][0]/2+.4)); q['clear']=list(q.get('clear') or ())+['bolt.*']+([B_[j]['id'] for j in near if B_[j]['g']!=q['g']] if q['id'].startswith(('u.cl','u.v')) else [])
    for q in P:                                              # nothing of mine leans on a wall stair or on the great arch, unless it says so
        for w in ('rise.','arch.'):
            if q.get('own')=='upper' and not any(b.startswith(w) for k in ('on','pin','fix','lean') for b in q.get(k) or ()): q['clear']=list(q.get('clear') or ())+[w+'*']
    for i,w in (('u.cloudbridge','cloudbridge'),('u.footbridge.a','footbridge'),('u.footbridge.b','footbridge'),('u.richC.deck','richdeck')):      # streets that hang or span, one short name for each
        if i in IX: P[IX[i]]['street']=w
        else: print('STREET: no',i)
    for q in P:
        if not q['id'].startswith(('u.bridgeS','u.bridgeN','u.gate','u.stall','u.studio')): continue
        if -120.5<q['c'][0]<106.: q['street']='arch'         # the great arch's own word, only where the deck spans: the decks over land carry none, as in the bridges helper's own pieces
        if q['kind']=='shell' and not q['id'].endswith(('.stage','.office')): q['live']=round(2*q['size'][1]/3,2)      # everyone in the house, all floors together, in kPa over its plan. rho still holds the whole weight, people too: the runner takes them off it
    print('gaps between neighbours',n)
def rock_bolts():
    """a piece marked cliff=(wall, s) is bolted to the rock behind it: the block of rock, from where the real cliff is there over the piece's whole width, 4 m deep, no higher than the piece and 6 m further down than it (not down to the base of the city: posts that long touch each other by the thousand). No rock in reach: no bolt"""
    n=0; bare=[]; far=0
    for q in P:
        if not q.get('cliff') or q.get('own')!='upper': continue
        x,y,z=q['c']; L,H,D=q['size']; top=y+H/2; bot=y-H/2-6.; yw=q['yaw']; t=(yw-B[q['cliff'][0]].yaw(q['cliff'][1])+180)%360-180
        if 45<abs(t)<135: yw-=math.copysign(90,t); L,D=D,L      # a wall that runs into the hill end on
        a=math.radians(yw); v=None
        for u0,u1 in ((-1,1),(-1,0),(0,1)):                  # the whole width, or at a corner of the cliff the half that has rock behind it
            vs=[rock_from(x+u*L*.45*math.cos(a),z-u*L*.45*math.sin(a),yw,top) for u in (u0,(u0+u1)/2,u1)]; v=None if None in vs else max(vs)
            if v is not None and v<=D/2+.05: break
            v=None
        if q['on']==['rock'] and q['kind'] in ('slab','foundation','wall'):       # what holds in the rock alone reaches back until it has its grip in REAL rock over its whole width: near the top of a cliff the face leans back, and a plate that only touched it had 0.4 m of hold (landings and planks fell for it)
            grip=1.5; X_=[(x+u*L*.49*math.cos(a),z-u*L*.49*math.sin(a)) for u in (-1,-.5,0,.5,1)]
            w=next((t_ for t_ in np.arange(-D/2,D/2+(5. if q['id'].startswith('u.beachwall') else 3.),.1) if min(float(ground(px+math.sin(a)*(t_+d_),pz+math.cos(a)*(t_+d_))) for px,pz in X_ for d_ in (0,.6))>=top-.9),None)
            if w is not None:
                e=max(0.,w+grip-D/2); q['grip']=round(D/2+e-w,2); q['size']=(L,H,D+e) if q['size'][0]==L else (D+e,H,L); x+=math.sin(a)*e/2; z+=math.cos(a)*e/2; q['c']=(x,y,z); v=max(w,v if v is not None and v<D/2-grip else w)-e/2; D+=e; u0,u1=-1,1; far+=e>.05
        if v is None: bare.append(q['id']); continue
        um=(u0+u1)/2*L*.45; w_=max(L,1.)*(.98 if u1-u0==2 else .45); v=max(v,-D/2+.02); q['bolts']=[[[round(x+um*math.cos(a)+math.sin(a)*(v+2.),3),round((top+bot)/2,3),round(z-um*math.sin(a)+math.cos(a)*(v+2.),3)],[round(w_,3),round(top-bot,3),4.],round(yw,3)]]; n+=1
    thin=[q['id'] for q in P if q.get('cliff') and q.get('own')=='upper' and q['on']==['rock'] and (q.pop('grip',0)<1.49)]; print('LESS THAN 1.5 m IN SOUND ROCK:',len(thin),thin[:40]); print('bolted to the rock',n,'reaching further back',far,'no rock in reach',len(bare),bare[:6])
    import boltsum; o=boltsum.count(P); I={q['id']:q for q in P}; steel=(.34,.33,.31)      # as many bolts as the sum by hand asks for (boltsum.py), drawn where one can see them: a steel plate with their heads on the front of every pad and back ledge
    for i,v in o.items():
        q=I[i]
        if v[4]!='house': continue
        f=F(q['c'][0],q['c'][2],q['yaw']); L,H,D=q['size']; m=v[0]; w_=min(L*.9,.32*m+.1) if '.pad' in i else L*.92; y=q['c'][1]; db(f,0,-D/2-.03,y-.17,y+.17,w_,.06,3,steel,dist=q['dist'])
        for e in range(m): db(f,w_*((e+.5)/m-.5),-D/2-.1,y-.05,y+.05,.1,.1,3,steel,dist=q['dist'])
    print('bolts by hand:',sum(v[0] for v in o.values()),'for',len(o),'pieces, the fullest at',max((v[1] for v in o.values()),default=0))
def beach_roof():
    """the hall under the hill. Each rib is solid from the round ceiling to a flat top and 2.3 m thick at the crown; the tester gets an arch of that thickness and the solid concrete over its haunches.
    Each end is a tilted seat cast into an upright block of concrete, 5 m deep, that stands in a step cut in the rock: the step's floor carries the weight, its upright face the push, and neither is glued to anything. Beside the ribs concrete is cast against the cut rock.
    On it lie 23 m of loose rock, or all there is up to the ground: that is 0.35 of width and height (Terzaghi); deeper rock carries itself"""
    for q in P:
        if q['id'].startswith('u.beach.skew'): q['raw'],q['rawj']=[],[]      # the long seat is tested as the blocks inside it
        if not (q['id'].startswith('u.beach') and '.rib' in q['id'] and q.get('ends')): continue
        (ax,az),(bx,bz)=q['ends']; id=q['id']; g=q['g']; W=q['size'][2]; yw=q['yaw']; y0=q['ay']+6.63; top=q['ay']+q['rise']+2.3; R=top-1.15-y0; o=[]; J=[]; fill=[]; l=math.hypot(bx-ax,bz-az)
        rock=lambda i_,p,s,t: o.append(dict(id=i_,kind='ground',mat='rock',mid=[p[0],(t-262)/2,p[1]],size=[s,262+t,W],yaw=yw)); no=lambda a,b: J.append(dict(a=a,b=b,type='none'))
        o.append(dict(id=id,group=g,kind='arch',mat='rc',**{'from':[ax,y0,az],'to':[bx,y0,bz]},rise=R,size=[W,2.3],parts=12))
        for m in range(12):
            t=(m+.5)/12; ya=y0+4*R*t*(1-t)+1.05
            if top-ya>.3: fill.append(m); o.append(dict(id=f'{id}.fill{m}',group=g,kind='wall',mat='rc',mid=[ax+(bx-ax)*t,(ya+top)/2,az+(bz-az)*t],size=[l/12*.99,top-ya,W],yaw=yw,cell=[9,99,99]))
        th=math.atan(4*R/l*11/12); co,si=math.cos(th),math.sin(th); y1=y0-4.*si; b0,b1=y1-1.5,y0+.2      # the slope of the first stone
        for e,(A,C) in enumerate((((ax,az),(bx,bz)),((bx,bz),(ax,az)))):
            w=((A[0]-C[0])/l,(A[1]-C[1])/l); at=lambda t,n: [A[0]+w[0]*(t*co+n*si),y0-t*si+n*co,A[1]+w[1]*(t*co+n*si)]; u=lambda t: (A[0]+w[0]*t,A[1]+w[1]*t); r_=f'siderock.{id}.{e}'; s_,k_=f'{id}.seat{e}',f'{id}.block{e}'
            o.append(dict(id=s_,group=g,kind='beam',mat='rc',**{'from':at(-.12,1.5),'to':at(4.,1.5)},size=[W,3.],cell=[30,30,30])); m=u(3.3); o.append(dict(id=k_,group=g,kind='foundation',mat='rc',mid=[m[0],(b0+b1)/2,m[1]],size=[5.,b1-b0,W],yaw=yw,cell=[9,9,99])); rock(r_+'.floor',m,5.,b0); rock(r_+'.face',u(12.8),14.,b1); no(id,k_)
            for n_ in ('.floor','.face'): J.append(dict(a=k_,b=r_+n_,type='rest')); no(id,r_+n_); no(s_,r_+n_)
            if e*11 in fill: rock(r_+'.up',u(6.02),12.,top); J.append(dict(a=f'{id}.fill{e*11}',b=r_+'.up',type='rest')); [no(x_,r_+'.up') for x_ in (id,s_,k_)]      # cast against the rock: it can push on it, never hang from it
        t_=math.radians(yw); h=min(23.,float(max(height(np.array([q['c'][0]+v*math.cos(t_) for v in (-16,0,16)]),np.array([q['c'][2]-v*math.sin(t_) for v in (-16,0,16)]))[0]))-top)
        for m in fill: t=(m+.5)/12; o.append(dict(id=f'{id}.over{m}',group=f'{id}.over{m}',kind='wall',mat='rc',mid=[ax+(bx-ax)*t,top+2.,az+(bz-az)*t],size=[l/12*.97,4.,W*.97],yaw=yw,weight=26.*h/4,cell=[9,99,99]))      # loose rock presses evenly, it is no stiff beam: lumps side by side, each on its own column of fill, 4 m tall and as heavy as the whole height
        for m in (0,11):
            if m in fill: J.append(dict(a=f'{id}.fill{m}',b=id,type='rest'))      # at the foot of the arch the stones stand so steep that the fill lies against their side: poured on sheeting, so it presses and slides and holds nothing up
        q['raw'],q['rawj']=o,J
make_room(); gaps(); rock_bolts(); beach_roof()
