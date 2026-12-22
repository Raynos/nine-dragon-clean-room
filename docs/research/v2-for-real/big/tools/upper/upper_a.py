"""THE UPPER CITY: everything above about +12 m, and the houses against the cliff behind the street at 0.
Heights are metres above the start. Positions are read from the ground and the skeleton, so the city follows them if they move.
Every name starts with u. and every building is a group of its own. UP=bridge,carp python3 scene.py builds only those parts."""
from kit import *
import skeleton as K
import kit, os
def _watch(most=1500000):
    """an endless loop draws until the memory is full. This looks once a second how much is drawn; past any sensible city it says where the program stands, and stops it"""
    import threading,time,traceback
    me=threading.main_thread().ident
    def look():
        while True:
            time.sleep(1.)
            if len(kit.DR)>most or len(kit.P)>200000: print('ENDLESS LOOP?',len(kit.P),'pieces,',len(kit.DR),'drawn things, standing at:'); traceback.print_stack(sys._current_frames()[me]); sys.stdout.flush(); sys.stderr.flush(); os._exit(1)
    threading.Thread(target=look,daemon=True).start()
_watch()
begin('upper')
DR0=len(DR)                                               # everything seen from here on is mine
ONLY=[q for q in os.environ.get('UP','').split(',') if q]
part=lambda n:not ONLY or n in ONLY
# ================================================================================================ 0. small tools
class F:
    """a local frame on a wall or a floor: f(u,v) gives x,z, u runs along the street and v runs into the hill"""
    def __init__(f,x,z,yw): a=math.radians(yw); f.x,f.z,f.yw,f.tx,f.tz=x,z,yw,math.cos(a),-math.sin(a)
    def __call__(f,u,v): return f.x+f.tx*u-f.tz*v,f.z+f.tz*u+f.tx*v
    def by(f,u,v,turn=0): return F(*f(u,v),f.yw+turn)
def on_wall(k,s,d=0.): return F(*B[k].at(s,d),B[k].yaw(s))
def bx(kind,id,f,u,v,y0,y1,L,D,yaw=0,**k): x,z=f(u,v); return add(kind,id,(x,(y0+y1)/2,z),(L,y1-y0,D),f.yw+yaw,**k)
def db(f,u,v,y0,y1,L,D,mat=0,col=CONC,yaw=0,**k): x,z=f(u,v); dress((x,(y0+y1)/2,z),(L,y1-y0,D),f.yw+yaw,mat,col,**k)
def ball(x,y,z,s,col,em=0,mat=13,dist=None): DR.append((4,(x,y,z),s if isinstance(s,tuple) else (s,s,s),0,mat,col,em,(),dist if dist is not None else where(x,y,z),None))
def rope(a,b,sag=0.,r=.06,col=(.06,.06,.06),n=8,mat=0,em=0):
    p=None
    for t in np.linspace(0,1,n+1 if sag else 2):
        q=tuple(a[i]+(b[i]-a[i])*t-(4*sag*t*(1-t) if i==1 else 0) for i in range(3))
        if p: pipe(p,q,r,col,mat,em)
        p=q
def lantern(x,y,z,s=.42,c=(1.,.25,.08),i=2.4,d=None): ball(x,y,z,(s,s*1.15,s),c,2.2,dist=d); lamp(x,y-.6,z,(1.,.38,.14),i,d)
EYES=((-149.6,76.7,-166.),(-52.,89.5,-61.6),(188.1,146.7,-182.9))        # street cameras: people here are only blocks, so nobody stands within 11 m in front of one
_person=person
def person(x,y,z,*a,**k):
    if not any(abs(y+1.5-e[1])<3 and math.hypot(x-e[0],z-e[2])<11 for e in EYES): _person(x,y,z,*a,**k)
kit.person=person                                        # street_things in the kit puts people out too
def people(f,u0,u1,v0,v1,y,n,rn):
    for _ in range(n): x,z=f(rn.uniform(u0,u1),rn.uniform(v0,v1)); person(x,y,z,rn)
_A=[]
def _index():
    Q=[q for q in P if q['kind'] not in('x-haunch',) and not q['id'].startswith(('zero.','ridge.'))]; c=np.array([q['c'] for q in Q]); h=np.array([q['size'] for q in Q])/2; a=np.radians([q['yaw'] for q in Q]); _A[:]=[c,h,np.cos(a),np.sin(a),np.hypot(h[:,0],h[:,2]),[q['id'] for q in Q]]
def hit(f,u0,u1,v0,v1,y0,y1,pad=.25,keeps=True,why=False,deep=2.):
    """does this box touch anything already built, or a kept space? (sample points about 1.6 m apart)"""
    if not _A: _index()
    c,h,ca,sa,r,ids=_A; g=lambda a,b:np.linspace(a,b,max(2,int((b-a)/1.6)+1)); U,V=np.meshgrid(g(u0,u1),g(v0,v1)); X=(f.x+f.tx*U-f.tz*V).ravel(); Z=(f.z+f.tz*U+f.tx*V).ravel(); mx,mz=f((u0+u1)/2,(v0+v1)/2); R_=math.hypot(u1-u0,v1-v0)/2
    if max(abs(X).max(),abs(Z).max())>249: return 'edge'
    m=(c[:,1]+h[:,1]>y0+pad)&(c[:,1]-h[:,1]<y1-pad)&(np.hypot(c[:,0]-mx,c[:,2]-mz)<r+R_)
    for i in np.nonzero(m)[0]:
        dx,dz=X-c[i,0],Z-c[i,2]
        if (((abs(dx*ca[i]-dz*sa[i])<h[i,0]-pad)&(abs(dx*sa[i]+dz*ca[i])<h[i,2]-pad)).any()): return ids[i]
    if keeps:
        for nm,x0,x1,b0,b1,z0,z1 in KEEP:
            if y0<b1-.3 and y1>b0+.3 and ((X>x0)&(X<x1)&(Z>z0)&(Z<z1)).any(): return nm
        for nm,cx,cz,hw,hd,yw,b0,b1 in KEEPO:
            if y0<b1-.3 and y1>b0+.3:
                a=math.radians(yw); dx,dz=X-cx,Z-cz
                if ((abs(dx*math.cos(a)-dz*math.sin(a))<hw)&(abs(dx*math.sin(a)+dz*math.cos(a))<hd)).any(): return nm
    return None
MINE=[]                                                  # (x,z,r,y0,y1) of my own big things, so that filler stays out of them
def taken(x,z,r,y0,y1): return any(math.hypot(x-a,z-b)<r+q and y0<t1 and y1>t0 for a,b,q,t0,t1 in MINE)
# ---- the mess on a front, by the research's table: for each 10 m of street and each storey
def mess(f,w,y0,y1,v,dd,rn,kind='old',signs=True):
    n=w/10; ac=dict(old=1.6,new=3.4,shop=5.,rich=.3)[kind]; st=max(1,int((y1-y0)/3)); cnt=lambda q:int(q+rn.random())
    for j in range(st):
        y=y0+3*j
        for _ in range(cnt(n*ac)): db(f,rn.uniform(-w*.47,w*.47),v-.21,y+rn.uniform(.1,.5),y+rn.uniform(.65,1.1),rn.uniform(.75,.95),.4,0,rn.choice(((.50,.50,.47),(.42,.42,.40),(.56,.55,.50))),dist=dd)
        if kind!='rich' and rn.random()<n*.9: wash(f,rn.uniform(-w*.32,w*.32),y+.5,v-.95,f.yw,dd,rn)
        if rn.random()<n*.55: x,z=f(rn.uniform(-w*.45,w*.45),v-.3); ball(x,y+.5,z,(rn.uniform(.3,.8),rn.uniform(.35,.7),.35),(.05,.11,.04),0,6,dd)
    if kind!='rich':
        for _ in range(cnt(n*2)): u=rn.uniform(-w*.49,w*.49); a=f(u,v-.12); pipe((a[0],y0-3.2,a[1]),(a[0],y1,a[1]),rn.uniform(.05,.10),rn.choice(((.18,.18,.18),(.34,.14,.09),(.36,.36,.33))),3)
        if signs and rn.random()<n*1.1 and y1-y0>2.5: c=rn.choice(NEON[:5]); h=rn.uniform(2.4,5.); u=rn.uniform(-w*.42,w*.42); db(f,u,v-1.1,y0+.3,y0+.3+h,1.4,.2,4,c,90,dist=dd,seed=rn.randrange(999)); x,z=f(u,v-1.7); lamp(x,y0+h/2,z,c,3.,dd)
def back_ok(f,w,y,walk):
    """is there a floor to stand on, all the way to the edge of the pavement?"""
    if abs(y-K.ADECK)<.3 and abs(f.z-K.AZ)<12: return True
    return all(float(ground(*f(u,-v)))>y-1.2 for u in (-w*.45,0,w*.45) for v in (.4,walk))
def rock_from(x,z,yaw,y,v0=-14.,v1=14.):
    """how far along v (into the hill) from x,z the real rock first stands as high as y. None if it never does"""
    a=math.radians(yaw); v=np.arange(v0,v1,.05); h=height(x+math.sin(a)*v,z+math.cos(a)*v)[0]; i=np.nonzero(h>=y-.01)[0]; return float(v[i[0]]) if len(i) else None
PLACES={}
def note(nm,f,y): PLACES[nm]=(round(f.x),round(y),round(f.z)); print('place',nm,PLACES[nm])
def rock_top(f,u,v): return float(ground(*f(u,v)))
def house(name,f,w,dep,y,nf,on='rock',shop=True,dist=None,strong=None,col=None,lit=.45,kind='old',rn=None,fh=3.,top='roof',mat=1,back=False,dens=1.1,g=None,walk=3.2,style='sun',busy=1.,fix=None):
    """one house: its front is the line v=0 of the frame, and it stands behind it"""
    if on=='rock' and w>2. and dep>2. and min(rock_top(f,u,v) for u in (-w/2,0,w/2) for v in (0,dep/2,dep))>y-.3: on=[bx('foundation',name+'.base',f,0,dep/2,y-2.2,y,w,dep,on='rock',col=(.42,.41,.38),g=g or name,dist=dist)]
    rn=rn or random.Random(name); h=nf*fh+.5; id=bx('shell',name,f,0,dep/2,y,y+h,w,dep,on=on,mat=mat,col=col or rn.choice(HOME),em=lit,g=g or name,dist=dist,strong=strong or ('timber' if nf<=4 else 'rc'),seed=rn.randrange(9999),**(dict(fix=fix) if fix else {})); dd=P[-1]['dist']
    if shop: shopfront(f,id,w,y,h+4,dd,rn,walk if back_ok(f,w,y,walk) else 1.,style,busy)
    y0=y+(3.9 if shop else .3)
    if h>4.5: grow(f,w,y0,y+h-.3,0,f.yw,dd,rn,dens); mess(f,w,y0,y+h-.2,0,dd,rn,kind)
    if back: b=f.by(0,dep,180); grow(b,w,y0,y+h-.3,0,b.yw,dd,rn,.8); mess(b,w,y0,y+h-.2,0,dd,rn,kind,False)
    if top=='roof': roof(f,w,y+h,0,dep,f.yw,dd,rn,nf)
    elif top=='pitch': pitch(f,0,dep/2,y+h,w+1.,dep+1.4,min(3.4,dep*.38),dd)
    return id
def pitch(f,u,v,y,L,D,h,dd,col=(.13,.16,.15),n=5,ridge=True):
    """a steep tiled roof, drawn as steps: ridge along u"""
    for q in range(n): db(f,u,v,y+h*q/n,y+h*(q+1)/n+.04,L-.12*q,D*(1-(q+.25)/n)+.25,3,tuple(c*(1+.06*(q%2)) for c in col),dist=dd)
    rq=random.Random(f'{f.x:.1f}{f.z:.1f}{y:.1f}')
    if L>4 and D>4:                                       # patched, vented, lived on
        for _ in range(rq.randint(3,6)):
            q=rq.randrange(1,n-1) if n>3 else 0; vv=v+rq.choice((-1,1))*D*(1-(q+.75)/n)/2; uu=u+rq.uniform(-.4,.4)*L; yy=y+h*(q+1)/n; k=rq.random(); px,pz=f(uu,vv)
            if k<.45: db(f,uu,vv,yy-.1,yy+.16,rq.uniform(1.2,2.8),D/n*.8,3,rq.choice(((.17,.24,.30),(.30,.15,.09),(.34,.33,.30),(.40,.10,.06))),dist=dd)
            elif k<.62: db(f,uu,vv,yy-.2,yy+rq.uniform(.7,1.5),.8,.8,0,(.34,.22,.17),dist=dd)
            elif k<.80: db(f,uu,vv,yy-.1,yy+1.5,1.9,1.3,1,rq.choice(SHED),em=.7,dist=dd,seed=rq.randrange(999))
            else: DR.append((2,(px,yy,pz),(px,yy+1.5,pz),.55,0,(.5,.5,.5),0,(),dd,None))
    if ridge: db(f,u,v,y+h-.02,y+h+.35,L+.3,.42,3,(.20,.09,.06),dist=dd)
LANES=[]                                                 # every length of the main streets: kept clear by the filler, and given its own life at the end
def on_lane(x,z,r,y0,y1): return any(math.hypot(x-l[1],z-l[3])<r+l[5]/2+2.4 and y0<l[2]+4 and y1>l[2]-.5 and abs((x-l[1])*math.cos(math.radians(l[6]))-(z-l[3])*math.sin(math.radians(l[6])))<l[4]/2+r and abs((x-l[1])*math.sin(math.radians(l[6]))+(z-l[3])*math.cos(math.radians(l[6])))<l[5]/2+r for l in LANES)
def deep_in(x,y,z,far=2.5):
    """is this point of a floor that far or further from open air, whichever way you go?"""
    t=np.arange(0,6.28,.26); return all((np.asarray(ground(x+r*np.cos(t),z+r*np.sin(t)))>y+.5).all() for r in np.arange(0,far,.5))
def shut_in(f,y,w=2.5,out=3.4):
    """is there rock in front as well? The cliff bends, and in a tight corner a thing that hangs on one side of it stands inside the other"""
    return sum(float(ground(*f(u,-out)))>y+.6 for u in (-w/2,0,w/2))>1
def stairhit(f,L,W,y0,y1,u=0.,v=0.,deep=.5):
    """does this box stand more than half a metre deep in one of the skeleton's climbing stairs?"""
    a=np.linspace(-L/2+.05,L/2-.05,max(2,int(L/.5)+1)); b_=np.linspace(-W/2+.05,W/2-.05,max(2,int(W/.5)+1)); U_,V_=np.meshgrid(a+u,b_+v); X,Z=f.x+f.tx*U_-f.tz*V_,f.z+f.tz*U_+f.tx*V_
    for q in P:
        if not q['id'].startswith('rise.') or q.get('arch') or q['c'][1]-q['size'][1]/2>y1-.1 or q['c'][1]+q['size'][1]/2<y0+.1 or math.hypot(q['c'][0]-f.x,q['c'][2]-f.z)>40: continue
        c,w=q['c'],q['size']; r=math.radians(q['yaw']); dx,dz=X-c[0],Z-c[2]
        if (np.minimum(w[0]/2-abs(dx*math.cos(r)-dz*math.sin(r)),w[2]/2-abs(dx*math.sin(r)+dz*math.cos(r)))>deep).any(): return q['id']
    return None
LANE_NAMES=set()
def lane(name,k,s0,s1,off,w,y,step=8.,keepclear=True,lit=True):
    """a paved street on a shelf: off(s) is how far behind the wall's foot its near edge runs"""
    b=B[k]; n=max(1,round((s1-s0)/step)); LANE_NAMES.add(name)
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; pa,pc=(b.at(q,off(q)+w/2) for q in (a,c)); m=((pa[0]+pc[0])/2,(pa[1]+pc[1])/2)
        if max(abs(m[0]),abs(m[1]))>247: continue
        L_=math.dist(pa,pc)/2; yq=math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0]); off_=[1 for u in (-.8,0,.8) for v in (-.4,.4) if float(ground(m[0]+u*L_*math.cos(yq)+v*w*math.sin(yq),m[1]-u*L_*math.sin(yq)+v*w*math.cos(yq)))<y-1.5]
        if stairhit(F(m[0],m[1],math.degrees(yq)),L_*2,w,y-.6,y): continue      # the stair's own top floor is the street here
        if len(off_)>1: continue                             # past the edge of the rock: no street there
        add('slab',f'{name}{i}',(m[0],y-.3,m[1]),(math.dist(pa,pc)+1.1,.75,w),math.degrees(math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0])),on='rock',mat=2,col=PAVE,g=f'{name}{i}',walk=True,clear=['u.*','rise.*'])
        LANES.append((name,m[0],y+.075,m[1],math.dist(pa,pc)+.4,w,math.degrees(yq),b.at((a+c)/2,off((a+c)/2)+w/2+1.)))
        if lit and i%2: lamp(m[0],y+4.4,m[1],i=3.2)
def rail(f,u0,u1,v,y,dd=None,col=(.12,.11,.10)): db(f,(u0+u1)/2,v,y,y+1.1,abs(u1-u0),.1,3,col,t=3,p=(1.7,0),dist=dd)
def rail2(f,v0,v1,u,y,dd=None,col=(.12,.11,.10)): db(f,u,(v0+v1)/2,y,y+1.1,abs(v1-v0),.1,3,col,90,t=3,p=(1.7,0),dist=dd)
def caisson(name,f,u,v,y,t=2.4,deep=22.,**k):
    """a leg sunk in the rock behind a cliff's lip, so that the load goes in below the 60 degree line"""
    return bx('foundation',name,f,u,v,y-deep,y+.2,t,t,on='rock',col=CONC,**k)
# ---- streets stacked up a cliff, cut round whatever is in the way
def gaps(rn,h,lo=7.,hi=15.):
    """uneven storeys that add up to h: no two neighbours alike"""
    L=[]; r=h
    while r>hi+lo: q=round(rn.uniform(lo,hi),1); q=q if not L or abs(q-L[-1])>1.2 else q+1.6; L.append(q); r-=q
    L+= [r] if r<=hi else [round(r*.44,1),r-round(r*.44,1)]
    return L
def thick(n0,crown=1.6):
    """the shared arches are only 0.8 m deep at the crown, and mine carry up to four streets: make them deeper"""
    for q in P[n0:]:
        ar=q.get('arch')
        if q['kind']=='beam' and ar and len(ar)==3 and q['size'][1]-ar[2]-ar[1]<crown: a=list(ar); a[2]=max(.3,q['size'][1]-ar[1]-crown); q['arch']=tuple(a)
def climb(name,k,j,s0,s1,lv=None,bay=6.6,open=False,style=None,ledge=5.,lit=.36,cut=(),kind='old',top=None,seed=None,dep=12.5,look=True,**kw):
    """homes against cliff j of wall k. Bays that would touch the skeleton, a kept space or my own big pieces are left out, level by level"""
    T=TOPS[k]; lo=T[j-1]; hi=T[j] if top is None else top; b=B[k]; rn=random.Random(seed or name)
    if lv is None: lv=[lo]; [lv.append(lv[-1]+q) for q in gaps(rn,hi-lo)]
    n=max(1,round((s1-s0)/bay)); sk=set(); df=lambda s:max(front(k,s,lo+1,dep),edge(k,s,j-1)+.9); face=lambda s,y:inv(k,s,max(y,lo+.5)); nl=len(lv)-1
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; m=(a+c)/2; h=(c-a)/2; f=on_wall(k,m); d0=df(m)
        if any(k_==k and abs(s_-m)<h+w_ and y0<hi and y1>lo for k_,s_,w_,y0,y1 in STRIP): sk|={(i,q) for q in range(nl)}; continue
        dead=False
        for q in range(nl):
            d1=face(m,lv[q]); x,z=f(0,(d0+d1)/2)
            if dead or d1-d0<4.5 or any(abs(s_-m)<h+w_ and lv[q+1]>y_ for s_,w_,y_ in cut) or taken(x,z,h,lv[q],lv[q+1]) or hit(f,-h-.4,h+.4,d0-.6,d1-.5,lv[q]+.1,lv[q+1]+.6): sk.add((i,q)); dead=True      # nothing stands on a missing floor
    if len(sk)==n*nl: return None
    top_=[max([q for q in range(nl) if (i,q) not in sk],default=-1) for i in range(n)]
    n_=len(P); stack(name,b,s0,s1,lv,df,face,bay=bay,style=style or streets(name),open=open,skip=sk,lit=lit,ledge=ledge,**kw); thick(n_)
    for i in range(n):                                   # a lid on the bays that stop short, and the mess on every front
        q=top_[i]
        if q<0: continue
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; m=(a+c)/2
        if q<nl-1: d0=df(m); D=face(m,lv[q+1])-d0+.8; f=on_wall(k,m,d0); w=math.dist(b.at(a,df(a)),b.at(c,df(c))); bx('slab',f'{name}.{i}.{q+1}.lid',f,0,D/2,lv[q+1]-.8,lv[q+1],w+.05,D,on=[f'{name}.{i}.{q}.wall'],mat=2,col=PAVE,g=kw.get('grp') or name); roof(f,w-.5,lv[q+1],1.,D-2,f.yw,P[-1]['dist'],rn,4)
        if look:
            for r in range(q+1):
                key=STK[name]['pt'].get((i,r))
                if key and rn.random()<.8: (px,pz),nn,yw,y0,y1=key; g_=F(px,pz,yw); w=math.dist(b.at(a,df(a)),b.at(c,df(c))); st=(style or streets(name))(i,r); v=dict(L=ledge,F=0.,H=ledge+3.5).get(st); (v is not None and y1-y0>7) and mess(g_.by(w/2,0),w,y0+(4.4 if v else 7.),y1-1.,v,where(px,y0,pz),rn,kind)
    return name
def streets(seed,w=(.40,.34,.20,.06)):
    def f(i,j): r=random.Random(f'{seed}.{i//3}.{j}').random(); return 'L' if r<w[0] else 'F' if r<w[0]+w[1] else 'H' if r<w[0]+w[1]+w[2] else 'B'
    return f
