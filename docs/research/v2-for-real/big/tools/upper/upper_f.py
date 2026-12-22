# ================================================================================================ 9. density: homes on every cliff, houses on every shelf
_A.clear()
OWED=[45.]                                               # homes that the city's gates took from this wall: they come back as extra storeys on its other houses, where the shape allows it
def lean(name,k,j,s0,s1,rn,hmax,dep=11.5,off=4.6):
    """a run of tall narrow houses that stand on the shelf and lean their backs on the cliff: each its own height and its own colour, some with a door on the roof to the street above"""
    # 3.2 m beside each wall stair stay free, here and in terrace(): its own small rooms hang out there, and are built after these houses
    lo=TOPS[k][j-1]; hi=TOPS[k][j]; s=s0; q=0
    while s<s1-6:
        w=min(rn.choice((8.,9.5,11.,13.,15.)),s1-s); m=s+w/2; d0=max(front(k,m,lo+1),edge(k,m,j-1)+off); f=on_wall(k,m,d0); dp=min(dep,back(k,m,j-1)-d0-.4); fh=rn.choice((2.9,3.,3.2)); nf=int(min(hmax,rn.choice((.35,.5,.62,.75,.9,1.04))*(hi-lo),dp*4.6 if w<12 else dp*5.,w*4.4)/fh); top=lo+nf*fh+.5
        if str(hit(f,-w/2-.3,w/2+.3,-.3,dp,lo+.4,lo+12.)).startswith('the porters stair'):      # the whole house moves along the wall until the stair is free
            for e in np.arange(.5,6.,.5):
                for s_ in (s-e,s+e):
                    m_=s_+w/2; d1=max(front(k,m_,lo+1),edge(k,m_,j-1)+off); f_=on_wall(k,m_,d1); dp_=min(dep,back(k,m_,j-1)-d1-.4)
                    if s_>=s0-5. and dp_>5 and not hit(f_,-w/2-.3,w/2+.3,.1,dp_,lo+.4,top+1.5): s,m,d0,f,dp=s_,m_,d1,f_,dp_; nf=min(nf,int(38/fh)); print('house',name,'moved',round(float(s_-s0),1),'m along the wall, clear of the porters stair'); break
                else: continue
                break
        top_=int(min(43.,hmax,dp*4.6 if w<12 else dp*5.,w*4.4,hi-lo+3.)/fh); up=min(3,max(0,top_-nf)) if OWED[0]>0 and nf*fh>14. else 0; nf+=up; top=lo+nf*fh+.5; was=nf-up
        blocked=any(k_==k and abs(s_-m)<w/2+w_ and y0<top and y1>lo for k_,s_,w_,y0,y1 in STRIP)
        while nf>1 and not blocked and (taken(*f(0,dp/2),w/2-1.6,lo+1,top) or stairhit(f,w+6.4,dp,lo+.4,top+1.5,0,dp/2,.1) or hit(f,-w/2,w/2,.1,dp,lo+.4,top+1.5)): nf-=2; top=lo+nf*fh+.5
        if nf>1 and dp>5 and not blocked:
            id=f'{name}l{q}'; house(id,f,w-.2,dp,lo,nf,fh=fh,rn=random.Random(id),kind=rn.choice(('old','old','new')),strong='mega' if nf*fh>45 else 'rc',lit=rn.uniform(.35,.55),top='pitch' if nf<7 and rn.random()<.4 else 'roof'); MINE.append((*f(0,dp/2),w/2,lo,top))
            OWED[0]-=max(0,nf-was)*(w-.2)*dp*.8/45
            if hi-9<top<hi-.5: db(f,0,dp+1.5,hi-.6,hi,2.6,5.,2,PAVE)                            # the plank from its roof to the next street
        s+=w+(rn.uniform(.2,.8) if rn.random()<.75 else rn.uniform(1.6,3.2)); q+=1
def terrace(name,k,j,s0,s1,lv,rn):
    """streets inside a wall of homes: solid rooms, then a covered street through the storey on top of them, then rooms again. Each bay stops where it likes"""
    lo,hi=TOPS[k][j-1],TOPS[k][j]; b=B[k]; nb=max(1,round((s1-s0)/6.8)); w=(s1-s0)/nb; r=4.6; n=len(lv)-1; stop=n; red=[]; bays=[]
    for i in range(nb):
        s=s0+(i+.5)*w; d0=max(front(k,s,lo+1,12.5),edge(k,s,j-1)+4.4); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,lo+.5))-d0); top=min(lv[-1],hi)
        if any(k_==k and abs(s_-s)<L/2+w_ and y0<top and y1>lo for k_,s_,w_,y0,y1 in STRIP): continue
        if rn.random()<.45: stop=rn.choice([q for q in range(max(1,n-3),n+1)])
        m=stop
        while m>0 and L<6.3 and lv[m]-lo>L*4.4: m-=1      # a bay four metres wide does not stand fifty metres tall by itself
        while m>0 and (stairhit(f,L+6.4,dep(lo),lo+.4,lv[m]+1.,0,dep(lo)/2,.1) or taken(*f(0,5.),L/2-1.6,lo+1,lv[m]) or hit(f,-L/2,L/2,.1,dep(lo)-.6,lo+.4,lv[m]+1.)): m-=1
        if m<1 or back(k,s,j-1)-d0<6. or shut_in(f,lv[1],L) or any(deep_in(f(0,4.6)[0],y_,f(0,4.6)[1],2.) for y_ in lv[1:m+1]): continue
        bays.append([i,s,d0,f,L,dep,m])
    H_={q[0]:lv[q[6]] for q in bays}
    for _ in range(n):                                       # a bay may stand 4.4 times its width above the taller of its neighbours, no more: alone it sways over
        for q in bays:
            while q[6]>1 and lv[q[6]]-max(lo,H_.get(q[0]-1,lo),H_.get(q[0]+1,lo))>4.4*q[4]: q[6]-=1
            H_[q[0]]=lv[q[6]]
    for i,s,d0,f,L,dep,m in bays:
        last=[bx('foundation',f'{name}.foot{i}',f,0,dep(lo)/2,lo-4.,lo+.1,L,dep(lo),on='rock',col=CONC,g=name)]; dd=P[-1]['dist']
        for q in range(m):
            y=lv[q]+(.1 if not q else 0); y1=lv[q+1]; ys=y1-min(5.6,(y1-lv[q])*.62); D=dep(y); St='mega' if m-q>3 else 'steel' if m>3 and m-q<3 else 'rc'; hc=rn.choice(HOME); shop=q==0
            if ys-y>3.4: h=bx('shell',f'{name}.{q}.{i}.a',f,0,D/2,y,ys-.6,L,D,on=last,mat=1,col=hc,em=rn.uniform(.35,.6),g=name,dist=dd,strong=St,seed=rn.randrange(9999)); fl=bx('slab',f'{name}.{q}.{i}.street',f,0,D/2,ys-.6,ys,L,D,on=[h],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); g_=f; grow(g_,L,y+(3.9 if shop else .5),ys-.6,0,f.yw,dd,rn,1.); mess(g_,L,y+(3.9 if shop else .3),ys-.5,0,dd,rn); shop and shopfront(f,h,L-.2,y-.1,ys-y,dd,rn,3.2 if back_ok(f,L,y,3.2) else 1.)
            else: ys=y; fl=last[0]
            Du=dep(ys); h2=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+Du)/2,ys,y1-.5,L,Du-r,on=[fl],mat=1,col=hc,em=.6,g=name,dist=dd,strong=St); pr=bx('shell',f'{name}.{q}.{i}.pier',f,0,.9,ys,y1-.5,3.2,1.8,on=[fl],mat=0,col=OLD if i%3 else CONC,g=name,dist=dd,strong='mega'); last=[bx('slab',f'{name}.{q}.{i}.over',f,0,Du/2,y1-.5,y1,L,Du,on=[h2,pr],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel')]
            shopfront(f.by(0,r),h2,L-.1,ys,y1-.5-ys,dd,rn,2.8,lift=0)
            rail(f,-L/2,L/2,.1,ys,dd); lamp(*[f(2.4,1.8)[0],ys+3.6,f(2.4,1.8)[1]],rn.choice(((1.,.66,.32),(1.,.45,.2),(.3,.9,.8),(1.,.3,.5))),4.5,dd); rn.random()<.4 and lantern(*[f(-2.6,-.4)[0],ys+3.2,f(-2.6,-.4)[1]],.34,d=dd)
        roof(f,L-.5,lv[m],1.,min(9.,dep(lv[m-1])-1),f.yw,dd,rn,4); MINE.append((*f(0,5.),L/2,lo,lv[m]))
def bare(k,j,s0,s1,rn):
    """rock left bare: wall trees, pipes, a shrine"""
    lo,hi=TOPS[k][j-1],TOPS[k][j]
    for _ in range(int((s1-s0)/5)): s=rn.uniform(s0,s1); y=rn.uniform(lo+8,hi-6); f=on_wall(k,s,inv(k,s,y)); wall_tree(f,y,rn)
    for _ in range(2): s=rn.uniform(s0,s1); f=on_wall(k,s,inv(k,s,lo+10)-1.2); pipe((*f(0,0)[:1],lo,f(0,0)[1]),(*on_wall(k,s,inv(k,s,hi)-.6)(0,0)[:1],hi,on_wall(k,s,inv(k,s,hi)-.6)(0,0)[1]),rn.uniform(.2,.4),rn.choice(((.30,.12,.07),(.3,.3,.29))),3)
def wall_tree(f,y,rn,s=1.):
    """a banyan in the cliff: crown out over the street, roots down the stone"""
    x,z=f(0,-1.8*s); pipe((*f(0,.4)[:1],y-1,f(0,.4)[1]),(x,y+1.2,z),.3*s,(.16,.13,.10)); [ball(x+rn.uniform(-1.6,1.6)*s,y+1.8+rn.uniform(-.6,1.2)*s,z+rn.uniform(-1.6,1.6)*s,(rn.uniform(1.3,2.4)*s,rn.uniform(.9,1.6)*s,rn.uniform(1.3,2.4)*s),(.045,.095,.032),0,6) for _ in range(4)]
    for _ in range(5): u=rn.uniform(-1.6,1.6)*s; a,c=f(u*.3,-.1),f(u,-.12); pipe((a[0],y-.4,a[1]),(c[0],y-rn.uniform(4,10)*s,c[1]),.07*s,(.20,.17,.13))
# The hanging arcades are gone, all of them: their walls hung on the rock and tore off it wherever they were tried (23 places; the last were u.W3d4 and u.E4f4). Terraces and houses that stand on the shelf take their place
FELL_ONCE=set('u.W5i0 u.W5i1 u.W3a0 u.W4h1 u.W3b2 u.W3b0 u.W5j1 u.W3d0 u.W5k0 u.W3d1 u.W5j3 u.E3c2 u.E3c0 u.E3a0 u.E4g4 u.E3b0 u.E3c1 u.E3c4 u.E4f1 u.E4f2 u.E4g3 u.W5j0 u.E3a2'.split())
def wallrun(k,j,z0,z1,seed,weights=(.40,.18,.32,.10),frac=(1.,1.,.8,.62),skip=()):
    rn=random.Random(seed); s0,s1=sorted((at_z(k,z0),at_z(k,z1))); s=s0; q=0; lo,hi=TOPS[k][j-1],TOPS[k][j]
    while s<s1-9:
        L=min(rn.uniform(24,54),s1-s); r=rn.random(); a,c=s,s+L; nm=f'u.{k}{j}{seed}{q}'; m=(a+c)/2; narrow=back(k,m,j-1)-edge(k,m,j-1)<17
        if any(a<y_ and c>x_ for x_,y_ in skip): pass
        elif narrow: lean(nm,k,j,a,c,rn,58.,off=3.3) if r<.88 else bare(k,j,a,c,rn)
        elif r<weights[0]+weights[1]:
            f_=rn.choice(frac); lv=[lo]; [lv.append(lv[-1]+g) for g in gaps(rn,hi-lo)]; n=len(lv)-1; keepn=max(2,round(n*f_)); lv=lv[:keepn+1]
            by,kd=rn.choice((5.9,6.5,7.1)),rn.choice(('old','old','new'))
            if True: (terrace if sum(map(ord,nm))%3 else lean)(nm,k,j,a,c,*((lv,random.Random(nm)) if sum(map(ord,nm))%3 else (random.Random(nm),64.))); q+=1; s+=L+rn.uniform(.4,3.); continue
        elif r<weights[0]+weights[1]+weights[2]: lean(nm,k,j,a,c,rn,64.)
        else: bare(k,j,a,c,rn)
        s+=L+rn.uniform(.4,3.); q+=1
KIT=lambda k,s:(lambda p:k=='W' and p[0]<-130 and abs(p[1])<27)(B[k].at(s,front(k,s,1)+3))               # the Kitchen Line builds here itself, up to 60
if part('west'):
    a=[s for s in np.arange(at_z('W',-100),at_z('W',90),1.) if KIT('W',s)]; kl=(min(a),max(a)) if a else (0,0); carp_=(CARP[0]-1.,CARP[1]+1.); door_=(DOOR['s']-14,DOOR['s']+14)
    wallrun('W',3,-244,-200,'a'); wallrun('W',3,-176,-74,'b'); 
    s=CARP[1]+1.; wallrun('W',3,B['W'].at(CARP[1]+1.,0)[1],B['W'].at(kl[0]-1,0)[1],'c') if kl[0]>CARP[1]+12 else None
    q=kl[1]+1.; wallrun('W',3,B['W'].at(q,0)[1],246,'d')
    wallrun('W',4,-246,-222,'e',skip=[door_]); wallrun('W',4,-176,-126,'f'); wallrun('W',4,-38,60,'g',frac=(1.,.85,.7)); wallrun('W',4,60,246,'h')
    wallrun('W',5,-246,-160,'i',(.3,.1,.45,.15),(1.,.7,.5)); wallrun('W',5,-120,40,'j',(.35,.15,.35,.15),(1.,.7,.5)); wallrun('W',5,40,246,'k')
if part('east'):
    wallrun('E',3,-246,-116,'a'); wallrun('E',3,-46,70,'b'); wallrun('E',3,70,246,'c')
    wallrun('E',4,-246,-216,'d'); wallrun('E',4,-206,-116,'e'); wallrun('E',4,-94,60,'f',frac=(1.,.85,.7),skip=[(1101.,1122.)]); wallrun('E',4,60,246,'g')
    wallrun('E',5,-90,40,'h',(.35,.15,.35,.15),(1.,.7,.5)); wallrun('E',5,40,246,'i')
def shelfrow(k,j,z0,z1,seed,off,rows,h,street=1.,dens=.86,d=(8,12),w=(7.5,14),gapb=13.,kind='old'):
    """free-standing houses on a shelf, in rows, clear of the homes that lean on the next cliff"""
    rn=random.Random(seed); s0,s1=sorted((at_z(k,z0),at_z(k,z1))); y=TOPS[k][j]; q=0
    for r in range(rows):
        s=s0
        while s<s1:
            ww=rn.uniform(*w); dd_=rn.uniform(*d); m=s+ww/2; v=edge(k,m,j)+off+r*(d[1]+3.6); f=on_wall(k,m,v); nf=h(rn); lim=back(k,m,j)-gapb
            while nf>1 and (hit(f,-ww/2,ww/2,.1,dd_,y+.4,y+nf*3+1.5) or taken(*f(0,dd_/2),max(ww,dd_)/2,y+.4,y+nf*3)): nf-=2
            if v+dd_<lim and nf>1 and rn.random()<dens: id=f'u.{k}s{j}{seed}{q}'; house(id,f,ww-.2,dd_,y,nf,rn=random.Random(id),kind=kind,top='pitch' if nf<6 and rn.random()<.45 else 'roof',back=True,lit=rn.uniform(.35,.6)); MINE.append((*f(0,dd_/2),max(ww,dd_)/2,y,y+nf*3)); q+=1
            s+=ww+(rn.uniform(.2,1.) if rn.random()<.6 else rn.uniform(2.,4.5))
if part('west'):
    shelfrow('W',3,-44,80,'m',9.2,2,lambda r:r.choice((3,4,5,6,8,10,13))); shelfrow('W',4,-246,-164,'n',9.,1,lambda r:r.choice((2,3,3,4,5)),gapb=12.); shelfrow('W',4,-116,60,'o',9.,2,lambda r:r.choice((3,4,5,6,8,11,14)))
    shelfrow('W',5,-160,-122,'p',7.,1,lambda r:r.choice((2,3)),gapb=30); shelfrow('W',5,-74,40,'q',7.,1,lambda r:r.choice((2,3,4,6)),gapb=20)
if part('east'):
    shelfrow('E',3,-88,60,'m',11.,1,lambda r:r.choice((4,5,6,8,10,13)),d=(8,11)); shelfrow('E',4,-30,60,'n',9.,1,lambda r:r.choice((3,4,5,7,9)))
