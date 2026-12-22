
# Throwaway design sketch, third pass, on a 1 m grid. It tests shape, sun, drops and sightlines.
# It is NOT a generator and nothing should be built from it.
import numpy as np, math, struct
N=500; xs=np.arange(N)+.5-250; X,Z=np.meshgrid(xs,xs)
RX0,RX1,RZ0,RZ1=-175,110,-112,208                      # the real, walkable city of the slice
def pl(p,x): p=np.array(p,float); return np.interp(x,p[:,0],p[:,1])
za=pl([(-250,170),(-150,195),(-40,190),(40,200),(110,165),(170,150),(250,175)],X)
g=pl([(-250,190),(-22,190),(-20,178),(38,178),(40,160),(88,160),(90,138),(148,138),(150,114),(250,114)],X)
wig=9*np.sin(X/31)+5*np.sin(X/13+1); d=za-Z
n=np.ceil((250-g)/24); dd=d+wig*(np.clip(d,0,60)/60); t=np.clip((dd-26)/139,0,.9999); k=np.floor(t*n)+1
G=np.where(dd<26,g,g+(250-g)*k/n)
for a,h in [(165,250),(246,274),(304,298),(328,322),(348,346),(368,370),(388,390)]: G=np.where(dd>=a,h,G)
s=-d; ns=np.ceil((250-g)/24); ts=np.clip((s-20)/26,0,.9999); ks=np.floor(ts*ns)+1
G=np.where(s>=20,g+(250-g)*ks/ns,G); G=np.where(s>=46,250,G); G=np.where((s>=62)&(np.abs(X)>70),274,G)
crag=(X>150)&(s>=46); G=np.where(crag,np.where(s>=74,322,np.where(s>=60,298,274)),G)
peak=np.hypot(X+215,Z+170); G=np.where((peak<62)&(G<370),370,G); G=np.where(peak<48,390,G); G=np.where(peak<34,412,G)
S=np.zeros((N,N),np.uint8); SID=np.full((N,N),-1,int); T=np.full((N,N),-1.)
def rect(x0,x1,z0,z1): return (X>=x0)&(X<x1)&(Z>=z0)&(Z<z1)
G=np.where(rect(-172,100,-48,-6),250,G); G=np.where(rect(-172,-57,-6,10),250,G); G=np.where(rect(35,66,-60,-40),250,G)
G=np.where(rect(-22,100,-22,152),212,G); G=np.where(rect(-172,-57,10,150),206,G); G=np.where(rect(-57,-22,10,176),210,G)
G=np.where(rect(-100,-28,176,202),190,G); G=np.where(rect(-10,48,-108,-56),np.minimum(G,274),G)
G=np.where(rect(-172,-104,-48,-4),247,G)
near=np.full((N,N),1e9); lev=np.full((N,N),250.)
def dist(pts):
    best=np.full(X.shape,1e9); yy=np.zeros_like(X)
    for (x0,z0,y0),(x1,z1,y1) in zip(pts,pts[1:]):
        L2=(x1-x0)**2+(z1-z0)**2+1e-9; u=np.clip(((X-x0)*(x1-x0)+(Z-z0)*(z1-z0))/L2,0,1); q=np.hypot(X-x0-u*(x1-x0),Z-z0-u*(z1-z0)); m=q<best
        best=np.where(m,q,best); yy=np.where(m,y0+u*(y1-y0),yy)
    return best,yy
# name, points, width, kind (1 street, 2 stair, 3 court), what it stands on
ST=[
('Candle Stair',[(4,-10,250),(2,14,241),(6,48,228.6)],3.6,2,'roof'),
('Tin Stair',[(4,55,228.6),(4,83,217.5)],3.6,2,'roof'),
('Needle Stair',[(-84,2,248.6),(-86,82,228.4)],3.6,2,'roof'),
('Ginger Stair',[(-84,97,228),(-91,136,206)],3.6,2,'roof'),
('Coal Cut',[(-62,162,208.6),(-61,124,219),(-47,112,224)],3.6,2,'roof'),
('Gate Stair',[(56,28,225),(84,30,230),(98,14,239),(104,-8,250)],3.6,2,'roof'),
('Eel Cut',[(56,90,214),(62,122,213.4),(24,124,213)],3.6,1,'fill'),
('Back Lane',[(26,-59,252.7),(-10,-46,251.4),(-56,-40,250),(-100,-22,247.4)],3.6,1,'fill'),
('The Ramp',[(-150,116,206),(-164,112,206.6),(-168,80,216.4),(-146,44,228.8),(-160,10,239.7),(-146,-12,247)],8,1,'fill'),
('Drain Stair',[(-27,196,190),(-19.5,194,193.6),(-20,168,209.6),(-25,163,210)],5,2,'fill'),
('Kite Stair',[(29,-60,253),(32,-60.4,253.2),(48,-62.5,263.6),(64,-63,274)],5,2,'fill'),
('Kite Loft',[(62,-69,274),(73,-70,274)],11,3,'fill'),
('Tower Garden',[(4,-91,322),(34,-91,322)],12,3,'roof'),
('Noodle Roof',[(42,-50.5,259),(57,-50.5,259)],13,3,'roof'),
('Underdeck Terrace',[(32.5,-19,244),(32.5,-11,244)],9,3,'roof'),
('Covered Road',[(110,-14,250),(98,-32,250),(62,-32,250)],9,1,'fill'),
('Dragon Gate Square',[(52,-32,250),(36,-32,250)],20,3,'fill'),
('Temple Row',[(27,-26,250),(-31,4,250)],8,1,'fill'),
('Stair Head',[(-35,4,250),(-53,4,250)],18,3,'fill'),
('Cloth Way',[(-60,2,250),(-82,-3,248.6),(-108,-16,247)],8,1,'fill'),
('Gate Hall',[(-108,-16,247),(-150,-16,247)],12,3,'fill'),
('West Road',[(-150,-14,247),(-164,-6,248),(-175,-6,248)],8,1,'fill'),
('Train Street',[(31,-42,250),(27,-60,253),(17,-75,256)],8,1,'fill'),
('Upper Flights',[(-45,12,250),(-52,78,229.75)],9,2,'fill'),
('Long Landing',[(-52,80,229.75),(-50,92,229.75)],14,3,'fill'),
('Lower Flights',[(-50,94,229.75),(-36,158,209.5)],9,2,'fill'),
('The Foot',[(-36,162,210),(-36,170,210)],16,3,'fill'),
('Middle Lane',[(-44,86,230),(-18,64,230),(14,46,228),(36,42,226),(51,34,224)],6,1,'fill'),
('Herbalists Court',[(-82,80,228),(-82,90,228)],16,3,'roof'),
('Hall Lane',[(-57,87,230),(-90,86,228),(-105,78,228)],6,1,'roof'),
('Water Gate',[(-28,164,210),(-8,150,211),(16,144,212)],9,1,'fill'),
('Dentist Row',[(16,144,212),(26,118,213),(40,92,214)],8,1,'fill'),
('Noodle Court',[(40,82,214),(56,82,214)],18,3,'fill'),
('Laundry Street',[(25,6,235),(48,6,230),(54,26,225),(50,48,219),(52,73,214)],8,1,'fill'),
('Laundry Stair',[(25,-19,250),(25,6,235)],6,2,'fill'),
('Pipe Gate',[(-44,168,210),(-86,160,206)],8,1,'fill'),
('Warm Row',[(-86,160,206),(-98,126,206)],7,1,'fill'),
('Valve Floor',[(-98,122,206),(-150,116,206)],11,3,'fill'),
('Yard Stair',[(-88,162,206),(-108,176,197),(-96,188,190)],5,2,'fill'),
('Gauge Yard',[(-94,190,190),(-32,190,190)],18,3,'fill'),
('South Bridge',[(-27,3,250),(-20,17,250),(-14,70,250),(-10,150,250),(-6,205,250)],9,1,'roof'),
]
masks={}; WID={}
for i,(nm,p,w,kd,on) in enumerate(ST):
    b,yy=dist(p); m=b<=w/2; WID[nm]=w
    if on=='roof': m&=(S==0)|(S==9)
    u=(b-w/2<near)&(nm not in ('Tower Garden','Noodle Roof','Underdeck Terrace')); near=np.where(u,b-w/2,near); lev=np.where(u,yy,lev)
    if on=='fill': G=np.where(m,yy,G)
    T=np.where(m,yy,T); S=np.where(m,kd if on=='fill' else kd,S); SID=np.where(m,i,SID); masks[nm]=m
real=rect(RX0,RX1,RZ0,RZ1)
# lots of about 14 by 14 m on a crooked grid, one height each
u=np.floor((X+7*np.sin(Z/23))/15.5).astype(int); v=np.floor((Z+7*np.sin(X/29)+5*np.sin(u*2.1))/14.8).astype(int)
lot=((u*73856093)^(v*19349663))&0xffff; rng=np.random.default_rng(11); r=rng.random((4,65536)); r0,r1,r2,r3=(q[lot] for q in r)
def permean(A,m):
    c=np.bincount(lot[m],minlength=65536); a=np.bincount(lot[m],weights=A[m],minlength=65536); return (a/np.maximum(c,1))[lot]
free=S==0
# far rows, the backdrop: taller than before so shelf hides shelf
H=np.where(r0<.5,30+3*np.floor(r1*6),np.where(r0<.85,48+3*np.floor(r1*7),72+3*np.floor(r1*10))); B=permean(G,free)+H
B=np.where((d<0)&(s>=46),np.maximum(B,262+3*np.floor(r1*24)),B); B=np.where((B<232)&(G<232),234+3*np.floor(r1*8),B)
B=np.where((X>112)&(Z>-20)&(d>0),np.maximum(B,240+3*np.floor(r1*14)),B)
# crooked shelf streets in the backdrop, seen as rows of light
lipm=np.zeros((N,N),bool)
for h in (274,298,322,346,370):
    low=np.zeros((N,N),bool)
    for q in (3,6,9):
        for a in range(12): low|=np.roll(np.roll(G,int(round(q*math.sin(a*math.pi/6))),0),int(round(q*math.cos(a*math.pi/6))),1)<h-6
    lipm|=(np.abs(G-h)<.5)&low
gully=(np.abs((X+7*np.sin(Z/17))%62-31)<2.5)
bd=(lipm|(gully&(G>=250)))&free&~real&(peak>34); sh274=lipm&(np.abs(G-274)<.5)&free&real
sh274&=~rect(-10,48,-112,-72); S[bd|sh274]=1; T=np.where(bd|sh274,G,T); free=S==0
# the real city: height above the nearest street, by lot
L0=permean(lev,free&real)
hh=np.where(r0<.3,30+3*np.floor(r1*3),np.where(r0<.75,39+3*np.floor(r1*4),51+3*np.floor(r1*5)))
B=np.where(free&real,L0+hh,B)
up=(Z<-20+0*X)&real&free; B=np.where(up,np.maximum(B,permean(G,free)+24+3*np.floor(r1*8)),B)
def setl(x0,x1,z0,z1,vals):                             # by lot, from a list
    global B
    m=rect(x0,x1,z0,z1)&free; B=np.where(m,np.array(vals,float)[np.minimum((r2*len(vals)).astype(int),len(vals)-1)],B)
def setb(x0,x1,z0,z1,y):
    global B,lot
    m=rect(x0,x1,z0,z1)&free; B=np.where(m,y,B); lot=np.where(m,(abs(int(x0*7+z0*131+y))+40000)&0xffff,lot)
# sun side of Halfway Street: low, middle and tall houses, all standing on the lower street 40 m down
setl(-172,-57,2,30,[262,277,289,265,298]); setl(-31,24,-2,26,[259,274,286,262,295]); setl(-104,-57,30,106,[256,262,268,274]); setl(-40,-22,14,104,[262,268,274,280])
setl(-60,24,104,176,[242,245,251,257]); setl(-20,100,60,176,[242,245,251,257,263]); setl(-24,12,62,104,[254,260,266])
setl(-172,-60,128,176,[245,251,257,263]); setl(-172,110,176,206,[242,248,254,245])
# under the Square's rail: a canyon 32 m across, stepped roofs, a street at its foot, a wall of homes
for x0,x1,a,b,c in [(29,37,244,238,235),(37,46,242,238.5,234),(46,55,243,236,235),(55,64,240,238,233)]:
    setb(x0,x1,-22,-15,a); setb(x0,x1,-15,-8,b); setb(x0,x1,-8,2,c)
setb(28,64,-22,-20,242)                                 # the Underdeck shops, in the retaining wall
setb(64,82,-22,-17,268); setb(64,82,-17,-12,277); setb(64,82,-12,12,283); setb(82,99,-22,-16,265); setb(82,99,-16,-8,277); setb(82,99,-8,4,289); setb(8,22,-12,12,280); setb(12,30,10,28,289); setb(30,36,10,24,265); setb(36,43,10,24,289); setb(43,49.5,10,24,274); setb(30,46,24,40,292); setb(58.5,74,10,28,295); setb(52,60,10,14,268); setb(74,92,12,40,304)
setb(56,72,28,60,280); setb(34,46,46,72,262)
setb(35,64,-58,-42,259); setb(12,26,-44,-29.5,257)       # noodle house, temple
setb(-8,46,-104,-79,322); setb(-8,46,-104,-97,328)                                # through-tower
setb(-142,-104,-10,30,283); setb(-142,-104,30,72,271); setb(-142,-104,72,108,277); setb(-175,-142,-6,20,274); setb(-175,-142,20,60,262); setb(-175,-142,60,108,256)  # the market: one building, 65 to 77 m tall from the Valve Floor
setb(62,98,-46,-36.5,277); setb(62,99,-27.5,-25,254); setb(62,99,-25,-22,260); setb(62,96,-60,-46,292)
# The line between the real city and the backdrop: a 20 m strip of low roofs, then a smooth-faced wall of houses.
# On the north it is a catchwater, a stepped stone channel 20 m wide along the 298 shelf.
def grow(m,r_):
    m=m.copy()
    for q in range(r_):
        e=m.copy()
        for dk,di in ((0,1),(1,0),(0,-1),(-1,0))+(((1,1),(1,-1),(-1,1),(-1,-1)) if q%5<2 else ()): e|=np.roll(np.roll(m,dk,0),di,1)
        m=e
    return m
first=np.argmax((G<=275)&(Z>-200),axis=0); zz_=xs[first]; zz_=np.array([zz_[max(0,i-14):i+15].max() for i in range(N)]); zz_=np.where((xs>-12)&(xs<50),np.minimum(zz_,-108),zz_); zN=zz_[None,:]*np.ones((N,1))
real=real&(Z>=zN); near_=grow(real,22); strip=near_&~real; wall=grow(near_,24)&~near_; north=strip&(Z<zN)
G=np.where(north,298,G); S[strip|wall]=0; free=S==0; T=np.where(strip|wall,-1,T); SID[strip|wall]=-1
B=np.where(strip&(G<249),np.where(Z>208,np.where(r2<.5,238,241),238),B); B=np.where(strip&(G>=249),np.maximum(G+9,238),B); B=np.where(north,299,B)
B=np.where(wall,np.maximum(B,np.where(Z<-36,337+3*np.floor(r1*8),288+3*np.floor(r1*10))),B)
spire=np.hypot(X+215,Z+170); B=np.where((spire<75)&free,np.minimum(B,428),B); B=np.where(spire<14,452,B); T=np.where(spire<14,-1,T); S=np.where(spire<14,0,S); free=S==0
# one protected sightline, 16 m wide, from the east end of the Square to the Spire
ex,ez,ey=58,-30,252; lx,lz=-215-ex,-170-ez; LL=lx*lx+lz*lz; uu=((X-ex)*lx+(Z-ez)*lz)/LL; off=np.abs((X-ex)*lz-(Z-ez)*lx)/math.sqrt(LL)
cone=(uu>0)&(uu<.94)&(off<8)&free; B=np.where(cone,np.minimum(B,np.floor((ey+uu*(448-ey)-3)/6)*6),B)
RAIL=[(18,-84,261),(12,-62,261),(-8,-34,261),(-32,-13,261),(-60,-14,261),(-104,-28,261),(-160,-28,261),(-184,6,261),(-184,120,261),(-168,212,261),(-120,220,261),(0,220,261),(96,220,261),(120,196,261),(121,110,261),(121,20,261),(112,-60,261),(70,-100,261),(44,-96,261)]
rd,_=dist(RAIL); m=(rd<5.5)&free&~rect(-8,46,-104,-78); B=np.where(m,np.clip(B,240,257),B)
m=rect(-250,-195,-44,-20)&free; B=np.where(m,np.minimum(B,276),B)      # the railway cutting leaves a slot of sky to the west
B=np.where(free,np.maximum(B,G+6),B)
# sun notches: a narrow low house in the row, and the ones behind it stepped to the sun's slope. No plot is emptied.
sx,sz=math.sin(math.radians(225)),-math.cos(math.radians(225)); TAN=math.tan(math.radians(60)); before=B.copy(); notch=np.zeros((N,N),bool)
def cut(nm,sp,bw,off=0,lift=3,skip=0):
    global B,notch
    p=[q for q in ST if q[0]==nm][0]; w=p[2]; P=p[1]
    for a,b in list(zip(P,P[1:]))[skip:]:
        l=math.hypot(b[0]-a[0],b[1]-a[1]); q=off+min(sp,l)/2
        while q<l:
            f=q/l; cx,cz,cy=(a[i]+(b[i]-a[i])*f for i in range(3)); A=(X-cx)*sx+(Z-cz)*sz; C=(X-cx)*sz-(Z-cz)*sx
            m=(A>0)&(A<150)&(np.abs(C)<bw/2)&free; lim=cy+lift+A*TAN; c=m&(B>lim); B=np.where(c,np.maximum(np.floor(lim/3)*3,G+6),B); notch|=c; q+=sp
for q_ in [('Covered Road',18,5),('Temple Row',18,5),('Stair Head',18,5),('Cloth Way',18,5),('Gate Hall',19,5),('West Road',18,5),('Train Street',18,6,0,1),('Upper Flights',20,5),('Long Landing',14,5),('Lower Flights',20,5),
    ('Middle Lane',26,4.5),('Herbalists Court',12,5),('Water Gate',22,4.5),('Dentist Row',20,4.5),('Noodle Court',18,5),('Laundry Street',24,4.5,0,3,1),('Laundry Stair',22,5),('Pipe Gate',20,4.5),('Warm Row',18,5),('Valve Floor',19,5),('Yard Stair',22,4.5),('Gauge Yard',20,6.5,0,1),('South Bridge',26,5),('Gauge Yard',6,7,0,3),('The Ramp',18,5),('Drain Stair',12,5),('Needle Stair',26,4),('Back Lane',26,4),('Hall Lane',16,5)]: cut(*q_)
# no fins: nothing narrower than 5 m may stand above its neighbours
def filt(A,r_,f):
    for ax in (0,1):
        o=A.copy()
        for q in range(-r_,r_+1): o=f(o,np.roll(A,q,ax))
        A=o
    return A
full=np.where(S==0,B,T); op=np.minimum(full,filt(filt(full,2,np.minimum),2,np.maximum)); keep=(np.hypot(X+215,Z+170)<20)|(S>0); B=np.where(keep,B,np.maximum(op,G+6))
lowest=B.copy(); Q=np.where(S==0,B,T)
for dk in (-2,-1,0,1,2):
    for di in (-2,-1,0,1,2): lowest=np.minimum(lowest,np.roll(np.roll(Q,dk,0),di,1))
sbk=(((lot*2246822519)>>7)&255)/255.; edge1=np.minimum.reduce([np.roll(Q,1,0),np.roll(Q,-1,0),np.roll(Q,1,1),np.roll(Q,-1,1)])
stepb=np.where(sbk<.22,3,np.where(sbk<.38,6,0))*(Q-lowest>14)+np.where((sbk>=.38)&(sbk<.56),3,0)*(Q-edge1>14)
B=np.where((S==0)&real&~rect(62,99,-28,-21)&~rect(-8,46,-104,-78),np.maximum(B-stepb,G+6),B)
T=np.where(S==0,B,T); kind0=S==0
# overhead pieces: low face, high face, colour kind
OL=np.full((N,N),1e9); OH=np.full((N,N),-1e9); PR=[]
def box(cx,cy,cz,hx,hy,hz,yaw,col,mat=0,em=0): PR.append([0,cx,cy,cz,hx,hy,hz,yaw,*col,mat,em,0,0,0])
def cyl(a,b,r_,col,mat=0,em=0): PR.append([1,*a,*b,r_,*col,mat,em,0,0,0])
WHITE=(.86,.85,.82); RED=(.62,.16,.12); STEEL=(.42,.44,.46); CONC=(.62,.58,.52); TEAL=(.20,.48,.48)
def over(p,w,lo,hi,col,mat=0):                           # lo and hi are offsets from the line height
    global OL,OH
    b,yy=dist(p); m=b<=w/2; OL=np.where(m,np.minimum(OL,yy+lo),OL); OH=np.where(m,np.maximum(OH,yy+hi),OH)
    for a,c in zip(p,p[1:]):
        l=math.hypot(c[0]-a[0],c[1]-a[1]); st=max(1,int(l/12)) if a[2]!=c[2] else 1
        for i in range(st):
            f=(i+.5)/st; y=a[2]+(c[2]-a[2])*f; box(a[0]+(c[0]-a[0])*f,y+(lo+hi)/2,a[1]+(c[1]-a[1])*f,l/st/2+.2,(hi-lo)/2,w/2,math.atan2(c[1]-a[1],c[0]-a[0]),col,mat)
    return m
PIERS=[]
over(RAIL,6,-1.8,0,(.40,.38,.36))
for a,c in zip(RAIL,RAIL[1:]):                            # parapets and piers
    l=math.hypot(c[0]-a[0],c[1]-a[1]); yaw=math.atan2(c[1]-a[1],c[0]-a[0]); nx,nz=-(c[1]-a[1])/l,(c[0]-a[0])/l
    for sg in (1,-1): box((a[0]+c[0])/2+nx*2.9*sg,261.5,(a[1]+c[1])/2+nz*2.9*sg,l/2,.5,.12,yaw,RED)
    for q in np.arange(8,l,16):
        x_,z_=a[0]+(c[0]-a[0])*q/l,a[1]+(c[1]-a[1])*q/l; PIERS.append((x_,z_)); box(x_,258.6,z_,.8,.7,3.4,yaw,CONC)
        for sg in (1,-1): cyl((x_+nx*2.1*sg,226,z_+nz*2.1*sg),(x_+nx*2.1*sg,258.2,z_+nz*2.1*sg),.75,CONC)
def train(i,q0,cars=4):
    a,c=RAIL[i],RAIL[i+1]; l=math.hypot(c[0]-a[0],c[1]-a[1]); yaw=math.atan2(c[1]-a[1],c[0]-a[0])
    for j in range(cars):
        q=q0+j*9.6; f=q/l; box(a[0]+(c[0]-a[0])*f,262.9,a[1]+(c[1]-a[1])*f,4.6,1.6,1.35,yaw,(.80,.78,.72),1); box(a[0]+(c[0]-a[0])*f,261.7,a[1]+(c[1]-a[1])*f,4.62,.35,1.4,yaw,RED)
train(14,20,5); train(2,2,3); train(8,40,4)
# named bridges, wall to wall
BR=[('Bridge House',[(-62,54,243.5),(-34,50,243.5)],8,-.4,7,CONC,1),('Second Bridge House',[(-58,122,232),(-34,117,232)],7,-.4,6.6,CONC,1),('Barbers bridge',[(-58,30,252),(-36,28,252)],3.5,-.5,3,STEEL,2),
    ('Canyon bridge',[(65,-9,252),(44,11,252)],3.5,-.5,3.2,STEEL,2),('Goldfish bridge',[(-78,-12,256),(-74,8,256)],4,-.5,3.2,STEEL,2),('Temple bridge',[(4,-24,257.5),(-2,-2,257.5)],3,-.5,2.8,STEEL,2),
    ('Dentist bridge',[(18,122,222),(34,130,222)],3.5,-.5,3,STEEL,2),('Laundry bridge',[(44,38,236),(60,36,236)],3.5,-.5,3,STEEL,2),('Yard bridge',[(-71,178,214),(-69,202,214)],4,-.5,3.2,STEEL,2),('Warm bridge',[(-100,140,216),(-84,146,216)],3.5,-.5,3,STEEL,2),('Pipe bridge',[(-66,156,220),(-62,172,220)],3.5,-.5,3,STEEL,2),
    ('Hall bridge',[(-128,-24,262),(-128,-6,262)],4,-.5,3.2,STEEL,2),('Water bridge',[(-20,166,222),(-26,152,222)],3.5,-.5,3,STEEL,2),('Slot bridge',[(44,17,247),(62,18,247)],3.5,-.5,3,STEEL,2)]
for nm,p,w,lo,hi,col,mat in BR: over(p,w,lo,hi,col,mat)
# the Covered Road runs through the foot of a building, with two light slots
over([(98.5,-32,256),(94,-32,256)],9.2,0,9,CONC,1); over([(86,-32,256),(81,-32,256)],9.2,0,12,CONC,1); over([(73,-32,256),(68.5,-32,256)],9.2,0,6,CONC,1)
for x in (98.5,94,86,81,73,68.5): box(x,255.6,-32,.4,.6,4.6,0,(.45,.40,.35))
# South Bridge crosses the lanes on arches: the row of houses carries on above them
sb=[q for q in ST if q[0]=='South Bridge'][0]; b,yy=dist(sb[1]); arch=(b<=4.5)&(S>0)&(T<246)&(Z>14); OL=np.where(arch,np.maximum(T+8,236),OL); OH=np.where(arch,250,OH)
for zc in (66,151): box(np.interp(zc,[70,150],[-14,-10]),(250+(238 if zc==66 else 220))/2,zc,4.6,(250-(238 if zc==66 else 220))/2,8,0,CONC,1)
for zc,yb in ((66,238),(151,221)):                         # shop houses hang over the lane beside the bridge, so its rail never opens on a deep drop
    xc=np.interp(zc,[70,150],[-14,-10])
    for sg in (1,-1):
        box(xc+sg*8.2,(yb+257)/2,zc,3.6,(257-yb)/2,9.5,0,[(.60,.42,.34),(.46,.56,.52),(.68,.56,.36),(.46,.52,.60)][(zc==66)*2+(sg>0)],1); m=rect(xc+sg*8.2-4.4,xc+sg*8.2+4.4,zc-9.5,zc+9.5)&(S>0)&(T<246); OL=np.where(m,yb,OL); OH=np.where(m,257,OH)
masks['South Bridge']|=arch
top_walk=np.where(arch,250,T)
for y0,y1,rr,c in ((450,462,6,RED),(462,473,4.6,WHITE),(473,484,3.2,RED),(484,496,1.4,WHITE)): cyl((-215,y0,-170),(-215,y1,-170),rr,c,0,.25)
# the Red Main and other pipes
rm=[(-104,210,130),(-88,212,166),(-72,212,186),(-26,212,197)]
for a,c in zip(rm,rm[1:]): cyl(a,c,1.5,RED)
for x in (-80,-75,-70): cyl((x,190,182.4),(x,246,182.4),1.3,RED)
box(-57,200.5,181.9,5.2,5.2,.3,0,(.85,.78,.6),3); box(-57,200.5,181.6,5.8,5.8,.3,0,(.45,.30,.16),3)
def path(p,w): return dist([(a,b,0) for a,b in p])[0]<=w/2
ROOMS=[('Market Hall, fish floor',206,rect(-140,-112,40,104)|rect(-130,-120,104,114),[(-125,206,114,'Valve Floor')]),
 ('Market Hall, food floor',228.4,rect(-140,-112,40,104)|rect(-142,-140,42,48)|rect(-112,-106,75,81),[(-142,228.4,45,'The Ramp'),(-107,228.4,78,'Hall Lane')]),
 ('Market Hall, lantern loft',247,rect(-140,-112,40,104)|rect(-130,-120,-10,40),[(-125,247,-10,'Gate Hall')]),
 ('Boiler Arcade',206,rect(-104,-66,74,98)|rect(-104,-95,98,117)|rect(-112,-104,84,92),[(-99,206,117,'Valve Floor'),(-112,206,88,'Market Hall')]),
 ('Underdeck',244,rect(29,64,-40,-22)|path([(64,-25),(82,-21),(100,3)],5),[(33,244,-22,'Underdeck Terrace'),(100,244,3,'Gate Stair')]),
 ('Station concourse',256,rect(-6,44,-102,-81),[(17,256,-79,'Train Street')]),
 ('Station upper hall',274,rect(-6,44,-102,-81)|rect(30,40,-81,-71),[(35,274,-71,'Kite Ledge')]),
 ('Noodle house',250,rect(35,64,-58,-42),[(46,250,-42,'Dragon Gate Square')]),
 ('Cut Flats, lower',213.4,path([(32,84),(6,88),(2,143)],7),[(32,213.8,84,'Noodle Court'),(2,211.4,143,'Water Gate')]),
 ('Cut Flats, gallery',217.5,path([(32,84),(6,88),(2,143)],7),[(4,217.5,84.5,'Tin Stair')])]

