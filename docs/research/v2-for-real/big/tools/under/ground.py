"""The ground of the one city (frozen skeleton). Metres. x east, z south, y up, 0 = the start, the cube is -250..250 on every axis.
A river bends round a narrow spur. The outer bank is one high wall in two halves, W and E, that wraps round the start; S is the spur.
A side gorge with a dam at its head comes in at the top of the bend. Each wall climbs in a few big cliffs with streets between.
Everything on a wall is placed by bank, distance along it (s) and distance behind its foot (d). ground(x,z) is the one truth."""
import numpy as np, math
FLOOR=-186.; SLOT=-240.; PIT=-246.; BED=-190.            # valley floor; bed of the buried lower river; floor of the shaft under the Lantern; bed of the open upper river
LANTERN=(2.,4.); SHAFT=32.                               # middle of the main tower, and the radius that is open rock under it
N2=251; GR=np.linspace(-250,250,N2); LEAN=.06
TOPS=dict(W=[-140.,-70.,0.,75.,150.,200.],E=[-126.,-58.,0.,80.,145.,205.],S=[-120.,-60.,0.])          # the street heights the cliffs carry
# foot of each wall: x, z, then how far behind the foot the rock reaches each street height
FEET=dict(
 W=[(-560,-1100,4,10,18,80,150,230),(-330,-800,4,10,18,80,150,230),(-190,-520,4,10,18,70,130,200),(-110,-350,3,8,15,60,112,165),(-92,-268,3,8,14,56,106,148),(-84,-226,2,7,13,56,102,142),(-82,-186,2,7,13,56,100,142),(-82,-146,2,7,13,56,98,140),(-82,-106,2,7,13,58,98,140),(-83,-74,3,9,16,62,102,144),
    (-88,-44,6,22,42,86,126,164),(-94,-12,8,32,60,102,142,178),(-116,24,8,32,60,100,138,172),(-154,62,5,20,44,78,108,136),(-184,100,2,8,18,44,64,90),(-198,142,2,7,15,46,62,80),(-204,190,2,7,15,45,60,78),(-206,250,2,7,15,46,62,80),(-202,340,4,14,28,60,90,130),(-214,460,5,20,42,84,124,170),(-300,640,5,20,42,84,124,170),(-440,900,5,20,42,84,124,170)],
 S=[(-290,900,4,20,60),(-160,640,4,20,50),(-84,460,3,12,24),(-64,330,2,8,15),(-59,250,2,7,14),(-58,190,2,7,14),(-54,158,2,7,14),(-40,134,2,6,12),(-16,121,1,4,9),(16,121,1,4,9),(40,134,2,6,12),(54,158,2,7,14),(58,190,2,7,14),(59,250,2,7,14),(66,330,2,8,15),(90,460,3,12,24),(170,640,4,20,50),(310,900,4,20,60)],
 E=[(500,900,5,20,40,84,120,170),(350,640,5,20,40,84,120,170),(256,460,5,18,38,80,116,165),(212,340,3,12,26,58,86,130),(204,250,2,6,13,42,56,74),(203,190,2,6,13,42,55,72),(199,142,2,6,13,42,55,72),(186,98,2,7,16,46,62,86),(154,60,5,18,40,74,104,132),(116,22,7,29,58,98,136,170),(94,-14,7,29,58,100,140,176),(82,-46,5,20,40,86,128,166),(72,-74,3,8,15,62,106,150),(70,-106,2,6,12,56,102,178),(70,-146,2,6,12,56,96,190),(70,-186,2,6,12,56,96,190),(72,-226,2,6,12,54,96,190),(80,-268,3,8,14,56,106,152),(110,-350,3,8,15,60,112,165),(190,-520,4,10,18,70,130,200),(330,-800,4,10,18,80,150,230),(560,-1100,4,10,18,80,150,230)])
# the river. It runs open at -186 down the west side of the gorge, falls 54 m beside the Lantern, and is gone: the slot it falls into is roofed over by a street
RIVER=[(-46,-206),(-46,-176),(-47,-120),(-50,-80),(-62,-44),(-76,-16),(-80,6)]; RIVW=8.                # line of the open river, half width
GORGE=[(-80,12),(-80,40),(-74,75),(-62,108),(-62,130),(-76,160),(-100,200),(-122,252)]; GW=14.          # line of the buried lower river, half width: 28 m wall to wall, straight up
MOUTH=46.                                                                                               # the slot is open to the sky from the fall (z = 12) to here; south of it the street deck begins
STAIRW=6.                                                                                               # a stair cut in the west wall of the slot goes down from the gate at the lip
def smooth(P,n=3):
    P=np.array(P,float)
    for _ in range(n): Q=np.empty((2*len(P)-2,P.shape[1])); Q[0::2]=.75*P[:-1]+.25*P[1:]; Q[1::2]=.25*P[:-1]+.75*P[1:]; P=np.vstack([P[:1],Q,P[-1:]])
    return P
class Bank:
    def __init__(b,name,pts,closed=False,sm=3):
        b.name=name; P=smooth(pts,sm) if sm else np.array(pts,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; b.len=L[-1]; n=int(b.len)+1; q=np.linspace(0,b.len,n); b.q=q; b.P=np.stack([np.interp(q,L,P[:,i]) for i in range(2)],1); b.par=np.stack([np.interp(q,L,P[:,i]) for i in range(2,P.shape[1])],1) if P.shape[1]>2 else np.zeros((n,0))
        T=np.gradient(b.P,axis=0)
        for _ in range(4): T[1:-1]=(T[:-2]+T[1:-1]*2+T[2:])/4
        b.T=T/np.linalg.norm(T,axis=1)[:,None]; b.N=np.stack([-b.T[:,1],b.T[:,0]],1)
    def at(b,s,d):
        x=np.interp(s,b.q,b.P[:,0]); z=np.interp(s,b.q,b.P[:,1]); nx=np.interp(s,b.q,b.N[:,0]); nz=np.interp(s,b.q,b.N[:,1]); l=math.hypot(nx,nz); return x+nx/l*d,z+nz/l*d
    def yaw(b,s): tx=np.interp(s,b.q,b.T[:,0]); tz=np.interp(s,b.q,b.T[:,1]); return math.degrees(math.atan2(-tz,tx))
    def near(b,x,z): return b.q[np.argmin((b.P[:,0]-x)**2+(b.P[:,1]-z)**2)]
    def p(b,s,i): return float(np.interp(s,b.q,b.par[:,i]))
B={k:Bank(k,v) for k,v in FEET.items()}
def inv(k,s,y):
    """how far behind the foot of wall k, at s along it, the rock first reaches height y"""
    T=TOPS[k]
    for j,t in enumerate(T):
        if y<=t+.01: return B[k].p(s,j)-(t-y)*LEAN
    return 1e9
def edge(k,s,j): return B[k].p(s,j)                      # the lip of street j
def back(k,s,j): return B[k].p(s,j+1)-(TOPS[k][j+1]-TOPS[k][j])*LEAN if j+1<len(TOPS[k]) else edge(k,s,j)+60.      # the foot of the next cliff behind street j
def prof(k,d,par):
    d=np.asarray(d,float); y=np.full(d.shape,FLOOR); lo=FLOOR
    for j,t in enumerate(TOPS[k]): e=par[:,j]; y=np.where(d>=e-(t-lo)*LEAN,np.clip(t-(e-d)/LEAN,lo,t),y); lo=t
    return y
def _line(P,x,z):
    """how far along line P the nearest point is, and how far to its left (negative: right)"""
    P=np.array(P,float); best=np.full(x.shape,1e9); u=np.zeros(x.shape); side=np.zeros(x.shape); L=0.
    for a,b in zip(P,P[1:]):
        t=b-a; l=np.hypot(*t); t=t/l; q=np.clip((x-a[0])*t[0]+(z-a[1])*t[1],0,l); dx,dz=x-a[0]-t[0]*q,z-a[1]-t[1]*q; r=np.hypot(dx,dz); m=r<best; best=np.where(m,r,best); u=np.where(m,L+q,u); side=np.where(m,np.sign(dx*-t[1]+dz*t[0])*r,side); L+=l
    return best,u,side
def carve(x,z,G):
    """what is cut below the valley floor"""
    r,u,_=_line(RIVER,x,z); G=np.where((r<RIVW)&(G<=FLOOR+.5)&(z<12.5),BED,G)
    r,u,side=_line(GORGE,x,z); inn=(z>=11.5); w=inn&(side>=GW)&(side<GW+STAIRW)&(u<66)&(r<GW+STAIRW+.01); G=np.where(w&(G<=FLOOR+.5),np.clip(FLOOR-(u-4)*54/58,SLOT,FLOOR),G); G=np.where(inn&(r<GW),SLOT,G)
    return np.where(np.hypot(x-LANTERN[0],z-LANTERN[1])<SHAFT,PIT,G)
def height(x,z,q=True):
    x=np.asarray(x,float); z=np.asarray(z,float); sh=x.shape; x=x.ravel(); z=z.ravel(); best=np.full(len(x),1e18); G=np.full(len(x),FLOOR); K=np.zeros(len(x),int); D=np.zeros(len(x))
    for ki,k in enumerate('WSE'):
        b=B[k]
        for i in range(0,len(x),1000):                    # in small bites: 20,000 points at a time took 2.4 GB, 1,000 take 0.16 and give the same to the last bit
            j=slice(i,i+1000); dd=(x[j,None]-b.P[None,:,0])**2+(z[j,None]-b.P[None,:,1])**2; m=dd.argmin(1); r=dd[np.arange(len(m)),m]; w=r<best[j]; dn=np.sqrt(r)*np.sign((x[j]-b.P[m,0])*b.N[m,0]+(z[j]-b.P[m,1])*b.N[m,1])
            y=np.where(dn>0,prof(k,dn,b.par[m]),FLOOR); best[j]=np.where(w,r,best[j]); G[j]=np.where(w,y,G[j]); K[j]=np.where(w,ki,K[j]); D[j]=np.where(w,dn,D[j])
    G=carve(x,z,G); return G.reshape(sh),K.reshape(sh),D.reshape(sh)
X,Z=np.meshgrid(GR,GR)
G,KIND,DIST=height(X,Z)
def ground(x,z):
    a=np.clip((np.asarray(x)+250)/2,0,N2-1.001); b=np.clip((np.asarray(z)+250)/2,0,N2-1.001); i=a.astype(int); k=b.astype(int); a=a-i; b=b-k; return (G[k,i]*(1-a)+G[k,i+1]*a)*(1-b)+(G[k+1,i]*(1-a)+G[k+1,i+1]*a)*b
if __name__=='__main__':
    print('ground from',G.min(),'to',G.max()); 
    for a,b in ((-250,-200),(-200,-140),(-140,-80),(-80,-12),(-12,12),(12,90),(90,160),(160,250)): print(f'  rock surface between {a} and {b}: {((G>a)&(G<=b)).mean()*100:.1f}% of the plan')
    for z in (-120,-20,20,70,126,200): r=G[int((z+250)/2)]; print(z,[(int(x),int(r[int((x+250)/2)])) for x in range(-250,251,25)])
