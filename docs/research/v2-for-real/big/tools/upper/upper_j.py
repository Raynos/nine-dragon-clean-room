import os
# ================================================================================================ 13. denser: what a hundred years of people add to roofs, faces, cliffs and the space between
def bare_tops(minside=4.6):
    """every roof of mine that nothing stands on and no tiled roof covers: (frame, along, across, height, piece)"""
    Q=[q for q in P if q['kind'] not in('x-haunch',)]; C=np.array([q['c'] for q in Q]); H=np.array([q['size'] for q in Q])/2; a=np.radians([q['yaw'] for q in Q]); ca,sa=np.cos(a),np.sin(a)
    D=[d for d in DR if d[0]==0]; DC=np.array([d[1] for d in D]); DH=np.array([d[2] for d in D])/2; b=np.radians([d[3] for d in D]); cb,sb=np.cos(b),np.sin(b); out=[]
    for q in P:
        if q.get('own')!='upper' or q['kind'] not in('shell','slab') or min(q['size'][0],q['size'][2])<minside or q.get('ends3') or q['id'].startswith(('u.new','u.beach','u.v','u.fan row','u.kite row','u.tower road','u.gold','u.engine row','u.studio.floor','u.richA.fl','u.lastlawn','u.gardenA','u.white','u.rink','u.fung','u.summer','u.climb','u.cablestep','u.staff','u.gallery')): continue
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
            id=f'u.roofwalk{n}'; Lb=math.dist(a,c); x,z=m(0,0); add('truss',id,(x,y+.02+dep-dep/2,z),(Lb,dep,w),yw,on=[q['id'],b['id']],fix=[q['id'] if flat else b['id']],mat=22,g=id,walk=True); P[-1]['truss']=True; dd=P[-1]['dist']; yd=y+.02+dep
            db(m,0,0,yd-.14,yd+.02,Lb,w,rn.choice((2,3,11)),rn.choice((PAVE,(.24,.15,.09),(.20,.22,.23))),dist=dd)
            for e in (-1,1): rail(m,-Lb/2,Lb/2,e*w/2,yd,dd,rn.choice(((.40,.08,.05),(.10,.10,.10),(.12,.25,.28)))); pipe((*m(-Lb/2,e*w/2)[:1],yd-dep,m(-Lb/2,e*w/2)[1]),(*m(Lb/2,e*w/2)[:1],yd-dep,m(Lb/2,e*w/2)[1]),.09,(.25,.12,.09)); [pipe((*m(-Lb/2+Lb*q/4,e*w/2)[:1],yd-(dep if q%2 else .1),m(-Lb/2+Lb*q/4,e*w/2)[1]),(*m(-Lb/2+Lb*(q+1)/4,e*w/2)[:1],yd-(.1 if q%2 else dep),m(-Lb/2+Lb*(q+1)/4,e*w/2)[1]),.06,(.25,.12,.09)) for q in range(4)]
            if rn.random()<.4: db(m,0,0,yd+2.5,yd+2.6,Lb*.9,w+.7,3,rn.choice((TIN,(.42,.10,.07),(.13,.22,.26))),dist=dd); [db(m,s*Lb*.42,e*w/2,yd,yd+2.5,.08,.08,0,(.2,.2,.2),dist=dd) for s in (-1,1) for e in (-1,1)]
            elif rn.random()<.5: wash(m,0,yd+.3,w/2+.3,yw,dd,rn)
            lantern(*[m(0,w/2)[0],yd+2.2,m(0,w/2)[1]],.24,i=1.5,d=dd); n+=1; used[q['id']]+=1; used[b['id']]+=1; break
    print('walks from roof to roof',n)
# ---- cliffs. A house on the bare rock: half on a ledge cut in it, props under its front, everything bolted. The village's own house, made plainer
CLNO={}
def cliffhouse(id,k,m,y,w,nf,rn,dd=None,wood=None,dy=4.4):
    d=inv(k,m,y); f=on_wall(k,m,d); out=rn.uniform(2.2,2.8); dep=out+2.8; h=nf*2.8+.2; r_=max(rock_at(f,u,y-.3) for u in (-w/2,0,w/2))
    if .5<r_<4.: f=on_wall(k,m,d+r_-.4)                  # where the wall curves: back until the whole width has rock behind it
    no=lambda t:(CLNO.__setitem__((k,int(f.z//20*20),t),CLNO.get((k,int(f.z//20*20),t),0)+1),False)[1]
    if shut_in(f,y,w): return no('rock in front')
    if hit(f,-w/2-.2,w/2+.2,-out-.3,-.6,y-dy-1.4,y+h+.8): return no('taken')
    if stairhit(f,w+1.2,7.,y-dy-1.4,y+h+.5,deep=.1): return no('stair')
    if any(not -4.5<rock_at(f,u,y+.05)<1.2 for u in (-w/2,0,w/2)) or min(rock_at(f,u,y+.05) for u in (-w/2,0,w/2))<-4.5 or any(rock_at(f,u,y-dy+.05)>3. for u in (-w/2+.7,w/2-.7)): return no('rock too far back')      # no real rock there to sit in
    bx('foundation',id+'.cut',f,0,1.5,y-1.4,y-.35,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=dd,cliff=(k,m)); dd=P[-1]['dist']; bx('slab',id+'.floor',f,0,dep/2-out,y-.35,y+.05,w,dep,on=[id+'.cut'],mat=2,col=PAVE,g=id,dist=dd,walk=True,cliff=(k,m),strong='steel')
    for e in (-1,1):
        yb=y-.45-dy; u=e*(w/2-.7); vr=max(rock_at(f,u+i,yb+.5) for i in (-.4,0,.4)); steep=vr+out<2.; ya=yb+.45 if steep else yb; a=f(u,vr+.2 if steep else vr-.22); c=f(u,-out+.4); bx('foundation',f'{id}.pad{e}',f,u,vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=dd,cliff=(k,m+u)); add('raker',f'{id}.prop{e}',tuple((p+q_)/2 for p,q_ in zip((a[0],ya,a[1]),(c[0],y-.4,c[1]))),(math.dist((a[0],ya,a[1]),(c[0],y-.4,c[1])),.4,.4),0,on=[f'{id}.pad{e}'],mat=0,col=rn.choice(((.16,.10,.07),(.30,.12,.08),(.25,.25,.25))),g=id,dist=dd,ends3=((a[0],ya,a[1]),(c[0],y-.4,c[1])),pin=[f'{id}.pad{e}',id+'.floor'])
    bx('shell',id,f,0,dep/2-out+.2,y+.05,y+h,w-.2,dep-.5,on=[id+'.floor'],mat=1,col=wood or rn.choice(SHED+HOME),em=.65,g=id,dist=dd,strong='timber',seed=rn.randrange(9999)); g=f.by(0,-out+.45); db(g,0,dep/2-.4,y+h,y+h+.16,w+.7,dep+.5,3,rn.choice((TIN,(.24,.12,.08),(.13,.22,.26),(.30,.17,.12))),dist=dd)
    grow(g,w-.4,y+.4,y+h,0,g.yw,dd,rn,1.,1.); mess(g,w,y+.3,y+h,0,dd,rn,'old',False); lamp(*[g(0,-1.4)[0],y+1.6,g(0,-1.4)[1]],(1.,.62,.25),2.2,dd); return True
def cliffstair(id,k,m,y0,y1,rn,run=5.2,rise=3.2,ys=None):
    """a steel stair up bare rock: every landing is a slab let into the cliff and bolted, and the flights hang between two of them"""
    y=y0; q=0; dd=None
    while y<y1-.5:
        y2=ys[q] if ys else min(y+rise,y1); sg=1 if q%2 else -1; m2=m+sg*run/2; d=inv(k,m2,y2); f=on_wall(k,m2,d)
        if shut_in(f,y2) or hit(f,-1.3,1.3,-2.6,-.4,y2-.6,y2+2.4,keeps=False) or any(rock_at(f,u,y2)>.7 for u in (-1.2,0,1.2)) or max(rock_from(*f(u,0),f.yw,y2) or 9. if rock_from(*f(u,0),f.yw,y2) is not None else 9. for u in (-1.12,0,1.12))>.7: return q
        bx('slab',f'{id}.{q}',f,0,-.42,y2-.35,y2,2.5,4.45,on='rock',mat=2,col=STONE,g=f'{id}.{q}',walk=True,cliff=(k,m2),strong='steel'); dd=P[-1]['dist']; rail(f,-1.25,1.25,-2.6,y2,dd,(.36,.09,.06)); n=max(16,round((y2-y)/.19)); lane_=.3 if q%2 else -1.; g=on_wall(k,m,inv(k,m,(y+y2)/2)-1.).by(0,lane_)      # up on the outer lane, on on the inner one, so nobody hits his head at the turn
        if not q: h=on_wall(k,m-sg*run/2,inv(k,m-sg*run/2,y+.1)-1.); db(h,0,-1.1,y-.3,y+.02,2.8,5.6,2,PAVE,dist=dd)      # the first step begins on the street
        for s in range(n): t=(s+.5)/n; db(g,-sg*run/2+sg*(run*t),0,y+(y2-y)*t-.12,y+(y2-y)*t+.02,run/n+.05,1.2,3,(.23,.22,.21),dist=dd)
        for v in (-.6,.6): a,c=g(-sg*run/2,v),g(sg*run/2,v); pipe((a[0],y-.1,a[1]),(c[0],y2-.1,c[1]),.13,(.36,.09,.06)); pipe((a[0],y+1.,a[1]),(c[0],y2+1.,c[1]),.05,(.36,.09,.06))
        if q%3==0: db(f,0,-.3,y2+2.5,y2+2.6,3.,3.4,3,(.42,.10,.07),dist=dd); lamp(*[f(0,-.8)[0],y2+2.2,f(0,-.8)[1]],i=2.6,d=dd); lantern(*[f(1.1,-1.6)[0],y2+2.2,f(1.1,-1.6)[1]],.22,i=1.2,d=dd)
        y=y2; q+=1
    return q
def slopeframe(k,s,w,lo,hi,rn):
    """how a steep city holds its rock: a lattice of concrete beams bolted to the face, with weeps and weeds in the squares"""
    dd=None
    for y in np.arange(lo+3.,hi-1.,3.4): f=on_wall(k,s,inv(k,s,y)); db(f,0,-.12,y-.22,y+.22,w,.5,0,(.44,.43,.40)); [db(f,u,-.35,y-.3,y+.3,.55,.5,0,(.50,.49,.46)) for u in np.arange(-w/2+.4,w/2,3.4)]
    for u in np.arange(-w/2+.4,w/2,3.4):
        for y in np.arange(lo+1.3,hi-1.,3.4): f=on_wall(k,s+u,inv(k,s+u,y)); db(f,0,-.1,y-1.7,y+1.75,.42,.46,0,(.44,.43,.40)); r=rn.random(); r<.16 and wall_tree(f,y,rn,.45); r>.9 and pipe((*f(1.,-.1)[:1],y,f(1.,-.1)[1]),(*f(1.,-.2)[:1],y-rn.uniform(2,8),f(1.,-.2)[1]),.07,(.34,.15,.09),3)
def cliffs(rn):
    """walk every wall above 0 and put something on each stretch of rock that is still bare"""
    n=collections.Counter(); D0=DOOR['s']
    for k in 'WE':
        for j in (3,4,5):
            lo,hi=TOPS[k][j-1],TOPS[k][j]; s=6.; q=0
            while s<B[k].len-6:
                w=rn.uniform(6.4,9.4); m=s+w/2; s+=w+rn.uniform(.1,.7); x,z=B[k].at(m,inv(k,m,lo+4)-1.)
                if max(abs(x),abs(z))>243: continue
                if k=='E' and j<5 and -51.5<z<-8.5: n['the stair helper has it']+=1; continue      # agreed: the strip round the two big stair stacks is theirs
                vill=k=='W' and j==4 and sW(-126)<m<sW(-40)
                if vill or (k=='W' and abs(m-D0)<16 and j==4): continue
                open_=[y for y in np.arange(lo+7.,hi-7.,6.6) if not hit(on_wall(k,m,inv(k,m,y)),-w/2,w/2,-3.4,-.7,y-5.6,y+6.2) and not near_duct(*[(p[0],y,p[1]) for p in (B[k].at(m,inv(k,m,y)-1.),)][0],6.)]
                if len(open_)<2: n['taken']+=1; continue
                r=rn.random(); q+=1; id=f'u.cl{k}{j}{q}'
                if r<.80:
                    y=lo+6.4; i=0                       # from the bottom up, each with its props clear of the roof below
                    while y<hi-6.5:
                        nf=rn.choice((1,1,2,2)); nf=nf if y+nf*2.8<hi-3.6 else 1; dy=rn.uniform(1.3,2.); wd_=min(w-.5,rn.uniform(5.6,8.6)); done=cliffhouse(f'{id}h{i}',k,m+rn.uniform(-1.,1.)*max(0.,w-.4-wd_)/2,y,wd_,nf,rn,dy=dy); i+=1
                        if done: _A.clear(); n['homes']+=1; y+=nf*2.8+.6+rn.uniform(3.2,4.)
                        else: y+=1.6
                elif r<.90: n['stairs']+=1 if cliffstair(id+'s',k,m,lo,hi,rn) else 0
                elif r<.95: slopeframe(k,m,w,open_[0]-6,open_[-1]+6,rn); n['frames']+=1
                else: [wall_tree(on_wall(k,m+rn.uniform(-w/3,w/3),inv(k,m,y)),y,rn,rn.uniform(.7,1.2)) for y in open_]; f=on_wall(k,m,inv(k,m,lo+4)-1.2); [pipe((*f(u,0)[:1],lo,f(u,0)[1]),(*on_wall(k,m,inv(k,m,hi)-.5)(u,0)[:1],hi,on_wall(k,m,inv(k,m,hi)-.5)(u,0)[1]),rn.uniform(.12,.34),rn.choice(((.34,.14,.08),(.33,.33,.31),(.16,.26,.30))),3) for u in (-2,-1.1,1.6)]; n['trees']+=1
    print('bare cliff now has',dict(n))
    print('refused by the gate',{t:v for t,v in CLNO.items() if t[0]=='E' and -20<=t[1]<=40})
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
