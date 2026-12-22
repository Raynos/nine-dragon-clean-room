# Throwaway massing sketch for the V2 design proposal. It tests the terrain, the street
# heights and five lines of sight. It is NOT a city generator and nothing should be built from it.
import numpy as np, math, sys
from PIL import Image, ImageDraw
R=2; N=250
xs=(np.arange(N)+.5)*R-250; zs=(np.arange(N)+.5)*R-250
X,Z=np.meshgrid(xs,zs)            # [k,i] -> z,x
def pl(pts,x): p=np.array(pts,float); return np.interp(x,p[:,0],p[:,1])
AXIS=[(-250,170),(-150,195),(-40,190),(40,200),(110,165),(170,150),(250,175)]
FLOOR=[(-250,190),(-22,190),(-20,178),(38,178),(40,160),(88,160),(90,138),(148,138),(150,114),(250,114)]
za=pl(AXIS,X); g=pl(FLOOR,X)
wig=9*np.sin(X/31)+5*np.sin(X/13+1)
d=za-Z
G=np.zeros_like(X)
# north side: from the valley street up to Halfway Street at 250, no cliff over 24 m
n=np.ceil((250-g)/24); dd=d+wig*(np.clip(d,0,60)/60)
t=np.clip((dd-26)/(165-26),0,.9999); k=np.floor(t*n)+1
G=np.where(dd<26,g,g+(250-g)*k/n)
for a,h in [(165,250),(232,274),(264,298),(296,322),(326,346),(352,370),(376,390)]: G=np.where(dd>=a,h,G)
# south bank: steep
s=-d; ns=np.ceil((250-g)/24); ts=np.clip((s-20)/(46-20),0,.9999); ks=np.floor(ts*ns)+1
G=np.where(s>=20,g+(250-g)*ks/ns,G); G=np.where(s>=46,250,G)
G=np.where((s>=62)&(np.abs(X)>70),274,G)
crag=(X>150)&(s>=46); G=np.where(crag,np.where(s>=74,322,np.where(s>=60,298,274)),G)
peak=np.hypot(X+215,Z+170); G=np.where((peak<62)&(G<370),370,G); G=np.where((peak<48),390,G); G=np.where(peak<34,412,G)
kind=np.zeros_like(X,int)         # 0 building land, 1 street, 2 stair, 3 court/room
name={}
def seg(pts,w,kd=1,grade=True):
    global G,kind
    best=np.full(X.shape,1e9); yy=np.zeros_like(X)
    for (x0,z0,y0),(x1,z1,y1) in zip(pts,pts[1:]):
        L2=(x1-x0)**2+(z1-z0)**2; u=np.clip(((X-x0)*(x1-x0)+(Z-z0)*(z1-z0))/L2,0,1)
        dist=np.hypot(X-x0-u*(x1-x0),Z-z0-u*(z1-z0)); m=dist<best
        best=np.where(m,dist,best); yy=np.where(m,y0+u*(y1-y0),yy)
    m=best<=w/2
    if grade: G=np.where(m,yy,G)
    kind=np.where(m,kd,kind); return m,yy
def rect(x0,x1,z0,z1,y,kd=0):
    global G,kind
    m=(X>=x0)&(X<x1)&(Z>=z0)&(Z<z1); G=np.where(m,y,G)
    kind=np.where(m,kd,kind); return m
G0=G.copy()
# shelves of the slice, drawn by hand over the general slope
rect(-22,92,-10,38,232); rect(-22,92,38,95,220); rect(-22,92,95,152,210)
rect(-170,-22,20,106,228); rect(-170,-62,106,150,206)
rect(-62,-22,106,150,218); rect(-62,-22,150,176,210); rect(-100,-28,176,200,190)
rect(-170,92,-44,-10,250); rect(-170,-22,-10,20,250)
# streets: name, points (x,z,y), width, kind
ST=[
('East Road',[(250,12,250),(130,12,250)],9,1),
('Covered Road',[(130,12,250),(76,-18,250)],9,1),
('Dragon Gate Square',[(72,-26,250),(22,-26,250)],32,3),
('Temple Row',[(20,-18,250),(-30,4,250)],10,1),
('Stair Head',[(-30,4,250),(-60,4,250)],24,3),
('Cloth Way',[(-60,0,250),(-108,-14,247)],8,1),
('Gate Hall',[(-108,-14,247),(-150,-14,247)],12,3),
('West Road',[(-150,-14,247),(-250,0,250)],9,1),
('Train Street',[(24,-42,250),(14,-84,256)],10,1),
('Upper Flights',[(-45,14,250),(-52,80,229.75)],10,2),
('Long Landing',[(-52,80,229.75),(-50,94,229.75)],16,3),
('Lower Flights',[(-50,94,229.75),(-36,160,209.5)],10,2),
('The Foot',[(-36,160,210),(-36,172,210)],18,3),
('Middle Lane east',[(-44,86,230),(-16,60,231),(6,30,232),(60,24,232)],6,1),
('Middle Lane west',[(-58,88,230),(-70,86,228)],6,1),
('Herbalists Court',[(-82,74,228),(-82,96,228)],24,3),
('Hall Lane',[(-92,86,228),(-108,76,228)],6,1),
('Water Gate',[(-28,164,210),(16,142,212)],10,1),
('Dentist Row',[(16,142,212),(40,92,220)],8,1),
('Noodle Court',[(34,82,220),(56,82,220)],22,3),
('Laundry Street',[(52,72,220),(60,28,232)],9,1),
('Laundry Stair',[(60,28,232),(84,14,240),(74,-8,250)],6,2),
('Pipe Gate',[(-44,168,210),(-86,160,206)],9,1),
('Warm Row',[(-86,160,206),(-98,126,206)],9,1),
('Valve Floor',[(-98,122,206),(-150,116,206)],12,3),
('Yard Stair',[(-86,162,206),(-108,176,197),(-96,188,190)],5,2),
('Gauge Yard',[(-96,190,190),(-30,190,190)],22,3),
]
H=None
masks={}
for nm,p,w,kd in ST: masks[nm]=seg(p,w,kd)
# generic contour streets elsewhere, one along the outer lip of every shelf
slicebox=(X>-172)&(X<94)&(Z>-46)&(Z<202)
def lip(h):
    m=(np.abs(G-h)<.5); low=np.zeros_like(m)
    for r in range(1,6):
        for a in range(16):
            dx=int(round(r*math.cos(a*math.pi/8))); dz=int(round(r*math.sin(a*math.pi/8)))
            low|=np.roll(np.roll(G,dz,0),dx,1)<h-6
    return m&low
rng=np.random.default_rng(7)
# lots: blocks about 14 by 14 m with a crooked grid
u=np.floor((X+6*np.sin(Z/23))/14).astype(int); v=np.floor((Z+6*np.sin(X/29))/14).astype(int)
lot=(u*73856093 ^ v*19349663)&0xffff
rnd=np.array([rng.random(65536) for _ in range(3)])
r0=rnd[0][lot]; r1=rnd[1][lot]; r2=rnd[2][lot]
tops=np.where(r0<.45,G+16+4*np.floor(r1*4),np.where(r0<.85,G+32+4*np.floor(r1*6),G+60+4*np.floor(r1*9)))
crown=(d>326); tops=np.where(crown&(r0>.7),G+60+4*np.floor(r1*8),tops)
tops=np.where((d<0)&(s>=46),G+40+4*np.floor(r1*18),tops)     # far bank towers
gully=((np.abs((X+7*np.sin(Z/17))%62-31))<3)&~slicebox
road=np.zeros_like(slicebox)
for h in (274,298,322,346,370): road|=lip(h)
road&=~slicebox
kind=np.where((road|gully)&(kind==0),1,kind)
B=np.where(kind==0,tops,G)
# the slice's frontages. Uphill walls tall, downhill walls at most 12 m over the street above them
sl=slicebox&(kind==0)
B=np.where(sl,np.minimum(B,G+44),B)
def cap(x0,x1,z0,z1,y):
    global B
    m=(X>=x0)&(X<x1)&(Z>=z0)&(Z<z1)&(kind==0); B=np.where(m,np.minimum(B,y),B)
def lift(x0,x1,z0,z1,y):
    global B
    m=(X>=x0)&(X<x1)&(Z>=z0)&(Z<z1)&(kind==0); B=np.where(m,np.maximum(B,y),B)
def setb(x0,x1,z0,z1,y):
    global B
    m=(X>=x0)&(X<x1)&(Z>=z0)&(Z<z1)&(kind==0); B=np.where(m,y,B)
# downhill roofs: 8 to 24 m under the rail and never level with it
v3=np.floor(r1*4)
def band(x0,x1,z0,z1,ys):
    global B
    m=(X>=x0)&(X<x1)&(Z>=z0)&(Z<z1)&(kind==0); B=np.where(m,np.array(ys)[v3.astype(int)],B)
band(-22,92,-10,40,[238,242,240,244]); band(-22,92,40,96,[232,236,240,234]); band(-22,92,96,152,[222,226,232,228])
band(-104,-62,-8,20,[256,258,262,262]); band(-104,-62,20,106,[240,244,248,252]); band(-170,-62,106,152,[218,222,226,230])
band(-62,-22,20,106,[246,250,254,262]); band(-62,-22,106,152,[232,236,240,244])
setb(2,16,8,24,300); setb(66,80,48,62,296); setb(-84,-70,28,44,300); setb(-16,-4,104,118,276)   # one lot in four may be a tower
setb(30,72,-70,-42,262); setb(-8,46,-112,-84,322)             # noodle house, through-tower
setb(-160,-104,-6,40,262); setb(-160,-104,40,108,258)         # the market, one building from Halfway Street to the Valve Floor
setb(8,20,-40,-26,258)                                        # temple
setb(-18,14,166,244,230); setb(-30,-18,200,226,226)           # houses that carry the eye, and the fall, under the South Bridge
band(-206,-172,100,226,[236,240,244,248]); band(150,186,60,200,[236,240,244,248])   # the same under both rail crossings
lift(-250,-172,-60,60,300); lift(94,128,-60,0,286)
band(-250,-172,-60,40,[318,330,342,326]); band(94,128,-60,0,[290,302,286,310])
setb(22,34,12,26,304); setb(88,92,-10,20,290); setb(-20,-6,44,58,292); setb(40,52,100,114,284)  # more downhill towers, for shade and enclosure
spire=np.hypot(X+215,Z+170); B=np.where((spire<30)&(kind==0),432,B); B=np.where(spire<14,452,B); B=np.where(spire<8,475,B); B=np.where(spire<4,496,B)
# one protected line of sight, 24 m wide, from the mouth of the Covered Road to the Spire
ex,ez,ey=100,-6,252; lx,lz=-215-ex,-170-ez; LL=lx*lx+lz*lz; uu=((X-ex)*lx+(Z-ez)*lz)/LL; off=np.abs((X-ex)*lz-(Z-ez)*lx)/math.sqrt(LL)
cone=(uu>0)&(uu<.93)&(off<12)&(kind==0); was=B.copy(); B=np.where(cone,np.minimum(B,ey+uu*(450-ey)-3),B); B=np.maximum(B,np.where(kind==0,G+6,B))
tower=(X>-8)&(X<46)&(Z>-112)&(Z<-84)
# overhead things: lower and upper face, everything else is a height field
OL=np.full(X.shape,1e9); OH=np.full(X.shape,-1e9); OK=np.zeros_like(kind)
def over(pts,w,th,kd):
    global OL,OH,OK
    k0=kind.copy(); m,yy=seg(pts,w,0,False); globals()['kind']=k0
    OL=np.where(m,yy-th,OL); OH=np.where(m,yy+1.1,OH); OK=np.where(m,kd,OK); return m,yy
RAIL=[(18,-84,261),(12,-58,261),(-14,-30,261),(-48,-16,261),(-108,-26,261),(-160,-26,261),(-192,6,261),(-196,120,261),(-168,222,261),(-120,238,261),(0,238,261),(110,232,261),(156,196,261),(176,110,261),(172,10,261),(140,-60,261),(90,-118,261)]
bridge=over([(-14,8,250),(-2,235,250)],10,2.4,1)
rail=over(RAIL,7,2.2,2)
house=over([(-72,56,244),(-14,56,244)],9,5,3)
redmain=over([(-104,128,212),(-66,186,212),(-24,200,212)],6,3,4)
if __name__=='__main__':
    L=0
    print('street                 len  y0    y1   grade  drop beside')
    for nm,p,w,kd in ST:
        l=sum(math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(p,p[1:])); L+=l
        rise=p[-1][2]-p[0][2]; m=masks[nm][0]
        cut=np.abs((G-G0)[m])
        print(f'{nm:20s} {l:5.0f} {p[0][2]:6.1f} {p[-1][2]:6.1f} {100*rise/l:6.1f}%  cut/fill max {cut.max():.0f} m')
    print('total',round(L))
    rl=sum(math.dist(a,b) for a,b in zip(RAIL,RAIL[1:])); print('rail',round(rl),'closing',round(math.dist(RAIL[0],RAIL[-1])))
    # beside each street: is there a wall, and how far down is the next surface
    top=np.where(kind==0,B,G)
    print('street                wall on both / one / no side of its length, deepest drop beside it')
    for nm,p,w,kd in ST:
        both=one=no=0; deep=0
        for a,b in zip(p,p[1:]):
            l=math.hypot(b[0]-a[0],b[1]-a[1]); nxx,nzz=-(b[1]-a[1])/l,(b[0]-a[0])/l
            for q in np.arange(1,l,2):
                x=a[0]+(b[0]-a[0])*q/l; z=a[1]+(b[1]-a[1])*q/l; y=a[2]+(b[2]-a[2])*q/l; c=0
                for sg in (1,-1):
                    hs=[]
                    for r in np.arange(w/2+1,w/2+9,2):
                        i=int((x+sg*nxx*r+250)/R); k=int((z+sg*nzz*r+250)/R)
                        if 0<=i<N and 0<=k<N: hs.append(top[k,i])
                    if hs and max(hs)>y+3: c+=1
                    if hs: deep=max(deep,y-min(hs))
                both+=c==2; one+=c==1; no+=c==0
        t=both+one+no; print(f'{nm:20s} {100*both/t:4.0f} {100*one/t:4.0f} {100*no/t:4.0f}   {deep:4.0f} m')
    # who sees the Spire: tip 496, and its lit foot at 450
    for nm,(m,yy) in masks.items():
        zz,xx=np.nonzero(m); see=[0,0]; ang=[]
        for z,x in list(zip(zz,xx))[::5]:
            e=np.array([xs[x],G[z,x]+1.7,zs[z]])
            for j,h in enumerate((495,452)):
                f=np.array([-215,h,-170])-e; n=int(np.linalg.norm(f)/1.5); P=e+f*np.linspace(0,1,n)[1:-14,None]
                i=np.clip(((P[:,0]+250)/R).astype(int),0,N-1); k=np.clip(((P[:,2]+250)/R).astype(int),0,N-1)
                see[j]+=not (top[k,i]>P[:,1]).any()
            ang.append(math.degrees(math.atan2(495-e[1],math.hypot(-215-e[0],-170-e[2]))))
        c=len(ang); print(f'  spire from {nm:20s} tip {100*see[0]/c:4.0f}%  foot {100*see[1]/c:4.0f}%  tip {np.mean(ang):.0f} deg up')
    # biggest ground step between neighbouring cells 4 m apart
    st=np.maximum(np.abs(np.roll(G,2,0)-G)[4:-4,4:-4],np.abs(np.roll(G,2,1)-G)[4:-4,4:-4])
    print('spire cone trims %d cells, by %.0f m at most'%((was>B+.5).sum(),(was-B).max()))
    print('largest ground step in 4 m:',st.max(), 'share over 25 m: %.3f%%'%(100*(st>25).mean()))
    a=R*R
    for lo,hi in [(100,150),(150,200),(200,249.9),(249.9,274),(274,322),(322,420)]:
        print(lo,hi,'ground m2',round(a*((G>=lo)&(G<hi)).sum()))
    print('built volume above 250: %.1f Mm3, below 250: %.1f Mm3'%(a*np.clip(B-np.maximum(G,250),0,None).sum()/1e6,a*np.clip(np.minimum(B,250)-G,0,None).sum()/1e6))
    # what lies under the bridge and the rail
    for nm,(m,yy) in (('South Bridge',bridge),('rail',rail),('Red Main',redmain)):
        gap=(yy-B)[m]; print(nm,'height over what is below: median %.0f max %.0f, over 25 m on %.0f%%'%(np.median(gap),gap.max(),100*(gap>25).mean()))
    # sun, bearing 225, 60 up: share of each street in sun at that hour
    sx,sz=math.sin(math.radians(225)),-math.cos(math.radians(225)); tan=math.tan(math.radians(60))
    lit=np.ones_like(X,bool); base=G+1
    for q in range(1,170):
        r=q*2; ii=np.clip(((X+sx*r+250)/R).astype(int),0,N-1); kk=np.clip(((Z+sz*r+250)/R).astype(int),0,N-1)
        y=base+r*tan; lit&=~(B[kk,ii]>y); lit&=~((OL[kk,ii]<y+1.5)&(OH[kk,ii]>y-1.5))
    for nm in masks: print(f'  sun on {nm:20s} {100*lit[masks[nm][0]].mean():4.0f}%')
    np.save('(scratch, not kept) design-look/lit.npy',lit)
