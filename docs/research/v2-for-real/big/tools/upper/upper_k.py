# ================================================================================================ 13. what holds it up, in the city's own data: nothing that carries a house may live only in somebody's test runner
def rock_bolts():
    """a piece marked cliff=(wall, s) is bolted to the rock behind it: the block of rock, from where the real cliff is there over the piece's whole width, 4 m deep and no higher than the piece. No rock in reach: no bolt"""
    n=0; bare=[]
    for q in P:
        if not q.get('cliff') or q.get('own')!='upper': continue
        x,y,z=q['c']; L,H,D=q['size']; top=y+H/2; yw=q['yaw']; t=(yw-B[q['cliff'][0]].yaw(q['cliff'][1])+180)%360-180
        if 45<abs(t)<135: yw-=math.copysign(90,t); L,D=D,L      # a wall that runs into the hill end on
        a=math.radians(yw); vs=[rock_from(x+u*L*.45*math.cos(a),z-u*L*.45*math.sin(a),yw,top) for u in (-1,0,1)]; v=None if None in vs else max(vs)
        if v is None or v>D/2+.05: bare.append(q['id']); continue
        v=max(v,-D/2+.02); q['bolts']=[[[round(x+math.sin(a)*(v+2.),3),round((top-262)/2,3),round(z+math.cos(a)*(v+2.),3)],[round(max(L,1.)*.98,3),round(top+262,3),4.],round(yw,3)]]; n+=1
    print('bolted to the rock',n,'no rock in reach',len(bare),bare[:6])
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
        q['raw'],q['rawj']=o,J
rock_bolts(); beach_roof()
