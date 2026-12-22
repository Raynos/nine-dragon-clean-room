"""THE UPPER CITY: everything above about +12 m, and the houses against the cliff behind the street at 0.
Heights are metres above the start. Positions are read from the ground and the skeleton, so the city follows them if they move.
Every name starts with u. and every building is a group of its own. UP=bridge,carp python3 scene.py builds only those parts."""
from kit import *
import skeleton as K
import kit, os
begin('upper')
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
def house(name,f,w,dep,y,nf,on='rock',shop=True,dist=None,strong=None,col=None,lit=.45,kind='old',rn=None,fh=3.,top='roof',mat=1,back=False,dens=1.1,g=None):
    """one house: its front is the line v=0 of the frame, and it stands behind it"""
    rn=rn or random.Random(name); h=nf*fh+.5; id=bx('shell',name,f,0,dep/2,y,y+h,w,dep,on=on,mat=mat,col=col or rn.choice(HOME),em=lit,g=g or name,dist=dist,strong=strong or ('timber' if nf<=4 else 'rc'),seed=rn.randrange(9999)); dd=P[-1]['dist']
    if shop: db(f,0,-.14,y,y+3.5,w-.3,.3,8,WOOD,p=(max(2.,(w-.3)/max(1,round(w/3.6))/1.),),dist=dd,seed=rn.randrange(999)); street_things(f,w,y,0,h+4,f.yw,dd,rn)
    y0=y+(3.9 if shop else .3)
    if h>4.5: grow(f,w,y0,y+h-.3,0,f.yw,dd,rn,dens); mess(f,w,y0,y+h-.2,0,dd,rn,kind)
    if back: b=f.by(0,dep,180); grow(b,w,y0,y+h-.3,0,b.yw,dd,rn,.8); mess(b,w,y0,y+h-.2,0,dd,rn,kind,False)
    if top=='roof': roof(f,w,y+h,0,dep,f.yw,dd,rn,nf)
    elif top=='pitch': pitch(f,0,dep/2,y+h,w+1.,dep+1.4,min(3.4,dep*.38),dd)
    return id
def pitch(f,u,v,y,L,D,h,dd,col=(.13,.16,.15),n=5,ridge=True):
    """a steep tiled roof, drawn as steps: ridge along u"""
    for q in range(n): db(f,u,v,y+h*q/n,y+h*(q+1)/n+.04,L-.12*q,D*(1-(q+.25)/n)+.25,3,tuple(c*(1+.06*(q%2)) for c in col),dist=dd)
    if ridge: db(f,u,v,y+h-.02,y+h+.35,L+.3,.42,3,(.20,.09,.06),dist=dd)
def lane(name,k,s0,s1,off,w,y,step=8.,keepclear=True,lit=True):
    """a paved street on a shelf: off(s) is how far behind the wall's foot its near edge runs"""
    b=B[k]; n=max(1,round((s1-s0)/step))
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; pa,pc=(b.at(q,off(q)+w/2) for q in (a,c)); m=((pa[0]+pc[0])/2,(pa[1]+pc[1])/2)
        if max(abs(m[0]),abs(m[1]))>247: continue
        L_=math.dist(pa,pc)/2; yq=math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0]); off_=[1 for u in (-.8,0,.8) for v in (-.4,.4) if float(ground(m[0]+u*L_*math.cos(yq)+v*w*math.sin(yq),m[1]-u*L_*math.sin(yq)+v*w*math.cos(yq)))<y-1.5]
        if len(off_)>1: continue                             # past the edge of the rock: no street there
        add('slab',f'{name}{i}',(m[0],y-.3,m[1]),(math.dist(pa,pc)+1.1,.75,w),math.degrees(math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0])),on='rock',mat=2,col=PAVE,g=f'{name}{i}',walk=True)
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
# ================================================================================================ 1. Goodnight Bridge
def crossing(x0,x1): return [q for q in sorted({f'arch.deck{int((x+172.5)//23)+1}' for x in (x0,x1)}) if q in IX]
STUDIO=(-34.2,34.2,95.,107.)                             # Shing's studio: x edges, floor, roof of the great stage
def bridge():
    Y,zc=K.ADECK,K.AZ; rn=random.Random('goodnight'); N=F(0,zc,0); S=F(0,zc,180); fr_=3.25; dep=6.3                 # N: houses on the far side, S: houses on the start's side; both front the street
    for f,sg in ((N,1),(S,-1)):                          # f(u,v): v=0 is the middle of the street
        x=-169.; q=0
        while x<157:
            w=rn.choice((5.6,6.4,7.4,8.6,10.)); xm=x+w/2; inn=STUDIO[0]-2<xm<STUDIO[1]+2; g=f.by(xm if sg>0 else -xm,fr_); zz=zc-sg*0
            if x+w>158: break
            if (sg<0 and False) or (f is S and -9.6<xm<2.4) and False: x+=2; continue
            north=g(0,3)[1]<zc
            if north and x<1.8 and x+w>-9.4: x=2.; continue                       # the covered way to the White Wards comes in here
            if inn: x+=2.; continue
            if abs(xm+104)<7 or abs(xm+62)<7 or abs(xm-66)<7 or abs(xm-112)<7: x+=2.; continue                         # the four gate houses
            if rn.random()<.09 and not inn: x+=rn.uniform(3.5,6); lamp(*[g(0,2)[0],Y+4,g(0,2)[1]],i=4,d=17); q+=1; continue
            nf=1 if inn else rn.choice((2,2,3,3,4,4,5)); d_=dep if not inn else 3.2
            hh=nf*3+.5
            if not (north and q==26) and not hit(g,-w/2,w/2,.1,d_,Y,Y+hh): house(f'u.bridge{"N" if north else "S"}{q}',g,w-.25,d_,Y,nf,on=crossing(x,x+w),dist=17,strong='steel' if nf>4 else 'timber',rn=random.Random(f'gb{sg}{q}'),back=True,kind='shop' if rn.random()<.3 else 'old',lit=.6,dens=1.25,top='pitch' if (rn.random()<.45 and not inn) else ('none' if inn else 'roof'))
            q+=1; x+=w+(0. if rn.random()<.6 else rn.uniform(.8,1.8))
    # four gate houses: two houses, a slab across both, and rooms on it, all cast together: the street goes through underneath
    for q,(x,nf) in enumerate(((-104,5),(-62,6),(66,6),(112,5))):
        G=f'u.gate{q}'; red=q in(1,2); g=N.by(x,0)
        for f,sg in ((N,1),(S,-1)): house(f'{G}.{"N" if sg>0 else "S"}',f.by(x*sg,fr_+.1),9.6,6.1,Y,2,on=crossing(x-4.5,x+4.5),dist=17,strong='steel',rn=random.Random(f'gate{q}{sg}'),back=True,lit=.6,top='none',mat=11 if red else 1,col=RED if red else (.30,.27,.22),g=G)
        bx('slab',G+'.deck',g,0,0,Y+6.5,Y+7.3,10.2,19.1,on=[G+'.N',G+'.S'],mat=0,col=(.30,.24,.19),g=G,dist=17,walk=True); y=Y+7.3; h=3.*(nf-3)
        bx('shell',G+'.over',g,0,0,y,y+h,9.,17.6,on=[G+'.deck'],mat=11 if red else 1,col=RED if red else (.28,.22,.17),em=.75,g=G,dist=17,strong='timber'); pitch(g.by(0,0,90),0,0,y+h,19.,10.6,3.4,17,(.10,.15,.14),6); w2=g.by(0,0,90); bx('shell',G+'.lantern',g,0,0,y+h,y+h+5.4,5.,6.,on=[G+'.over'],mat=11,col=RED if red else WOOD,em=1.,g=G,dist=17,strong='timber') if red else None; pitch(w2,0,0,y+h+5.4,8.,7.,2.4,17,(.10,.15,.14)) if red else None
        for e in (-1,1):
            for u in (-2.2,0,2.2): lantern(x+e*4.9,Y+5.6,zc+u,.36,d=17)
            db(g,e*4.75,0,Y+7.8,Y+9.8,5.2,.3,4,NEON[(q*2+e)%4],90,dist=17,seed=q*9+e)
    # Shing's studio, over the crown: columns on both edges of the deck, steel trusses across, the stage on them, and the round lit house on top
    x0,x1,y0,y1=STUDIO; n=12; st=(.16,.13,.10); G='u.studio'
    dx=(x1-x0-1.2)/n
    for i in range(n+1):                                 # thirteen frames: a fin at each side of the street, a deep beam across, cast in one with the floor
        x=x0+.6+dx*i
        for e in (-1,1): bx('wall',f'{G}.fin{i}.{e}',N,x,e*6.6,Y,y0-2.,5.4,.4,yaw=90,on=crossing(x,x),col=(.34,.30,.26),g=G,dist=17,strong='steel')
        bx('beam',f'{G}.cross{i}',N,x,0,y0-2.,y0-.02,18.6,.6,yaw=90,on=[f'{G}.fin{i}.-1',f'{G}.fin{i}.1'],col=(.32,.28,.24),g=G,dist=17,strong='steel')
        if i<n:
            xm=x+dx/2; bx('slab',f'{G}.floor{i}',N,xm,0,y0-.02,y0+.28,dx+.02,18.6,on=[f'{G}.cross{i}',f'{G}.cross{i+1}'],mat=2,col=PAVE,g=G,dist=17,walk=True,strong='steel')
            for f,sg in ((N,1),(S,-1)):
                if sg>0 and -9.6<xm<1.8: continue        # the covered way to the White Wards
                g=f.by(xm*sg,fr_+.6); house(f'u.stall{i}.{"N" if sg>0 else "S"}',g,dx-1.1,4.6,Y,1,on=crossing(xm,xm),dist=17,rn=random.Random(f'stall{i}{sg}'),lit=.7,top='none',strong='timber')
    bx('shell',f'{G}.stage',N,0,0,y0+.28,y1,x1-x0-2.4,17.,on=[f'{G}.floor{i}' for i in range(n)],mat=9,col=(.33,.24,.14),em=.85,g=G,dist=17,strong='steel',rho=1.2)          # one great empty hall: walls, a roof and a balcony, no floors between

    bx('slab',f'{G}.roof',N,0,0,y1,y1+.3,x1-x0-.6,18.6,on=[f'{G}.stage'],mat=2,col=PAVE,g=G,dist=17,walk=True,strong='steel')
    for y in (y0+.2,y1-.5): [db(N,0,e*8.75,y-.3,y+.5,x1-x0-1.4,.5,13,(1.,.55,.16),em=1.7,dist=17) for e in (-1,1)]
    for i in range(0,n+1,2):
        x=x0+.6+(x1-x0-1.2)*i/n
        for e in (-1,1): db(N,x,e*8.75,y0,y1+1.4,.8,.7,0,(.35,.16,.07),dist=17); lamp(x,y1-2,zc+e*11,(1.,.6,.25),9,17,24.)
    cx=0.; bx('shell',f'{G}.office',N,cx,0,y1+.3,128.,11.6,11.6,on=[f'{G}.roof'],mat=9,col=(.40,.26,.10),em=.9,g=G,dist=17,strong='steel',rho=2.4)
    for i in range(20):                                  # the round front of it
        a=2*math.pi*(i+.5)/20; r=9.6; L=2*r*math.tan(math.pi/20)
        for q in range(5): y=y1+.5+q*4.1; dress((cx+r*math.cos(a),y+2.,zc+r*math.sin(a)),(L,3.5,.3),90-math.degrees(a),9,(.40,.26,.10),em=.95,dist=17); dress((cx+(r+.5)*math.cos(a),y+3.95,zc+(r+.5)*math.sin(a)),(L+.4,.55,1.5),90-math.degrees(a),0,(.42,.17,.07),dist=17)
        dress((cx+(r+.4)*math.cos(a),128.6,zc+(r+.4)*math.sin(a)),(L+.2,1.1,.4),90-math.degrees(a),13,(1.,.45,.10),em=2.4,dist=17)
        if i%4==0: lamp(cx+(r+4)*math.cos(a),120,zc+(r+4)*math.sin(a),(1.,.55,.2),11,17,26.)
    for q in range(6): r=9.8-q*1.7; [dress((cx+r*.5*math.cos(a),128.9+q*.9,zc+r*.5*math.sin(a)),(r*.72,.95,r),90-math.degrees(a),3,(.10,.15,.14),dist=17) for a in np.linspace(0,math.pi*2,9)[:-1]] if r>1 else None
    pipe((cx,133,zc),(cx,141,zc),.16,(.3,.3,.3)); ball(cx,141.3,zc,.5,(1.,.1,.06),3.); lamp(cx,141,zc,(1.,.1,.06),5,17)
    for i,ch in enumerate((3,4,5)): db(N,-26+i*7,-9.3,y1+1.5,y1+7.,5.4,.35,4,(1.,.14,.55) if i%2 else (1.,.42,.10),dist=17,seed=40+i)
    # the giant screen: cloth on a steel frame below the deck, on the start's side, clear of the White Wards behind it
    sx0,sx1,sy0,sy1=17.,55.,60.,83.4; z=zc+10.5; fr=(.10,.10,.11); SC=(sx0+sx1)/2,(sy0+sy1)/2
    for x in np.linspace(sx0,sx1,6): pipe((x,Y-.6,zc+9.8),(x,sy0-.6,z),.16,fr); pipe((x,Y+.2,zc+9.7),(x,Y+.2,z+1.2),.12,fr)
    for y in (sy0-.5,sy1+.5): pipe((sx0-.4,y,z),(sx1+.4,y,z),.22,fr)
    pic=lambda x_,y_,w,h,c,e,dz=.12: DR.append((4,(SC[0]+x_,SC[1]+y_,z+.1+dz),(w,h,.10),0,13,c,e,(),17,None))
    dress((SC[0],SC[1],z+.05),(sx1-sx0,sy1-sy0,.12),0,13,(.16,.34,.44),em=1.0,dist=17)
    pic(0,-11,11,6,(.95,.62,.12),1.1,.10); pic(0,-1,6.2,8.,(.95,.70,.52),1.15,.2); pic(0,5.2,6.6,4.2,(.05,.04,.05),.3,.26); pic(0,-1.4,5.4,6.6,(1.,.74,.56),1.2,.32); pic(-2.3,.7,1.,.42,(.03,.03,.04),.2,.5); pic(2.3,.7,1.,.42,(.03,.03,.04),.2,.5); pic(-2.3,2.,1.3,.22,(.06,.04,.04),.2,.5); pic(2.3,2.,1.3,.22,(.06,.04,.04),.2,.5); pic(0,-4.1,2.5,1.1,(.75,.10,.10),1.,.5); pic(0,-3.8,2.2,.55,(1.,1.,.96),1.3,.58); pic(0,-1.4,.55,1.1,(.9,.6,.44),1.,.45)
    for q in range(5): db(F(0,z+.3,0),sx1-2.3,0,sy1-1.6-(q+1)*3.9,sy1-1.8-q*3.9,3.,.1,4,(1.,.85,.3),dist=17,seed=60+q)
    for q in range(3): [lamp(sx0+5+q*14,SC[1]+u,z+9,(.45,.72,1.),13,17,34.) for u in (-7,7)]
    # the street itself
    for q in range(34):
        x=-166+q*9.6
        for u in (-1.5,1.5): lantern(x+rn.uniform(-1,1),Y+4.4-abs(u)*.2,zc+u*1.4,.3,i=1.6,d=17) if q%2 or abs(u)>1 else None
        rope((x,Y+4.9,zc-3.3),(x+3,Y+4.9,zc+3.3),.7,.03)
    people(N,-165,158,-2.7,2.7,Y,110,rn)
    for q in range(26): x=rn.uniform(-160,150); e=rn.choice((-1,1)); f=N.by(x,e*2.2,0 if e>0 else 180); db(f,0,0,Y+.8,Y+.95,1.6,.7,11,WOOD,dist=17); db(f,0,-.1,Y+2.5,Y+2.6,2.6,2.2,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06))),dist=17); lamp(x,Y+2.2,zc+e*2.2,i=2.2,d=17)
if part('bridge'): bridge()
# ================================================================================================ 2. the main streets on the shelves
LIP=lambda k,j:(lambda s:edge(k,s,j))
sW,sE=(lambda z:at_z('W',z)),(lambda z:at_z('E',z))
if part('lanes'):
    lane('u.gold','W',sW(-240),sW(-52),lambda s:edge('W',s,3)+8.4,6.6,75.)          # Gold Street, between the shops on the lip and the tall restaurants
    lane('u.goldS','W',sW(-52),sW(78),lambda s:edge('W',s,3)+.8,7.,75.)
    lane('u.tower road','E',sE(78),sE(-242),lambda s:edge('E',s,3)+2.,7.6,80.)              # Tower Road, at the feet of the four towers
    lane('u.fan row','W',sW(-240),sW(80),lambda s:edge('W',s,4)+.7,7.,150.)             # the west street at 150: under the engines, through the Last Stair
    lane('u.kite row','E',sE(60),sE(-244),lambda s:edge('E',s,4)+.7,7.,145.)            # Kite Roofs' street, on the lip
    lane('u.engine row','W',sW(-236),sW(-70),lambda s:edge('W',s,5)+.7,5.,200.,lit=False)
# ================================================================================================ 3. the west: Gold Street, the Carp, the warm duct, the beach, Hanging Village
GOLD=[(.46,.13,.07),(.40,.10,.06),(.33,.17,.08),(.50,.38,.24),(.42,.33,.22),(.30,.24,.20)]
def gold_street():
    """a street of restaurants at 75. Shops of two storeys stand on the lip and carry a second pavement on their roofs; tall gold rooms face them; the village hangs over both"""
    k='W'; s=sW(-240); s1=sW(-74); rn=random.Random('gold'); q=0
    while s<s1:                                          # the row on the lip: light, two storeys, a walk on top
        w=rn.choice((6.,7.5,9.)); m=s+w/2; f=on_wall(k,m,edge(k,m,3)+1.); gap=q%5==4
        if gap:                                          # a gap for the view, with a tree in it and steps up to the roof walk
            rail(f,-w/2,w/2,-.4,75); x,z=f(0,3); tree(x,75,z,rn,1.3); lantern(x,79,z,d=18); [db(f,-w/2+.6+i*.3,5.6,75+i*.36,75.4+i*.36,.34,1.8,2,STONE) for i in range(int((w-1.)/.3))]; people(f,-w/2,w/2,.3,5,75,2,rn)
        elif not hit(f,-w/2,w/2,.2,7.2,75,85) and not hit(f,-w/2,w/2,.2,7.2,75.2,82.6):
            id=f'u.goldlip{q}'; b=f.by(0,7.2,180); bx('foundation',id+'.foot',f,0,3.7,57.,75.1,w-.6,5.,on='rock',col=CONC,g=id); bx('shell',id,f,0,3.6,75,81.6,w-.1,7.2,on=[id+'.foot'],mat=1,col=rn.choice(HOME+GOLD),em=.6,g=id,strong='rc',seed=q*7); bx('slab',id+'.walk',f,0,3.6,81.6,82.1,w,8.4,on=[id],mat=2,col=PAVE,g=id,walk=True)
            rail(f,-w/2,w/2,-.5,82.1); rail(f,-w/2,w/2,7.7,82.1); db(b,0,-.14,75,78.5,w-.4,.3,8,WOOD,p=(w/2,),seed=q); street_things(b,w,75,0,12,b.yw,18,rn); street_things(b,w,75,0,12,b.yw,18,rn); mess(b,w,78.6,81.4,0,18,rn,'shop'); grow(f,w,75.4,81.4,0,f.yw,18,rn,1.2); mess(f,w,75.4,81.4,0,18,rn,'old',False)
            if rn.random()<.7: u=rn.uniform(-w*.2,w*.2); db(f,u,1.6,82.1,84.6,2.8,2.,8,WOOD,p=(1.4,),seed=q+50); db(f,u,1.8,84.7,84.85,3.8,3.4,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06)))); lamp(*[f(u,3)[0],84.3,f(u,3)[1]],i=3.,d=18)
            people(f,-w/2,w/2,3.,6.6,82.1,1,rn); lamp(*[f(0,6)[0],85.6,f(0,6)[1]],i=2.4,d=18)
        s+=w; q+=1
    s=sW(-240); q=0
    while s<s1:                                          # the restaurants: five to eight storeys, gold windows, a sign down the front
        w=rn.choice((8.,9.5,11.,13.)); m=s+w/2; e=edge(k,m,3)+15.4; f=on_wall(k,m,e); nf=rn.choice((4,5,5,6,7,8)); lim=back(k,m,3)-e
        d=min(rn.uniform(9,11.5),lim-1.); top=75+nf*3.4+.5
        while nf>2 and hit(f,-w/2,w/2,.2,d,75.2,top+3): nf-=1; top=75+nf*3.4+.5
        if d>5 and not hit(f,-w/2,w/2,.2,d,75.2,top+1):
            red=rn.random()<.5; id=f'u.gold{q}'; house(id,f,w-.2,d,75,nf,fh=3.4,mat=11 if red else 1,col=rn.choice(GOLD),lit=.95,kind='shop',rn=random.Random(id),top='pitch' if red else 'roof',strong='rc'); MINE.append((*f(0,d/2),max(w,d)/2,75,top))
            if red: 
                for y in np.arange(78.7,top-2,3.4): db(f,0,-.6,y-.15,y+.1,w+.6,1.5,3,(.12,.17,.14)); [lantern(*[f(u,-1.1)[0],y-.7,f(u,-1.1)[1]],.3,i=1.3,d=18) for u in np.linspace(-w*.4,w*.4,4)]
            h=rn.uniform(8,13); db(f,rn.choice((-1,1))*w*.4,-1.3,79.5,min(top-1,79.5+h),1.9,.3,4,rn.choice(((1.,.42,.10),(1.,.10,.16),(1.,.75,.2))),90,seed=q*3); [lamp(*[f(u,-2.6)[0],81.5,f(u,-2.6)[1]],(1.,.62,.24),5,18,18.) for u in (-w/4,w/4)]
            if q%2==0 and top>84 and rn.random()<.8: g=f.by(rn.uniform(-w*.3,w*.3),0); rope((*g(0,0)[:1],84.6,g(0,0)[1]),(*g(0,-7.5)[:1],83.4,g(0,-7.5)[1]),.5,.05); [lantern(*[g(0,-v)[0],83.6,g(0,-v)[1]],.34,i=1.6,d=18) for v in (1.8,3.8,5.8)]
        s+=w+(0 if rn.random()<.7 else rn.uniform(1.4,2.6)); q+=1
    f=on_wall(k,sW(-110)); 
    for s in np.arange(sW(-240),s1,7.): f=on_wall(k,s,edge(k,s,3)+8.6); people(f,-3,3,.4,5.6,75,3,rn); rn.random()<.6 and (db(f,0,1.,75.7,75.85,.9,.9,11,WOOD),db(f,0,1.,77.3,77.4,2.4,2.4,14,rn.choice(((.5,.05,.04),(.1,.2,.26)))),lamp(*[f(0,1)[0],77,f(0,1)[1]],i=2.6,d=18))
# ---- the Carp: a red palace of five storeys on five tiers of arches, looking down the valley at the start
CARP=(sW(-14)+17.5,sW(-14)+17.5+42.5); CLV=[0.,19.,37.,56.25,66.,75.]
def arcade(name,k,j,s0,s1,lv,bay,ledge=4.5,dist=None,infill=None,col=(.40,.33,.27)):
    """tiers of open arches against cliff j: piers in front, walls run back into the rock, a floor on each tier. Same names as a stack, so that the test ties it to the cliff"""
    b=B[k]; n=round((s1-s0)/bay); lo=TOPS[k][j-1]; df=lambda s:max(front(k,s,lo+1),edge(k,s,j-1)+.9); nl=len(lv)-1
    for i in range(n):
        a,c=s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n; m=(a+c)/2; A,C=b.at(a,df(a)),b.at(c,df(c)); w=math.dist(A,C); yw=math.degrees(math.atan2(-(C[1]-A[1]),C[0]-A[0])); f=F((A[0]+C[0])/2,(A[1]+C[1])/2,yw)
        for q in range(nl+1):
            y=lv[q]; D=inv(k,m,max(y,lo+.5))-df(m)+.8; un=[f'{name}.{i}.{q-1}.wall',f'{name}.{i}.{q-1}.pier'] if q else ['rock']
            if q==nl: bx('slab',f'{name}.{i}.top',f,0,D/2,y-.8,y,w+.05,D,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True); break
            H=lv[q+1]-y; pt=1.5+.14*(nl-1-q); bx('slab',f'{name}.{i}.{q}.floor',f,0,(ledge+D)/2,y-.8,y,w+.05,D-ledge,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True); bx('slab',f'{name}.{i}.{q}.street',f,0,ledge/2,y-.8,y,w+.05,ledge,on=un,mat=2,col=PAVE,g=name,dist=dist,walk=True)
            for e,u in (((0,-w/2),(1,w/2)) if i==n-1 else ((0,-w/2),)):
                bx('column',f'{name}.{i}.{q}.pier{e or ""}',f,u,pt*.5,y,y+H-.8,pt,pt,on=[f'{name}.{i}.{q}.street'],col=col,g=name,dist=dist); bx('wall',f'{name}.{i}.{q}.wall{e or ""}',f,u,(ledge+2.5+D-.45)/2,y,y+H-.8,D-.45-ledge-2.5,1.1,yaw=90,on=[f'{name}.{i}.{q}.floor'],col=col,g=name,dist=dist)
                db(f,u,-.25,y,y+H-.4,pt*.7,.7,0,tuple(v*.92 for v in col),dist=dist)
            ah=min(w*.5,H*.5); bx('beam',f'{name}.{i}.{q}.arch',f,0,.7,y+H-.8-ah,y+H-.8,w,1.3,on=[f'{name}.{i}.{q}.pier'],col=col,arch=(w/2-pt/2,0,ah-.7),g=name,dist=dist); rail(f,-w/2+pt/2,w/2-pt/2,.35,y,dist) if q else None
            x,z=f(0,ledge*.6); lamp(x,y+min(H-2,6.),z,(1.,.52,.2),6 if q else 4,dist,20.)
            if infill: infill(f,i,q,y,H,w,D)
def carp():
    k='W'; s0,s1=CARP; rn=random.Random('carp'); mid=(s0+s1)/2; D0=front(k,mid,1.)
    def inside(f,i,q,y,H,w,D):
        if q in(0,1,2): h=min(H-3.4,rn.choice((4.4,6.4,7.4))); g=f.by(0,5.5); id=f'u.carpden{i}{q}'; bx('shell',id,g,0,(D-6.6)/2,y,y+h,w-1.6,D-6.6,on=[f'u.carp.{i}.{q}.floor'],mat=1,col=rn.choice(HOME),em=.55,g=id,strong='timber'); db(g,0,-.14,y,y+3.4,w-2,.3,8,WOOD,p=(w/2,),seed=i+q*7); street_things(g,w-2,y,0,H,g.yw,where(*[f(0,0)[0],y,f(0,0)[1]]),rn); grow(g,w-2,y+3.8,y+h,0,g.yw,18,rn,1.); mess(g,w-2,y+3.8,y+h,0,18,rn)
        else:                                            # kitchens and coal rooms: warm windows behind the arches
            db(f,0,D-1.6,y,y+H-1.2,w-1.4,1.,11,(.30,.10,.05),em=.7); x,z=f(0,6); lamp(x,y+3,z,(1.,.45,.12),9,18,22.)
    arcade('u.carp',k,3,s0,s1,CLV,8.5,infill=inside,dist=18)
    f=on_wall(k,mid,D0); W_=s1-s0; Y=75.; RD_=(.44,.06,.04); tops=[f'u.carp.{i}.top' for i in range(5)]; dep=edge(k,mid,3)-D0+15.
    o=tops+['rock']
    for q,(w,v0,v1,h) in enumerate(((W_-3,2.2,dep,8.4),(W_-9,4.4,dep-3,7.4),(W_-17,6.8,dep-6.5,6.6))):
        id=f'u.carphall.{q}'; bx('shell',id,f,0,(v0+v1)/2,Y,Y+h,w,v1-v0,on=o,mat=11,col=RD_,em=1.,g='u.carphall',dist=18,strong='rc'); 
        for y in ([Y+h*.5] if q<2 else [])+[Y+h]:
            last=y==Y+h
            if last: bx('slab',id+'.eave',f,0,(v0+v1)/2,Y+h,Y+h+.7,w+3.,v1-v0+3.,on=[id],mat=3,col=(.09,.15,.13),g='u.carphall',dist=18)
            for e in range(4): db(f,0,(v0+v1)/2,y+(.7 if last else 0)+e*.32,y+(.7 if last else 0)+(e+1)*.32,w+(3.2 if last else 2.2)-e*1.1,v1-v0+(3.2 if last else 2.2)-e*1.1,3,(.09,.15,.13) if e%2 else (.12,.19,.16),dist=18)
            for u in np.linspace(-w/2,w/2,int(w/2.6)): lantern(*[f(u,v0-1.3)[0],y-.8,f(u,v0-1.3)[1]],.36,(1.,.42,.08),1.6,18)
            for e in (-1,1): db(f,e*(w/2+1.5),v0-1.2,y+.5,y+2.2,.5,1.8,3,(.55,.36,.08),dist=18); db(f,e*(w/2+1.7),v0-1.7,y+1.7,y+2.9,.4,.6,3,(.60,.40,.10),dist=18)
        for u in np.linspace(-w/2+.4,w/2-.4,int(w/4.2)+1): a=f(u,v0-.35); pipe((a[0],Y,a[1]),(a[0],Y+h,a[1]),.34,(.50,.05,.03)); 
        for u in (-w*.3,0,w*.3): lamp(*[f(u,v0-3.4)[0],Y+4,f(u,v0-3.4)[1]],(1.,.60,.22),11,18,24.)
        o=[id+'.eave']; Y+=h+.7
    pitch(f,0,(6.8+dep-6.5)/2,Y+.6,W_-18,dep-12,5.4,18,(.10,.17,.15),7); rail(f,-W_/2+1,W_/2-1,.4,75,18,(.45,.06,.04))
    gx=f.by(0,1.6); Yc=Y-3.2                              # the sign: one great gold carp
    for u,h,sx,sy,c in ((0,0,5.2,1.9,(1.,.55,.08)),(-1.6,.2,3.2,1.7,(1.,.70,.16)),(5.6,1.5,1.9,1.,(1.,.45,.05)),(5.6,-1.4,1.9,.9,(1.,.45,.05)),(.6,2.,1.9,.8,(1.,.42,.05))): x,z=gx(u,0); DR.append((4,(x,Yc+h,z),(sx*.8,sy*.8,sx*.8),0,13,c,1.5,(),18,None)) if False else db(gx,u,0,Yc+h-sy*.72,Yc+h+sy*.72,sx*1.5,.5,13,c,em=1.7,dist=18)
    ball(*[gx(-3.6,-.4)[0],Yc+.6,gx(-3.6,-.4)[1]],.36,(.04,.03,.03),0,0,18); lamp(*[gx(0,-4)[0],Yc,gx(0,-4)[1]],(1.,.6,.15),16,18,34.)
    people(f,-W_/2+2,W_/2-2,.8,1.9,75,14,rn); MINE.append((*f(0,dep/2),24,60,112))
# ---- the freezing ledge under the arches, and the warm steel duct that leaves it and climbs to the beach
LEDGE=56.25; DOOR=dict(s=sW(-208),y=112.5)
def tube(pts,r,col,seams=True):
    for a,c in zip(pts,pts[1:]):
        pipe(a,c,r,col,3); L=math.dist(a,c); n=max(1,int(L/6))
        for q in range(n+1): t=q/n; m=[a[i]+(c[i]-a[i])*t for i in range(3)]; d=[(c[i]-a[i])/L*.18 for i in range(3)]; pipe([m[i]-d[i] for i in range(3)],[m[i]+d[i] for i in range(3)],r+.13,(.16,.10,.07),3)
        if seams and L>8: m=[a[i]+(c[i]-a[i])*.5 for i in range(3)]; lamp(m[0],m[1]-r-1,m[2],(1.,.45,.15),3.5,18,14.)
    for q in pts[1:-1]: ball(*q,r+.16,col,0,3)
def ledge_and_duct():
    k='W'; b=B[k]; rn=random.Random('duct'); strip=[(s_,w_) for k_,s_,w_,y0,y1 in STRIP if k_=='W' and abs(w_-7.5)<.1]; sb=at_z('W',-30)
    def ledge(s0,s1,y,name,w=1.5,rails=False):
        n=max(1,round((s1-s0)/3.)); 
        for i in range(n):
            m=s0+(s1-s0)*(i+.5)/n; f=on_wall(k,m,inv(k,m,y)-w); bx('slab',f'{name}{i}',f,0,(w+1.)/2,y-.45,y,(s1-s0)/n+.05,w+1.,on='rock',mat=5,col=STONE,g=f'{name}{i}',walk=True,cliff=(k,m)); db(f,-1,w*.5,y-1.5,y-.4,.35,w*.9,0,(.2,.2,.2))
            rope((*f(-1.5,w-.25)[:1],y+1.1,f(-1.5,w-.25)[1]),(*f(1.5,w-.25)[:1],y+1.1,f(1.5,w-.25)[1]),.12,.03,(.35,.25,.1),3)
    ledge(sb+7.6,CARP[0],LEDGE,'u.ledge'); ledge(sb-44,sb-7.6,LEDGE,'u.ledgeN')
    P_=lambda s,y,out=1.1: (lambda q:(q[0],y,q[1]))(b.at(s,inv(k,s,y)-out)); r=.95; rust=(.36,.17,.09)
    s=sb-22; up=[P_(s,LEDGE+1.6,-2),P_(s,LEDGE+1.6,1.4),P_(s-17,72.5,1.4)]; sx=s-19.; lip=edge(k,sx,3); bk=back(k,sx,3)
    q0=b.at(sx,lip-1.4); q1=b.at(sx,lip+.6); q2=b.at(sx,bk-1.4); up+=[(q0[0],73.,q0[1]),(q0[0],99.4,q0[1]),(q2[0],99.4,q2[1])]
    s_=sx; y=99.4
    for ds,dy in ((-16,3.),(-30,1.),(-34,5.2)): s_+=ds; y+=dy; up.append(P_(s_,y,1.5))
    up.append(P_(s_-14,y+.6,1.5)); up.append(P_(s_-14,y+.6,-6)); tube(up,r,rust)
    for a,c in zip(up[6:],up[7:]):                       # brackets to the rock
        for t in np.arange(.1,1,.12): m=[a[i]+(c[i]-a[i])*t for i in range(3)]; dress((m[0],m[1]-1.15,m[2]),(.3,.35,3.),b.yaw(s_),0,(.14,.14,.14),dist=18)
    for t in np.arange(.12,1,.16): x,z=[q0[i]+(q2[i]-q0[i])*t for i in (0,1)]; pipe((x,75.,z),(x,98.5,z),.16,(.2,.12,.08)) if t<.14 or t>.85 else None
    for a in up[1:4]: ball(a[0],a[1]-2.2,a[2],(.5,.25,.5),(.85,.80,.68),.25,13,18)          # white sand at the seams
    return up
# ---- the beach: a sealed hall in the west rock, behind a steel door in a bare wall
BEACH=dict(w=38.,d0=9.,d1=57.,y=112.5,spring=119.,crown=137.)
def beach():
    k='W'; s0,y=DOOR['s'],DOOR['y']; dd=18; b=B[k]; dr=inv(k,s0,y); f=on_wall(k,s0,dr); Q=BEACH; w,d0,d1=Q['w'],Q['d0'],Q['d1']; g='u.beach'; fc=f.by(-6.,0)      # f: v=0 is the rock face; the hall lies a little south of the door... u is along the wall
    # the bare wall outside, its ledge, the door
    for q in range(3): bx('wall',f'{g}wall.{q}',f,0,.55,y-6+q*9.,y+3+q*9.,25.,3.1,on='rock' if q==0 else [f'{g}wall.{q-1}'],col=(.33,.33,.335),g=g+'wall',dist=dd,cliff=(k,s0))
    for i in range(2,6): bx('slab',f'{g}.ledge{i}',f,-12.5+5*i,-1.6,y-.6,y,5.,5.4,on='rock',mat=2,col=STONE,g=f'{g}.ledge{i}',dist=dd,walk=True,cliff=(k,s0-12.5+5*i))
    [db(f,u,-2.6,y-3.4,y-.5,.7,2.6,0,CONC,dist=dd) for u in np.arange(-4,13,4)]; rail(f,-5,15,-4.2,y,dd)
    db(f,0,-1.1,y,y+6.6,5.6,.35,3,(.20,.21,.22),dist=dd); db(f,0,-1.3,y+.2,y+6.,4.6,.3,3,(.42,.44,.46),dist=dd); [db(f,u,-1.5,y+.4,y+5.8,.18,.2,3,(.2,.2,.2),dist=dd) for u in (-2,-1,0,1,2)]; [db(f,0,-1.5,yy,yy+.2,4.4,.2,3,(.2,.2,.2),dist=dd) for yy in (y+1.4,y+3.1,y+4.8)]
    db(f,0,-1.2,y+8.,y+10.,9.,.3,4,(.55,.85,1.),dist=dd,seed=7); lamp(*[f(0,-4)[0],y+7.5,f(0,-4)[1]],(.6,.85,1.),8,dd,20.); [lamp(*[f(u,-3)[0],y+4,f(u,-3)[1]],(1.,.25,.1),3,dd) for u in (-9,9)]
    # the hall in the rock: a concrete floor on rock, side walls, a barrel of ribs every 4 m with thin shells between, and the end walls
    n=12; h0=Q['spring']; cr=Q['crown']; R0=w/2; L=(d1-d0)/n; sky=(.30,.56,.80)
    bx('foundation',g+'.floor',f,0,(d0+d1)/2,y-3.,y-.4,w+3.,d1-d0+2,on='rock',col=CONC,g=g,dist=dd)
    for e in (-1,1): bx('foundation',f'{g}.side{e}',f,e*(R0+1.),(d0+d1)/2,y-3,h0,2.,d1-d0+2,on='rock',mat=0,col=CONC,g=g,dist=dd)
    for i in range(n):
        v=d0+L*(i+.5); a=f(-R0-.4,v); c=f(R0+.4,v); rise=cr-h0-.9; add('arch',f'{g}.rib{i}',((a[0]+c[0])/2,h0+(rise+1.)/2,(a[1]+c[1])/2),(w+.8,rise+1.8,L*.98),f.yw,on=[f'{g}.side-1',f'{g}.side1'],mat=0,col=CONC,arch=(R0,0,rise),g=g,dist=dd,ends=(a,c),rise=rise,ay=h0)
    N_=22                                                  # the painted sky on the inside
    for i in range(N_):
        t0,t1=math.pi*i/N_,math.pi*(i+1)/N_; t=(t0+t1)/2; ry=cr-h0-1.2; u,yy=-(R0-.35)*math.cos(t),h0+ry*math.sin(t); a0=(-(R0-.35)*math.cos(t0),h0+ry*math.sin(t0)); a1=(-(R0-.35)*math.cos(t1),h0+ry*math.sin(t1))
        hi=max(a0[1],a1[1]); lo=min(a0[1],a1[1]); wd=abs(a1[0]-a0[0]); s=math.sin(t); db(f,u,(d0+d1)/2,lo-.12,hi+.12,wd+.24,d1-d0,13,(.42+.25*(1-s),.62+.14*(1-s),.86),em=.62,dist=dd)
    for e in (-1,1): db(f,e*(R0-.2),(d0+d1)/2,y-.4,h0+.4,.3,d1-d0,13,(.70,.78,.86),em=.55,dist=dd)
    for v,e in ((d0-.4,0),(d1+.4,1)):                     # end walls: the door's end is white; the far one is sky, sea and hills
        for i in range(9): t=-1+(i+.5)*2/9; hh=h0+(cr-h0-1.)*math.sqrt(1-t*t); db(f,t*R0,v,y-.4,hh,w/9+.05,.5,13,(.60,.74,.88) if e else (.86,.86,.82),em=.60 if e else .45,dist=dd) if not(e==0 and i==4) else db(f,t*R0,v,y+6.6,hh,w/9+.05,.5,13,(.86,.86,.82),em=.45,dist=dd)
    for u,r_,hh,c in ((-13,9,7.5,(.20,.38,.42)),(-3,8,5.4,(.26,.46,.46)),(8,10,9.,(.17,.34,.40)),(16,6,5.,(.24,.44,.46))): x,z=f(u,d1-.5); DR.append((4,(x,y,z),(r_,hh,.35),0,13,c,.5,(),dd,None))
    # sand, water, steps, beds, palms
    db(f,0,d0+14.5,y-.4,y,w-.6,29.,13,(.93,.86,.68),em=.30,dist=dd); [ball(*[f(u,v)[0],y-.1,f(u,v)[1]],(3.2,.34,2.6),(.93,.86,.68),.30,13,dd) for u,v in ((-12,16),(9,20),(-3,25),(14,31),(-14,30),(4,13))]
    db(f,0,d0+39.,y-.35,y-.12,w-.6,18.,13,(.10,.62,.68),em=.55,dist=dd); [db(f,rng*1.,d0+29.6+.5*(i%2),y-.2,y-.05,w/7,.7,13,(.95,.98,1.),em=.7,dist=dd) for i,rng in enumerate(np.linspace(-w/2+3,w/2-3,7))]
    for q in range(6): db(f,0,d0+.6+q*.45,y,y+.22*(6-q),7.4,.5,0,(.86,.85,.80),dist=dd)
    for r_ in range(4):
        for c_ in range(10): u=-15.3+c_*3.4; v=d0+9.+r_*4.2; db(f,u,v,y+.35,y+.5,.75,2.,14,(.92,.91,.88),dist=dd); db(f,u,v+.9,y+.5,y+1.05,.75,.14,14,(.92,.91,.88),dist=dd); db(f,u,v-.2,y+.5,y+.62,.6,.7,14,((.80,.25,.18),(.20,.45,.65),(.90,.70,.22))[(r_+c_)%3],dist=dd)
    for u,v,h in ((-15,12,8.5),(15.6,13,9.5),(-16.4,24,7.),(16,26,8),(-9.5,6.2,6.5),(10,6,7.)):
        x,z=f(u,v+d0-4); p0=(x,y-.3,z)
        for q in range(4): p1=(x+.25*q*q*.3,y+h*(q+1)/4,z+.1*q); pipe(p0,p1,.24-.03*q,(.34,.24,.15)); p0=p1
        for a in np.linspace(0,6.283,10)[:-1]: c1=(p0[0]+1.5*math.cos(a),p0[1]+.7,p0[2]+1.5*math.sin(a)); c2=(p0[0]+3.1*math.cos(a),p0[1]-.7,p0[2]+3.1*math.sin(a)); pipe(p0,c1,.17,(.10,.30,.09)); pipe(c1,c2,.13,(.12,.34,.10))
    x,z=f(12.5,d0+27.6); [pipe((x+a*.8,y,z+c*.8),(x+a*.4,y+3.4,z+c*.4),.07,(.9,.9,.88)) for a in (-1,1) for c in (-1,1)]; dress((x,y+3.5,z),(1.4,.16,1.4),f.yw,0,(.85,.2,.12),dist=dd); person(x,y+3.6,z,random.Random(4),(.8,.2,.1))
    # the lamp: a ring of a thousand lamps as big as a house, on four chains bolted to four of the ribs
    x,z=f(0,d0+22.); yl=y+13.5; nr=20
    for i in range(nr): a0,a1=2*math.pi*i/nr,2*math.pi*(i+1)/nr; [pipe((x+r_*math.cos(a0),yl+h_,z+r_*math.sin(a0)),(x+r_*math.cos(a1),yl+h_,z+r_*math.sin(a1)),.42,(1.,.86,.55),13,3.4) for r_,h_ in ((5.2,0),(3.6,1.1),(2.,1.9))]
    ball(x,yl+1.6,z,(1.5,1.2,1.5),(1.,.9,.65),4.); bx('beam',g+'.lamp',F(x,z,f.yw),0,0,yl+2.4,yl+3.,9.,9.,on=[f'{g}.rib5'],mat=0,col=(.45,.32,.10),g=g,dist=dd)
    for a in (45,135,225,315): u,v=5.*math.cos(math.radians(a)),5.*math.sin(math.radians(a)); xa,za=f(u*1.25,d0+22.+v*1.25); xb,zb=f(u*.86,d0+22.+v*.86); yc=h0+(cr-h0-1.)*math.sqrt(max(0,1-(u*1.25/R0)**2)); add('raker',f'{g}.chain{a}',((xa+xb)/2,(yl+3.+yc)/2,(za+zb)/2),(math.dist((xb,yl+2.7,zb),(xa,yc+.6,za)),.36,.36),0,on=[f'{g}.rib5',f'{g}.lamp'],col=(.40,.28,.08),g=g,dist=dd,ends3=((xb,yl+2.7,zb),(xa,yc+.6,za))); [ball(xb+(xa-xb)*t,yl+3.1+(yc-yl-3.1)*t,zb+(za-zb)*t,.3,(.5,.36,.10),0,3,dd) for t in np.linspace(.05,.95,7)]
    for u in (-9,0,9):
        for v in (8,20,32,43): lamp(*[f(u,d0+v)[0],y+11,f(u,d0+v)[1]],(1.,.90,.72),13,dd,30.)
    c0,c1=f(-R0,d0),f(R0,d1); VOID.append((min(c0[0],c1[0]),max(c0[0],c1[0]),y,cr-1,min(c0[1],c1[1]),max(c0[1],c1[1]),1.,.86,.55)); WALK.append((*[f(0,(d0+d1)/2)[0],y,f(0,(d0+d1)/2)[1]],w/2,(d1-d0)/2,f.yw,dd,g+'.sand'))
if part('carp'): carp()
if part('duct'): DUCT=ledge_and_duct()
if part('beach'): beach()
# ================================================================================================ 4. Hanging Village: 88 houses on the bare cliff
def near_duct(x,y,z,r):
    D=globals().get('DUCT') or []
    for a,c in zip(D,D[1:]):
        L=max(.1,math.dist(a,c)); t=max(0,min(1,sum((p-q)*(w-q) for p,q,w in zip((x,y,z),a,c))/L**2)); 
        if math.dist((x,y,z),[q+(w-q)*t for q,w in zip(a,c)])<r: return True
    return False
def village(count=88):
    k='W'; b=B[k]; rn=random.Random('village'); s0,s1=sW(-122)+3,sW(-42)-10; rows=(84.,90.5,96.5,103.,109.,115.5,122.,128.,134.5,140.5); made=0; spots=[]
    for y in rows:
        s=s0+rn.uniform(0,6)
        while s<s1: w=rn.choice((4.6,5.4,6.2,7.)); m=s+w/2; t=(m-s0)/(s1-s0); c=(y-86)/53; score=abs((t-.5)*1.5+(c-.5)*.5)+.35*abs(c-.45)+rn.uniform(0,.42); spots.append((score,y,m,w)); s+=w+rn.uniform(.5,1.7)
    spots.sort(); used=[]
    for score,y,m,w in spots:
        if made>=count: break
        d=inv(k,m,y); f=on_wall(k,m,d); x,z=f(0,-1)
        if near_duct(x,y+1.6,z,4.4): continue
        nf=rn.choice((1,1,2,2,2)); down=rn.random()<.3; id=f'u.v{made}'; out=rn.uniform(2.6,3.2); dep=out+2.6; h=nf*2.8+.2; wood=rn.choice(((.24,.14,.08),(.20,.11,.06),(.30,.20,.12),(.17,.12,.09),(.28,.12,.08),(.22,.22,.20)))
        bx('foundation',id+'.cut',f,0,1.5,y-1.2,y-.25,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=18,cliff=(k,m))                          # the ledge cut in the cliff: the back half of the house stands on it
        bx('slab',id+'.floor',f,0,(dep/2-out),y-.25,y+.05,w,dep,on=[id+'.cut'],mat=11,col=(.16,.10,.06),g=id,dist=18,walk=True,cliff=(k,m))
        for e in (-1,1):                                 # two braced props from the front edge back down to the rock
            for q,(v0,dy) in enumerate(((-out+.35,5.0),(-out*.45,2.6))):
                yb=y-.35-dy; sm=m+e*(w/2-.4); px,pz=b.at(sm,inv(k,sm,yb)); vr=-(px-f.x)*f.tz+(pz-f.z)*f.tx; a=f(e*(w/2-.4),vr-.1); c=f(e*(w/2-.4),v0); bx('foundation',f'{id}.pad{e}{q}',f,e*(w/2-.4),vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=18,cliff=(k,sm)); add('raker',f'{id}.prop{e}{q}',tuple((p+q_)/2 for p,q_ in zip((a[0],yb,a[1]),(c[0],y-.3,c[1]))),(math.dist((a[0],yb,a[1]),(c[0],y-.3,c[1])),.34,.34),0,on=[f'{id}.pad{e}{q}'],mat=0,col=(.14,.08,.05),g=id,dist=18,ends3=((a[0],yb,a[1]),(c[0],y-.3,c[1])))
        bx('shell',id,f,0,(dep/2-out)+.25,y+.05,y+h,w-.3,dep-.5,on=[id+'.floor'],mat=1,col=wood,em=.8,g=id,dist=18,strong='timber',seed=made*13)
        g=f.by(0,-out+.5); pitch(g,0,dep/2-.4,y+h,w+1.1,dep+.6,rn.uniform(1.,2.),18,rn.choice(((.17,.19,.20),(.24,.12,.08),(.30,.16,.10),(.14,.16,.15))),3,False); db(g,0,-.45,y,y+.95,w,.08,3,(.16,.10,.06),t=3,p=(.7,0),dist=18)
        grow(g,w-.5,y+.4,y+h,0,g.yw,18,rn,.7,1.); lantern(*[g(rn.uniform(-w/3,w/3),-.5)[0],y+2.3,g(0,-.5)[1]],.3,i=2.2,d=18); lamp(*[g(0,-1.6)[0],y+1.5,g(0,-1.6)[1]],(1.,.62,.25),2.4,18); rn.random()<.75 and wash(g,0,y-.4,-.75,g.yw,18,rn)
        if down: bx('shell',id+'.under',f,0,-out*.2,y-2.9,y-.25,w-1.4,out*.95,on=[id+'.floor'],mat=1,col=wood,em=.8,g=id,dist=18,strong='timber',seed=made*17)     # a room that grew downward
        used.append((y,m,w,d)); made+=1
    # plank paths join the houses of a row, and ladders join the rows
    by={}
    for y,m,w,d in used: by.setdefault(y,[]).append((m,w))
    for y,L in by.items():
        L.sort()
        for (m0,w0),(m1,w1) in zip(L,L[1:]):
            a,c=m0+w0/2,m1-w1/2
            if c-a<.3 or c-a>15: continue
            n=max(1,round((c-a)/2.5))
            for i in range(n): m=a+(c-a)*(i+.5)/n; f=on_wall(k,m,inv(k,m,y)-1.5); bx('slab',f'u.vplank{int(y)}.{int(a)}.{i}',f,0,1.1,y-.2,y,(c-a)/n+.1,2.2,on='rock',mat=11,col=(.20,.13,.08),g=f'u.vplank{int(y)}.{int(a)}.{i}',dist=18,walk=True,cliff=(k,m)); db(f,0,.8,y-1.1,y-.2,.16,1.8,0,(.12,.08,.05),dist=18); pipe((*f(-(c-a)/n/2,.15)[:1],y+1.05,f(-(c-a)/n/2,.15)[1]),(*f((c-a)/n/2,.15)[:1],y+1.05,f((c-a)/n/2,.15)[1]),.03,(.4,.3,.12))
    R_=sorted(by); 
    for y0,y1 in zip(R_,R_[1:]):
        for t in (.3,.62): m=s0+(s1-s0)*(t+.05*((y0*3)%3-1)); f=on_wall(k,m,inv(k,m,y0)-1.); [pipe((*f(e,0)[:1],y0,f(e,0)[1]),(*f(e,.45)[:1],y1+1.,f(e,.45)[1]),.05,(.3,.2,.1)) for e in (-.3,.3)]; [db(f,0,.1+.4*q/18,y0+(y1-y0)*q/18,y0+(y1-y0)*q/18+.07,.6,.07,0,(.3,.2,.1),dist=18) for q in range(18)]
    # the way in: a plank path 1.5 m wide that climbs from the end of Gold Street
    n=26; a0=s0-30
    for i in range(n): m=a0+(s0+4-a0)*(i+.5)/n; y=75.6+(rows[0]-75.6)*(i+1)/n; f=on_wall(k,m,inv(k,m,y)-1.5); bx('slab',f'u.vpath{i}',f,0,1.1,y-.22,y,(s0+4-a0)/n+.1,2.2,on='rock',mat=11,col=(.22,.14,.08),g=f'u.vpath{i}',dist=18,walk=i%3==0,cliff=(k,m)); i%6==0 and lantern(*[f(0,.3)[0],y+2.1,f(0,.3)[1]],.25,i=2.,d=18); pipe((*f(-1,2.0)[:1],y+1.2,f(-1,2.0)[1]),(*f(1.,2.0)[:1],y+1.3,f(1.,2.0)[1]),.04,(.5,.4,.15))
    # the anchor on the lip above: one iron ring, four great ropes
    m=(s0+s1)/2-4; e=edge(k,m,4); f=on_wall(k,m,e+1.6); bx('foundation','u.anchor.foot',f,0,1.,138.,150.8,5.,4.,on='rock',col=CONC,g='u.anchor',dist=18); bx('beam','u.anchor',f,0,1.,150.8,152.2,6.4,1.2,on=['u.anchor.foot'],col=(.16,.10,.07),g='u.anchor',dist=18); ring=f(0,-.4); [pipe((ring[0],151.5+1.5*math.cos(a),ring[1]+1.5*math.sin(a)),(ring[0],151.5+1.5*math.cos(a+.53),ring[1]+1.5*math.sin(a+.53)),.24,(.20,.12,.08)) for a in np.arange(0,6.2,.52)]
    for q,(t,y) in enumerate(((.10,118.),(.34,100.),(.68,96.),(.94,116.))): mm=s0+(s1-s0)*t; g=on_wall(k,mm,inv(k,mm,y)-3.4); rope((ring[0],150.6,ring[1]),(*g(0,0)[:1],y,g(0,0)[1]),2.,.17,(.42,.32,.16)); [rope((*g(0,0)[:1],y,g(0,0)[1]),(*on_wall(k,mm+u,inv(k,mm+u,y-9)-3.3)(0,0)[:1],y-9-abs(u)*.3,on_wall(k,mm+u,inv(k,mm+u,y-9)-3.3)(0,0)[1]),.8,.07,(.42,.32,.16)) for u in (-9,-3,4,10)]
    print('village houses',made); return made
if part('village'): village()
if part('gold'): gold_street()
# ================================================================================================ 5. the west crown: the Last Stair, the highest roof, five engines, the last street
HALLS=[11.,8.,12.,9.,13.,8.5,10.5,8.,10.]                 # nine halls, no two neighbours alike: 90 m
LS=on_wall('W',sW(-140),edge('W',sW(-140),4)+2.4+17.)
def last_stair():
    f=LS; g='u.laststair'; n=4; W_=34.; bay=8.; y=150.; rn=random.Random('stair'); dd=19; wood=(.30,.07,.05); post=(.33,.30,.27); nl=len(HALLS)
    U=[-16.,-8.,0.,8.,16.]; bu,bw_=-4.3,24.6
    for j,v in enumerate(U): caisson(f'{g}.leg4.{j}',f,16.,v,150.,2.6,30. if v<0 else 14.,g=g,dist=dd); bx('foundation',f'{g}.strip{j}',f,bu,v,(120. if v<0 else 136.),150.2,bw_,2.6,on='rock',col=CONC,g=g,dist=dd)
    for l,H in enumerate(HALLS):
        t=1.3-.05*l; y0=y+(.2 if not l else 0); under=[f'{g}.f{l-1}.body'] if l else [f'{g}.strip{j}' for j in range(5)]; C=lambda j,l=l:f'{g}.c{l}.{j}'; body=f'{g}.hall{l}'
        bx('shell',body,f,bu,0,y0,y+H-.4,bw_,33.2,on=under,mat=11,col=wood,em=.95,g=g,dist=dd,strong='mega' if l<4 else 'steel'); bx('slab',f'{g}.f{l}.body',f,bu,0,y+H-.4,y+H,bw_,33.2,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for j,v in enumerate(U): bx('column',C(j),f,16.,v,y0,y+H-.4,t,t,on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd,strong='steel'); bx('beam',f'{g}.bu{l}.{j}',f,(8.+16.-t/2)/2,v,y+H-1.3,y+H-.4,8.-t/2+.04,.8,on=[body,C(j)],col=post,g=g,dist=dd,strong='steel')
        for j in range(4): bx('beam',f'{g}.bv{l}.{j}',f,16.,U[j]+4,y+H-1.3,y+H-.4,8.-t+.04,.8,yaw=90,on=[C(j),C(j+1)],col=post,g=g,dist=dd,strong='steel')
        for j in range(4):                               # half the bay has a floor, the other half is the well of the stair
            if l<nl-1 and j in ((0,1) if l%2 else (2,3)): continue
            bx('slab',f'{g}.f{l}.{j}',f,(8.+16.+t/2)/2,U[j]+4,y+H-.4,y+H,8.+t/2,8.02,on=[body,C(j),C(j+1)],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')
        for v in np.arange(-15.,16.,3.75): db(f,8.1,v,y,y+H-1.3,.5,.5,0,post,dist=dd)                       # dark posts on the lit walls
        for u in np.arange(-15.4,8.,3.85): db(f,u,-16.8,y,y+H-1.3,.5,.5,0,post,dist=dd)
        e=2.6 if l%2==0 else 1.7                         # eaves
        for q in range(3): db(f,0,0,y+H-.5+q*.35,y+H-.13+q*.35,W_+2*e-q*1.3,W_+2*e-q*1.3,3,(.10,.14,.13) if q%2 else (.13,.18,.16),dist=dd) if l<nl-1 else None
        for u in np.linspace(-16,16,6): lantern(*[f(u,-17.-e*.6)[0],y+H-1.6,f(u,-17.-e*.6)[1]],.4,i=1.6,d=dd); lantern(*[f(17.+e*.6,u)[0],y+H-1.6,f(17.+e*.6,u)[1]],.4,i=1.6,d=dd)
        ns=30; rev=l%2                                    # the great stair in the open south bay: one flight a hall
        for q in range(ns): v=(-14.5+29*(q+.5)/ns)*(-1 if rev else 1); yy=y+H*(q+1)/ns; db(f,12.,v,yy-.8,yy,5.4,29/ns+.04,2,STONE,yaw=0,dist=dd); q%5==0 and lamp(*[f(12.,v)[0],yy+3,f(12.,v)[1]],(1.,.55,.22),3.,dd); WALK.append((*[f(12.,v)[0],yy,f(12.,v)[1]],2.7,.5,f.yw,dd,f'{g}.flight{l}')) if q%4==0 else None
        for e_ in (9.4,14.7): a=f(e_,-14.5 if not rev else 14.5); c=f(e_,14.5 if not rev else -14.5); pipe((a[0],y+1.,a[1]),(c[0],y+H+1.,c[1]),.09,(.5,.10,.06)); pipe((a[0],y-.6,a[1]),(c[0],y+H-.6,c[1]),.32,(.30,.08,.05))
        y+=H
    # the highest roof: a low wall, the switch house at the back, a lightning mast, one great lamp
    Y=240.; [db(f,u,v,Y,Y+.9,L,.4,0,(.42,.40,.36),yaw=yw_,dist=dd) for u,v,L,yw_ in ((0,-16.4,33,0),(0,16.4,33,0),(-16.4,0,33,90),(16.4,0,33,90))]
    g2=f.by(-9.5,8.); bx('shell','u.switchhouse',g2,0,4.,Y,Y+5.6,8.,8.,on=[f'{g}.f8.body'],mat=0,col=(.36,.31,.27),g='u.switchhouse',dist=dd,strong='rc'); pitch(g2,0,4.,Y+5.6,9.6,9.6,2.2,dd,(.13,.17,.16),4); db(g2,0,-.12,Y,Y+3.4,1.8,.3,3,(.22,.10,.06),dist=dd); ball(*[g2(0,-.4)[0],Y+4.1,g2(0,-.4)[1]],.24,(1.,.8,.4),4.); lamp(*[g2(0,-1.5)[0],Y+4.,g2(0,-1.5)[1]],(1.,.75,.4),7,dd); db(g2,2.2,-.16,Y+3.6,Y+5.,1.4,.2,13,(.95,.93,.85),em=1.,dist=dd)
    x,z=f(14,13); pipe((x,Y,z),(x,249.4,z),.12,(.35,.35,.35)); print('last stair at',round(f.x,1),round(f.z,1))
def engine(n,x,z,y,yaw,on='rock',r=10.4,mast=25.,dist=19,col=(.50,.16,.10)):
    """a wind engine: four steel legs, an iron wheel with ten blades, and a tail with its number"""
    f=F(x,z,yaw); id=f'u.engine{n}'; hub=y+mast; c=(x,hub,z)
    for q,(a,b_) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        p=f(a*3.2,b_*3.2); t=f(a*.8,b_*.8); yp=y+.2 if on=='rock' else y+.8; 
        if on=='rock': bx('foundation',f'{id}.pad{q}',f,a*3.2,b_*3.2,y-3.,y+.4,2.4,2.4,on='rock',col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'
        else: bx('foundation' if 0 else 'column',f'{id}.pad{q}',f,a*3.2,b_*3.2,y,y+1.2,2.2,2.2,on=on,col=CONC,g=id,dist=dist); o=f'{id}.pad{q}'
        add('raker',f'{id}.leg{q}',tuple((u+v)/2 for u,v in zip((p[0],yp,p[1]),(t[0],hub-1.,t[1]))),(mast,.8,.8),0,on=[o],col=col,g=id,dist=dist,ends3=((p[0],yp,p[1]),(t[0],hub-1.,t[1])))
    for h in range(4):
        t0,t1=h/4,(h+1)/4; w0,w1=3.2-2.4*t0,3.2-2.4*t1; y0,y1=y+.4+(mast-1.4)*t0,y+.4+(mast-1.4)*t1
        for (a,b_),(c_,d_) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): p,q_=f(a*w0,b_*w0),f(c_*w1,d_*w1); p2,q2=f(c_*w0,d_*w0),f(a*w1,b_*w1); pipe((p[0],y0,p[1]),(q_[0],y1,q_[1]),.13,col); pipe((p2[0],y0,p2[1]),(q2[0],y1,q2[1]),.13,col); pipe((q2[0],y1,q2[1]),(q_[0],y1,q_[1]),.13,col)
    bx('beam',id,f,0,.3,hub-1.,hub+1.,2.2,3.4,on=[f'{id}.leg{q}' for q in range(4)],mat=0,col=col,g=id,dist=dist)
    w=f.by(0,-2.2); P2=lambda a,q,v=0.:(lambda p:(p[0],hub+q*math.sin(a),p[1]))(w(q*math.cos(a),v)); iron=(.62,.60,.54); m=22
    for i in range(m): a0,a1=2*math.pi*i/m,2*math.pi*(i+1)/m; pipe(P2(a0,r),P2(a1,r),.26,col); pipe(P2(a0,r*.52),P2(a1,r*.52),.12,col)
    ph=(n*.37)%.6
    for i in range(10):
        a=2*math.pi*i/10+ph
        for q in range(4): a2=a+.075*(q-1.5); pipe(P2(a2*1. ,r*.16),P2(a+.15*(q-1.5)*.9,r*.97),.20+.05*(q in(1,2)),iron)
    ball(*P2(0,0,-.3),1.2,(.45,.12,.08),0,0,dist); t=f.by(0,7.4); pipe((x,hub,z),(*f(0,6.)[:1],hub,f(0,6.)[1]),.22,col); dress((*f(0,7.8)[:1],hub+.2,f(0,7.8)[1]),(.2,4.2,5.2),yaw,3,(.60,.50,.20),dist=dist); dress((*f(-.16,7.8)[:1],hub+.2,f(-.16,7.8)[1]),(.1,2.6,1.1),yaw,3,(.08,.08,.08),dist=dist); lamp(x,hub+2,z,(1.,.12,.06),4,dist); ball(x,hub+1.8,z,.34,(1.,.1,.05),3.,dist=dist)
def engine_row():
    rn=random.Random('fans')
    for n,z,v in ((1,-229,8.),(2,-206,9.),(3,-181,11.),(5,-112,9.),(6,-88,11.)):
        s=sW(z); f=on_wall('W',s,edge('W',s,5)+v); engine(n,f.x,f.z,200.,28 if n<4 else 20); MINE.append((f.x,f.z,6,199,240))
        q=on_wall('W',s+9,edge('W',s+9,5)+7.); hit(q,-3,3,0,5,200,204) or house(f'u.shed{n}',q,6.,5.,200.,rn.choice((1,2)),dist=19,rn=random.Random(f'shed{n}'),lit=.7)
    # the last street: twelve front doors in facing pairs, on the way to the Last Stair
    s=sW(-196)
    for q in range(6):
        for e in (0,1):
            m=s+q*5.4; d=edge('W',m,4)+(8.2 if e else 0); f=on_wall('W',m,edge('W',m,4)+8.4) if e else None
            if e: house(f'u.lastdoor{q}',f,5.1,7.,150.,(2,3,2,3,3,2)[q],dist=19,rn=random.Random(f'ld{q}'),lit=.5,shop=False,top='pitch'); db(f,0,-.12,150,152.3,1.1,.16,3,NEON[q%6] if 0 else ((.40,.08,.05),(.08,.22,.26),(.10,.26,.14),(.45,.30,.08),(.25,.10,.24),(.12,.14,.30))[q],dist=19); lantern(*[f(1.2,-.5)[0],152.3,f(1.2,-.5)[1]],.22,i=2.,d=19)
if part('crown'): last_stair(); engine_row(); MINE.append((LS.x,LS.z,20,149,250))
# ================================================================================================ 6. the Four Towers, on the street at 80
TZ=dict(A=-125.5,B=-154.,C=-191.,D=-229.); GLASS=dict(A=(.34,.42,.46),B=(.30,.40,.42),C=(.42,.44,.46),D=(.44,.36,.24))
def rich_frame(q): z=TZ[q]; return on_wall('E',sE(z),edge('E',sE(z),3)+23.2)
def stage(id,f,u,v,y0,y1,L,D,on,g,col,lit=.5,fins=True,trim=(.55,.52,.46),dd=20,strong='mega'):
    bx('shell',id,f,u,v,y0,y1,L,D,on=on,mat=9,col=col,em=lit,g=g,dist=dd,strong=strong); 
    for a,b_ in ((-1,-1),(1,-1),(1,1),(-1,1)): db(f,u+a*(L/2-.3),v+b_*(D/2-.3),y0,y1,1.5,1.5,0,trim,dist=dd)
    for e in (-1,1):
        for q in range(1,int(L/4.4)): db(f,u-L/2+q*L/int(L/4.4),v+e*(D/2+.12),y0,y1,.32,.5,0,trim,dist=dd)
        for q in range(1,int(D/4.4)): db(f,u+e*(L/2+.12),v-D/2+q*D/int(D/4.4),y0,y1,.5,.32,0,trim,dist=dd)
    db(f,u,v,y1-.9,y1+.2,L+.9,D+.9,0,trim,dist=dd)
def open_floor(id,f,u,v,y0,h,L,D,on,g,n=3,trees=3,dd=20,rn=random):
    """a floor left open to the wind: columns, a garden, and light under the ceiling"""
    ids=[]
    for i in range(n):
        for j in range(n):
            if 0<i<n-1 and 0<j<n-1: continue
            ids.append(bx('column',f'{id}.{i}{j}',f,u+(i/(n-1)-.5)*(L-2.4),v+(j/(n-1)-.5)*(D-2.4),y0,y0+h,1.7,1.7,on=on,col=(.60,.57,.52),g=g,dist=dd))
    db(f,u,v,y0+h-.3,y0+h-.12,L-3,D-3,13,(1.,.80,.50),em=.9,dist=dd); db(f,u,v,y0,y0+.4,L-1.,D-1.,6,(.07,.15,.05),dist=dd)
    ids.append(bx('shell',id+'.core',f,u,v,y0,y0+h,L*.8,D*.8,on=on,mat=0,col=(.42,.41,.40),g=g,dist=dd,strong='mega'))                # the lifts and stairs: this is what holds the tower above
    for _ in range(trees): x,z=f(u+rn.uniform(-.4,.4)*L,v+rn.choice((-1,1))*rn.uniform(.32,.45)*D); ball(x,y0+2.2,z,(1.7,1.6,1.7),(.05,.10,.035),0,6,dd)
    for e in (-1,1): lamp(*[f(u,v+e*(D/2+1))[0],y0+h-1,f(u,v+e*(D/2+1))[1]],(1.,.75,.45),6,dd,18.)
    return ids
def rich_foot(q,f,g,L=26.,D=26.,dd=20):
    """legs sunk 44 m, below the line from the foot of the cliff; the raft; a tall lobby behind glass"""
    for a in (-1,0,1):
        for b_ in (-1,0,1): caisson(f'{g}.leg{a}{b_}',f,a*(L/2-2.4),b_*(D/2-2.4),79.,3.4,44. if b_<1 else 20.,g=g,dist=dd)
    bx('foundation',f'{g}.raft',f,0,0,77.5,80.6,L+1,D+1,on='rock',col=(.40,.39,.37),g=g,dist=dd)
    ids=[bx('column',f'{g}.lob{a}{b_}',f,(a/3-.5)*(L-2.6),(b_/3-.5)*(D-2.6),80.6,90.,2.,2.,on=[f'{g}.raft'],col=(.58,.55,.50),g=g,dist=dd) for a in range(4) for b_ in range(4) if a in (0,3) or b_ in (0,3)]+[bx('shell',f'{g}.lobcore',f,0,0,80.6,90.,L*.69,D*.69,on=[f'{g}.raft'],mat=0,col=(.58,.55,.50),g=g,dist=dd,strong='mega')]; db(f,0,0,80.6,89.8,L-4.4,D-4.4,9,(.5,.42,.3),em=1.,dist=dd); db(f,0,-D/2-1.2,85.2,85.7,9.,4.,3,(.5,.38,.16),dist=dd); [lamp(*[f(u,-D/2-3)[0],84.6,f(u,-D/2-3)[1]],(1.,.78,.5),6,dd) for u in (-7,0,7)]
    return ids
def four_towers():
    rn=random.Random('rich'); dd=20
    # A: the ballroom tower. A shaft, a flare, a round floor 34 m across behind glass, and a smaller tower standing over it on a ring of eight columns
    f=rich_frame('A'); g='u.richA'; o=rich_foot('A',f,g); c=GLASS['A']; stage(g+'.s0',f,0,0,90.,118.,26.,26.,o,g,c); o=open_floor(g+'.o1',f,0,0,118.,5.2,24.,24.,[g+'.s0'],g,4,4,dd,rn); stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c); BY=162.; x0,z0=f(0,0)
    for q,(r,y0,y1) in enumerate(((13.2,150.,153.),(14.7,153.,156.),(16.2,156.,159.),(17.6,159.,BY))):
        n=16
        for i in range(n): a=2*math.pi*(i+.5)/n; ri=3.; L=2*r*math.tan(math.pi/n)*1.002; add('slab',f'{g}.fl{q}.{i}',(x0+math.cos(a)*(r+ri)/2,(y0+y1)/2,z0+math.sin(a)*(r+ri)/2),(L,y1-y0,r-ri),90-math.degrees(a),on=[f'{g}.fl{q-1}.{i}' if q else g+'.s1',g+'.core0'],mat=0,col=(.60,.57,.52),g=g,dist=dd,walk=q==3)
    add('column',g+'.core0',(x0,(150.+BY)/2,z0),(6.4,BY-150.,6.4),f.yw,on=[g+'.s1'],col=CONC,g=g,dist=dd); BH=9.5
    for i in range(8): a=2*math.pi*(i+.5)/8; add('column',f'{g}.ring{i}',(x0+11.2*math.cos(a),BY+BH/2,z0+11.2*math.sin(a)),(1.5,BH,1.5),-math.degrees(a),on=[f'{g}.fl3.{2*i}',f'{g}.fl3.{(2*i+1)}'],col=(.72,.58,.30),g=g,dist=dd); pipe((x0+11.2*math.cos(a),BY,z0+11.2*math.sin(a)),(x0+11.2*math.cos(a),BY+BH,z0+11.2*math.sin(a)),1.05,(.70,.55,.26))
    add('column',g+'.core1',(x0,BY+BH/2,z0),(5.4,BH,5.4),f.yw,on=[g+'.core0'],mat=11,col=(.40,.10,.06),em=.8,g=g,dist=dd)
    for i in range(16): a=2*math.pi*(i+.5)/16; L=2*17.6*math.tan(math.pi/16); add('slab',f'{g}.lid.{i}',(x0+math.cos(a)*10.3,BY+BH+.7,z0+math.sin(a)*10.3),(L,1.4,14.6),90-math.degrees(a),on=[f'{g}.ring{i//2}',g+'.core1'],mat=0,col=(.62,.58,.50),g=g,dist=dd); dress((x0+math.cos(a)*17.3,BY+BH/2,z0+math.sin(a)*17.3),(L*.99,BH,.16),90-math.degrees(a),3,(.42,.33,.16),t=3,p=(3.2,2.4),dist=dd); dress((x0+math.cos(a)*17.9,BY+BH+1.5,z0+math.sin(a)*17.9),(L+.2,.35,.5),90-math.degrees(a),13,(1.,.70,.30),em=2.2,dist=dd); dress((x0+math.cos(a)*17.9,BY-.3,z0+math.sin(a)*17.9),(L+.2,.35,.5),90-math.degrees(a),13,(1.,.70,.30),em=2.2,dist=dd)
    for i in range(20): a=6.283*i/20; ball(x0+4.6*math.cos(a),BY+BH-1.6-.5*(i%2),z0+4.6*math.sin(a),.34,(1.,.82,.45),3.2,dist=dd); 
    for i in range(8): a=6.283*i/8; lamp(x0+8*math.cos(a),BY+6,z0+8*math.sin(a),(1.,.74,.36),13,dd,26.)
    for i in range(46): a=rn.uniform(0,6.283); r=rn.uniform(6,16); person(x0+r*math.cos(a),BY,z0+r*math.sin(a),rn,rn.choice(((.5,.08,.10),(.08,.08,.10),(.75,.68,.5),(.10,.22,.32),(.32,.12,.3))),False)
    yb=BY+BH+1.4; stage(g+'.s2',f,0,0,yb,196.,19.,19.,[f'{g}.lid.{i}' for i in range(16)]+[],g,c,strong='steel'); bx('slab',g+'.roof',f,0,0,196.,196.6,20.4,20.4,on=[g+'.s2'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(7,x0,z0,196.6,f.yw+155,on=[g+'.roof'],r=9.6,mast=22,dist=dd)
    # B: three steps with a garden on each
    f=rich_frame('B'); g='u.richB'; o=rich_foot('B',f,g,24.,26.); c=GLASS['B']; stage(g+'.s0',f,0,0,90.,132.,24.,26.,o,g,c,.42); stage(g+'.s1',f,0,2.6,132.,166.,24.,20.8,[g+'.s0'],g,c,.42); o=open_floor(g+'.o1',f,0,4.,166.,5.6,22.,17.5,[g+'.s1'],g,3,3,dd,rn); stage(g+'.s2',f,0,4.,171.6,203.,20.,17.,o,g,c,.42)
    for y,v,L in ((132.2,-10.4,22.),(166.2,-6.4,22.)): [ball(*[f(u,v+rn.uniform(-1,1))[0],y+1.4,f(u,v)[1]],(1.6,1.8,1.6),(.05,.11,.04),0,6,dd) for u in np.linspace(-L/2+2,L/2-2,7)]; rail(f,-L/2,L/2,v-2.2,y,dd); lamp(*[f(0,v)[0],y+3,f(0,v)[1]],(1.,.75,.45),6,dd)
    bx('slab',g+'.roof',f,0,4.,203.,203.6,21.,18.,on=[g+'.s2'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(8,*f(0,4.),203.6,f.yw+160,on=[g+'.roof'],r=9.6,mast=20,dist=dd)
    # C: two thin slabs with air between them, tied by a core and by three bridges of rooms
    f=rich_frame('C'); g='u.richC'; o=rich_foot('C',f,g); c=GLASS['C']; stage(g+'.s0',f,0,0,90.,104.,26.,26.,o,g,c)
    stage(g+'.front',f,0,-7.9,104.,190.,26.,10.2,[g+'.s0'],g,c,.55); stage(g+'.rear',f,0,7.9,104.,207.,26.,10.2,[g+'.s0'],g,c,.38); bx('shell',g+'.core',f,0,0,104.,190.,8.,5.6,on=[g+'.s0'],mat=0,col=(.42,.41,.40),g=g,dist=dd,strong='mega')
    for y in (122.,146.,171.): [bx('shell',f'{g}.link{int(y)}.{e}',f,e*8.5,0,y,y+7.6,8.8,5.5,on=[g+'.front',g+'.rear'],mat=9,col=(.5,.36,.2),em=1.,g=g,dist=dd,strong='steel') for e in (-1,1)]
    bx('slab',g+'.deck',f,0,-7.9,190.,190.6,27.,11.4,on=[g+'.front'],mat=2,col=PAVE,g=g,dist=dd,walk=True); db(f,-4,-7.9,190.6,190.9,12,5,7,(.02,.10,.14),dist=dd); rail(f,-13,13,-13.4,190.6,dd); bx('slab',g+'.roof',f,0,7.9,207.,207.6,27.,11.4,on=[g+'.rear'],mat=2,col=PAVE,g=g,dist=dd,walk=True); engine(9,*f(0,7.9),207.6,f.yw+165,on=[g+'.roof'],r=9.6,mast=19,dist=dd)
    # D: Mr Tse's. Four storeys of steps inwards, a great cross brace on each face, a gold lantern on top
    f=rich_frame('D'); g='u.richD'; o=rich_foot('D',f,g); c=GLASS['D']; y=90.; 
    for q,(w,h) in enumerate(((26.,34.),(23.4,31.),(20.6,28.),(17.6,20.))):
        stage(f'{g}.s{q}',f,0,0,y,y+h,w,w,o,g,c,.6,trim=(.52,.40,.18)); o=[f'{g}.s{q}']
        for sd in range(4):
            fs=f.by(0,0,90*sd); 
            for a,b_ in ((-1,1),(1,-1)): p=fs(a*(w/2-.4),-w/2-.45); r_=fs(b_*(w/2-.4),-w/2-.45); pipe((p[0],y+.6,p[1]),(r_[0],y+h-.6,r_[1]),.42,(.58,.44,.18))
        y+=h
        if q<3: [ball(*[f(a*(w/2-1.),b_*(w/2-1.))[0],y+.8,f(a*(w/2-1.),b_*(w/2-1.))[1]],(1.1,1.4,1.1),(.05,.11,.04),0,6,dd) for a,b_ in ((-1,-1),(1,-1),(1,1),(-1,1))]
    bx('slab',g+'.roof',f,0,0,y,y+.6,18.6,18.6,on=o,mat=2,col=PAVE,g=g,dist=dd,walk=True); db(f,0,0,y+.8,y+2.6,19.4,19.4,13,(1.,.68,.24),em=1.9,dist=dd); db(f,0,0,y+.6,y+2.8,18.6,18.6,0,(.4,.3,.14),dist=dd); engine(10,*f(0,0),y+.6,f.yw+170,on=[g+'.roof'],r=9.6,mast=18,dist=dd)
    for q in 'ABCD': f=rich_frame(q); MINE.append((f.x,f.z,14.5 if q!='A' else 15.5,79,250))
    # the crowded homes in the gaps between them: rooms that never see the sun
    Q=[(-111.8+.0,-112.4)]+[(-139.2,-141.5),(-166.8,-177.4),(-204.6,-215.4)]
    for q,(za,zb) in enumerate(Q[1:]):
        w=abs(za-zb)-.8; s=sE((za+zb)/2); e=edge('E',s,3)+9.9
        if w<4: w=1.9; continue
        f=on_wall('E',s,e); house(f'u.gap{q}a',f,w,13.,80.,(14,10,16)[q],dist=dd,rn=random.Random(f'gap{q}'),kind='new',lit=.6,fh=2.9,strong='rc'); f=on_wall('E',s,e+13.2); house(f'u.gap{q}b',f,w,11.,80.,(18,15,19)[q],dist=dd,rn=random.Random(f'gapb{q}'),kind='new',lit=.6,fh=2.9,strong='rc',shop=False)
        MINE.append((*f(0,0),w/2+7,80,140))
if part('rich'): four_towers()
# ================================================================================================ 7. Kite Roofs and the Cloud Gardens, on the shelf at 145
KR=None
def kites():
    global KR
    k='E'; rn=random.Random('kites'); dd=21; tiles=((.16,.19,.20),(.22,.13,.10),(.13,.17,.15),(.25,.20,.16))
    # the great court: a low row with the long ridge on it, a yard 12 m wide with a market floor six metres up, and a tall row behind
    z0,z1=-244.,-181.; n=7; W_=(z1-z0)/n; wd=lambda s,d,b=B[k]:min(1.,math.dist(b.at(s-1,d),b.at(s+1,d))/2)*W_
    for i in range(n):
        z=z0+(i+.5)*W_; s=sE(z); e=edge(k,s,4); f=on_wall(k,s,e+8.6); id=f'u.kite{i}'; bx('foundation',id+'.legs',f,0,5.,112.,145.1,W_-3,6.,on='rock',col=CONC,g=id,dist=dd); house(id,f,W_-.45,10.,145.,8,on=[id+'.legs'],dist=dd,rn=random.Random(id),kind='new',lit=.6,fh=2.95,top='none',strong='rc',back=True,dens=1.2); Y=145+8*2.95+.5
        pitch(f,0,5.,Y,W_+.05,11.6,3.8,dd,tiles[0],8,False); db(f,0,5.,Y+3.6,Y+4.05,W_,3.,3,(.24,.12,.08),dist=dd); WALK.append((*[f(0,5)[0],Y+4.05,f(0,5)[1]],W_/2,1.5,f.yw,dd,id+'.ridge')); MINE.append((*f(0,5),7,145,175))
        if i%7 in (1,2,3,4,5,6): a=f(-W_/2,5.); pipe((a[0],Y+4,a[1]),(a[0],Y+7.4,a[1]),.11,(.5,.08,.05)); lantern(a[0],Y+7.5,a[1],.3,i=1.8,d=dd)
        if i in(2,5): db(f,2,7.,Y+1.5,Y+6.4,1.3,1.1,0,(.30,.15,.11),dist=dd)
        g=on_wall(k,s,e+30.8); nf=(12,13,11,13,12,14,11)[i]; bx('foundation',f'u.tall{i}.foot',g,0,6.,139.,145.1,wd(s,e+42)-.6,13.,on='rock',col=CONC,g=f'u.tall{i}',dist=dd); house(f'u.tall{i}',g,wd(s,e+42)-.6,12.,145.,nf,on=[f'u.tall{i}.foot'],dist=dd,rn=random.Random(f'tall{i}'),kind='new',lit=.6,fh=2.9,strong='rc',back=True,dens=1.2,shop=True); MINE.append((*g(0,5),7,145,145+nf*3))
        m=on_wall(k,s,e+18.6); id=f'u.yard{i}'                                 # the market floor across the yard, on its own columns
        if i not in (0,6):
            for a in (-1,1):
                for v in (1.4,6.1,10.8): bx('column',f'{id}.c{a}{int(v)}',m,a*(W_/2-1.2),v,145.,150.2,.6,.6,on='rock',col=OLD,g=id,dist=dd)
                bx('beam',f'{id}.b{a}',m,a*(W_/2-1.2),6.1,150.2,150.9,11.6,.5,yaw=90,on=[f'{id}.c{a}{int(v)}' for v in (1.4,6.1,10.8)],col=OLD,g=id,dist=dd,strong='steel')
            bx('slab',id,m,0,6.1,150.9,151.25,W_-.6,11.9,on=[f'{id}.b-1',f'{id}.b1'],mat=2,col=PAVE,g=id,dist=dd,walk=True); [ (db(m,u,v,151.2,153.7,2.6,1.8,8,WOOD,p=(1.3,),dist=dd,seed=i*5+int(v)),db(m,u,v,153.8,153.95,3.6,3.,14,rn.choice(((.5,.05,.04),(.1,.2,.26),(.45,.25,.06),(.14,.24,.15))),em=.15,dist=dd),lamp(*[m(u,v)[0],154.4,m(u,v)[1]],i=4,d=dd)) for u,v in ((-2,3),(2,9))]; people(m,-W_/2,W_/2,1,11,151.2,3,rn)
        for y in (158,164,170,176): 
            if rn.random()<.75: a,b_=m(rn.uniform(-3,3),0),m(rn.uniform(-3,3),12.); rope((a[0],y,a[1]),(b_[0],y+1,b_[1]),.8,.03); [db(m,rn.uniform(-.2,.2)+0,v,y-1.3,y-.3,.5,.05,14,rn.choice(CLOTH),90,dist=dd) for v in np.arange(2,11,.8)]
        lamp(*[m(0,6)[0],148.5,m(0,6)[1]],(1.,.5,.2),6,dd); lamp(*[m(0,6)[0],162,m(0,6)[1]],(1.,.7,.4),5,dd)
    # the engine house at the ridge's south end, and engine 4 with the cable that crosses the whole valley
    s=sE(-175.6); f=on_wall(k,s,edge(k,s,4)+8.6); id='u.enginehouse'; bx('foundation',id+'.legs',f,0,5.,112.,145.1,7.,8.,on='rock',col=CONC,g=id,dist=dd); house(id,f,9.6,10.4,145.,8,on=[id+'.legs'],dist=dd,rn=random.Random(id),kind='old',lit=.5,fh=2.95,top='none',strong='rc',back=True); Y=145+8*2.95+.5; bx('slab',id+'.roof',f,0,5.2,Y,Y+.6,10.4,11.2,on=[id],mat=2,col=PAVE,g=id,dist=dd,walk=True); engine(4,*f(0,5.2),Y+.6,f.yw+150,on=[id+'.roof'],r=9.6,mast=17,dist=dd); MINE.append((*f(0,5),7,145,200))
    a=f(0,5.2); d=on_wall('W',DOOR['s'],inv('W',DOOR['s'],DOOR['y'])-1.2)(0,0); rope((a[0],Y+15.,a[1]),(d[0],DOOR['y']+11.,d[1]),16.,.30,(.05,.05,.05),40); KR=(a,Y)
    # roofs that step down to the south, no two at one height, planks between them; and the kites
    q=0; z=-169.
    while z<-34.:
        for row,(v,dp) in enumerate(((8.8,8.),(18.6,9.),(29.4,8.6),(39.4,8.))):
            w=rn.choice((7.,8.,9.,10.)); s=sE(z+4.5) if z<-60 else at_z('E',z+4.5+38); m=s; f=on_wall(k,m,edge(k,m,4)+v)
            if edge(k,m,4)+v+dp>back(k,m,4)-14 or f(0,4)[0]>203 or math.hypot(f(0,4)[0]-229,f(0,4)[1]+126)<33: continue
            cable_cut=z<-164; nf=rn.choice((2,3,3,4,5)) if row<2 else rn.choice((3,4,5,6)); nf=min(nf,4) if -139<z<-112 else nf; h=nf*2.9+.5
            if hit(f,-w/2,w/2,.1,dp,145.4,145+h+1) or taken(*f(0,dp/2),w/2,145,145+h): continue
            id=f'u.kr{q}'; q+=1; house(id,f,w,dp,145.,nf,dist=None,rn=random.Random(id),kind='old',fh=2.9,top='pitch',lit=.6,back=row%2==0); MINE.append((*f(0,dp/2),w/2,145,145+h))
            if row==0: pass
            if rn.random()<.55: x,zz=f(rn.uniform(-2,2),dp/2); H=rn.uniform(16,34); tx,tz=x+rn.uniform(-24,4),zz+rn.uniform(-10,10); kite(x,145+h+3,zz,tx,145+h+H,tz,rn,dd)
        z+=9.6
    for i in range(9): f=on_wall(k,sE(-240+i*7),edge(k,sE(-240+i*7),4)+13.6); x,z=f(0,0); kite(x,172.5,z,x-rn.uniform(10,34),rn.uniform(188,226),z+rn.uniform(-14,16),rn,dd)
def kite(x,y,z,x1,y1,z1,rn,dd):
    c=rn.choice(((.80,.08,.06),(.90,.55,.06),(.06,.40,.55),(.85,.80,.70),(.10,.50,.25),(.65,.10,.40))); rope((x,y,z),(x1,y1,z1),2.5,.035,(.5,.5,.45),7); s=rn.uniform(1.5,2.9); yw=rn.uniform(-40,40)+90
    for q in range(5): t=(q-2)/2.; dress((x1,y1+t*s*.9,z1),(s*2*(1-abs(t))*.95+.25,s*.48,.08),yw,14,c,dist=dd)
    p=(x1,y1-s*.9,z1)
    for q in range(5): n_=(p[0]+rn.uniform(-.7,.7),p[1]-1.,p[2]+rn.uniform(-.7,.7)); pipe(p,n_,.07,c,14); p=n_
if part('kites'): kites()
GA=dict(u=27.,v=32.,y=162.,y2=172.); 
def garden_block(name,f,nu,nv,bu,bv,lv,dd=25,stone=(.62,.60,.55),cross=()):
    """white stone arcades with a garden on the roof: solid rooms at the back that take the wind, one open row of arches in front of them"""
    N=len(lv)-1; U=[(i-nu/2)*bu for i in range(nu+1)]; V=[j*bv for j in range(nv+1)]; g=name; W_=U[-1]-U[0]+1.6; vb=(V[1]+V[-1])/2; Db=V[-1]-V[1]
    for i,u in enumerate(U): bx('foundation',f'{g}.leg{i}.0',f,u,0,lv[0]-14,lv[0]+.2,2.4,2.4,on='rock',col=CONC,g=g,dist=dd)
    bx('foundation',f'{g}.raft',f,0,vb,lv[0]-10,lv[0]+.2,W_,Db,on='rock',col=CONC,g=g,dist=dd)
    for l in range(N):
        y0,y1=lv[l],lv[l+1]; z0=y0+(.2 if not l else 0); t=1.35+.12*(N-1-l); C=lambda i:f'{g}.c{l}.{i}'; bw=(lambda i:f'{g}.c{l-1}.{i}') if l else (lambda i:f'{g}.leg{i}.0'); under=f'{g}.f{l-1}.body' if l else f'{g}.raft'; body=f'{g}.body{l}'
        bx('shell',body,f,0,vb,z0,y1-.6,W_,Db,on=[under],mat=1,col=stone,em=.5,g=g,dist=dd,strong='rc')
        bx('slab',f'{g}.f{l}.body',f,0,vb,y1-.6,y1,W_,Db,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for i,u in enumerate(U): bx('column',C(i),f,u,0,z0,y1-.6,t,t,on=[bw(i)],col=stone,g=g,dist=dd); i in cross and bx('wall',f'{g}.cross{l}.{i}',f,u,(t/2+V[1])/2,z0,y1-.6,V[1]-t/2,.9,yaw=90,on=[under if l==0 else f'{g}.cross{l-1}.{i}'],col=stone,g=g,dist=dd)
        for i in range(nu): bx('slab',f'{g}.f{l}.{i}.0',f,U[i]+bu/2,(V[1]-t/2)/2,y1-.6,y1,bu+.02,V[1]+t/2,on=[C(i),C(i+1),body],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')
        ah=min(bu*.5,(y1-y0)*.42)
        for i in range(nu): db(f,U[i]+bu/2,-.1,y1-1.6-ah,y1-.6,bu,1.1,0,stone,t=1,p=(bu/2-t/2,0,ah-.5),dist=dd); x,z=f(U[i]+bu/2,3); lamp(x,y1-3,z,(1.,.72,.42),5,dd,18.)
        ah=min(bv*.5,(y1-y0)*.42)
        for e,u in ((0,U[0]-.1),(1,U[-1]+.1)): db(f,u,V[0]+bv/2,y1-1.6-ah,y1-.6,bv,1.1,0,stone,yaw=90,t=1,p=(bv/2-t/2,0,ah-.5),dist=dd)
        db(f,0,-.9,y1-.55,y1+.0,U[-1]-U[0]+2.4,.9,0,stone,dist=dd)
    return U,V
LAWN=(.075,.17,.045)
LAWN_S,LAWN_IN=949.,4.2
def gardens():
    global LASTLAWN
    rn=random.Random('cloud'); dd=25; white=(.74,.73,.70)
    # the first garden: across the bridge from the ballroom
    s=sE(-126.5); f=on_wall('E',s,206.6-B['E'].at(s,0)[0]); U,V=garden_block('u.gardenA',f,4,4,6.6,7.2,[145.,153.,162.],dd,cross=(2,))
    db(f,-1,9.5,162.,162.35,20,16,6,LAWN,dist=dd); db(f,9.5,8,162.,162.12,4.,18,2,(.55,.53,.48),dist=dd); db(f,0,14,162.36,162.46,1.4,24,2,(.55,.53,.48),dist=dd,yaw=90)
    for u,v in ((-10,3),(-10,16),(6,4),(-3,17),(5,17)): tree(*[f(u,v)[0],162.,f(u,v)[1]],rn,1.1)
    g2=on_wall('E',s,206.6-B['E'].at(s,0)[0]+19.); garden_block('u.gardenA2',F(*f(0,21.8),f.yw),4,1,6.6,6.8,[162.,172.],dd) if 0 else None
    tea=f.by(-5,20.); bx('shell','u.teahouse',tea,0,3.2,162.,166.,9.,6.,on=['u.gardenA.f1.body'],mat=11,col=(.34,.12,.07),em=.9,g='u.teahouse',dist=dd,strong='rc'); pitch(tea,0,3.2,166.,11,8.4,3.,dd,(.12,.17,.15)); rail(f,-13,13,-.5,162,dd,(.7,.68,.62)); rail2(f,0,28,-13.2,162,dd,(.7,.68,.62)); rail2(f,0,28,13.2,162,dd,(.7,.68,.62)); people(f,-10,10,2,20,162.,6,rn)
    # the cells: three iron doors in the lowest tier, at the foot of the garden stair
    for u in (-9.9,-3.3,9.9): db(f,u,-.2,145,152.4,5.2,.6,0,(.36,.35,.34),dist=dd); db(f,u,-.6,145,148.2,1.5,.2,3,(.16,.17,.18),dist=dd); lamp(*[f(u,-1.6)[0],149,f(u,-1.6)[1]],(.7,.85,1.),3,dd)
    # the bridge from the ballroom
    fa=rich_frame('A'); x0,z0=fa(0,0); a=(x0+17.4,z0); c=f(z0*-1-(-f.z),0); c=(f(0,0)[0]+9.,z0); truss('u.cloudbridge',a,c,162.,4.4,4.4,['u.richA.fl3.0','u.gardenA.f1.body'],dist=dd); print('ballroom bridge',round(math.dist(a,c)-9.6,1),'m')
    # the last lawn: three tiers of white arches on the lip, a lawn on the roof, a pool cut into its edge
    s=LAWN_S; e=edge('E',s,4); q0,q1=(B['E'].at(s+q,edge('E',s+q,4)) for q in (-14,14)); yw=math.degrees(math.atan2(-(q1[1]-q0[1]),q1[0]-q0[0])); ex=B['E'].at(s,e); f=F(ex[0],ex[1],yw).by(0,LAWN_IN); U,V=garden_block('u.lastlawn',f,5,3,6.8,6.2,[145.,154.,163.,172.],dd); LASTLAWN=f; Y=172.
    db(f,3.6,9.4,Y,Y+.4,26.6,18.,6,LAWN,dist=dd); db(f,-13.2,8,Y,Y+.2,6.6,19,2,(.60,.58,.53),dist=dd); db(f,-13.4,4.2,Y+.02,Y+.42,8.4,8.6,0,(.70,.69,.66),dist=dd); db(f,-13.4,4.2,Y+.3,Y+.46,7.6,7.8,7,(.02,.05,.06),dist=dd)
    for u,v in ((8,14),(15,15),(14,3)): tree(*[f(u,v)[0],Y,f(u,v)[1]],rn,1.5)
    db(f,2,18.4,Y,Y+3.4,31,.5,0,white,dist=dd); db(f,2,18.4,Y+3.4,Y+3.7,31.6,1.1,3,(.10,.14,.13),dist=dd); rail(f,-8.6,17,-.5,Y,dd,(.7,.68,.62)); [lamp(*[f(u,17)[0],Y+2.6,f(u,17)[1]],(1.,.8,.55),3.6,dd) for u in (-6,4,14)]
    # the footbridge: two metres wide, from the first garden's upper stair to the last lawn, over the cable car's roof
    c=f(U[-1]+.2,V[-1]-3.); g=on_wall('E',sE(-126.5),206.6-B['E'].at(sE(-126.5),0)[0]); a=g(-13.6,25.); st=g.by(-10.,21.); id='u.gardenstair'
    bx('wall',id+'.pier',st,0,4.2,162.,171.,5.4,7.,on=['u.gardenA.f1.body'],mat=0,col=white,g=id,dist=dd); bx('slab',id,st,0,4.2,171.,171.6,6.6,8.2,on=[id+'.pier'],mat=2,col=PAVE,g=id,dist=dd,walk=True); [db(st,3.6+q*.42,4.2,162+(24-q)*.39-.6,162+(24-q)*.39,.44,3.,2,(.6,.58,.53),dist=dd) for q in range(24)]
    m=((a[0]+c[0])/2,(a[1]+c[1])/2); gy=float(ground(*m)); bx('foundation','u.footbridge.foot',F(m[0],m[1],0),0,0,gy-3,gy+1,4,4,on='rock',col=CONC,g='u.footbridge.pier',dist=dd); bx('wall','u.footbridge.pier',F(m[0],m[1],0),0,0,gy+1,169.4,3.4,2.6,on=['u.footbridge.foot'],col=white,g='u.footbridge.pier',dist=dd)
    truss('u.footbridge.a',a,m,171.6,2.2,2.2,[id,'u.footbridge.pier'],dist=dd); truss('u.footbridge.b',m,c,171.6,2.2,2.2,['u.footbridge.pier','u.lastlawn.f2.body'],dist=dd); print('footbridge',round(math.dist(a,m),1),'+',round(math.dist(m,c),1),'m')
    # villas and walled lawns behind the kite roofs, up to the edge of the cube
    for q,(x,z,w,d,h,t) in enumerate(((219,-232,15,12,13,1),(238,-222,13,15,18,0),(221,-205,14,13,9,1),(240,-192,14,12,14,1),(222,-178,15,12,17,0),(240,-166,13,14,10,1),(221,-152,14,9,8,1),(241,-146,12,10,19,0))):
        g=F(x,z,-90+(q%3-1)*4); id=f'u.villa{q}'; bx('foundation',id+'.foot',g,0,0,142,145.8,w+1.5,d+1.5,on='rock',col=white,g=id,dist=dd); bx('shell',id,g,0,0,145.8,145.8+h,w,d,on=[id+'.foot'],mat=9 if q%2 else 1,col=white if q%2==0 else (.5,.52,.5),em=.5,g=id,dist=dd,strong='rc'); pitch(g,0,0,145.8+h,w+2.4,d+2.4,3.6,dd,(.10,.15,.14)) if t else [ball(*[g(a*w*.3,b_*d*.3)[0],145.8+h+1.2,g(a*w*.3,b_*d*.3)[1]],(1.8,1.7,1.8),(.05,.11,.04),0,6,dd) for a in (-1,1) for b_ in (-1,1)]
        db(g,0,d/2+4.5,145,145.3,w+5,7,6,LAWN,dist=dd); db(g,0,d/2+8.3,145,147.8,w+6,.4,0,white,dist=dd); db(g,0,d/2+8.3,147.8,148.1,w+6.4,1.,3,(.10,.14,.13),dist=dd); lamp(*[g(0,d/2+3)[0],148,g(0,d/2+3)[1]],(1.,.8,.55),4,dd); tree(*[g(w*.4,d/2+4)[0],145,g(w*.4,d/2+4)[1]],rn,1.2); MINE.append((x,z,max(w,d)/2+5,145,170))
    for c_ in ('u.gardenA','u.lastlawn'): pass
if part('gardens'): gardens()
# ================================================================================================ 8. the moving stairs: from the station street to the bridge's east end
def movers():
    k='E'; rn=random.Random('movers'); b=B[k]; s1=at_z('E',-104)-8.2; run=34.6; s0=s1-42.; lv=[0.,20.,40.,60.,80.]; dd=3; name='u.mover'; nb=6; w=(s1-s0)/nb
    df=lambda s:front(k,s,1.); m=(s0+s1)/2; red=(.50,.07,.05); MINE.append((*b.at(m,df(m)+6),20,0,81))
    # four blocks of homes, one on the other, each with a covered street through the storey at its top
    for i in range(nb):
        s=s0+(i+.5)*w; d0=df(s); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,.5))-d0); below=bx('foundation',f'{name}.foot{i}',f,0,dep(0)/2,-3.,.2,L,dep(0),on='rock',col=CONC,g=name,dist=dd); last=[below]
        for q in range(4):
            y=lv[q]+(.2 if not q else 0); y7,y13,y20=lv[q]+7.,lv[q]+13.6,lv[q]+20.; col=rn.choice(HOME)
            a=bx('shell',f'{name}.{q}.{i}.a',f,0,dep(y)/2,y,y7,L,dep(y),on=last,mat=1,col=col,em=.5,g=name,dist=dd,strong=('mega','rc','steel','steel')[q]); c=bx('shell',f'{name}.{q}.{i}.b',f,0,dep(y7)/2,y7,y13,L,dep(y7),on=[a],mat=1,col=rn.choice(HOME),em=.5,g=name,dist=dd,strong=('mega','rc','steel','steel')[q])
            fl=bx('slab',f'{name}.{q}.{i}.street',f,0,dep(y7)/2,y13,y13+.4,L,dep(y7),on=[c],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); D=dep(y13); r=5.
            h=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+D)/2,y13+.4,y20-.5,L,D-r,on=[fl],mat=1,col=col,em=.6,g=name,dist=dd,strong=('mega','rc','steel','steel')[q]); p=bx('shell',f'{name}.{q}.{i}.pier',f,0,r/2,y13+.4,y20-.5,3.4,r,on=[fl],mat=0,col=CONC,g=name,dist=dd,strong='mega')
            t=bx('slab',f'{name}.{q}.{i}.over',f,0,D/2,y20-.5,y20,L,D,on=[h,p],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); last=[t]
            [db(f,e*L*.33,r-.14,y13+.4,y13+3.9,L*.3,.3,8,WOOD,p=(2.4,),dist=dd,seed=rn.randrange(999)) for e in (-1,1)]; lamp(*[f(2.4,2.6)[0],y13+4.6,f(2.4,2.6)[1]],(1.,.66,.32),4.,dd); people(f,1.6,3.2,1.6,4.,y13+.4,1,rn); g_=f.by(0,0); mess(g_,L,lv[q]+4.,y13-.3,0,dd,rn); grow(g_,L,lv[q]+4.,y13-.3,0,f.yw,dd,rn,.8)
    for q in range(4):
        up=1 if q%2==0 else -1; y0=lv[q]; n=22; a0=m-up*run/2
        for i in range(n):
            t=(i+.5)/n; s=a0+up*run*t; f=on_wall(k,s,df(s)); y=y0+20*t; L=run/n+.06; db(f,0,-1.5,y-.75,y-.1,L,2.5,2,(.22,.22,.23),dist=dd); db(f,0,-1.5,y+2.9,y+3.1,L,3.1,3,red,dist=dd); db(f,0,-2.7,y-.1,y+1.1,L,.09,13,(1.,.72,.36),em=.45,dist=dd)
            if i%4==0: db(f,0,-2.7,y+1.,y+3.,.12,.12,0,(.3,.06,.04),dist=dd); db(f,0,-.5,y-2.2,y-.7,.4,2.6,0,(.25,.24,.23),dist=dd); lamp(*[f(0,-1.6)[0],y+2.5,f(0,-1.6)[1]],(1.,.68,.34),4.6,dd)
            if i%5==2: x,z=f(0,-1.5); person(x,y,z,rn); WALK.append((x,y,z,L*2.5,1.2,f.yw,dd,f'{name}.flight{q}'))
        for t in (0,1): s=a0+up*run*t; f=on_wall(k,s,df(s)); db(f,0,-1.2,y0+20*t-.3,y0+20*t,4.,3.4,2,PAVE,dist=dd)
    # the bridge head: from the deck's end across to the street at 80
    g='u.bridgehead'; Y=K.ADECK; xs=(163.,171.5); zs=(-65.,-73.5); ids=[]
    for i,x in enumerate(xs):
        for j,z in enumerate(zs): gy=float(ground(x,z)); ids.append(add('column',f'{g}.{i}{j}',(x,(gy-1+Y-1.2)/2,z),(1.7,Y-1.2-gy+1,1.7),0,on='rock',col=CONC,g=g,dist=17))
    add('slab',g,(166.6,Y-.6,-69.4),(11.2,1.2,11.6),0,on=ids,mat=2,col=PAVE,g=g,dist=17,walk=True); n=22; yaw=0
    for i in range(n): x,z=173.+(i+.5)*.52,-73.6-(i+.5)*.12; dress((x,Y-(Y-80)*(i+1)/n-.3+.35,z),(.56,.6,4.4),12,2,STONE,dist=17)
    house('u.headhouse',F(168.5,-63.2,180),6.4,1. if 0 else 4.4,Y,3,on=[g],dist=17,strong='timber',top='pitch',lit=.8) if 0 else None
if part('movers'): movers()
# ================================================================================================ 9. density: homes on every cliff, houses on every shelf
_A.clear()
def lean(name,k,j,s0,s1,rn,hmax,dep=11.5,off=4.6):
    """a run of tall narrow houses that stand on the shelf and lean their backs on the cliff: each its own height and its own colour, some with a door on the roof to the street above"""
    lo=TOPS[k][j-1]; hi=TOPS[k][j]; s=s0; q=0
    while s<s1-6:
        w=min(rn.choice((8.,9.5,11.,13.,15.)),s1-s); m=s+w/2; d0=max(front(k,m,lo+1),edge(k,m,j-1)+off); f=on_wall(k,m,d0); dp=min(dep,back(k,m,j-1)-d0-.4); fh=rn.choice((2.9,3.,3.2)); nf=int(min(hmax,rn.choice((.35,.5,.62,.75,.9,1.04))*(hi-lo),dp*4.6 if w<12 else dp*5.)/fh); top=lo+nf*fh+.5
        blocked=any(k_==k and abs(s_-m)<w/2+w_ and y0<top and y1>lo for k_,s_,w_,y0,y1 in STRIP)
        while nf>1 and not blocked and (taken(*f(0,dp/2),w/2-1.6,lo+1,top) or hit(f,-w/2,w/2,.1,dp,lo+.4,top+1.5)): nf-=2; top=lo+nf*fh+.5
        if nf>1 and dp>5 and not blocked:
            id=f'{name}l{q}'; house(id,f,w-.2,dp,lo,nf,fh=fh,rn=random.Random(id),kind=rn.choice(('old','old','new')),strong='mega' if nf*fh>45 else 'rc',lit=rn.uniform(.35,.55),top='pitch' if nf<7 and rn.random()<.4 else 'roof'); MINE.append((*f(0,dp/2),w/2,lo,top))
            if hi-9<top<hi-.5: db(f,0,dp+1.5,hi-.6,hi,2.6,5.,2,PAVE)                            # the plank from its roof to the next street
        s+=w+(rn.uniform(.2,.8) if rn.random()<.75 else rn.uniform(1.6,3.2)); q+=1
def terrace(name,k,j,s0,s1,lv,rn):
    """streets inside a wall of homes: solid rooms, then a covered street through the storey on top of them, then rooms again. Each bay stops where it likes"""
    lo,hi=TOPS[k][j-1],TOPS[k][j]; b=B[k]; nb=max(1,round((s1-s0)/6.8)); w=(s1-s0)/nb; r=4.6; n=len(lv)-1; stop=n; red=[]
    for i in range(nb):
        s=s0+(i+.5)*w; d0=max(front(k,s,lo+1,12.5),edge(k,s,j-1)+4.4); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,lo+.5))-d0); top=min(lv[-1],hi)
        if any(k_==k and abs(s_-s)<L/2+w_ and y0<top and y1>lo for k_,s_,w_,y0,y1 in STRIP): continue
        if rn.random()<.45: stop=rn.choice([q for q in range(max(1,n-3),n+1)])
        m=stop
        while m>0 and (taken(*f(0,5.),L/2-1.6,lo+1,lv[m]) or hit(f,-L/2,L/2,.1,dep(lo)-.6,lo+.4,lv[m]+1.)): m-=1
        if m<1 or back(k,s,j-1)-d0<6.: continue
        last=[bx('foundation',f'{name}.foot{i}',f,0,dep(lo)/2,lo-4.,lo+.1,L,dep(lo),on='rock',col=CONC,g=name)]; dd=P[-1]['dist']
        for q in range(m):
            y=lv[q]+(.1 if not q else 0); y1=lv[q+1]; ys=y1-min(5.6,(y1-lv[q])*.62); D=dep(y); St='mega' if m-q>3 else 'steel' if m>3 and m-q<3 else 'rc'; hc=rn.choice(HOME); shop=q==0
            if ys-y>3.4: h=bx('shell',f'{name}.{q}.{i}.a',f,0,D/2,y,ys-.4,L,D,on=last,mat=1,col=hc,em=rn.uniform(.35,.6),g=name,dist=dd,strong=St,seed=rn.randrange(9999)); fl=bx('slab',f'{name}.{q}.{i}.street',f,0,D/2,ys-.4,ys,L,D,on=[h],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel'); g_=f; grow(g_,L,y+(3.9 if shop else .5),ys-.6,0,f.yw,dd,rn,1.); mess(g_,L,y+(3.9 if shop else .3),ys-.5,0,dd,rn); shop and db(f,0,-.14,y,y+3.5,L-.3,.3,8,WOOD,p=(L/2,),dist=dd,seed=rn.randrange(999))
            else: ys=y; fl=last[0]
            Du=dep(ys); h2=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+Du)/2,ys,y1-.5,L,Du-r,on=[fl],mat=1,col=hc,em=.6,g=name,dist=dd,strong=St); pr=bx('shell',f'{name}.{q}.{i}.pier',f,0,r/2,ys,y1-.5,3.2,r,on=[fl],mat=0,col=OLD if i%3 else CONC,g=name,dist=dd,strong='mega'); last=[bx('slab',f'{name}.{q}.{i}.over',f,0,Du/2,y1-.5,y1,L,Du,on=[h2,pr],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel')]
            for e in (-1,1): db(f,e*(L/4+.8),r-.14,ys,ys+3.4,L/2-1.8,.3,8,WOOD,p=(2.,),dist=dd,seed=rn.randrange(999))
            rail(f,-L/2,L/2,.1,ys,dd); lamp(*[f(2.4,1.8)[0],ys+3.6,f(2.4,1.8)[1]],rn.choice(((1.,.66,.32),(1.,.45,.2),(.3,.9,.8),(1.,.3,.5))),4.5,dd); rn.random()<.5 and people(f,1.8,3.,1.,3.6,ys,1,rn); rn.random()<.4 and lantern(*[f(-2.6,-.4)[0],ys+3.2,f(-2.6,-.4)[1]],.34,d=dd)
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
# arcades that fell in the collapse test. Houses that stand on the shelf take their place
FELL_ONCE=set('u.W3a0 u.W4h1 u.W3b2 u.W3b0 u.W5j1 u.W3d0 u.W5k0 u.W3d1 u.W5j3 u.E3c2 u.E3c0 u.E3a0 u.E4g4 u.E3b0 u.E3c1 u.E3c4 u.E4f1 u.E4f2 u.E4g3 u.W5j0 u.E3a2'.split())
def wallrun(k,j,z0,z1,seed,weights=(.40,.18,.32,.10),frac=(1.,1.,.8,.62),skip=()):
    rn=random.Random(seed); s0,s1=sorted((at_z(k,z0),at_z(k,z1))); s=s0; q=0; lo,hi=TOPS[k][j-1],TOPS[k][j]
    while s<s1-9:
        L=min(rn.uniform(24,54),s1-s); r=rn.random(); a,c=s,s+L; nm=f'u.{k}{j}{seed}{q}'; m=(a+c)/2; narrow=back(k,m,j-1)-edge(k,m,j-1)<17
        if any(a<y_ and c>x_ for x_,y_ in skip): pass
        elif narrow: lean(nm,k,j,a,c,rn,58.,off=3.3) if r<.88 else bare(k,j,a,c,rn)
        elif r<weights[0]+weights[1]:
            f_=rn.choice(frac); lv=[lo]; [lv.append(lv[-1]+g) for g in gaps(rn,hi-lo)]; n=len(lv)-1; keepn=max(2,round(n*f_)); lv=lv[:keepn+1]
            by,kd=rn.choice((5.9,6.5,7.1)),rn.choice(('old','old','new'))
            if nm in FELL_ONCE: (terrace if sum(map(ord,nm))%3 else lean)(nm,k,j,a,c,*((lv,random.Random(nm)) if sum(map(ord,nm))%3 else (random.Random(nm),64.))); q+=1; s+=L+rn.uniform(.4,3.); continue
            climb(nm,k,j,a,c,lv,open=r>weights[0] and not narrow,seed=nm,top=lv[-1] if keepn<n else None,ledge=5. if not narrow else 3.6,bay=by,kind=kd)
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
    wallrun('E',4,-246,-216,'d'); wallrun('E',4,-206,-116,'e'); wallrun('E',4,-94,60,'f',frac=(1.,.85,.7)); wallrun('E',4,60,246,'g')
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
# ================================================================================================ 10. the New Tower, last: a light steel ring on the Drum, 70 floors of doors, nobody home
def new_tower():
    """Its bones are the ones that were tested with the Drum: 32 short walls and 32 posts at the road, a solid ring from +5 to +9.5, then steel slices.
    Two of the walls are left out, one on each side, and the road runs through there."""
    tx,tz=TOWER['drum'][:2]; N=32; dd=24; g='u.new'; road=(0,16); sill0,sill1,top=5.,9.5,215.; lifts=18; H=(top-sill1)/lifts; cold=(.40,.46,.50); rn=random.Random('new')
    def ring(r0,r1,y0,y1,i,wd=None,edge=False): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return (tx+math.cos(a)*rm,(y0+y1)/2,tz+math.sin(a)*rm),(wd or 2*r1*math.tan(math.pi/N)*1.002,y1-y0,r1-r0),90-math.degrees(a)
    crown=lambda i:lifts-int(round(4*(.5-.5*math.cos(2*math.pi*(i-21)/N))**1.5))                 # the top steps down round the ring like a stair, highest to the north-west where the start sees it
    for i in range(N):
        dk=[f'drum.deck{(i-1)%N}',f'drum.deck{i}']
        if i not in road: c,s,yw=ring(30.4,44.9,0,sill0,i,3.2 if min(abs((i-r+16)%32-16) for r in road)==1 else 2.,True); add('wall',f'{g}.foot{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
        c,s,yw=ring(24.3,26.7,0,sill0,i,2.4,True); add('column',f'{g}.post{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
    for i in range(N): c,s,yw=ring(24.,45.,sill0,sill1,i); add('beam',f'{g}.sill{i}',c,s,yw,on=[f'{g}.post{i}',f'{g}.post{(i+1)%N}'],col=(.46,.47,.47),g=g,dist=dd); c,s,yw=ring(45.,45.25,sill1-1.3,sill1-.5,i); dress(c,s,yw,13,(.62,.80,1.),em=1.1,dist=dd); (i%3==0) and lamp(tx+math.cos(2*math.pi*(i+.5)/N)*36,4.,tz+math.sin(2*math.pi*(i+.5)/N)*36,(.75,.88,1.),7,dd,22.)
    for i in range(N):
        pr=f'{g}.sill{i}'; a=2*math.pi*(i+.5)/N; ca,sa=math.cos(a),math.sin(a); e=2*math.pi*i/N; n=crown(i)
        for q in range(n):
            y0,y1=sill1+H*q,sill1+H*(q+1); c,s,yw=ring(24.,45.,y0,y1,i); garden=q in(7,13) and (i+q)%8 in(2,3,4)
            pr=add('shell',f'{g}.{q}.{i}',c,s,yw,on=[pr],mat=9,col=cold if not garden else (.20,.23,.24),em=.05+.10*((i*7+q*3)%5==0),g=g,dist=dd,strong='steel',seed=q*41+i)
            c,s,y_=ring(45.,45.55,y1-1.1,y1-.1,i); dress(c,s,y_,0,(.62,.64,.63),dist=dd)
            if (i+q)%3==0 and rn.random()<.55: b=rn.uniform(1.5,H-4); c,s,y_=ring(45.,46.1,y0+b,y0+b+2.6,i,rn.uniform(3.,7.)); dress(c,s,y_,9,(.52,.58,.60),em=.06,dist=dd)
        t=sill1+H*n; dress((tx+math.cos(e)*45.35,(sill1+t)/2,tz+math.sin(e)*45.35),(1.1,t-sill1,1.5),90-math.degrees(e),0,(.66,.67,.66),dist=dd); c,s,y_=ring(44.4,45.4,t,t+1.2,i); dress(c,s,y_,0,(.6,.62,.6),dist=dd); WALK.append((tx+ca*34.5,t,tz+sa*34.5,3.3,10.,yw,dd,f'{g}.top{i}'))
        if i%4==1: ball(tx+ca*44,t+1.6,tz+sa*44,.4,(1.,.1,.06),3.,dist=dd); lamp(tx+ca*44,t+2,tz+sa*44,(1.,.12,.06),3.,dd)
        # inside: a gallery on every floor, and doors behind it. Drawn as one screen for each lift
        for q in range(n): y0=sill1+H*q; c,s,y_=ring(22.6,24.,y0,y0+.35,i); [dress((c[0],y0+k*3.14,c[2]),s,y_,2,PAVE,dist=dd) for k in range(4)] if q%2==0 or i%2 else None
    a=2*math.pi*(21.5)/N; y=121.                          # floor 40: the one lit window, seen from the start
    for i in range(20,24): c,s,yw=ring(45.,45.7,y-.2,y+2.9,i); dress(c,s,yw,13,(1.,.76,.42),em=1.5 if i==21 else .55,dist=dd); b=2*math.pi*(i+.5)/N; lamp(tx+math.cos(b)*48,y+1,tz+math.sin(b)*48,(1.,.72,.38),9 if i==21 else 4,dd,18.)
if part('new'): new_tower()
# ================================================================================================ 11. White Wards: the clinics in the tall tower's top half, the dentists' wall at its door, a surgery on its rim. Light things only: the tower is not mine
def white_wards():
    x0,z0,Ro,_=TOWER['gauge']; n=24; dd=23; rn=random.Random('white'); W3=(.86,.92,.98); rim=lambda i:106.+23*i/24; HARD=(.80,.92,1.); g='u.white'
    def ring(r0,r1,y0,y1,i,wd=None,at=.5): a=2*math.pi*(i+at)/n; rm=(r0+r1)/2; return (x0+math.cos(a)*rm,(y0+y1)/2,z0+math.sin(a)*rm),(wd or 2*r1*math.tan(math.pi/n)*1.002,y1-y0,r1-r0),90-math.degrees(a)
    def cross(c,yw,s,col,em=2.4): [dress(c,(s if h else s*.3,s*.3 if h else s,.3),yw,13,col,em=em,dist=dd) for h in (0,1)]
    def tooth(i,r,y,s):                                  # a tooth as big as a door: a crown and two roots
        for u,v,q in ((-.28,.25,.42),(.28,.25,.42),(-.26,-.4,.24),(.26,-.4,.24)): a=2*math.pi*(i+.5)/n+u*s/r; ball(x0+math.cos(a)*r,y+v*s,z0+math.sin(a)*r,(q*s,(.4 if v>0 else .5)*s,q*s*.7),(1.,.98,.92),1.3,dist=dd)
    # every home on the spiral above 0 m gets a white tiled front, a lit sign and a curtain wall
    for p in [q for q in P if q['id'].startswith('gauge.') and q['id'].endswith('.homes') and q['c'][1]-q['size'][1]/2>1]:
        (x,y,z),(L,H,D)=p['c'],p['size']; a=math.atan2(z-z0,x-x0); r=math.hypot(x-x0,z-z0)-D/2; y0=y-H/2; i=int(p['id'].split('.')[2]); at=lambda u,o:(x0+math.cos(a)*(r-o)-math.sin(a)*u,z0+math.sin(a)*(r-o)+math.cos(a)*u); yw=90-math.degrees(a); k=rn.random()
        if H>4.6: c=at(0,.16); dress((c[0],y0+3.8+(H-3.9)/2,c[1]),(L*.97,H-3.9,.16),yw,1,W3,em=.95,dist=dd,seed=rn.randrange(999))
        c=at(rn.uniform(-1,1),1.3); 
        if k<.45: cross((c[0],y0+5.,c[1]),yw+90 if k<.2 else yw,1.7,rn.choice(((.15,1.,.45),(1.,.12,.10),(.55,.85,1.)))); lamp(c[0],y0+4.6,c[1],HARD,4.,dd)
        else: dress((c[0],y0+5.2,c[1]),(1.3,3.,.2),yw+90,4,(.75,.92,1.) if k<.8 else (.2,1.,.6),dist=dd,seed=rn.randrange(999)); lamp(c[0],y0+4.6,c[1],HARD,4.,dd)
        c=at(0,1.5); dress((c[0],y0+3.5,c[1]),(L*.9,.12,2.4),yw,14,W3,em=.35,dist=dd); [person(*(lambda q:(q[0],y0,q[1]))(at(rn.uniform(-2,2),rn.uniform(1.5,3.4))),rn,(.82,.86,.88) if rn.random()<.5 else None) for _ in range(rn.choice((0,1,2)))]
    # the wards: long lit rooms hung on the outer face, where the start and the bridge can see them
    for y in (12.,21.,33.,42.,57.):
        for i in range(1,12):
            if rn.random()<.3 or y+7>rim(i): continue
            h=rn.choice((3.,3.,6.2)); c,s,yw=ring(Ro+.7,Ro+2.,y,y+h,i,6.4 if rn.random()<.6 else 4.); dress(c,s,yw,1,W3,em=1.,dist=dd,seed=rn.randrange(999)); c,s,yq=ring(Ro+.6,Ro+2.3,y-.35,y,i,s[0]+.3); dress(c,s,yq,0,(.78,.80,.80),dist=dd)
            if rn.random()<.4: c,s,yq=ring(Ro+2.,Ro+2.2,y+.5,y+h-.4,i,1.5); dress(c,s,yq,14,rn.choice(((.55,.75,.72),(.85,.88,.86),(.45,.60,.75))),dist=dd)
            i%2==0 and lamp(x0+math.cos(2*math.pi*(i+.5)/n)*(Ro+4),y+1,z0+math.sin(2*math.pi*(i+.5)/n)*(Ro+4),HARD,5.,dd,18.)
    # the dentists' wall: hundreds of small signs round the door from the bridge at 87.75
    for i in (4,5,6,7):
        for row in range(6):
            for u in range(5):
                if i in (5,6) and row<2: continue
                y=88.6+row*2.6; 
                if rn.random()<.14 or y+2>rim(i)-3: continue
                a=2*math.pi*(i+(u+.5)/5)/n; r=Ro+.75+rn.uniform(0,.25); dress((x0+math.cos(a)*r,y+rn.uniform(.8,1.2),z0+math.sin(a)*r),(rn.uniform(.9,1.45),rn.uniform(1.2,2.2),.14),90-math.degrees(a),4,rn.choice(((.75,.92,1.),(1.,.98,.92),(1.,.25,.2),(.2,.9,1.),(.95,.95,.98))),dist=dd,seed=rn.randrange(999))
    for i,y,s in ((4,107.2-3.4,2.2),(7,104.,2.4)): tooth(i,Ro+1.6,y,s)
    for i in (4,6,7): lamp(x0+math.cos(2*math.pi*(i+.5)/n)*(Ro+3.4),94,z0+math.sin(2*math.pi*(i+.5)/n)*(Ro+3.4),HARD,8.,dd,20.)
    # the surgery on the rim: seven light steel rooms on posts, one step up from the next, so that the walk round the rim runs on under them
    top={i:max((q for q in P if q['id'].split('.')[0]=='gauge' and q['kind']=='wall' and q['id'].split('.')[2:3]==[str(i)] and 'fin' not in q['id'] and 'out' not in q['id']),key=lambda q:q['c'][1])['id'] for i in range(3,10)}
    for i in range(3,10):
        y=max(rim(i),rim(i)); h=(4.,4.,7.,7.,7.,7.,4.)[i-3]
        for e in (.15,.5,.85): c,s,yw=ring(27.6,29.4,y,y+3.4,i,.5,at=e); add('column',f'{g}.post{i}.{int(e*10)}',c,s,yw,on=[top[i]],col=(.75,.78,.80),g=f'{g}.rim',dist=dd,strong='steel')
        c,s,yw=ring(26.6,31.,y+3.4,y+3.4+h,i,7.6); s=(2*28.8*math.tan(math.pi/n)-.1,s[1],s[2]); add('shell',f'{g}.room{i}',c,s,yw,on=[f'{g}.post{i}.1',f'{g}.post{i}.5',f'{g}.post{i}.8'],mat=9 if i in (6,7) else 1,col=W3,em=1.,g=f'{g}.rim',dist=dd,strong='steel'); c,s2,yq=ring(26.,31.7,y+3.4+h,y+3.75+h,i); dress(c,s2,yq,0,(.82,.85,.86),dist=dd); c,s2,yq=ring(26.,31.7,y+3.1,y+3.4,i); dress(c,s2,yq,13,(.75,.9,1.),em=.9,dist=dd)
        lamp(x0+math.cos(2*math.pi*(i+.5)/n)*33.5,y+3,z0+math.sin(2*math.pi*(i+.5)/n)*33.5,HARD,7.,dd,22.)
    c,s,yw=ring(29.,29.3,rim(7)+13.4,rim(7)+19,7); cross(c,yw,6.4,(.92,.97,1.),3.); a=2*math.pi*7.5/n; pipe((x0+29.1*math.cos(a),rim(7)+10,z0+29.1*math.sin(a)),(x0+29.1*math.cos(a),rim(7)+14,z0+29.1*math.sin(a)),.16,(.4,.42,.44)); lamp(c[0]+math.cos(a)*3,c[1],c[2]+math.sin(a)*3,(.9,.96,1.),12.,dd,30.)
if part('white'):                                         # the towers are only built in the skeleton's last step, so this waits for it
    _fin=K.finish
    def _after(): _fin(); begin('upper'); white_wards(); begin('skeleton')
    K.finish=_after
