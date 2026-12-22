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
_A=[]; _BARS={}
def _index():
    Q=[]
    for q in P:
        if q['kind']=='x-haunch' or q['id'].startswith(('zero.','ridge.')): continue
        if q['kind']!='raker' or not q.get('ends3'): Q.append(q); continue
        a,b=q['ends3']; key=(q['id'],tuple(a),tuple(b))
        if key in _BARS: Q+=_BARS[key]; continue
        n0=len(Q); n=max(1,round(math.dist(a,b)/2.5)); t=max(q['size'][1:]); yw=math.degrees(math.atan2(-(b[2]-a[2]),b[0]-a[0])); d=[abs(b[i]-a[i])/n for i in range(3)]      # a slanted brace is where its two ends say: a row of short boxes along it, not one long level bar
        for i in range(n): Q.append(dict(id=q['id'],c=[a[j]+(b[j]-a[j])*(i+.5)/n for j in range(3)],size=(math.hypot(d[0],d[2])+t,d[1]+t,t),yaw=yw))
        _BARS[key]=Q[n0:]
    c=np.array([q['c'] for q in Q]); h=np.array([q['size'] for q in Q])/2; a=np.radians([q['yaw'] for q in Q]); _A[:]=[c,h,np.cos(a),np.sin(a),np.hypot(h[:,0],h[:,2]),[q['id'] for q in Q]]
def hit(f,u0,u1,v0,v1,y0,y1,pad=.25,keeps=True,why=False,deep=2.,step=1.6,but=None):
    """does this box touch anything already built, or a kept space? (sample points about 1.6 m apart)"""
    if not _A: _index()
    c,h,ca,sa,r,ids=_A; g=lambda a,b:np.linspace(a,b,max(2,int((b-a)/step)+1)); U,V=np.meshgrid(g(u0,u1),g(v0,v1)); X=(f.x+f.tx*U-f.tz*V).ravel(); Z=(f.z+f.tz*U+f.tx*V).ravel(); mx,mz=f((u0+u1)/2,(v0+v1)/2); R_=math.hypot(u1-u0,v1-v0)/2
    if max(abs(X).max(),abs(Z).max())>249: return 'edge'
    m=(c[:,1]+h[:,1]>y0+pad)&(c[:,1]-h[:,1]<y1-pad)&(np.hypot(c[:,0]-mx,c[:,2]-mz)<r+R_)
    for i in np.nonzero(m)[0]:
        if but and ids[i].startswith(but): continue
        dx,dz=X-c[i,0],Z-c[i,2]
        if (((abs(dx*ca[i]-dz*sa[i])<h[i,0]-pad)&(abs(dx*sa[i]+dz*ca[i])<h[i,2]-pad)).any()): return ids[i]
    for nm,x0,x1,b0,b1,z0,z1 in KEEP:                    # the city's two gates and the lift towers (lifts.py, another helper's) count for everybody
        if nm.startswith(('the road tunnel','the lifts of','the porters stair','the small rooms of')) and y0<b1-.3 and y1>b0+.3 and ((X>x0)&(X<x1)&(Z>z0)&(Z<z1)).any(): return nm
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
    return all(float(ground(*f(u,-v)))>y-1.2 for u in (-w*.45,0,w*.45) for v in (.4,walk+.7))       # and room to pass outside the wares
def rock_from(x,z,yaw,y,v0=-14.,v1=14.):
    """how far along v (into the hill) from x,z the real rock first stands as high as y. None if it never does"""
    a=math.radians(yaw); v=np.arange(v0,v1,.5); at=lambda v:height(x+math.sin(a)*v,z+math.cos(a)*v)[0]>=y-.01; i=np.nonzero(at(v))[0]
    if not len(i): return None
    if i[0]==0: return float(v[0])
    w=np.arange(v[i[0]-1]+.05,v[i[0]]+.01,.05); return float(w[np.nonzero(at(w))[0][0]]) if at(w).any() else float(v[i[0]])      # by the half metre first: height() looks along all the walls for each place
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
keep('the small rooms of the west gorge stair',-176.9,-169.,76.,150.4,-176.4,-171.9); keep('the porters stair at the station',197.,204.2,-3.,32.,10.,19.8); keep('the road tunnel in the west',-250,-223,-.7,12.8,171.,186.6); keep('the road tunnel in the east',216,250,-.6,12.7,122.,138.); keep('the lifts of tower B',161.5,168.2,80.,148.5,-165.5,-153.5); keep('the lifts of tower C',161.5,168.2,80.,148.5,-192.5,-181.5); keep('the lifts of tower D',163.5,168.8,80.,205.,-234.,-224.)      # the city's two gates, since 22 December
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
    for q in P:                                              # the leaning posts of the great arch: 2 m clear of each
        if not q['id'].startswith('arch.post') or not q.get('ends3') or math.hypot(q['c'][0]-f.x,q['c'][2]-f.z)>40: continue
        (ax,ay,az),(bx_,by,bz)=sorted(q['ends3'],key=lambda e:e[1])
        for y in np.linspace(max(y0,ay),min(y1,by),4) if max(y0,ay)<min(y1,by) else ():
            t=(y-ay)/(by-ay)
            if (np.hypot(X-ax-(bx_-ax)*t,Z-az-(bz-az)*t)<q['size'][1]/2+2.).any(): return q['id']
    return None
# ---- stairs and links that are pieces, with a weight of their own: the drawing is the stairs helper's (stairs.py), steps of 18 cm at the most, rails that hold a man
import stairs as ST
OPEN=dict(rail='open',step=(.24,.23,.22),hand=(.36,.09,.06))
def realflight(id,A,B_,y0,y1,w,on,dd,rails=(),col=(.24,.23,.22),clear=(),ends=None,**k):
    """a flight of steel steps from A=(x,z) on the rim of the lower landing to B_ on the rim of the upper one"""
    L=math.dist(A,B_); ux,uz=(B_[0]-A[0])/L,(B_[1]-A[1])/L; yw=math.degrees(math.atan2(-uz,ux)); a=math.radians(yw); f=ST.Fr(A[0],A[1],yw,(math.sin(a),math.cos(a))); n=max(2,math.ceil((y1-y0)/.178-1e-6))
    ST.flight(f,id,(0.,0.),(L,0.),y0,y1,w,n,id.rsplit('.',1)[0] if '.f' in id else id,dd,list(on),dict(OPEN,step=col),rails,waist=.2,**{**dict(strong='steel',rho=6.,fix=list(on),clear=list(clear)),**k}); ST.LOG.pop(); WALK.append(((A[0]+B_[0])/2,(y0+y1)/2,(A[1]+B_[1])/2,L/2,w/2,yw,dd,id)) if '.f' not in id else None
    return n,L/(n-1)
def realrail(id,p,q,y0,y1,on,dd,col=(.36,.09,.06),h_=1.1):
    """a rail, 1.1 m high unless said, from p to q (x,z), a real piece in lengths of about 2 m, each on the piece it guards"""
    L=math.dist(p,q); n=max(1,round(L/2.2)); yw=math.degrees(math.atan2(-(q[1]-p[1]),q[0]-p[0]))
    for i in range(n):
        a,b=((p[0]+(q[0]-p[0])*t,y0+(y1-y0)*t+h_,p[1]+(q[1]-p[1])*t) for t in ((L*i/n+.03)/L,(L*(i+1)/n-.03)/L)); add('flight',f'{id}{i}.rail',((a[0]+b[0])/2,(a[1]+b[1])/2-h_/2,(a[2]+b[2])/2),(math.dist(a,b),h_,.08),yw,on=[on],g=id.split('.rl')[0],dist=dd,ends3=(a,b),truss=True,strong='steel',rho=1.2)
    for h,r in ((h_,.035),(.75,.018),(.42,.018)): pipe((p[0],y0+h,p[1]),(q[0],y1+h,q[1]),r,col)
    for i in range(max(1,round(L/1.3))+1): t=i/max(1,round(L/1.3)); x,y,z=p[0]+(q[0]-p[0])*t,y0+(y1-y0)*t,p[1]+(q[1]-p[1])*t; pipe((x,y-.05,z),(x,y+h_,z),.025,col)
def stairlevels(y0,y1,rise=3.2,ys=None):
    if ys: return [y0]+list(ys)
    n=max(1,math.ceil((y1-y0)/rise-1e-6)); return [y0+(y1-y0)*i/n for i in range(n+1)]
import re
STOPS={}; SPANS=[]; _BIG=[0,None,None]
def solid(pts,big=1.4):
    """does one of these points lie in a big painted block? hit() knows only built pieces, and a stair went up inside the abutment of a bridge"""
    if _BIG[0]!=len(DR): B_=[(*r[1],*(v/2 for v in r[2]),math.cos(math.radians(r[3] or 0)),math.sin(math.radians(r[3] or 0))) for r in DR if r is not None and r[0]==0 and min(r[2])>big and max(r[2])>5.]; G_=[(*r[1],*r[2],r[3]) for r in DR if r is not None and r[0]==2 and r[3]>.2 and math.dist(r[1],r[2])>5.]; _BIG[:]=[len(DR),np.array(B_,float).reshape(-1,8),np.array(G_,float).reshape(-1,7)]
    R,G_=_BIG[1:]
    for x,y,z in pts:
        dx,dz=x-R[:,0],z-R[:,2]; i=np.flatnonzero((abs(dx*R[:,6]-dz*R[:,7])<R[:,3])&(abs(dx*R[:,7]+dz*R[:,6])<R[:,5])&(abs(y-R[:,1])<R[:,4]))
        if len(i): return 'painted block at %d %d %d'%tuple(R[i[0],:3])
        p=np.array((x,y,z)); d=G_[:,3:6]-G_[:,:3]; t=np.clip(((p-G_[:,:3])*d).sum(1)/np.maximum(1e-9,(d*d).sum(1)),0,1); i=np.flatnonzero(np.linalg.norm(G_[:,:3]+t[:,None]*d-p,axis=1)<G_[:,6]+.65)
        if len(i): return 'a big pipe at %d %d %d'%tuple(G_[i[0],:3])
def stairplan(k,m,yl,LW=1.5,tread=.27,out=2.65,deep=3.,wide=1.,flip=1.):
    """where a folding stair in the middle of m can stand, from the bottom up, as many landings as find room. All of it lies in one straight frame, for along a bent wall the inner side of a curve is shorter and the flights came out at half their length.
    d is the depth into the hill. e[q]: how far out the rock stands behind flight q, over its whole length and height"""
    H=max(b-a for a,b in zip(yl,yl[1:])); run=(math.ceil(H/.178-1e-6)-1)*tread+LW; f=on_wall(k,m,0.); a,b=f(1.,0.),B[k].at(m+1.,0.); su=1. if (a[0]-f.x)*(b[0]-f.x)+(a[1]-f.z)*(b[1]-f.z)>0 else -1.; su*=flip; h2=run/2-LW/2; e=[]; back=[]; w_=LW/2
    if any(k_==k and abs(m-m_)<(run+LW)/2+r_+.3 and yl[0]<b_ and yl[-1]>a_ for k_,m_,r_,a_,b_ in SPANS): STOPS[(k,round(m,1))]=(0,yl[0],['another stair']); return dict(n=0,run=run,f=f,su=su,h2=h2,e=[],back=[],foot=[])
    V_=np.arange(-6.,6.1,1.); sn,cs=math.sin(math.radians(f.yw)),math.cos(math.radians(f.yw))
    def rocks(uy):                                           # many places in one go: how far into the hill the rock first stands as high as y. At the foot the street itself is rock at that height, 40 m out: the wall is where it stands a metre over it. And the last landing lies level with the street above, not over it
        yy=[min(max(y+.15,yl[0]+1.),yl[-1]-.3) for _,y in uy]; d=[inv(k,m,y) for y in yy]; o=np.array([f(u,d_) for (u,_),d_ in zip(uy,d)]); yv=np.array(yy)-.01; at=lambda v:np.maximum(height(o[:,:1]+sn*v,o[:,1:]+cs*v)[0],ground(o[:,:1]+sn*v,o[:,1:]+cs*v))>=yv[:,None]      # ground() is the rock as drawn, on a grid of 2 m: at a wall's foot it stands up to 0.8 m further out
        # first by the metre, then halved five times: one place in height() costs a look along all the walls
        I_=at(np.repeat(V_[None],len(uy),0)); k_=I_.argmax(1); hi_=V_[k_]; lo_=np.where(k_>0,hi_-1.,hi_)
        for _ in range(5): mid=(hi_+lo_)/2; w_i=at(mid[:,None])[:,0]; hi_=np.where(w_i,mid,hi_); lo_=np.where(w_i,lo_,mid)
        return [d_+float(v) if i_.any() else None for d_,i_,v in zip(d,I_,hi_)]
    foot=rocks([(run/2*su+u,yl[0]) for u in (-w_,0,w_)])
    if None not in foot:                                     # and at its foot nothing stands where one steps on
        l=f.by(su*run/2,max(foot)); no=hit(l,-w_-.1,w_+.1,-out,-.3,yl[0]+.3,yl[0]+2.2,keeps=False) or solid([(*l(0,-v)[:1],yl[0]+1.,l(0,-v)[1]) for v in (.6,out-.6)])
        if no: STOPS[(k,round(m,1))]=(0,yl[0],['at the foot: %s'%no]); foot=[None]
    for q,y2 in enumerate(yl[1:] if None not in foot else ()):
        sg=su*(1 if q%2 else -1); y=yl[q]; r=rocks([(sg*u,y+(y2-y)*max(0.,min(1.,(u+h2)/(2*h2)))) for u in np.linspace(-h2-LW,h2+LW,17)]+[(sg*run/2+u,y2) for u in (-w_,-w_/2,0,w_/2,w_)]); r,b_=r[:17],r[17:]
        if None in r+b_: break
        e.append(min(r)); back.append(max(b_))
        g=f.by(0.,e[-1]); l=f.by(sg*run/2,e[-1]); late=e[-1]-min(e[-3:])
        why=[x if isinstance(x,str) else n_ for n_,x in (('edge',max(abs(l.x),abs(l.z))>246),('shut',shut_in(l,y2,LW)),('leans back %.1f'%(back[-1]-e[-1]),back[-1]-e[-1]>deep),('landing in',(lambda h_:h_ and 'landing in '+h_)(hit(l,-w_-.1,w_+.1,-out-late,-.4,y2-.6,y2+2.4,keeps=False,pad=.12,step=.35))),('flight in',(lambda h_:h_ and 'flight in '+h_)(hit(g,-h2,h2,-out-late,-.3,y+.2,y2+2.,keeps=False,pad=.12,step=.35))),('painted',solid([(*g(u,-v)[:1],y+(y2-y)*(sg*u+h2)/(2*h2)+1.,g(u,-v)[1]) for u in np.linspace(-h2,h2,5) for v in (.6,out-.6)]+[(*l(0,-v)[:1],y2+1.,l(0,-v)[1]) for v in (.6,out-.6)])),('a duct',any(near_duct(*g(u,-out/2)[:1],y+(y2-y)*(sg*u+h2)/(2*h2)+1.,g(u,-out/2)[1],out/2+1.) for u in np.linspace(-h2-w_,h2+w_,6))),('wall stair',stairhit(l,LW+wide,out*2+wide-1.,y2-.6,y2+2.4))) if x]
        if why: STOPS[(k,round(m,1))]=(q,round(y2,1),why); e.pop(); back.pop(); break
    for q in range(len(e)-2,-1,-1): e[q]=min(e[q],e[q+1])      # going up it steps back with the rock and never out again, so that the lanes stay beside each other
    n=len(e)
    if None in foot: n=0
    return dict(n=n,run=run,f=f,su=su,h2=h2,e=e,back=back,foot=foot)
def stairclear(k,m,yl,LW=1.5,out=2.65,deep=3.,flip=1.): p=stairplan(k,m,yl,LW,out=out,deep=deep,flip=flip); return p['n'],p['run']
def cliffstair(id,k,m,y0,y1,rn,rise=3.2,ys=None,LW=1.5,out=2.65,lanew=1.15,foot=None,deep=3.,wide=1.,flip=1.,high=False):
    """a steel stair up bare rock, that folds: every landing is a slab let into the cliff and bolted, 1.5 m long and two lanes deep, and the flights go from rim to rim, up on the outer lane, on on the inner one, so nobody hits his head at the turn. Steps of 18 cm at the most"""
    yl=stairlevels(y0,y1,rise,ys); p=stairplan(k,m,yl,LW,out=out,deep=deep,wide=wide,flip=flip); print('stair',id,'landings',p['n'],'of',len(yl)-1,STOPS.get((k,round(m,1)))) if p['n']<len(yl)-1 and not re.match(r'u\.cl[WE]',id) else 0; [print('   WHY',id,a_,b_) for a_,b_ in sorted(STOPS.items(),key=lambda t:-t[1][0])[:14]] if os.environ.get('WHY')=='1' and not re.match(r'u\.cl[WE]',id) else 0; STOPS.clear(); n,run,f,su,h2,e=(p[x] for x in ('n','run','f','su','h2','e')); dd=None
    if n<1: return 0
    SPANS.append((k,m,(run+LW)/2,yl[0],yl[n])); at_=lambda q:(e[max(0,q-2)]-out+.05+lanew/2) if q%2==0 else e[q-1]-out+.15+lanew*1.5      # where the rock steps back the stair follows late: the inner lane only as far as the rock is open at the landing it starts from, the outer lane one more behind, or it would run into the flight below
    prev=foot or f'{id}.foot'; b=max(p['foot'])+1.; c=e[0]-out; l=f.by(su*run/2,0.); bx('slab',prev,l,0,(b+c)/2,y0-.35,y0+.02*(not foot),LW,b-c,on='rock',mat=2,col=PAVE,g=prev,dist=18,cliff=(k,m+run/2),strong='steel',walk=high)
    if high: rail(l,-LW/2,LW/2,c+.05,y0,18,(.36,.09,.06)); rail2(l,c,e[0]-.1,su*(LW/2-.05),y0,18,(.36,.09,.06)); rail2(l,e[0]-out+.2+lanew,e[0]-.1,-su*(LW/2-.05),y0,18,(.36,.09,.06))      # it hangs high on the wall, for the stair comes down to it from above: rails on every side but that of its flight
    for q in range(n):
        y,y2=yl[q],yl[q+1]; s_=1 if q%2 else -1; sg=su*s_; l=f.by(sg*run/2,0.); b=p['back'][q]+1.; c=min(at_(q),at_(q+1) if q+1<n or id.startswith(('u.clW','u.clE')) else at_(q))-lanew/2-.05; lane_=at_(q)
        i_=bx('slab',f'{id}.{q}',l,0,(b+c)/2,y2-.35,y2,LW,b-c,on='rock',mat=2,col=STONE,g=f'{id}.{q}',walk=True,cliff=(k,m+s_*run/2),strong='steel'); dd=P[-1]['dist']; rail(l,-LW/2,LW/2,c+.05,y2,dd,(.36,.09,.06)); rail2(l,c,e[q]-.1,sg*(LW/2-.05),y2,dd,(.36,.09,.06))
        if b-c>6.4 and q>0:                                   # it reaches more than 5.4 m out of the rock: a steel prop from under its outer lane back down to the cliff
            yb=y2-.35-2.6; vr=max(rock_at(l,i,yb+.5,c,b+2.) for i in (-.4,0,.4)); v0=min(c+2.2,vr-.5)      # f runs along the wall's foot, and the rock up here can lie 80 m behind it
            if vr<b+1.: bx('foundation',f'{id}.pad{q}',l,0,vr+.45,yb-.5,yb+.5,.9,1.4,on='rock',mat=0,col=CONC,g=f'{id}.{q}',dist=dd,cliff=(k,m+s_*run/2)); w0,w1=l(0,vr-.22),l(0,v0); add('raker',f'{id}.prop{q}',((w0[0]+w1[0])/2,(yb+y2-.4)/2,(w0[1]+w1[1])/2),(math.dist((w0[0],yb,w0[1]),(w1[0],y2-.4,w1[1])),.3,.3),0,on=[f'{id}.pad{q}'],mat=3,col=(.14,.13,.12),g=f'{id}.{q}',dist=dd,ends3=((w0[0],yb,w0[1]),(w1[0],y2-.4,w1[1])),pin=[f'{id}.pad{q}',i_],strong='steel')
            else: print('stair',id,q,'reaches %.1f m out, and no rock for a prop'%(b-c-1.))
        A_,C_=f(-sg*h2,lane_),f(sg*h2,lane_); realflight(f'{id}.f{q}',A_,C_,y,y2,lanew,[prev,i_],dd,clear=['bolt.*']); a=math.radians(P[-1]['yaw']); t_=(math.sin(a),math.cos(a))
        for v in (-1,1): a_,c_=((o[0]+t_[0]*v*lanew/2,o[1]+t_[1]*v*lanew/2) for o in (A_,C_)); pipe((a_[0],y+1.,a_[1]),(c_[0],y2+1.,c_[1]),.05,(.36,.09,.06)); pipe((a_[0],y-.1,a_[1]),(c_[0],y2-.1,c_[1]),.1,(.36,.09,.06))
        if q%3==0: o=l.by(0.,e[q]); db(o,0,-.6,y2+2.5,y2+2.6,2.,3.4,3,(.42,.10,.07),dist=dd); lamp(*[o(0,-.8)[0],y2+2.2,o(0,-.8)[1]],i=2.6,d=dd); lantern(*[o(.6,-1.6)[0],y2+2.2,o(.6,-1.6)[1]],.22,i=1.2,d=dd)
        prev=i_
    return n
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
