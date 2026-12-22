s=open('kit.py').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
i=s.index('"""'); j=s.index('"""',i+3)+3
s='''"""The shared building kit of the one city: helpers, and the lists that every file adds to.
P = pieces that carry load (each names what it stands on), DR = dressing that is only seen, LAMP = lights, WALK = floors people can walk on,
VOID = rooms cut in the rock (for the section picture), KEEP = space that must stay clear. begin(owner) must be called first by each file."""'''+s[j:]
rep("P=[]; IX={}; DR=[]; LAMP=[]; WALK=[]; VOID=[]","P=[]; IX={}; DR=[]; LAMP=[]; WALK=[]; VOID=[]; KEEP=[]; OWNER=['skeleton']")
i=s.index("DIST=['none'"); j=s.index("CONC=("); s=s[:i]+"from districts import DIST,TOWER,RIM,where\n"+s[j:]
i=s.index("TX,TZ=2.,20."); j=s.index("# ------------------------------------------------------------------ cliff buildings"); s=s[:i]+'''TX,TZ=LANTERN                                            # the great tower
def begin(owner):
    """call this first in each file: it seeds the dice, so one file never changes another, and marks every piece with its owner"""
    OWNER[0]=owner; R.seed(owner)
def keep(name,x0,x1,y0,y1,z0,z1): KEEP.append((name,x0,x1,y0,y1,z0,z1))
def front(k,s,y,dep=12.5):
    """the street line on wall k: how far behind the wall's foot a house front stands at height y, 12.5 m out from the cliff it leans on"""
    T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); lo=T[j-1] if j else FLOOR
    return B[k].p(s,j)-(T[j]-lo)*LEAN-dep
def ledge_foot(k,s,y): T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); return T[j-1] if j else FLOOR
def at_z(k,z,near_x=None):
    """distance along wall k where its foot crosses this z (S crosses twice: say which x)"""
    b=B[k]; m=np.abs(b.P[:,1]-z)+(0 if near_x is None else np.abs(b.P[:,0]-near_x)*.5); return float(b.q[np.argmin(m)])
'''+s[j:]
rep("dist=d,em=em,arch=arch,p=tuple(p),**k)","dist=d,em=em,arch=arch,p=tuple(p),own=OWNER[0],**k)")
# stacks whose front line follows the ledge
rep("n=max(1,round((s1-s0)/bay)); g=grp or name;","n=max(1,round((s1-s0)/bay)); g=grp or name; df=dout if callable(dout) else (lambda q:dout);")
rep("A=b.at(a,dout); C=b.at(c,dout)","A=b.at(a,df(a)); C=b.at(c,df(c))")
rep("if first_on!='rock' else 0)-dout+.8","if first_on!='rock' else 0)-df(m)+.8")
rep("D=face(m,y)-dout+.8","D=face(m,y)-df(m)+.8")
# hollow towers start from the rock they stand on
rep("def hollow_new(name,TL,","def hollow_new(name,TL,",1)
rep("            if H<1.5: break\n","            if H<1.5: break\n            if door_open(T,j,i,H): continue\n")
rep("def hollow_build(T):","def door_open(T,j,i,H): return H<4 and (j,i) in T['doors']\ndef hollow_build(T):")
rep("(rf-240)/2,z0+math.sin(a)*r),(1.7,rf+240,1.9)","(rf+TL[0])/2,z0+math.sin(a)*r),(1.7,rf-TL[0],1.9)")
rep("y=-232+rx.uniform(0,20)","y=TL[0]+8+rx.uniform(0,20)"); rep("(x0+ca*r-sa*2,-238,z0+sa*r+ca*2)","(x0+ca*r-sa*2,TL[0]+2,z0+sa*r+ca*2)"); rep("range(-232,int(rm_)-8,24)","range(int(TL[0])+8,int(rm_)-8,24)")
rep("wt=lambda y:tw+1.9*max(0,(min(top,20)-y))/260","wt=lambda y:tw+1.9*max(0,(min(top,20)-y))/260 if top<140 else tw+.8*(top-y)/90")
i=s.index("def hop(T,st,y"); j=s.index("def escalator("); 
s=s[:i]+'''def truss(name,a,b_,y,w,dep,on,dist=None,train=False,rails=True,street=False):
    """a steel lattice from a to b (x,z), its top at y"""
    L=math.hypot(b_[0]-a[0],b_[1]-a[1]); tx,tz=(b_[0]-a[0])/L,(b_[1]-a[1])/L; yw=math.degrees(math.atan2(-tz,tx)); mx,mz=(a[0]+b_[0])/2,(a[1]+b_[1])/2; id=add('truss',name,(mx,y-dep/2,mz),(L,dep,w),yw,on=on,mat=22,g=name,dist=dist,walk=True); P[-1]['truss']=True; k=max(4,round(L/dep)); st=(.16,.10,.08); dd=P[-1]['dist']
    for q in (-1,1):
        off=lambda u,h:(mx+tx*u-tz*q*(w/2-.3),y+h,mz+tz*u+tx*q*(w/2-.3))
        for h in (-.5,-dep+.4): DR.append((2,off(-L/2,h),off(L/2,h),.36,0,st,0,(),dd,None))
        for i in range(k): u0,u1=-L/2+L*i/k,-L/2+L*(i+1)/k; DR.append((2,off(u0,-dep+.4 if i%2 else -.5),off(u1,-.5 if i%2 else -dep+.4),.24,0,st,0,(),dd,None)); DR.append((2,off(u0,-dep+.4),off(u0,-.5),.20,0,st,0,(),dd,None))
    dress((mx,y-.25,mz),(L,.5,w),yw,2,(.13,.13,.13) if train else PAVE,dist=dd)
    for q in (-1,1): dress((mx-tz*q*w/2,y+.55,mz+tx*q*w/2),(L,1.1,.1),yw,3,(.12,.1,.1),t=3,p=(1.9,0),dist=dd)
    if train:
        for q in (-1,1): dress((mx-tz*q*w*.24,y+.45,mz+tx*q*w*.24),(L,.7,.9),yw,0,(.3,.3,.3),dist=dd)
    else:
        n=max(1,int(L/9)); rn=random.Random(name)
        for i in range(n): u=-L/2+(i+.5)*L/n; lamp(mx+tx*u-tz*(w/2-.4),y+3.2,mz+tz*u+tx*(w/2-.4),i=2.4,d=dd); person(mx+tx*(u+2)-tz*rn.uniform(-1.5,1.5),y,mz+tz*(u+2)+tx*rn.uniform(-1.5,1.5),rn)
    return id
def landing(name,k,s,y,w=7.,t=2.6,out=0.,dist=None,top=None,face=None):
    """where a bridge meets the wall: a solid concrete fin, bolted to the rock from the ledge below it up to the street, with a square of street on top. Returns the point the bridge lands on"""
    b=B[k]; d0=(face if face is not None else front(k,s,y))-out; lo=ledge_foot(k,s,y); d1=inv(k,s,y)+1.; yw=b.yaw(s); L=d1-d0; n=max(1,math.ceil((y-.9-lo)/24)); o='rock'; mid=b.at(s,(d0+d1)/2)
    g0=min(float(ground(*b.at(s,q))) for q in np.linspace(d0+.5,d1,5)); lo=min(lo,g0)
    for q in range(n): h0,h1=lo-.5+(y-.4-lo)*q/n,lo-.5+(y-.4-lo)*(q+1)/n; o=add('wall',f'land.{name}.{q}',(mid[0],(h0+h1)/2,mid[1]),(L,h1-h0,t),yw+90,on=[o],col=CONC,g=f'land.{name}',dist=dist)
    add('slab',f'land.{name}.top',(mid[0],y-.45,mid[1]),(w,.9,L),yw,on=[o],mat=2,col=PAVE,g=f'land.{name}',dist=dist,walk=True); P[-1]['cliff']=(k,s)
    a=b.at(s,d0-4); c=b.at(s,d1); keep(f'landing {name}',min(a[0],c[0])-w/2,max(a[0],c[0])+w/2,lo,y+4.5,min(a[1],c[1])-w/2,max(a[1],c[1])+w/2); LAND[name]=dict(k=k,s=s,y=y,w=w,d=(d0,d1),x=b.at(s,d0)); return b.at(s,d0)
LAND={}
def hop(T,k,y,a,cov=False,w=5.,name=None,reach=None):
    """a bridge from a hollow tower straight out to wall k at height y, leaving the tower at angle a (degrees, 0 = east, 90 = south)"""
    n=T['n']; s_=int((a%360)/360*n); j=min(range(1,len(T['TL'])),key=lambda q:abs(level(T,q,s_)-y)); y=level(T,j,s_); a=2*math.pi*(s_+.5)/n; u=(math.cos(a),math.sin(a)); b=B[k]; r=T['Ro']+1.9*max(0,20-y)/260-.15
    best=min(np.arange(0,b.len,.5),key=lambda s:(lambda p:abs((p[0]-T['x'])*u[1]-(p[1]-T['z'])*u[0])+(1e6 if (p[0]-T['x'])*u[0]+(p[1]-T['z'])*u[1]<0 else 0)+.02*math.hypot(p[0]-T['x'],p[1]-T['z']))(b.at(s,front(k,s,y))))
    name=name or f"{T['name']} {k}{int(round(y))}"; e=landing(name,k,best,y,dist=None); A=(T['x']+r*u[0],T['z']+r*u[1]); T['doors'][(j,s_)]=(w/2+.1,3.4,2.); rg=random.Random(name); T['gal'][(j,s_)]=(-rg.choice((1,2,3)),rg.choice((1,2,3))); L=math.hypot(e[0]-A[0],e[1]-A[1]); on=(f"{T['name']}.{j-1}.{s_}",f'land.{name}.top'); SPANS.append((name,round(y,1),round(L,1)))
    keep(f'bridge {name}',min(A[0],e[0])-w/2,max(A[0],e[0])+w/2,y-9,y+5,min(A[1],e[1])-w/2,max(A[1],e[1])+w/2)
    return arcbridge(name,A,e,y,w,on=on,covered=cov) if L<37 else truss(name,A,e,y,w,4.2,on)
SPANS=[]
'''+s[j:]
open('kit.py','w').write(s)
