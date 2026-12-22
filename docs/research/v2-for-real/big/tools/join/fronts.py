"""The plan's houses along one line of the game with all that is painted on them (rooms hung out, cages, balconies, washing, tin roofs, signs, trees, people), so that the game's towers are the plan's own.
JOIN_DIR=... CITY=city-XXXX.json python fronts.py cable|valley out.json [most=25000]      ("try" tests itself)      Reads only; about 0.6 GB
Frames: cable as level.py's gorge() has it (zero: the car's floor at the top station, z ahead); valley as valley.py has it (y 0 is 214 m under the rails, z south from the track's middle).
out: boxes, base64, 18 bytes each, little end first: middle x y z (int16, twentieths of a metre), along up across (uint16, hundredths of a metre), yaw (int16, tenths of a degree, from x towards z),
kind (uint8, as in src/look/towers/clothe.ts), glow (uint8, 0 to 255), colour (uint16, 5 6 5, linear). Largest as seen from the line first.
Kinds: 0 plain, 1 homes with windows, 3 shop front, 5 tin, 6 cloth, 7 light of its own, 8 a cage of bars, 9 a sign, 10 leaves; 128 more: it is round (its box is the one it fills).
The measured pieces come first, up to WIDE from the line, for without them what is painted on them would hang in the air.
Left out: triangles and arches, what is thinner than 0.02 m, what is smaller than the limits below, what no point of the line sees, and what comes nearer to the car than 5 m."""
import base64, json, math, os, sys
import numpy as np
UP=250.; NEAR,FAR,WIDE=60.,200.,420.; SMALL,LARGE=.25,.8      # the second longest side has to be over SMALL within NEAR of the line, and over LARGE from there to FAR
CELL=2.
def kind(t,mat,em,half):
    """the plan's surfaces (look.c) as the game's kinds"""
    if mat==4: return 9
    if mat==6: return 10
    if mat==13: return 7
    if mat==1: return 1
    if mat==8: return 3
    if mat==14: return 6
    if t==3 or mat==22: return 8
    if mat==3: return 5 if half[1]<.15 else 0
    return 0
class Solid:
    """the measured pieces as cells of 2 m: what hides something"""
    def __init__(s,M,lo,hi):
        s.lo=np.floor(lo/CELL)*CELL; s.n=(np.ceil((hi-s.lo)/CELL)+1).astype(int); s.on=np.zeros(s.n,bool)
        for x,y,z,a,b,c,co,si in M.tolist():
            if min(a,b,c)*2<.25 or a*b*c*8<8: continue
            ex=abs(a*co)+abs(c*si); ez=abs(a*si)+abs(c*co); p0=np.maximum(np.floor(([x-ex,y-b,z-ez]-s.lo)/CELL).astype(int),0); p1=np.minimum(np.floor(([x+ex,y+b,z+ez]-s.lo)/CELL).astype(int)+1,s.n)
            if (p0>=p1).any(): continue
            X,Z=np.meshgrid(*(s.lo[k]+(np.arange(p0[k],p1[k])+.5)*CELL for k in (0,2)),indexing='ij'); Y=s.lo[1]+(np.arange(p0[1],p1[1])+.5)*CELL
            inside=(abs((X-x)*co-(Z-z)*si)<a)&(abs((X-x)*si+(Z-z)*co)<c); s.on[p0[0]:p1[0],p0[1]:p1[1],p0[2]:p1[2]]|=inside[:,None,:]&(abs(Y-y)<b)[None,:,None]
    def free(s,A,B,stop=4.):
        """is the way from A to B clear, but for its last few metres?"""
        d=B-A; l=np.linalg.norm(d,axis=1); ok=np.ones(len(A),bool); u=d/np.maximum(l,1e-6)[:,None]
        for t in np.arange(3.,float(l.max(initial=0)),1.6):
            m=ok&(t<l-stop)
            if not (t<l-stop).any(): break
            if not m.any(): break
            i=np.floor((A[m]+u[m]*t-s.lo)/CELL).astype(int); w=((i>=0)&(i<s.n)).all(1); i=np.clip(i,0,s.n-1); ok[np.flatnonzero(m)[w&s.on[i[:,0],i[:,1],i[:,2]]]]=False
        return ok
def rows(R):
    """every part as an upright box: middle, half sizes, cos, sin. A bar that slopes is left out, a ball becomes the box it fills"""
    t=R[:,0]; B=R[:,1:9].copy(); bar=t==2; a,b=R[bar,1:4],R[bar,4:7]; r=R[bar,7]; h=np.abs(a-b)/2; one=(np.sort(h,1)[:,1]<.12); B[bar,:3]=(a+b)/2; B[bar,3:6]=h+r[:,None]*.9; B[bar,6]=1; B[bar,7]=0
    ok=np.isin(t,(0,2,3,4)); ok[np.flatnonzero(bar)[~one]]=False; ball=t==4; B[ball,6]=1; B[ball,7]=0; return B,ok
def held(B,hard,idle=None,leaf=None,gap=.25,cell=8.):
    """which parts hang on something: they touch (within gap) a piece that carries, or a part that hangs on one. `idle`: hangs, but nothing may hang on it, as on a sign. `leaf`: a crown carries only crowns, so that no trunk hangs from its crown"""
    leaf=np.zeros(len(B),bool) if leaf is None else leaf
    ex=abs(B[:,6])*B[:,3]+abs(B[:,7])*B[:,5]+gap; ez=abs(B[:,7])*B[:,3]+abs(B[:,6])*B[:,5]+gap; E=np.stack([ex,B[:,4]+gap,ez],1); lo=np.floor((B[:,:3]-E)/cell).astype(int); hi=np.floor((B[:,:3]+E)/cell).astype(int); ok=hard.copy(); new=np.flatnonzero(hard if idle is None else hard&~idle); cells={}
    todo=np.flatnonzero(~hard)
    def spots(i): return [(x,y,z) for x in range(lo[i,0],hi[i,0]+1) for y in range(lo[i,1],hi[i,1]+1) for z in range(lo[i,2],hi[i,2]+1)]
    while len(new) and len(todo):
        cells={}
        for i in new.tolist():
            for k in spots(i): cells.setdefault(k,[]).append(i)
        cells={k:np.array(v) for k,v in cells.items()}; got=[]
        for i in todo.tolist():
            for k in spots(i):
                c=cells.get(k)
                if c is None: continue
                if not leaf[i]: c=c[~leaf[c]]
                a,b=B[i],B[c]; dx,dz=b[:,0]-a[0],b[:,2]-a[2]; co,si=abs(a[6]*b[:,6]+a[7]*b[:,7]),abs(a[6]*b[:,7]-a[7]*b[:,6])
                if ((abs(b[:,1]-a[1])<a[4]+b[:,4]+gap)&(abs(dx*a[6]-dz*a[7])<a[3]+co*b[:,3]+si*b[:,5]+gap)&(abs(dx*a[7]+dz*a[6])<a[5]+si*b[:,3]+co*b[:,5]+gap)&(abs(dx*b[:,6]-dz*b[:,7])<b[:,3]+co*a[3]+si*a[5]+gap)&(abs(dx*b[:,7]+dz*b[:,6])<b[:,5]+si*a[3]+co*a[5]+gap)).any(): got.append(i); break
        new=np.array(got,int); ok[new]=True; new=new if idle is None else new[~idle[new]]; todo=todo[~ok[todo]]
    return ok
def cut(b,line,gap):
    """a carrying piece that comes too near the car loses only the part that does: each time the cut that leaves most of it"""
    b=b.copy()
    for p,q in zip(line,np.gradient(line,axis=0)):
        u=q[[0,2]]/max(1e-6,np.hypot(q[0],q[2])); dx,dz=p[0]-b[0],p[2]-b[2]; m=np.array([dx*b[6]-dz*b[7],p[1]+2.95-b[1],dx*b[7]+dz*b[6]]); c,si=abs(u[0]*b[6]-u[1]*b[7]),abs(u[0]*b[7]+u[1]*b[6]); l,w=8.7+gap,2.6+gap; e=np.array([c*l+si*w,3.65+gap,si*l+c*w])
        if (abs(m)>=b[3:6]+e).any(): continue
        left=[((b[3+k]+f*m[k]-e[k])/2/b[3+k],k,f) for k in range(3) for f in (1,-1)]; share,k,f=max(left)       # f 1: keep the side below the car's zone
        if share*b[3+k]<.4: return None
        new=share*b[3+k]; off=-f*(b[3+k]-new); b[3+k]=new
        if k==1: b[1]+=off
        elif k==0: b[0]+=off*b[6]; b[2]-=off*b[7]
        else: b[0]+=off*b[7]; b[2]+=off*b[6]
    return b
def adrift(B,near,gap=.35):
    """carrying pieces by the line that hang together with fewer than a house's worth of others"""
    n=len(B); kin=np.arange(n); ex=abs(B[:,6])*B[:,3]+abs(B[:,7])*B[:,5]+gap; ez=abs(B[:,7])*B[:,3]+abs(B[:,6])*B[:,5]+gap; cells={}
    def root(i):
        while kin[i]!=i: kin[i]=kin[kin[i]]; i=kin[i]
        return i
    for i in range(n):
        a=B[i]; lo=np.floor(np.array([a[0]-ex[i],a[1]-a[4]-gap,a[2]-ez[i]])/12).astype(int); hi=np.floor(np.array([a[0]+ex[i],a[1]+a[4]+gap,a[2]+ez[i]])/12).astype(int); K=[(x,y,z) for x in range(lo[0],hi[0]+1) for y in range(lo[1],hi[1]+1) for z in range(lo[2],hi[2]+1)]; c=np.array(sorted({j for k in K for j in cells.get(k,())}),int)
        if len(c):
            b=B[c]; dx,dz=b[:,0]-a[0],b[:,2]-a[2]; co,si=abs(a[6]*b[:,6]+a[7]*b[:,7]),abs(a[6]*b[:,7]-a[7]*b[:,6])
            for j in c[(abs(b[:,1]-a[1])<a[4]+b[:,4]+gap)&(abs(dx*a[6]-dz*a[7])<a[3]+co*b[:,3]+si*b[:,5]+gap)&(abs(dx*a[7]+dz*a[6])<a[5]+si*b[:,3]+co*b[:,5]+gap)&(abs(dx*b[:,6]-dz*b[:,7])<b[:,3]+co*a[3]+si*a[5]+gap)&(abs(dx*b[:,7]+dz*b[:,6])<b[:,5]+si*a[3]+co*a[5]+gap)].tolist(): kin[root(j)]=root(i)
        for k in K: cells.setdefault(k,[]).append(i)
    r=np.array([root(i) for i in range(n)]); v=8*B[:,3]*B[:,4]*B[:,5]; size=np.zeros(n); np.add.at(size,r,v); tall=np.full(n,-1e9); low=np.full(n,1e9); np.maximum.at(tall,r,B[:,1]+B[:,4]); np.minimum.at(low,r,B[:,1]-B[:,4]); return near&(size[r]<400)&(tall[r]-low[r]<15),len(set(r.tolist()))
def choose(R,M,line,most,clear=5.):
    B,ok=rows(R); ok&=(R[:,15]!=22)&(R[:,9]!=7); s=np.sort(2*B[:,3:6],1); ok&=(s[:,1]>SMALL)&(s[:,0]>.02)
    lo,hi=line.min(0)-WIDE,line.max(0)+WIDE; ok&=((B[:,:3]>lo)&(B[:,:3]<hi)).all(1); ix=np.flatnonzero(ok); C=B[ix,:3]; D=np.full(len(ix),np.inf); W=np.zeros(len(ix),int)
    for k,p in enumerate(line): d=np.linalg.norm(C-p,axis=1); m=d<D; D[m]=d[m]; W[m]=k
    hard=R[ix,21]==1; D=np.maximum(D-np.where(hard,s[ix,2]/2,0),1); m=np.where(hard,(D<WIDE)&(s[ix,1]>np.maximum(LARGE,D/90)),(D<FAR)&((D<NEAR)|(s[ix,1]>LARGE))); ix,D,W=ix[m],D[m],W[m]
    # the car, 17 m long, 6.6 m high with its hanger, has to pass
    way=np.zeros(len(ix),bool); Q=B[ix]; gap=np.where(R[ix,21]==1,clear-.7,clear)
    for p,q in zip(line,np.gradient(line,axis=0)):
        # two boxes in the plan's view miss each other if they do along an axis of either
        u=q[[0,2]]/max(1e-6,np.hypot(q[0],q[2])); d=Q[:,[0,2]]-p[[0,2]]; c=Q[:,6]*u[0]-Q[:,7]*u[1]; s0=Q[:,7]*u[0]+Q[:,6]*u[1]; l,w=8.7+gap,2.6+gap
        way|=(abs(d @ u)<l+abs(c)*Q[:,3]+abs(s0)*Q[:,5])&(abs(d @ np.array([-u[1],u[0]]))<w+abs(s0)*Q[:,3]+abs(c)*Q[:,5])&(abs(d[:,0]*Q[:,6]-d[:,1]*Q[:,7])<Q[:,3]+abs(c)*l+abs(s0)*w)&(abs(d[:,0]*Q[:,7]+d[:,1]*Q[:,6])<Q[:,5]+abs(s0)*l+abs(c)*w)&(Q[:,1]+Q[:,4]>p[1]-.7-gap)&(Q[:,1]-Q[:,4]<p[1]+6.6+gap)
    lost=0
    for i in np.flatnonzero(way&(R[ix,21]==1)&(s[ix,1]>1.2)):
        b=cut(B[ix[i]],line,clear-.7)
        if b is None: lost+=1
        else: B[ix[i]]=b; way[i]=False
    ix,D,W=ix[~way],D[~way],W[~way]; S=Solid(M[np.isin(M[:,0],(0,))][:,1:9],lo,hi); got=np.zeros(len(ix),bool); hard=R[ix,21]==1; stop=4+np.where(hard,s[ix,2]/2,0); step=max(1,round(24/np.linalg.norm(line[1]-line[0])))
    for off in (0,-step,step,-2*step,2*step): eye=line[np.clip(W+off,0,len(line)-1)]+[0,3,0]; todo=np.flatnonzero(~got); got[todo[S.free(eye[todo],B[ix[todo],:3],stop[todo])]]=True
    got|=(R[ix,21]==1)&(D<130)      # (what carries is kept near by even if its middle is hidden, or the rest would hang in the air)
    c=np.flatnonzero((R[ix,21]==1)&got); a,n0=adrift(B[ix[c]],D[c]<110); got[c[a]]=False; print(f'{len(c)} carrying pieces in {n0} groups; {int(a.sum())} by the line belong to no house and are left out, the largest', [B[ix[c[i]],:6].round(1).tolist() for i in sorted(np.flatnonzero(a),key=lambda i:-np.prod(B[ix[c[i]],3:6]))[:6]])
    # (nothing hangs on a sign, nor on a cloth as thick as a block, which gorge-fronts.ts draws as a canopy)
    n=int(got.sum()); ix,D=ix[got],D[got]; big=s[ix,1]*s[ix,2]/np.maximum(D,10)**2+1e3*(R[ix,21]==1); o=np.argsort(-big)[:most]; o=o[held(B[ix[o]],R[ix[o],21]==1,(R[ix[o],9]==4)|((R[ix[o],9]==14)&(B[ix[o],3:6].min(1)>.5)),(R[ix[o],9]==6)&(R[ix[o],0]==4))]; return B[ix[o]],R[ix[o]],D[o],n,lost
def pack(B,R,move,turn):
    out=bytearray()
    for b,r in zip(B,R):
        x,y,z=move(b[:3]); a=turn(b[6],b[7]); c=[min(1.,max(0.,v)) for v in r[10:13]]; k=kind(int(r[0]),int(r[9]),r[13],b[3:6])+(128 if r[0]==4 else 0)
        out+=np.array([round(x*20),round(y*20),round(z*20)],'<i2').tobytes()+np.array([min(65535,round(v*200)) for v in b[3:6]],'<u2').tobytes()+np.array([round(math.degrees(a)*10)],'<i2').tobytes()+bytes([k,int(min(1,max(0,r[13]))*255)])+np.array([(round(c[0]*31)<<11)|(round(c[1]*63)<<5)|round(c[2]*31)],'<u2').tobytes()
    return bytes(out)
def cable(P):
    A,B=(np.array(next(q for q in P if q['id']==i+'.floor')['c'])-[0,.4+UP,0] for i in ('cable top','cable foot')); t=np.linspace(0,1,61); L=A+(B-A)*t[:,None]; L[:,1]-=52*t*(1-t); L[:,1]-=.2; h=(L[-1]-L[0])[[0,2]]; h/=np.linalg.norm(h); O=L[0]
    return L,lambda p:((p[0]-O[0])*h[1]-(p[2]-O[2])*h[0],p[1]-O[1],(p[0]-O[0])*h[0]+(p[2]-O[2])*h[1]),lambda c,s:math.atan2(c*h[0]-s*h[1],c*h[1]+s*h[0])
def valley(P):
    x=np.arange(-203.,202.,6.7); L=np.stack([x,np.full(len(x),28.),np.full(len(x),-.7)],1); return L,lambda p:(p[0],p[1]+186.,p[2]+.7),lambda c,s:math.atan2(-s,c)
if __name__=='__main__':
    if sys.argv[1]=='try':
        L=np.stack([np.zeros(21),np.zeros(21),np.arange(-60.,61.,6.)],1); H=np.array([[0,0,0,1,1,1,1,0],[2.2,0,0,1,1,1,1,0],[4.4,0,0,1,1,1,1,0],[9,0,0,1,1,1,1,0]],float); sound=held(H,np.array([True,False,False,False])).tolist()==[True,True,True,False]; box=lambda x,y,z,a=1.,b=1.,c=1.,t=0,mat=1: [t,x,y,z,a,b,c,1,0,mat,.5,.4,.3,.5,0,1]+[0]*6
        R=np.array([box(30,0,0),box(-50,0,0),box(3,2,0),box(40,0,5,.05,.05,.05),box(150,40,0,.2,.2,.2),box(150,40,0,2,2,2)],float); R[[0,5],21]=1; M=np.array([box(-30,0,0,2,60,90)],float); R[[0,5],4:7]=[[8,8,10],[8,8,10]]; t=cut(np.array([0,20,0,3,30,9,1,0],float),L,4.3); whole=t is not None and t[1]-t[4]>=10.8; B,Q,D,n,_=choose(R,M,L,99); want=[(30.,0.,0.),(150.,40.,0.)]
        b=pack(B[:1],Q[:1],lambda p:tuple(p),lambda c,s:math.atan2(-s,c)); ok=sound and whole and [tuple(q[:3]) for q in B]==want and len(b)==18 and b[14]==1; print([tuple(q[:3]) for q in B],len(b),'as it should' if ok else 'WRONG'); sys.exit(not ok)
    from drawn import load
    name,f=sys.argv[1:3]; most=next((int(a[5:]) for a in sys.argv if a.startswith('most=')),25000); C=json.load(open(os.environ['CITY'])); L,move,turn=dict(cable=cable,valley=valley)[name](C['pieces']); R,_,_,M=load(os.environ['JOIN_DIR'].rstrip('/')); R[:,21]=0; hard=M.copy(); hard[:,21]=1; hard[hard[:,0]==1,0]=0; R=np.concatenate([hard,R])      # (an arch is drawn whole here: its opening is lost)
    B,Q,D,n,lost=choose(R,M,L,most); b=pack(B,Q,move,turn); json.dump(dict(about='What the plan paints on the houses along this line: 18 bytes each, base64. How they are laid out says tools/join/fronts.py',count=len(B),solid=int((Q[:,21]==1).sum()),boxes=base64.b64encode(b).decode()),w:=open(f+'.new','w')); w.close(); os.replace(f+'.new',f); k=[b[i+14] for i in range(0,len(b),18)]
    print(f"{name}: {len(B)} of {n} seen, of {len(R)} painted; kinds {({i:k.count(i) for i in sorted(set(k))})}; measured {int((Q[:,21]==1).sum())}; within 60 m {int((D<60).sum())}; {lost} great pieces left out because of the car; the smallest that got in is {np.sort(2*B[-1,3:6])[1:].round(2).tolist()} m at {D[-1]:.0f} m; {os.path.getsize(f)/1e6:.2f} MB")
