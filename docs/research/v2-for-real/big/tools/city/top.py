"""The village over the main tower's mouth, so that from the tongue nobody looks down one round hole: five crooked footbridges at -28, -39, -54 (two) and -72, tin roofs that reach in from the edge, and roofs over the rim. All of it stands: each kink of a bridge on two raking props from the ring street below, each roof on posts and props. Awnings, washing and paving are painted only.
A third of the mouth at least stays open to the sky, seen from below (the owner's rule): the last lines count it and stop the build if it is less."""
import math,random
from kit import *
rn_=random.Random('across'); IRON=(.13,.09,.07); RUST=(.24,.10,.06); GREY=(.20,.22,.22); CLOTHS=[(.62,.16,.10),(.72,.60,.40),(.16,.30,.40),(.70,.66,.58),(.20,.38,.30),(.78,.42,.12),(.50,.12,.16)]
X0_,Z0_=TOWER['lantern'][:2]; _add,_dress,_lamp=add,dress,lamp; off=lambda p:(p[0]+X0_,p[1],p[2]+Z0_)      # everything in this file is measured from the main tower's middle, which is not at 0, 0
def add(kind,id,c,size,yaw=0,**k):
    if 'ends3' in k: k['ends3']=tuple(off(e) for e in k['ends3'])
    return _add(kind,id,off(c),size,yaw,**k)
def dress(c,*a,**k): _dress(off(c),*a,**k)
def lamp(x,y,z,*a): _lamp(x+X0_,y,z+Z0_,*a)
begin('skeleton'); LEVEL={-39:7,-54:6,-72:5,-90:4}; COVER=[]
def ring_(deg,r): a=math.radians(deg); return r*math.cos(a),r*math.sin(a)
def bay(x,z): return int((math.degrees(math.atan2(z,x))%360)/11.25)
def street(x,z,y): return f'lantern.{LEVEL[y]}.{bay(x,z)}.street'
def stand(x,z,r0,r1,side=2.2):
    """the nearest spot where a foot stands wholly on one slab: r0 to r1 from the tower's middle, and not over the gap at an inside wall"""
    a=math.radians((bay(x,z)+.5)*11.25); ca,sa=math.cos(a),math.sin(a); d=min(max(x*ca+z*sa,r0),r1); u=min(max(-x*sa+z*ca,-side),side); return ca*d-sa*u,sa*d+ca*u
def rod(a,b,r=.05,c=IRON): DR.append((2,off(a),off(b),r,3,c,0,(),1,None))
def prop(id,foot,head,on,t=.36,to=(),g=None,col=RUST,mast=False):
    """a raking steel prop, from the top of a street to what it carries. mast: a lattice mast, for the long ones"""
    m=tuple((u+v)/2 for u,v in zip(foot,head)); return add('raker',id,m,(math.dist(foot,head),t,t),0,on=[on],col=col,mat=22 if mast else 3,**(dict(truss=True) if mast else dict(strong='steel')),g=g or id,dist=1,ends3=(foot,head),pin=[on+'*'],fix=list(to),clear=[g.rsplit('.',1)[0]+t_ for t_ in ('.p*','.0','.1','.2','.3')] if g and '.head' in g else [f'{g}.{q}{k}' for q in 'abde' for k in range(3) if f'{g}.{q}{k}'!=id])
def plate(id,x,z,h,on,b,clear,t=.2):
    """a steel foot plate, bolted down: the props pull as much as they press"""
    return add('foundation',id,(x,h+t/2,z),(b,t,b),-(bay(x,z)+.5)*11.25,on=[on],mat=3,col=IRON,g=id,dist=1,strong='steel',fix=[on+'*'],clear=clear)
def bridge(n,pts,y,w=2.4,dep=1.1,huts=(),ends=None,feet=(),tips=(None,None)):
    """spans of steel lattice from kink to kink, bolted firmly to a steel head on each kink (on pins they rolled over like a spit), each head on three lattice masts from the ring street below, at the ends on two. pts: (x,z); the first and the last are the edge of the ring street at this height: the deck ends 5 cm short of it, on two props of its own, and doesn't touch it. ends: the bridge goes on over the rim instead"""
    if not ends:      # the end props stand 2.4 m back from the end of the deck
        tip=[pts[0],pts[-1]]; back=lambda p,q:(p[0]+(q[0]-p[0])*2.4/math.dist(p,q),p[1]+(q[1]-p[1])*2.4/math.dist(p,q)); pts=[back(pts[0],pts[1]),*pts[1:-1],back(pts[-1],pts[-2])]
    name=f'top.b{n}'; heads=[]; low=max(v for v in LEVEL if v<y-8); MAST=2. if ends else 1.4; SHOE=1.2 if ends else .9
    for k,(x,z) in enumerate(pts):
        a=math.degrees(math.atan2(z,x))
        h=add('beam',f'{name}.head{k}',(x,y-dep-.65,z),(3.6,1.3,3.6) if 0<k<len(pts)-1 else (2.7,1.3,2.7),-a,on=[f'{name}.p{k}.{e}' for e in range(2 if k in (0,len(pts)-1) and not ends else 3)],mat=3,col=RUST,g=f'{name}.head{k}',dist=1,strong='steel')
        if k in (0,len(pts)-1) and ends: ft_=[(*stand(*ring_(a+e*5.625,48.2),47.9,48.5),-36.4,f'lantern.7.{bay(*ring_(a+e*5.625,48.2))}') for e in (-1,1)]+[(*stand(*ring_(a+2.8,36.5),36.,36.6),low,None)]      # the top bridge ends on the wall round the mouth: two masts there, one in the street. The shop floors only lie on their bearings, and masts on them pulled them off
        else: ft_=[stand(*ring_(d,34.3),34.,34.5) for d in (feet[k-1] if 0<k<len(pts)-1 else tips[k>0] or (a-4.2,a+4.2))]      # three feet on the curve of the ring make a tripod: with two the bridges folded like a chain. They keep to the arcs that the ring stairs leave free: 5 to 118 and 185 to 298 degrees between -54 and -39 and between -90 and -72, the others between -72 and -54. And 6.5 degrees or more from the middle of every stair's mouth (0.7, 33, 90.7, 123, 180.7, 213, 270.7, 303): nearer they shut ring 4 off from its stairs; tips: feet of the first and the last end where a plain 4.2 to each side comes too near
        END=ends and k in (0,len(pts)-1); M_,S_=(1.4,.9) if END else (MAST,SHOE)
        for e,(fx,fz,fy,fo) in enumerate((*f_,low,None)[:4] for f_ in ft_): fo=fo or street(fx,fz,low); u=math.dist((fx,fz),(x,z)); hx,hz=x+(fx-x)/u*.5,z+(fz-z)/u*.5; f_=plate(f'{name}.f{k}.{e}',fx,fz,fy,fo,M_+.8,[f'{name}.*'],S_); prop(f'{name}.p{k}.{e}',(fx,fy+S_,fz),(hx,y-dep-.45,hz),f_,to=[h],g=f'{name}.head{k}',t=M_,mast=True)
        heads.append(h)
    line_=pts if ends else [tip[0],*pts[1:-1],tip[1]]
    for k,((x0,z0),(x1,z1)) in enumerate(zip(line_,line_[1:])):
        L=math.dist((x0,z0),(x1,z1)); ux,uz=(x1-x0)/L,(z1-z0)/L; yw=-math.degrees(math.atan2(uz,ux)); s=add('truss',f'{name}.{k}',((x0+x1)/2,y-dep/2,(z0+z1)/2),(L-.06,dep,w),yw,on=heads[k:k+2],mat=22,g=f'{name}.{k}',dist=1,walk=y>-73 and not ends,fix=heads[k:k+2],clear=[f'{name}.{k-1}*',f'{name}.{k+1}*','lantern.*'],rho=2.6); P[IX[s]]['truss']=True; at=lambda s_,o,h,x0=x0,z0=z0,ux=ux,uz=uz,L=L:(x0+ux*s_*L-uz*o,y+h,z0+uz*s_*L+ux*o); m=max(2,round(L/1.6))
        COVER.append((((x0+x1)/2,(z0+z1)/2),L,w,yw))
        for q in range(m):
            dress(at((q+.5)/m,0,-.05),(L/m+.02,.12,w),yw,3,random.Random(q+int(x0*7)).choice((WOOD,(.20,.13,.09),(.26,.18,.12))),dist=1)
            for o in (-w/2,w/2): rod(at(q/m,o,1.05),at((q+1)/m,o,1.05),.035); rod(at(q/m,o,.0),at(q/m,o,1.05),.03); rod(at(q/m,o,-dep+.1 if q%2 else -.2),at((q+1)/m,o,-.2 if q%2 else -dep+.1),.06,RUST)
        for s_ in (.3,.72): lamp(*at(s_,.7,2.3),(1.,.62,.28),2.4,1); dress(at(s_,.95,2.2),(.3,.4,.3),yw,13,(1.,.55,.22),em=2.,dist=1)
        for q,s_,side in huts:      # a stall that hangs on the side of the deck
            if q!=k: continue
            n_=math.ceil((L-.06)/6); s_=(int(s_*n_)+.5)/n_      # in the middle of one of the blocks into which the test cuts the span: a beam under a seam would clamp it
            c=at(s_,side*(w/2+.95),0); f=at(s_,side*(w/2-.02),0); br=[add('beam',f'{name}.hut{q}.b{e}',(lambda p:(p[0],y-dep-.15,p[2]))(at(s_+e*1.3/L,side*.95,0)),(4.3,.3,.3),yw+90,on=[s],mat=3,col=RUST,g=f'{name}.{k}',dist=1,strong='steel',fix=[s],clear=[f'{name}.{k-1}',f'{name}.{k+1}',f'{name}.head*',f'{name}.p*']) for e in (-1,1)]; i=add('shell',f'{name}.hut{q}',(c[0],y+.55,c[2]),(3.6,3.3,1.9),yw,on=br,mat=1,col=rn_.choice(SHED),em=.6,g=f'{name}.{k}',dist=1,strong='timber',fix=br,clear=[s,f'{name}.head*',f'{name}.p*',f'{name}.{q-1}',f'{name}.{q+1}']); COVER.append(((c[0],c[2]),3.6,1.9,yw))
            dress((c[0],y+2.3,c[2]),(4.3,.1,2.7),yw,3,rn_.choice((TIN,RUST,GREY)),dist=1); dress((f[0],y+1.2,f[2]),(2.8,1.2,.08),yw,13,(1.,.60,.28),em=1.5,dist=1); lamp(f[0],y+1.5,f[2],(1.,.60,.28),4.,1)
def roof(n,deg,w,l,y,r,c,tip,rim=False):
    """a patched tin roof on a light steel frame, 0.35 kPa. Over the edge: three posts on the street and three props under its inner end, the outer two leaning in, so that they hold it sideways too. Over the rim: posts on the street and on the wall"""
    name=f'top.r{n}'; a=math.radians(deg); ca,sa=math.cos(a),math.sin(a); yw=90-deg; at=lambda u,d,h:(ca*(r+d)-sa*u,y+h,sa*(r+d)+ca*u); T_=.16; f=random.Random(f'roof{deg}'); us=(-w*.4,0.,w*.4)
    c_=at(0,0,-T_/2); s=add('slab',name,c_,(w,T_,l),yw,on=[f'{name}.g0',f'{name}.g1'],mat=3,col=IRON,g=name,dist=1,strong='steel',rho=2.4,tin=True); COVER.append(((c_[0],c_[2]),w,l,yw))
    PAD={}
    def pad(k,u,d,r0,r1,on=None,h=-39.):      # the storm lifts a roof with 4 kPa
        x,_,z=at(u,d,0); x,z=stand(x,z,r0,r1,2.); on=on or street(x,z,-39); PAD[k]=((x,h+.2,z),plate(f'{name}.f{k}',x,z,h,on,1.3,[f'{name}.*']))
    def bar(id,k,u,d,t=.36): f_,on=PAD[k]; prop(f'{name}.{id}',f_,at(u,d,-T_-.25),on,t=t,to=[G[int(d==d1)]],g=name)
    if rim: M_=.6; d0,d1=-l/2+1.2,48.2-r; [pad(f'a{k}',u,d0,41.2,44.6) for k,u in enumerate(us)]; [(lambda x,z,k=k:pad(f'b{k}',us[k],48.2-r,47.9,48.6,f'lantern.7.{bay(x,z)}',-36.4))(*at(us[k],48.2-r,0)[::2]) for k in (0,1,2)]
    else: M_=1.; d0,d1=-l/2+1.6,l/2-1.2; [pad(f'a{k}',u*.8,37.8-r,37.6,37.85) for k,u in enumerate(us)]; [pad(f'b{k}',u*.7,34.6-r,34.6,34.8) for k,u in enumerate(us)]
    G=[add('beam',f'{name}.g{q}',at(0,d,-T_-.25),(w,.5,.5),yw,on=[f'{name}.{"ba"[q] if not rim else "ab"[q]}{k}' for k in range(3)],mat=3,col=IRON,g=name,dist=1,strong='steel',fix=[s]) for q,d in enumerate((d0,d1))]      # two edge beams under the sheet take all the props
    # every roof is held by triangles: upright by the props under both ends, across by the diagonals d, along by the outer props, which lean in
    for k,u in enumerate(us):
        if rim: bar(f'a{k}',f'a{k}',u,d0); bar(f'b{k}',f'b{k}',u,d1)
        else: bar(f'a{k}',f'a{k}',u,d1); bar(f'b{k}',f'b{k}',u,d0)
    if rim: bar('d0','a0',us[0]*.96,d1,.3); bar('d2','a2',us[2]*.96,d1,.3); bar('e0','a0',us[1]-.7,d0,.3); bar('e2','a2',us[1]+.7,d0,.3)
    else: bar('d0','a0',us[0]*.96,d0,.3); bar('d2','a2',us[2]*.96,d0,.3)
    for u in us:
        lamp(*at(u,0,-1.),(1.,.60,.27),4.,1)
    m,q=round(w/1.8),round(l/2.6)
    for i in range(m):
        for j in range(q):
            if f.random()<.05: continue
            u,d=(i+.5-m/2)*w/m,(j+.5-q/2)*l/q; dress(at(u,d,.12+tip*(d/l+.5)+f.uniform(0,.2)),(w/m+.12,.07,l/q+f.uniform(.1,.7)),yw,3,f.choice((c,c,TIN,(.27,.13,.08),GREY)),dist=1)
bridge(0,[ring_(8,32.95),(18.,17.),(-2.,16.),(-20.,-2.),ring_(192,32.95)],-39,huts=((1,.45,1),(2,.55,-1)),feet=((28,45,62),(76,97.5,114),(200,218,238)))
bridge(1,[ring_(202,32.95),(-12.,-19.),(6.,-20.),ring_(326,32.95)],-54,huts=((1,.5,-1),),feet=((166,193,277),(284,299,312)),tips=((198,206),None))
bridge(2,[ring_(108,32.95),(10.,20.),(22.,3.),ring_(352,32.95)],-54,huts=((1,.5,1),),feet=((26,97,120),(8.5,17,340)),tips=(None,(346.5,353.9)))
bridge(3,[ring_(112,32.95),(-14.,11.),(-14.,-14.),(0.,-22.),ring_(290,32.95)],-72,huts=((1,.5,1),(2,.5,-1)),feet=((99,186,196),(206,224,246),(256.5,263.5,280)),tips=((106.5,116),None))
bridge(4,[ring_(135,43.),(-24.,15.),(-3.,20.5),(17.5,13.),ring_(22.5,43.)],-28.4,huts=((1,.5,-1),),ends=True,feet=((134,150,166),(76,88,101),(18,32,48)))
for n,(deg,w,l,y,r,c,tip) in enumerate(((121,13.,8.6,-33.6,33.6,RUST,1.8),(63,12.,8.6,-34.4,33.6,(.17,.22,.22),1.4),(-68,12.5,8.6,-32.8,33.6,(.28,.13,.08),1.8),(-150,12.,8.6,-33.8,33.6,(.18,.22,.20),1.6))): roof(n,deg,w,l,y,r,c,tip)
for n,(deg,w,l,y,r,c,tip) in enumerate(((110,14.,8.4,-31.6,48.2,RUST,-1.6),(168,12.,8.,-32.6,48.6,(.17,.22,.22),-1.2),(46,13.,8.4,-30.6,48.4,(.30,.17,.09),-1.8),(-24,14.,8.5,-32.2,48.2,GREY,-1.4),(-101,14.,8.4,-31.,48.4,(.27,.13,.08),-1.7)),4): roof(n,deg,w,l,y,r,c,tip,rim=True)
# ---- painted only from here: cloth on frames, washing, darker paving on the rim
def awning(cx,cz,w,l,y,yw,c):
    """striped cloth on a frame, falling away from the rim in six steps"""
    a=math.radians(yw); at=lambda u,d,h:(cx+math.cos(a)*u+math.sin(a)*d,y+h,cz-math.sin(a)*u+math.cos(a)*d); COVER.append(((cx,cz),w,l,yw))
    for k in range(6): d=(k-2.5)*l/6; dress(at(0,d,-.28*k),(w,.06,l/6+.05),yw,3,c if k%2 else tuple(min(1.,v*1.35+.06) for v in c),dist=1)
    for e in (-1,1): rod(at(e*w/2,-l/2,0),at(e*w/2,l/2,-1.5),.06)
def line(a,b,y0,y1):
    """a washing line from edge to edge"""
    A,B=ring_(a,38.4),ring_(b,38.4); L=math.dist(A,B); yw=-math.degrees(math.atan2(B[1]-A[1],B[0]-A[0])); p=lambda s:(A[0]+(B[0]-A[0])*s,y0+(y1-y0)*s-3.*4*s*(1-s)*L/76,A[1]+(B[1]-A[1])*s)
    for k in range(12): rod(p(k/12),p((k+1)/12),.03,(.30,.28,.25))
    s=.1
    while s<.92: w=rn_.uniform(.8,2.2); h=rn_.uniform(1.,2.1); q=p(s); dress((q[0],q[1]-h/2,q[2]),(w,h,.05),yw,3,rn_.choice(CLOTHS),dist=1); s+=(w+rn_.uniform(.2,1.4))/L
for x,z,w,l,y,yw,c in ((26.,25.,7.,6.,-34.9,42,0),(-27.,23.,7.,6.,-34.8,-50,1),(28.,-22.,7.,6.,-35.,128,5),(-25.,-27.,7.,6.,-35.,-138,6),(33.5,1.,6.,6.,-49.,88,5),(-32.,-9.,6.,6.,-50.,-105,0)): awning(x,z,w,l,y,yw,CLOTHS[c])
line(172,64,-33.5,-34.5); line(118,8,-35.,-33.5); line(-160,-68,-46.,-44.); line(-10,78,-48.,-46.5); line(150,40,-50.,-52.)
for d0,d1,c in ((66,104,(.085,.08,.075)),(12,30,(.12,.075,.06)),(196,221,(.10,.10,.105)),(262,285,(.11,.09,.08))):
    for k in range(int((d1-d0)/3.2)+1): d=min(d0+k*3.2,d1); x,z=ring_(d,48.6); dress((x,-35.93,z),(2*50.4*math.tan(math.radians(1.6))*1.05,.05,3.6),90-d,2,c,dist=1)
# ---- the owner's rule: seen from below, at least a third of the mouth, 33 m from the middle, stays open
_n=_o=0
for _x in np.arange(-33,33.1,1.):
    for _z in np.arange(-33,33.1,1.):
        if _x*_x+_z*_z>33*33: continue
        _n+=1; _o+=not any(abs((_x-c[0])*math.cos(math.radians(yw))-(_z-c[1])*math.sin(math.radians(yw)))<L/2 and abs((_x-c[0])*math.sin(math.radians(yw))+(_z-c[1])*math.cos(math.radians(yw)))<w/2 for c,L,w,yw in COVER)
print(f'the main tower\'s mouth: {100*_o/_n:.0f}% open to the sky'); assert _o/_n>.36,'too little sky over the main tower'
