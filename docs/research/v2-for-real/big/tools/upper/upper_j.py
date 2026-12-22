import os
# ================================================================================================ 13. denser: what a hundred years of people add to roofs, faces, cliffs and the space between
def bare_tops(minside=4.6):
    """every roof of mine that nothing stands on and no tiled roof covers: (frame, along, across, height, piece)"""
    Q=[q for q in P if q['kind'] not in('x-haunch',)]; C=np.array([q['c'] for q in Q]); H=np.array([q['size'] for q in Q])/2; a=np.radians([q['yaw'] for q in Q]); ca,sa=np.cos(a),np.sin(a)
    D=[d for d in DR if d[0]==0]; DC=np.array([d[1] for d in D]); DH=np.array([d[2] for d in D])/2; b=np.radians([d[3] for d in D]); cb,sb=np.cos(b),np.sin(b); out=[]
    for q in P:
        if q.get('own')!='upper' or q['kind'] not in('shell','slab') or min(q['size'][0],q['size'][2])<minside or q.get('ends3') or q['id'].startswith(('u.new','u.beach','u.v','u.fan row','u.kite row','u.tower road','u.gold','u.engine row','u.studio.floor','u.richA.fl','u.laststair.f','u.lastlawn','u.gardenA','u.white','u.rink','u.fung','u.summer','u.climb','u.cablestep','u.staff','u.gallery')): continue
        y=q['c'][1]+q['size'][1]/2; f=F(q['c'][0],q['c'][2],q['yaw']); L,W=q['size'][0],q['size'][2]; p=np.array([f(u*L*.36,v*W*.36) for u in (-1,0,1) for v in (-1,0,1)]); n=0
        for c,h,co,si,lo,hi in ((C,H,ca,sa,-.2,2.),(DC,DH,cb,sb,.25,5.)):
            m=np.nonzero((c[:,1]-h[:,1]<y+hi)&(c[:,1]+h[:,1]>y+.5)&(c[:,1]-h[:,1]>y+lo-1.)&(np.hypot(c[:,0]-f.x,c[:,2]-f.z)<np.hypot(h[:,0],h[:,2])+math.hypot(L,W)/2))[0]
            dx=p[:,0][:,None]-c[m,0]; dz=p[:,1][:,None]-c[m,2]; n=max(n,((abs(dx*co[m]-dz*si[m])<h[m,0])&(abs(dx*si[m]+dz*co[m])<h[m,2])).any(1).sum())
        if n<=3 and abs(f.x)<246 and abs(f.z)<246: out.append((f,L,W,y,q))
    return out
def cyl(x,y0,y1,z,r,col,dd,mat=0): DR.append((2,(x,y0,z),(x,y1,z),r,mat,col,0,(),dd,None))
def roofscape(f,L,W,y,dd,rn,rich=False,fill=.72):
    """huts, tanks, washing, pots, stair heads and pipes on one flat roof, with a path left through them"""
    nu,nv=max(1,int((L-.6)/3.3)),max(1,int((W-.6)/3.3)); gu,gv=(L-.6)/nu,(W-.6)/nv; path=rn.randrange(nv); 
    db(f,0,0,y,y+.06,L-.2,W-.2,2,rn.choice(((.20,.21,.20),(.24,.17,.14),(.16,.20,.18),(.22,.22,.21))),dist=dd)
    for e in (-1,1): db(f,0,e*(W/2-.12),y,y+1.,L,.22,0,(.42,.40,.36),dist=dd); db(f,e*(L/2-.12),0,y,y+1.,.22,W,0,(.42,.40,.36),dist=dd)
    for i in range(nu):
        for j in range(nv):
            u,v=-L/2+.3+(i+.5)*gu,-W/2+.3+(j+.5)*gv
            if j==path and nv>1 or rn.random()>fill or hit(f,u-gu*.4,u+gu*.4,v-gv*.4,v+gv*.4,y+.3,y+3.4,keeps=False): continue
            x,z=f(u,v); r=rn.random()
            if rich:
                if r<.24: cyl(x,y,y+2.3,z,1.15,(.50,.52,.52),dd); db(f,u,v,y+2.3,y+2.45,2.6,2.6,3,(.3,.31,.32),dist=dd)
                elif r<.44: db(f,u,v,y,y+rn.uniform(1.6,2.6),gu*.86,gv*.8,3,(.42,.44,.45),dist=dd)
                elif r<.72: db(f,u,v,y,y+.5,gu*.9,gv*.9,0,(.55,.52,.47),dist=dd); ball(x,y+1.1,z,(gu*.42,.9,gv*.42),(.05,.12,.04),0,6,dd)
                elif r<.86: db(f,u,v,y+2.5,y+2.62,gu*.95,gv*.95,3,(.35,.26,.16),t=3,p=(.4,1),dist=dd); [db(f,u+a*gu*.4,v+b*gv*.4,y,y+2.5,.14,.14,0,(.35,.26,.16),dist=dd) for a in (-1,1) for b in (-1,1)]; lamp(x,y+2.2,z,i=1.6,d=dd)
                continue
            if r<.36:                                     # a hut, now and then with another on top of it
                top=y
                for lev in range(1+(rn.random()<.22)): h=rn.uniform(2.4,2.9); w,d=gu*rn.uniform(.76,.98)*(1-.14*lev),gv*rn.uniform(.76,.98)*(1-.14*lev); db(f,u,v,top,top+h,w,d,1,rn.choice(SHED+HOME[:5]),em=.55,dist=dd,seed=rn.randrange(9999)); db(f,u,v,top+h,top+h+.13,w+.5,d+.5,3,rn.choice((TIN,(.24,.12,.08),(.30,.17,.12),(.13,.22,.26))),yaw=rn.uniform(-3,3),dist=dd); top+=h+.13
            elif r<.47: k=rn.uniform(.7,1.); [db(f,u+a*.6,v+b*.6,y,y+1.2,.1,.1,0,(.2,.2,.2),dist=dd) for a in (-1,1) for b in (-1,1)]; cyl(x,y+1.2,y+1.2+k*2,z,k,rn.choice(((.55,.56,.56),(.16,.28,.40),(.42,.44,.43))),dd)
            elif r<.55: [db(f,u-.9+q*.62,v,y+.15,y+.9,.5,.8,0,(.52,.52,.49),dist=dd) for q in range(rn.randint(2,4))]
            elif r<.71: wash(f,u,y+rn.uniform(.3,.9),v,f.yw+rn.choice((0,0,90)),dd,rn)
            elif r<.81: [db(f,u+a*.75,v,y,y+.45,.7,gv*.7,0,(.30,.17,.12),dist=dd) for a in (-1,1)]; [ball(x+rn.uniform(-.8,.8),y+.9,z+rn.uniform(-.8,.8),rn.uniform(.3,.6),(.05,.12,.04),0,6,dd) for _ in range(4)]
            elif r<.89: db(f,u,v,y,y+2.7,2.1,2.9,0,rn.choice(HOME),dist=dd); db(f,u,v-1.5,y+.05,y+2.1,.9,.1,3,rn.choice(((.10,.24,.28),(.34,.09,.05))),dist=dd); lamp(*[f(u,v-2.)[0],y+2.4,f(u,v-2.)[1]],i=1.7,d=dd)
            elif r<.95: pipe((x,y,z),(x,y+rn.uniform(3,6),z),.05,(.4,.4,.4)); [db(f,u,v,y+2.4+q*.5,y+2.45+q*.5,1.4-.3*q,.05,0,(.45,.45,.45),dist=dd) for q in range(3)]
            else: tree(x,y+.1,z,rn,.45)
    for _ in range(max(1,int(L/7))): a,c=f(rn.uniform(-L/2,L/2),-W/2+.4),f(rn.uniform(-L/2,L/2),W/2-.4); pipe((a[0],y+.2,a[1]),(c[0],y+.2,c[1]),.07,(.36,.34,.32),3)
def roof_bridges(T,rn,most=130):
    """light steel walks from roof to roof, or from a roof into a neighbour's side wall. One end is held, the other slides"""
    X=np.array([(f.x,f.z,y) for f,_,_,y,_ in T]); n=0; used=collections.Counter(); boxes=[(q,F(q['c'][0],q['c'][2],q['yaw']),q['size'][0]/2,q['size'][2]/2,q['c'][1]-q['size'][1]/2,q['c'][1]+q['size'][1]/2) for q in P if q['own']=='upper' and q['kind']=='shell' and min(q['size'][0],q['size'][2])>4 and not q['id'].startswith(('u.new','u.beach','u.v','u.white','u.rich','u.studio','u.carp','u.laststair','u.garden','u.lastlawn'))]; C=np.array([(b[1].x,b[1].z) for b in boxes])
    def rim(f,L,W,tx,tz):                                # where the straight line towards tx,tz leaves this roof
        dx,dz=tx-f.x,tz-f.z; l=math.hypot(dx,dz); u,v=(dx*f.tx+dz*f.tz)/l,(-dx*f.tz+dz*f.tx)/l; t=min(L/2/max(abs(u),1e-6),W/2/max(abs(v),1e-6)); return t,l,(dx/l,dz/l)
    order=list(range(len(T))); rn.shuffle(order)
    for i in order:
        if n>=most: break
        f,L,W,y,q=T[i]
        if q['id'].startswith(('u.rich','u.new','u.studio','u.mover')) or used[q['id']]>1: continue
        for k in np.argsort(np.hypot(C[:,0]-f.x,C[:,1]-f.z))[:14]:
            b,g,hw,hd,b0,b1=boxes[k]
            if b['g']==q['g'] or used[b['id']]>1 or not b0+2.6<y<=b1+.05: continue
            t0,l,(dx,dz)=rim(f,L,W,g.x,g.z); t1,_,_=rim(g,2*hw,2*hd,f.x,f.z); gap=l-t0-t1
            if not 2.<gap<13.: continue
            a=(f.x+dx*(t0-.9),f.z+dz*(t0-.9)); flat=abs(y-b1)<.05; c=(g.x-dx*(t1-(.9 if flat else 1.2)),g.z-dz*(t1-(.9 if flat else 1.2))); yw=math.degrees(math.atan2(-(c[1]-a[1]),c[0]-a[0])); m=F((a[0]+c[0])/2,(a[1]+c[1])/2,yw); w=rn.choice((1.5,1.8,2.2)); dep=max(.8,gap/9)
            if hit(m,-gap/2+.5,gap/2-.5,-w/2,w/2,y-1.4,y+2.8): continue
            id=f'u.roofwalk{n}'; Lb=math.dist(a,c); x,z=m(0,0); add('truss',id,(x,y+.02+dep-dep/2,z),(Lb,dep,w),yw,on=[q['id'],b['id']],fix=[q['id'] if flat else b['id']],mat=22,g=id,walk=True,rho=1.1+1.3/dep); P[-1]['truss']=True; dd=P[-1]['dist']; yd=y+.02+dep
            db(m,0,0,yd-.14,yd+.02,Lb,w,rn.choice((2,3,11)),rn.choice((PAVE,(.24,.15,.09),(.20,.22,.23))),dist=dd)
            for e in (-1,1): rail(m,-Lb/2,Lb/2,e*w/2,yd,dd,rn.choice(((.40,.08,.05),(.10,.10,.10),(.12,.25,.28)))); pipe((*m(-Lb/2,e*w/2)[:1],yd-dep,m(-Lb/2,e*w/2)[1]),(*m(Lb/2,e*w/2)[:1],yd-dep,m(Lb/2,e*w/2)[1]),.09,(.25,.12,.09)); [pipe((*m(-Lb/2+Lb*q/4,e*w/2)[:1],yd-(dep if q%2 else .1),m(-Lb/2+Lb*q/4,e*w/2)[1]),(*m(-Lb/2+Lb*(q+1)/4,e*w/2)[:1],yd-(.1 if q%2 else dep),m(-Lb/2+Lb*(q+1)/4,e*w/2)[1]),.06,(.25,.12,.09)) for q in range(4)]
            if rn.random()<.4: db(m,0,0,yd+2.5,yd+2.6,Lb*.9,w+.7,3,rn.choice((TIN,(.42,.10,.07),(.13,.22,.26))),dist=dd); [db(m,s*Lb*.42,e*w/2,yd,yd+2.5,.08,.08,0,(.2,.2,.2),dist=dd) for s in (-1,1) for e in (-1,1)]
            elif rn.random()<.5: wash(m,0,yd+.3,w/2+.3,yw,dd,rn)
            lantern(*[m(0,w/2)[0],yd+2.2,m(0,w/2)[1]],.24,i=1.5,d=dd); n+=1; used[q['id']]+=1; used[b['id']]+=1; break
    print('walks from roof to roof',n)
# ---- cliffs. A house on the bare rock: half on a ledge cut in it, props under its front, everything bolted. The village's own house, made plainer
def slopeframe(k,s,w,lo,hi,rn):
    """how a steep city holds its rock: a lattice of concrete beams bolted to the face, with weeps and weeds in the squares"""
    dd=None
    for y in np.arange(lo+3.,hi-1.,3.4): f=on_wall(k,s,inv(k,s,y)); db(f,0,-.12,y-.22,y+.22,w,.5,0,(.44,.43,.40)); [db(f,u,-.35,y-.3,y+.3,.55,.5,0,(.50,.49,.46)) for u in np.arange(-w/2+.4,w/2,3.4)]
    for u in np.arange(-w/2+.4,w/2,3.4):
        for y in np.arange(lo+1.3,hi-1.,3.4): f=on_wall(k,s+u,inv(k,s+u,y)); db(f,0,-.1,y-1.7,y+1.75,.42,.46,0,(.44,.43,.40)); r=rn.random(); r<.16 and wall_tree(f,y,rn,.45); r>.9 and pipe((*f(1.,-.1)[:1],y,f(1.,-.1)[1]),(*f(1.,-.2)[:1],y-rn.uniform(2,8),f(1.,-.2)[1]),.07,(.34,.15,.09),3)
PITCH={('W',3):6.25,('W',4):6.25,('W',5):50/9,('E',3):20/3,('E',4):65/12,('E',5):6.25}      # from one row of homes to the next: every third lies level with a street of the wall stairs
ROWPATH=1.9; ROWEND=[]                                   # width of the path before the doors; and the ends of every row, for the links to streets nearby
def rowcell(id,k,m,y,L,F_,out,nf,dy,rn,house=True,clear=(),shift=0.):
    """one length of a row on the cliff: a floor let into the rock and bolted, its front 1.5 m the path that everybody walks on, and on it a house whose door opens on the path; or only the path"""
    f=on_wall(k,m,F_+out).by(shift,0.); h=nf*2.8+.2; dep=out+(2.6 if house else 1.4); dd=None
    if house: bx('foundation',id+'.cut',f,0,1.5,y-1.4,y-.35,L,2.4,on='rock',mat=5,col=STONE,g=id,cliff=(k,m)); dd=P[-1]['dist']
    bx('slab',id+'.floor',f,0,dep/2-out,y-.35 if house else y-.3,y,L,dep,on=[id+'.cut'] if house else 'rock',mat=2 if house else 11,col=PAVE if house else (.20,.13,.08),g=id,dist=dd,walk=True,cliff=(k,m),strong='steel',clear=list(clear)); dd=P[-1]['dist']
    if house:
        for e in (-1,1):
            yb=y-.5-dy; u=e*(L/2-.7); vr=max(rock_at(f,u+i,yb+.5) for i in (-.4,0,.4)); a_=f(u,vr-.22); c_=f(u,-out+1.); bx('foundation',f'{id}.pad{e}',f,u,vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=dd,cliff=(k,m+u)); add('raker',f'{id}.prop{e}',tuple((p+q_)/2 for p,q_ in zip((a_[0],yb,a_[1]),(c_[0],y-.45,c_[1]))),(math.dist((a_[0],yb,a_[1]),(c_[0],y-.45,c_[1])),.4,.4),0,on=[f'{id}.pad{e}'],mat=0,col=rn.choice(((.16,.10,.07),(.30,.12,.08),(.25,.25,.25))),g=id,dist=dd,ends3=((a_[0],yb,a_[1]),(c_[0],y-.45,c_[1])),pin=[f'{id}.pad{e}',id+'.floor'])
        v0=-out+ROWPATH; v1=2.3; bx('shell',id,f,0,(v0+v1)/2,y,y+h,L-.35,v1-v0,on=[id+'.floor'],mat=1,col=rn.choice(SHED+HOME),em=.65,g=id,dist=dd,strong='timber',seed=rn.randrange(9999)); g=f.by(0,v0)
        db(g,0,(v1-v0-1.)/2,y+h,y+h+.14,L-.05,v1-v0+1.2,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26),(.30,.17,.12))),dist=dd)
        u=rn.choice((-1,1))*L*.22; db(g,u,-.03,y+.02,y+2.15,1.,.08,3,rn.choice(((.34,.07,.05),(.10,.22,.24),(.20,.12,.07),(.12,.24,.12))),dist=dd); db(g,-u,-.03,y+.9,y+2.1,1.7,.08,11,(.9,.62,.3),em=1.1,dist=dd); lantern(*[g(u+.8,-.25)[0],y+2.55,g(u+.8,-.25)[1]],.2,i=1.5,d=dd)      # door, window, a lamp over head height
        if nf>1: db(g,0,-.03,y+3.6,y+4.9,L*.6,.08,11,(.85,.6,.3),em=.9,dist=dd)
        for e in (-1,1): rn.random()<.5 and ball(*[g(e*(L/2-.45),-.15)[0],y+.45,g(e*(L/2-.45),-.15)[1]],(.2,.35,.2),(.06,.15,.05),0,6,dd)
        rn.random()<.35 and wash(g,0,y+.2,-ROWPATH-.5,g.yw,dd,rn); rn.random()<.25 and db(f,rn.uniform(-1,1),-out-.5,y+2.7,y+3.5,1.6,.12,4,rn.choice(((1.,.35,.12),(.2,.8,.75),(1.,.7,.2))),em=1.2,dist=dd,seed=rn.randrange(999))
    rail(f,-L/2,L/2,-out+.05,y,dd,(.36,.09,.06)); return True
OWN_=['',0.]
def cellplace(k,m,y,L,nf,dy,house=True,but=None):
    """how deep the rock lies behind this length of a row (as on_wall counts), or None and why: nothing may stand there, and the rock has to be there"""
    d=inv(k,m,y); f=on_wall(k,m,d); r_=max(rock_at(f,u,y-.3) for u in (-L/2,0,L/2))
    if r_>4.: return None,'the cliff bends away'
    if r_>.5: d+=r_-.4; f=on_wall(k,m,d)
    h=nf*2.8+.2 if house else 1.9; low=dy+1.5 if house else 2.5
    if shut_in(f,y,L): return None,'rock in front'
    if hit(f,-L/2-.1,L/2+.1,-4.,-.6,y-low,y+h+.4,but=but): return None,'taken'
    if stairhit(f,L+(8.4 if house else 4.2),7.,y-low,y+h+.4,deep=.1): return None,'stair'      # the stair's heels and small rooms come later
    if any(k_==k and abs(m-m_)<L/2+r2+.1 and a_-.5<y+2.2 and y-2.5<b_+.5 and not (but and but[:-1]==OWN_[0] and m_==OWN_[1]) for k_,m_,r2,a_,b_ in SPANS): return None,'another stair'
    no=solid([(f(u,v)[0],y+h_,f(u,v)[1]) for u in (-L/2+.4,-L/4,0,L/4,L/2-.4) for v in (-2.9,-2.2) for h_ in (.6,1.6)])
    if no: return None,'painted'
    if near_duct(f(0,-1.8)[0],y+1.5,f(0,-1.8)[1],3.6): return None,'duct'
    R=[rock_at(f,u,y+.05) for u in (-L/2,0,L/2)]
    if max(R)>1.2 or min(R)<-4.5 or house and any(rock_at(f,u+i,y-dy)>2.6 for u in (-L/2+.7,L/2-.7) for i in (-.4,0,.4)): return None,'rock too far back'
    return d,''
def rowrun(id,k,j,cols,lo,hi,rn,n):
    """one stretch of open cliff: rows of homes, one path before each, and one folding stair from the shelf below that lands on every row. Its landings lie by turns at its one end and its other: so the rows on the other side of it lie half a storey lower, level with the landings between"""
    p=PITCH[k,j]; ys=[lo+p*(i+1) for i in range(int((hi-6.-lo)/p))]; yl=[lo]+[y for a,b in zip([lo]+ys,ys) for y in ((a+b)/2,b)]
    if not ys: return
    a,c=cols[0][0]-cols[0][1]/2,cols[-1][0]+cols[-1][1]/2; _A.clear(); OWN_[:]=['',0.]; dy0=min(1.6,p-4.2); X=np.arange(a+1.8,c-1.7,3.6); mids=[y-p/2 for y in ys]; free,low_=(np.array([[(L_ is ys or r>0) and cellplace(k,m,y,3.5,1,dy0,False)[0] is not None for r,y in enumerate(L_)] for m in X]).reshape(len(X),len(ys)) for L_ in (ys,mids)); had,had2=np.zeros_like(free),np.zeros_like(free)
    ST_=[]
    def opens(m,flip,half,n_,L0):                             # the lengths of row a stair here would open: on the side of its row landings, and half a storey lower on the other side
        for side,ok,done,li in ((flip,free,had,1),(-flip,low_,had2,0)):
            i0=np.searchsorted(X,m+half) if side>0 else np.searchsorted(X,m-half)-1
            for r in range(len(ys)):
                i=i0
                while (-1 if L0 else 0)<=2*r+li-L0<n_ and 0<=i<len(X) and ok[i,r] and not any(abs(X[i]-t[0])<t[3]+1.8 for t in ST_ if t[0]!=m): yield done,i,r; i+=int(side)
    memo={}; STOPS.clear(); up=max(1,math.ceil((hi+.05-ys[-1])/3.2)); down=yl+[ys[-1]+(hi+.05-ys[-1])*(i+1)/up for i in range(up)]
    while len(X)>3 and len(ST_)<5 and id!='u.clE424':  # (E4 24: the cliff bends there, and its own houses stood in the only stair that fits)
        # stairs: the one that opens the longest rows first, landing towards the left or the right, until another would open less than 25 m
        best=(6,)
        for m in np.arange(a+3.8,c-3.7,3.):
            if any(abs(m-t[0])<8.6 for t in ST_): continue
            for flip in (1.,-1.):
                if (m,flip) not in memo:             # up from the shelf below; and if something stands in the way there, down from the shelf above, as deep as the rock is free
                    q=stairplan(k,m,yl,wide=6.6,flip=flip); O=[(q['n'],q['run']/2+.75,0)]; b_=0
                    while q['n']<.6*(len(yl)-1) and b_<len(ys)-1 and round((m-a-3.8)/3.)%2==0 and len(memo)<900:      # every 6 m will do
                        q=stairplan(k,m,[ys[b_]]+down[2*b_+3:],wide=6.6,flip=flip); full=len(down)-2*b_-3
                        if q['n']>=full: O.append((q['n'],q['run']/2+.75,2*b_+2)); break
                        b_+=q['n']//2+1
                    memo[m,flip]=O
                for q,half,L0 in memo[m,flip]:
                    gain=sum(not (had[i,r] or had2[i,r]) for done,i,r in opens(m,flip,half,q,L0))
                    if gain>best[0]: best=(gain,m,flip,half,L0)
        if len(best)<2:
            if not ST_ or os.environ.get('WHY'): print('   cliff run',id,'stairs',len(ST_),'from',lo,'m, no more:',int(free.sum()),'of',free.size,'places free;',[(m_,*v) for (k_,m_),v in sorted(STOPS.items(),key=lambda t:-t[1][0])[:7]])
            break
        _,m,flip,half,L0=best; yq=[ys[L0//2-1]]+down[L0+1:] if L0 else yl; nm=f'{id}{"" if not ST_ else "xyzw"[len(ST_)-1]}s'; pl=stairplan(k,m,yq,wide=6.6,flip=flip); nn=cliffstair(nm,k,m,yq[0],yq[-1],rn,ys=yq[1:],wide=6.6,flip=flip,high=L0>0); _A.clear(); memo={k_:v for k_,v in memo.items() if abs(k_[0]-m)>16.}      # a plan far from the new stair stays good
        if not nn: free[abs(X-m)<3.]=low_[abs(X-m)<3.]=False; ST_.append((m,flip,pl,.1,'none',L0)); continue
        n['stairs']+=1; n['stairs from above']+=L0>0; n['landings']+=nn; ST_.append((m,flip,pl,half,nm,L0))
        for done,i,r in list(opens(m,flip,half,len(pl['e']),L0)): done[i,r]=True
    ST_=sorted(t for t in ST_ if t[4]!='none'); cuts=[(a,None)]+[(None,t) for t in ST_]+[(c,None)]
    for side,((a0,t0),(a1,t1)) in enumerate(zip(cuts,cuts[1:])):
        s=a0 if t0 is None else t0[0]+t0[3]; e_=a1 if t1 is None else t1[0]-t1[3]; W_=e_-s
        if W_<2.6: continue
        z=max(1,round(W_/5.7)); T=[(s+W_*(i+.5)/z,W_/z,next((q[2] for q in cols if abs(q[0]-s-W_*(i+.5)/z)<=q[1]/2),'house')) for i in range(z)]
        up_=lambda t,far:bool(t) and t[1]==far; LV=[(y,2*r+1) for r,y in enumerate(ys)]
        lands=lambda t,far,li:bool(t) and (t[1]==far)==(li%2==1) and (-1 if t[5] else 0)<=li-t[5]<len(t[2]['e']); own_=lambda t,li:f'{t[4]}.{li-t[5]}' if li>=t[5] else f'{t[4]}.foot'
        if (t0 or t1) and not up_(t0,1.) and not up_(t1,-1.): LO=[(mids[r],2*r) for r in range(1,len(ys)) if lands(t0,1.,2*r) or lands(t1,-1.,2*r)]; LV=sorted(LO+[q for q in LV if all(abs(q[0]-y_)>p-.01 for y_,_ in LO)])      # no row landing on either side of this stretch, only the ones between: where the stair stands the rows lie level with those
        for r,(y,li) in enumerate(LV):
            nf=1; dy=min(1.6,p-(nf*2.8+.2)-1.2); D=[]; NF={}
            for m,w,kd in T:
                own=t0[4]+'.' if t0 and not D else t1[4]+'.' if t1 and len(D)==len(T)-1 else None; own and OWN_.__setitem__(slice(None),[own[:-1],(t0 if t0 and not D else t1)[0]])      # the stair is straight and the wall is not: the first floor may run a hand's breadth into its own landings
                hs=kd=='house' and max(abs(v) for v in B[k].at(m,inv(k,m,y)))<243.5; d=None; why=''
                for nf_ in ((2,1) if r==len(LV)-1 else (1,)):      # nobody lives over the top row: two storeys there wherever they fit
                    if hs and d is None: d,why=cellplace(k,m,y,w-.04,nf_,dy,True,own); NF[len(D)]=nf_
                if d is None: hs and n.update({why:1}); hs=False; d,why2=cellplace(k,m,y,w-.04,1,dy,False,own); os.environ.get('WHY') and own and r in(0,3,5) and print('   WHY row',id,r,'first length:',why,'|',why2,'|',hit(on_wall(k,m,inv(k,m,y)),-w/2,w/2,-3.6,-.6,y-.8,y+2.3))
                D.append([m,w,d,hs])
            AN={i_:(t[2],t[2]['e'][max(0,li-t[5])]-2.9) for i_,t,fl in ((0,t0,1.),(len(D)-1,t1,-1.)) if lands(t,fl,li)}      # the landing of this row: the path runs on from it
            Q=[None if d is None else d-3.7 for _,_,d,_ in D]
            for _ in range(len(Q)):                          # the path steps in and out 0.3 m at most from one house to the next
                for i in range(len(Q)):
                    if Q[i] is None: continue
                    nb=[Q[i_] for i_ in (i-1,i+1) if 0<=i_<len(Q) and Q[i_] is not None]+([AN[i][1]] if i in AN else [])
                    if nb: Q[i]=min(Q[i],min(nb)+.3)
            row=[]
            for i,((m,w,d,hs),F_) in enumerate(zip(D,Q)):
                if d is None or d-F_>5.3: row and ROWEND.append((k,j,y,row)); row=[]; n['gaps']+=1; continue
                g_=on_wall(k,m,F_); half_={1:w/2-.02,-1:w/2-.02}; pts=[]
                if i in AN: pl=AN[i][0]; pts.append([(pl['f'](pl['su']*(1 if li%2 else -1)*(pl['run']/2+.75),v),1.) for v in (F_,d+2.6)])      # as far as the edge of the landing
                for i_ in (i-1,i+1):                     # every floor reaches to the middle between it and its neighbour, as far as there is room at the front and at the back: along a bend the wall is longer or shorter than its foot
                    if 0<=i_<len(D) and Q[i_] is not None:
                        pts.append([((t.x,t.z),w/(w+D[i_][1])) for v in (F_,d+2.6) for t in (on_wall(k,D[i_][0],v),)])
                for q_ in pts: U_=[((x_-g_.x)*g_.tx+(z_-g_.z)*g_.tz,c_) for (x_,z_),c_ in q_]; half_[1 if U_[0][0]>0 else -1]=min(w*.75,min(abs(u_)*c_ for u_,c_ in U_)-.02)
                L=half_[1]+half_[-1]; shift=(half_[1]-half_[-1])/2
                if L<2.4: row and ROWEND.append((k,j,y,row)); row=[]; n['too narrow']+=1; continue
                id_=f'{id}{"abcdefg"[side]}{i}h{r}'; rowcell(id_,k,m,y,L,F_,d-F_,NF.get(i,1) if hs else 1,dy,rn,hs,[t[4]+'.*' for t in (t0 if i==0 else None,t1 if i==len(D)-1 else None) if t],shift); n['homes' if hs else 'only path']+=1
                if row and Q[i-1] is not None:               # on an outside bend a wedge stays open between two floors: a loose steel plate over it
                    rowgap(row[-1]+'.floor',id_+'.floor',y,k,m-w/2,max(F_,Q[i-1]),min(F_,Q[i-1]))
                if i in AN:                                  # and the same between the landing of a stair and the first floor of its row
                    t,sd=(t0,-1) if i==0 and lands(t0,1.,li) else (t1,1); openend(own_(t,li),id_+'.floor'); rowgap(own_(t,li),id_+'.floor',y,k,m+sd*w/2,F_,min(F_,AN[i][1]),'.stepplate')
                for t,far in ((t0 if i==0 else None,1.),(t1 if i==len(D)-1 else None,-1.)):      # this floor ends beside a stair that doesn't land on it: a rail across its end
                    if t and not lands(t,far,li):
                        q_=P[IX[id_+'.floor']]; g=F(q_['c'][0],q_['c'][2],q_['yaw']); s_=on_wall(k,t[0],F_); e=1. if math.dist(g(1.,0),(s_.x,s_.z))<math.dist(g(-1.,0),(s_.x,s_.z)) else -1.; realrail(f'{id_}.floor.rle',g(e*(q_['size'][0]/2-.06),-q_['size'][2]/2+.05),g(e*(q_['size'][0]/2-.06),-q_['size'][2]/2+ROWPATH+.1),y,y,id_+'.floor',q_['dist'])
                row.append(id_)
            row and ROWEND.append((k,j,y,row))
def openend(a,b):
    """the painted rail across the end of a landing goes where a row runs on from it"""
    if a not in IX or b not in IX: return
    o,q=P[IX[a]],P[IX[b]]; f=F(o['c'][0],o['c'][2],o['yaw']); y=o['c'][1]+o['size'][1]/2; loc=lambda x,z:((x-f.x)*f.tx+(z-f.z)*f.tz,-(x-f.x)*f.tz+(z-f.z)*f.tx); e=1. if loc(q['c'][0],q['c'][2])[0]>0 else -1.
    DR[:]=[r for r in DR if r is None or r[0]!=3 or abs(r[1][1]-y-.55)>.05 or math.dist((r[1][0],r[1][2]),(f.x,f.z))>4. or min(r[2][0],r[2][2])>.2 or abs(loc(r[1][0],r[1][2])[0]-e*(o['size'][0]/2-.05))>.12]
def rowgap(a,b,y,k,m,F_,front,end='.walkplate'):
    if a not in IX or b not in IX: return
    o,q=P[IX[a]],P[IX[b]]; f1,f2=(F(t['c'][0],t['c'][2],t['yaw']) for t in (o,q)); sg=1 if (f2.x-f1.x)*f1.tx+(f2.z-f1.z)*f1.tz>0 else -1; s2=1 if (f1.x-f2.x)*f2.tx+(f1.z-f2.z)*f2.tz>0 else -1; at=on_wall(k,m,front)(0,0)
    fr=lambda q,f_,sd:min((f_(sd*q['size'][0]/2,v) for v in (-q['size'][2]/2,q['size'][2]/2)),key=lambda t:math.dist(t,at)); A_,C_=fr(o,f1,sg),fr(q,f2,s2)
    if math.dist(A_,C_)>.06: ROWGAP.append((a,b,A_,C_,y,k,m,F_,end))
ROWGAP=[]
def rowplates(n):
    """the wedges between two floors of a row on an outside bend: a loose steel plate, 1.3 m wide, that lies on both"""
    for a,b,A_,C_,y,k,m,F_,end in ROWGAP:
        L=math.dist(A_,C_); n['widest wedge']=max(n['widest wedge'],round(L,2)); g=on_wall(k,m,F_); x,z=(A_[0]+C_[0])/2-g.tz*.8,(A_[1]+C_[1])/2+g.tx*.8; f=F(x,z,math.degrees(math.atan2(-(C_[1]-A_[1]),C_[0]-A_[0])))
        if L>1.6: n['wedges too wide']+=1; continue
        bx('slab',b[:-6]+end,f,0,0,y,y+.05,L+.8,1.3,on=[a,b],pin=[a],mat=3,col=(.30,.30,.29),g=b[:-6]+end,walk=True,strong='steel'); n['plates']+=1
def cliffs(rn):
    """walk every wall above 0 and put rows of homes on each stretch of rock that is still bare"""
    n=collections.Counter(); D0=DOOR['s']; qn=0
    for k in 'WE':
        for j in (3,4,5):
            lo,hi=TOPS[k][j-1],TOPS[k][j]; s=6.; runs=[[]]
            while s<B[k].len-6:
                w=rn.uniform(6.6,8.8); m=s+w/2; s+=w; x,z=B[k].at(m,inv(k,m,lo+4)-1.); ok=max(abs(x),abs(z))<=243
                if ok and k=='E' and j<5 and -51.5<z<-8.5: n['the stair helper has it']+=1; ok=False      # agreed: the strip round the two big stair stacks is theirs
                ok=ok and not (k=='W' and j==4 and sW(-126)<m<sW(-40)) and not (k=='W' and abs(m-D0)<16 and j==4)
                if ok:
                    open_=[y for y in np.arange(lo+6.,hi-6.,6.) if not hit(on_wall(k,m,inv(k,m,y)),-w/2,w/2,-3.4,-.7,y-2.,y+3.4)]; ok=len(open_)>=2; n['taken']+=not ok
                if not ok: runs[-1] and runs.append([]); continue
                fr_=rn.random()>.94; fr_ and (slopeframe(k,m,w,open_[0]-6,open_[-1]+6,rn),n.update(frames=1)); runs[-1].append((m,w,'frame' if fr_ else 'house'))
            for R_ in runs:
                if R_: qn+=1; n['runs']+=1; rowrun(f'u.cl{k}{j}{qn}',k,j,R_,lo,hi,rn,n)
            _A.clear()
    rowplates(n); print('bare cliff now has',dict(n))
def rim(rn):
    """the walls just past the edge of the cube, 243 to 330 m out: homes on the bare rock there too. Only seen, never walked and never tested: nobody gets there"""
    n=0
    for k in 'WE':
        for j in (3,4,5):
            lo,hi=TOPS[k][j-1],TOPS[k][j]; s=6.
            while s<B[k].len-6:
                w=rn.uniform(6.2,9.6); m=s+w/2; s+=w+rn.choice((.2,.5,.9,3.4)); x,z=B[k].at(m,inv(k,m,lo+20.)); r=max(abs(x),abs(z))
                if not 243.<r<330.: continue
                y=lo+rn.uniform(3.,6.)
                while y<hi-5.:
                    f=on_wall(k,m+rn.uniform(-.5,.5),inv(k,m,y)); nf=rn.choice((1,1,1,2)); h=nf*2.8+.1; out=rn.uniform(1.8,2.9); W_=w-rn.uniform(.3,1.6); dd=22
                    if rn.random()<.88:
                        db(f,0,(2.-out)/2,y-.25,y,W_+.2,out+2.2,2,(.30,.29,.27),dist=dd); db(f,0,(2.-out)/2+.3,y,y+h,W_-.2,out+1.5,1,rn.choice(SHED+HOME),em=.5,dist=dd,seed=rn.randrange(9999)); db(f,0,(1.6-out)/2,y+h,y+h+.15,W_+.7,out+2.6,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26),(.30,.17,.12))),dist=dd)
                        for e in (-1,1): a,c=f(e*(W_/2-.6),.3),f(e*(W_/2-.6),-out+.5); pipe((a[0],y-1.9,a[1]),(c[0],y-.3,c[1]),.16,(.17,.11,.08))
                        q=rn.random()
                        if q<.45: wash(f,0,y+.3,-out-.1,f.yw,dd,rn)
                        elif q<.62: x_,z_=f(rn.uniform(-W_/3,W_/3),-out-.1); ball(x_,y+.6,z_,(.9,.6,.7),(.05,.12,.04),0,6,dd)
                        n+=1
                    else: wall_tree(f,y,rn,.6)
                    y+=h+rn.uniform(1.,2.2)
    print('homes on the rim, only drawn',n)
def shelves(rn):
    """the empty ground on the shelves at 75 to 205: huts, plots, stalls, stacked goods, a tree. All light, all on the ground"""
    n=0; _A.clear()
    for k in 'WE':
        for j in (3,4,5):
            y=TOPS[k][j]
            for s in np.arange(6.,B[k].len-6,5.2):
                v=edge(k,s,j)+2.2; lim=min(back(k,s,j)-2.,edge(k,s,j)+62)
                while v<lim:
                    f=on_wall(k,s,v+2.2); v+=5.2
                    if max(abs(f.x),abs(f.z))>244 or rn.random()<.24 or hit(f,-2.3,2.3,-2.2,2.2,y+.5,y+4.) or taken(f.x,f.z,1.5,y+.5,y+4.) or on_lane(f.x,f.z,1.9,y,y+4.): continue
                    if any(d_<0 for d_ in ()) or abs(float(ground(f.x,f.z))-y)>.8: continue
                    dd=where(f.x,y+1,f.z); r=rn.random(); x,z=f(0,0); n+=1; yaw=rn.uniform(-8,8); g=f.by(0,0,yaw)
                    if dd==25: db(g,0,0,y,y+.25,4.6,4.4,6,LAWN if r<.7 else (.55,.53,.48),dist=dd); r<.3 and tree(x,y,z,rn,.9); .3<r<.5 and ball(x,y+.8,z,(1.6,1.,1.4),(.05,.12,.04),0,6,dd); continue
                    db(g,0,0,y-.05,y+.07,5.1,5.1,2,rn.choice((PAVE,(.23,.22,.20),(.26,.21,.17))),dist=dd)
                    if r<.40: h=rn.choice((2.6,2.8,5.4)); w,d=rn.uniform(3.4,4.6),rn.uniform(3.,4.2); db(g,0,.3,y,y+h,w,d,1,rn.choice(SHED+HOME),em=.55,dist=dd,seed=rn.randrange(9999)); db(g,0,.3,y+h,y+h+.14,w+.7,d+.7,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26))),dist=dd); rn.random()<.6 and db(g,0,-d/2+.1,y+2.3,y+2.4,w,1.6,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06),(.14,.24,.15))),dist=dd); lamp(*[g(0,-d/2-.6)[0],y+2.1,g(0,-d/2-.6)[1]],i=2.,d=dd)
                    elif r<.56: [db(g,-1.5+a*1.5,0,y,y+.4,1.1,4.,6,(.09,.17,.05),dist=dd) for a in range(3)]; [ball(*[g(rn.uniform(-2,2),rn.uniform(-1.8,1.8))[0],y+.6,g(rn.uniform(-2,2),0)[1]],rn.uniform(.25,.5),(.07,.17,.05),0,6,dd) for _ in range(4)]
                    elif r<.70: db(g,0,0,y+.8,y+.95,2.8,1.1,11,WOOD,dist=dd); db(g,0,0,y+2.4,y+2.5,3.6,3.2,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06))),dist=dd); lamp(x,y+2.2,z,i=2.6,d=dd); people(g,-1.8,1.8,-2,2,y,2,rn)
                    elif r<.82: [db(g,rn.uniform(-1.7,1.7),rn.uniform(-1.6,1.6),y,y+rn.uniform(.5,1.7),rn.uniform(.7,1.5),rn.uniform(.6,1.2),3,rn.choice(SHED),dist=dd) for _ in range(5)]
                    elif r<.92: wash(g,0,y+.4,0,g.yw,dd,rn); wash(g,0,y+.4,1.4,g.yw,dd,rn)
                    else: tree(x,y,z,rn,1.)
    print('things on empty ground',n)
def far_city():
    """the far buildings past the cube are plain boxes. Draw the same dice again as the picture data does, and give the near ones roofs, steps, ribs and signs. Only seen, never walked"""
    import hashlib; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scene.py')).read(); a=src.index('def outside('); b=src.index('for i in range(len(x)): o.append',a)
    if hashlib.md5(src[a:b].encode()).hexdigest()!=FAR_KEY: print('the far city has changed:',hashlib.md5(src[a:b].encode()).hexdigest(),'- its dressing is left out'); return
    rn=np.random.default_rng(3); n=9000; x=rn.uniform(-1050,1050,n); z=rn.uniform(-1050,1050,n); m=(np.maximum(abs(x),abs(z))>266); x,z=x[m],z[m]; y,k,d=height(x,z,False); ok=(y>-105)&(d>14)&np.all([np.hypot(x-a,z-b)>52 for a,b in ((-342,282),(-590,468),(-850,662),(283,379),(452,634),(640,890))],axis=0)&~((z<-250)&(y<2)); x,z,y=x[ok],z[ok],y[ok]; h=np.where(rn.random(len(x))<.10,rn.uniform(60,130,len(x)),rn.uniform(10,34,len(x))); w=rn.uniform(12,26,len(x)); dp=rn.uniform(10,18,len(x)); [rn.integers(0,10,len(x))]; q=random.Random('far'); c=0
    for i in range(len(x)):
        yaw=float(rn.uniform(0,90)); r=max(abs(x[i]),abs(z[i]))
        if r>620: continue
        f=F(x[i],z[i],yaw); t=y[i]+h[i]; c+=1; near=r<430
        db(f,0,0,t,t+.9,w[i]+.5,dp[i]+.5,0,(.36,.35,.33),dist=22)
        for _ in range(q.randint(2,5) if near else 2): L,D=q.uniform(3,w[i]*.45),q.uniform(3,dp[i]*.45); db(f,q.uniform(-.3,.3)*w[i],q.uniform(-.3,.3)*dp[i],t+.4,t+q.choice((2.8,2.9,5.6,3.2)),L,D,1,q.choice(SHED+HOME),em=.3,dist=22,seed=q.randrange(999))
        for _ in range(2): p=f(q.uniform(-.38,.38)*w[i],q.uniform(-.38,.38)*dp[i]); cyl(p[0],t+1.4,t+3.4,p[1],1.,(.48,.49,.49),22)
        e=q.choice((-1,1)); u=q.uniform(-.25,.25)*w[i]; H=h[i]*q.uniform(.35,.9); db(f,u,e*(dp[i]/2+1.5),y[i]-6,y[i]+H,w[i]*q.uniform(.3,.55),3.4,1,q.choice(HOME),em=.3,dist=22,seed=q.randrange(999))                                      # a lower part built on in front
        for a in (-1,1): db(f,a*(w[i]/2+.35),q.uniform(-.2,.2)*dp[i],y[i],t-1,.8,2.6,0,(.34,.33,.31),dist=22)
        if near:
            for yy in np.arange(y[i]+4,t-2,6.): db(f,q.uniform(-.3,.3)*w[i],-e*(dp[i]/2+.7),yy,yy+2.5,q.uniform(2.6,6.),1.4,1,q.choice(SHED),em=.4,dist=22,seed=q.randrange(999)); q.random()<.5 and db(f,0,-e*(dp[i]/2+.5),yy-.2,yy,w[i]*.9,1.,0,(.4,.39,.36),dist=22)
            q.random()<.22 and db(f,q.uniform(-.4,.4)*w[i],-e*(dp[i]/2+1.2),t-14,t-3,1.8,.4,4,q.choice(NEON),90,dist=22,seed=q.randrange(999))
    print('far buildings dressed',c)
FAR_KEY='e61189a45f4aa7817925f55bc315c528'                                              # of the lines in scene.py that place the far boxes
# ---- weight. Everything seen that hangs on or stands on a building of mine weighs on it in the collapse test
def weigh(start):
    """kN for each kind of thing, spread over the building it touches. Rooms and huts 2.0 kN for each cubic metre, people in them included; solid concrete trim is hollow panel, 6; stone and earth 20; metal lattice .4; a full tank 11"""
    Q=[q for q in P if q.get('own')=='upper' and q['kind'] in('shell','slab') and not q.get('ends3')]; C=np.array([q['c'] for q in Q]); H=np.array([q['size'] for q in Q])/2; a=np.radians([q['yaw'] for q in Q]); ca,sa=np.cos(a),np.sin(a); rad=np.hypot(H[:,0],H[:,2]); W=np.zeros(len(Q)); SAIL=np.zeros((len(Q),2)); lost=0.; RHO={0:6.,1:2.,2:20.,3:1.5,4:1.2,5:20.,6:14.,7:10.,8:1.2,9:2.,11:2.,12:0.,13:1.5,14:.4}
    pay=np.zeros(len(DR)+1,bool)                         # street life is the crowd's 5 kPa, never counted twice
    for m_,n_ in LIFE: pay[m_:n_]=True
    for i_,(t,c,s,yaw,mat,col,em,p,dist,seed) in enumerate(DR[start:],start):
        if dist==22 or mat==12 or pay[i_]: continue
        if t==2: v=np.subtract(s,c); L=float(np.linalg.norm(v)); w=math.pi*yaw*yaw*L*(11. if yaw>.6 else 8. if yaw>.2 else 14.); o=tuple((x+y)/2 for x,y in zip(c,s)); rx=.5
        elif t==4: w=4.19*s[0]*s[1]*s[2]*(.6 if mat==6 else 1.); o=c; rx=s[0]
        else: w=s[0]*s[1]*s[2]*(.4 if t==3 else RHO.get(mat,3.))*(.5 if t==1 else 1.); o=c; rx=min(s[0],s[2])/2
        if w<.15 and not (t in (0,1) and mat in (4,14) and s[1]*max(s[0],s[2])>.6): W0=0; continue
        m=np.nonzero((np.hypot(C[:,0]-o[0],C[:,2]-o[2])<rad+rx+1.6)&(np.abs(C[:,1]-o[1])<H[:,1]+max(1.8,(s[1]/2 if t in(0,1,3) else 1.)+.6)))[0]
        if not len(m): continue
        dx,dz=o[0]-C[m,0],o[2]-C[m,2]; e=np.maximum(0,np.abs(dx*ca[m]-dz*sa[m])-H[m,0])+np.maximum(0,np.abs(dx*sa[m]+dz*ca[m])-H[m,2])+np.maximum(0,np.abs(o[1]-C[m,1])-H[m,1]); i=int(e.argmin())
        if e[i]<rx+1.6:
            W[m[i]]+=w
            if e[i]>.05 and t!=2:                        # it sticks out past the house, so the wind has more to push on: all of it if it stands on the roof, only its side if it hangs on a front
                j_=m[i]; z_=[2*v for v in s] if t==4 else s; r_=0. if t==4 else math.radians(yaw)-a[j_]; eu,ev=z_[0]*abs(math.cos(r_))+z_[2]*abs(math.sin(r_)),z_[0]*abs(math.sin(r_))+z_[2]*abs(math.cos(r_)); g_=z_[1]*(.785 if t==4 else .5 if t in(1,3) else 1.)
                up=abs(o[1]-C[j_,1])>H[j_,1]; fr_=abs(dx[i]*sa[j_]+dz[i]*ca[j_])>H[j_,2]
                if up or fr_: SAIL[j_,0]+=g_*ev
                if up or not fr_: SAIL[j_,1]+=g_*eu
    kq=1.3*3.7*(np.clip(C[:,1]+262,2.5,500)/500)**.16; SAIL[:,0]=np.minimum(SAIL[:,0],2*H[:,1]*3.+2*H[:,2]*4.)*kq; SAIL[:,1]=np.minimum(SAIL[:,1],2*H[:,1]*3.+2*H[:,0]*4.)*kq      # never more than a solid layer 1.5 m deep on both sides and 4 m high on the roof
    SAIL=np.stack([SAIL[:,0]*abs(ca)+SAIL[:,1]*abs(sa),SAIL[:,0]*abs(sa)+SAIL[:,1]*abs(ca)],1)
    SH=dict(rc=5.,mega=6.5,steel=3.,timber=2.2)
    for q,v in zip(Q,SAIL):
        if v.max()>.5: q['sail']=[round(float(v[0]),1),round(float(v[1]),1)]
    print('wind on what is hung outside: %.1f MN from the west, %.1f from the south'%(SAIL[:,0].sum()/1000,SAIL[:,1].sum()/1000))
    for q,w in zip(Q,W):
        if w<=0: continue
        vol=q['size'][0]*q['size'][1]*q['size'][2]; q['mess']=w; base=q.get('rho') or (SH[q.get('strong') or 'rc'] if q['kind']=='shell' else 10. if q.get('strong')=='steel' else 24.5); q['rho']=base+w/vol
    print(f'weight of what is hung on or stood on my buildings: {W.sum()/1000:.0f} MN on {(W>0).sum()} pieces')
import collections, bisect
from ground import height
if part('places'): _A.clear(); seven_doors(); _A.clear(); water_main(); _A.clear(); ways(); _A.clear(); cells(); floor40()      # upper_l.py draws them; they come before the bare cliff is filled
if part('dense'):
    _A.clear(); _r=random.Random('dense'); cliffs(_r); shelves(_r); _A.clear(); _T=bare_tops(); print('bare roofs',len(_T))
    for f_,L_,W_,y_,q_ in _T: roofscape(f_,L_,W_,y_,q_['dist'],random.Random(q_['id']),rich=q_['id'].startswith(('u.rich','u.villa','u.new')))
    roof_bridges(_T,_r); far_city(); rim(random.Random('rim'))
def home_roofs():
    """the way home (M7): two clear roofs on the east cliff under the company lift, one glide apart. Everything on them goes, and a white ring and two wind socks show them from above"""
    for id in ('u.E4g4l1','u.E3b0l0'):
        q=next((p for p in P if p['id']==id),None)
        if q is None: print('NO ROOF',id); continue
        (x,y,z),(L,H,D)=q['c'],q['size']; f=F(x,z,q['yaw']); t=y+H/2; a=math.radians(q['yaw']); n=0
        for i in range(DR0,len(DR)):
            r=DR[i]; c=r[1] if r[0]!=2 else tuple((u+v)/2 for u,v in zip(r[1],r[2])); dx,dz=c[0]-x,c[2]-z; u,v=dx*math.cos(a)-dz*math.sin(a),dx*math.sin(a)+dz*math.cos(a)
            if abs(u)<L/2+.2 and abs(v)<D/2+.2 and t-.1<c[1]<t+7: DR[i]=(4,(x,y,z),(.01,.01,.01),0,12,(0,0,0),0,(),r[8],None); n+=1
        dd=q['dist']; db(f,0,0,t,t+.05,L-.4,D-.4,2,(.40,.38,.34),dist=dd)
        for i in range(24): w=2*math.pi*i/24; r_=min(L,D)*.36; g=f.by(r_*math.cos(w),r_*math.sin(w),90-math.degrees(w)); db(g,0,0,t+.05,t+.07,r_*.27,.35,12,(.8,.78,.7),dist=dd)
        for e in (-1,1): p=f(e*(L/2-.5),-(D/2-.5)); pipe((p[0],t,p[1]),(p[0],t+3.4,p[1]),.04,(.5,.5,.5)); pipe((p[0],t+3.3,p[1]),(p[0]+1.5,t+3.,p[1]+.5),.16,(.75,.22,.05),12); lamp(p[0],t+1.,p[1],i=2.4,d=dd)
        print('way home: roof',id,'at %.1f'%t,'%d things cleared'%n,[round(v) for v in f(0,0)])
def dd_(x,y,z): return where(x,y+1,z)
@paid
def lane_life():
    """the open edge of every main street: old people at cards in the light, parasols, plants, bird cages, carts. At least 3.6 m stays clear on the hill side, and nothing goes where something stands"""
    _A.clear(); rn=random.Random('lane life'); n=0; c=0
    for nm,x,y,z,L,w,yaw,(hx,hz) in LANES:
        f=F(x,z,yaw); y>70 and patched(f,L,-w/2,w/2,y,dd_(x,y,z),rn); p=f(0,1.); sg=1 if math.hypot(p[0]-hx,p[1]-hz)<1 else -1; f=f if sg>0 else F(x,z,yaw+180); D=min(3.,w-3.6)
        if D<1.3 or nm.startswith('u.gold') and 'S' not in nm: continue
        if hit(f,-L/2,L/2,-w/2+.1,-w/2+D,y+.3,y+3.,keeps=False): c+=1; continue
        dd=where(x,y+1,z); rich=nm=='u.tower road'; g=f.by(0,-w/2+D/2); n+=1; at=lambda u,d:f(u,d-w/2); b=life.Bay(at,y,f.yw,dd,rn)
        r=rn.random()
        if rich and r<.55:                               # the rich road: clipped trees in stone boxes, a bench, somebody with a parasol of their own
            for u in np.arange(-L/2+1.,L/2-.6,3.): b.box(u,.35,.7,(.9,.7,.9),2,(.56,.54,.50)); b.rod((u,.7,.7),(u,1.5,.7),.05,12,(.2,.14,.08)); b.ball(u,1.95,.7,(.52,.6,.52),6,(.05,.15,.04))
            b.box(0,.42,1.,(1.9,.08,.5),11,(.36,.20,.09)); [b.box(e,.2,1.,(.1,.4,.46),0,(.5,.48,.44)) for e in (-.8,.8)]; life.body(b,-.4,1.,sit=True,turn=0)
        else: square(g,L,D,y,dd,rn)
        for _ in range(3):
            if rn.random()<.6: life.body(b,rn.uniform(-L/2,L/2),rn.uniform(D+.3,min(D+1.2,w-.5)),turn=rn.choice((90,270))+rn.uniform(-25,25))
        if rn.random()<.35: birds(*f(0,-w/2-6)[:1],y+rn.uniform(3,14),f(0,-w/2-6)[1],rn.randint(3,8),rn)
        if rn.random()<.5 and not rich: a,b_=f(-L/2,-w/2+.2),f(L/2,-w/2+.2); [pipe((q[0],y,q[1]),(q[0],y+3.2,q[1]),.03,(.4,.4,.38)) for q in (a,b_)]; rope((a[0],y+3.2,a[1]),(b_[0],y+3.2,b_[1]),.4,.01); [db(f,u,-w/2+.2,y+2.35,y+2.85,.34,.02,14,rn.choice(SUN),dist=dd) for u in np.arange(-L/2+.6,L/2-.4,.55)]
    print('lengths of street with life at the edge',n,'left alone, something stands there',c)
def leaves():
    """a bush near a street is leaves, not a ball: the same trick as the under city's grow()"""
    rn=random.Random('leaves'); L=[(x,y,z) for _,x,y,z,*_ in LANES]+[(m[0],145,m[1]) for m in (F(188+q*.6,-184-q*7.5,0)(0,0) for q in range(8))]+[(x,K.ADECK,K.AZ) for x in range(-160,160,8)]; A=np.array(L); o=[]; n=0
    for q in DR[DR0:]:
        if q[0]==4 and q[4]==6 and max(q[2])<2.6:
            c,s=q[1],q[2]; d=np.hypot(A[:,0]-c[0],A[:,2]-c[2]); m=(d<13)&(c[1]-A[:,1]>-1)&(c[1]-A[:,1]<8)
            if m.any():
                n+=1
                for _ in range(min(60,int(12+26*max(s)**1.6))):
                    a,b_,r=rn.uniform(0,6.28),rn.uniform(-1,1),rn.uniform(.55,1.05); k=math.sqrt(1-b_*b_); l=.10+.09*max(s)
                    o.append((4,(c[0]+s[0]*r*k*math.cos(a),c[1]+s[1]*r*b_,c[2]+s[2]*r*k*math.sin(a)),(rn.uniform(.8,1.5)*l,.35*l,rn.uniform(.7,1.3)*l),0,12,tuple(v*rn.uniform(.8,2.2) for v in rn.choice(life.GREEN)),0,(),q[8],None))
                continue
        o.append(q)
    DR[DR0:]=o; print('bushes made of leaves',n)
if part('dense'): home_roofs(); lane_life()
if os.environ.get('WEIGH')!='0': weigh(DR0)
if part('dense'): leaves()                                # last, because it moves everything seen to a new place in the list
