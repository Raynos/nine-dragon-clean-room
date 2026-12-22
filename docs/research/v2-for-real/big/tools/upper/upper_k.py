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
    """the hall under the hill. Each rib is solid from the round ceiling to a flat top and 2.3 m thick at the crown: the line of push that fits inside it is 1.7 m thick, from seat to seat, and that line is what the tester gets.
    Its ends stand in blocks of concrete in a step cut in the rock: the step's floor carries the weight, its upright face the push. Beside it concrete is cast against the cut rock. On it lie 23 m of loose rock, or all there is up to the ground: that is 0.35 of width and height (Terzaghi); deeper rock carries itself"""
    for q in P:
        if q['id'].startswith('u.beach.skew'): q['raw'],q['rawj']=[],[]      # the long seat is tested as the tilted blocks inside it
        if not (q['id'].startswith('u.beach') and '.rib' in q['id'] and q.get('ends')): continue
        (ax,az),(bx,bz)=q['ends']; id=q['id']; g=q['g']; W=q['size'][2]; yw=q['yaw']; y0=q['ay']+6.63; top=q['ay']+q['rise']+2.3; R=11.87; o=[]; J=[]; rock=lambda i_,x,z,s,t: o.append(dict(id=i_,kind='ground',mat='rock',mid=[x,(t-262)/2,z],size=[s,262+t,W],yaw=yw))
        o.append(dict(id=id,group=g,kind='arch',mat='rc',**{'from':[ax,y0,az],'to':[bx,y0,bz]},rise=R,size=[W,1.7],parts=12)); l=math.hypot(bx-ax,bz-az); fill=[]
        for m in range(12):
            t=(m+.5)/12; ya=y0+4*R*t*(1-t)+.75
            if top-ya>.3: fill.append(m); o.append(dict(id=f'{id}.fill{m}',group=g,kind='wall',mat='rc',mid=[ax+(bx-ax)*t,(ya+top)/2,az+(bz-az)*t],size=[l/12*.99,top-ya,W],yaw=yw,cell=[9,99,99]))
        for e,(A,C) in enumerate((((ax,az),(bx,bz)),((bx,bz),(ax,az)))):
            w=((A[0]-C[0])/l,(A[1]-C[1])/l); at=lambda t: (A[0]+w[0]*t,A[1]+w[1]*t); m=at(1.75); b0,b1=y0-3.,y0+2.2
            o.append(dict(id=f'{id}.seat{e}',group=g,kind='foundation',mat='rc',mid=[m[0],(b0+b1)/2,m[1]],size=[4.1,b1-b0,W],yaw=yw,cell=[9,9,99]))      # from .3 inside the end of the rib to 3.8 behind it
            u=at(1.75); rock(f'siderock.{id}.{e}.floor',u[0],u[1],4.1,b0); u=at(3.8+7.); rock(f'siderock.{id}.{e}.face',u[0],u[1],14.,b1); J+=[dict(a=f'{id}.seat{e}',b=f'siderock.{id}.{e}.{n_}',type='rest') for n_ in ('floor','face')]+[dict(a=id,b=f'siderock.{id}.{e}.{n_}',type='none') for n_ in ('floor','face')]
            if e*11 in fill: u=at(6.02); rock(f'siderock.{id}.up{e}',u[0],u[1],12.,top); J+=[dict(a=f'{id}.fill{e*11}',b=f'siderock.{id}.up{e}',type='rest'),dict(a=id,b=f'siderock.{id}.up{e}',type='none'),dict(a=f'{id}.seat{e}',b=f'siderock.{id}.up{e}',type='none')]      # cast against the rock: it can push on it, never hang from it
        t_=math.radians(yw); h=min(23.,float(max(height(np.array([q['c'][0]+u*math.cos(t_) for u in (-16,0,16)]),np.array([q['c'][2]-u*math.sin(t_) for u in (-16,0,16)]))[0]))-top)
        for m in fill: t=(m+.5)/12; o.append(dict(id=f'{id}.over{m}',group=f'{id}.over{m}',kind='wall',mat='rc',mid=[ax+(bx-ax)*t,top+2.,az+(bz-az)*t],size=[l/12*.97,4.,W*.97],yaw=yw,weight=26.*h/4,cell=[9,99,99]))      # loose rock presses evenly, it is no stiff beam: lumps side by side, each on its own column of fill, 4 m tall and as heavy as the whole height
        q['raw'],q['rawj']=o,J
rock_bolts(); beach_roof()
