"""The one wind: each surface its own pressure. shares(d,c) gives every piece the share of the tester's own push that it should have, along x and along z.

The testers blow on every face that nothing touches, also inside rooms, and take one number for the whole run. One number is right for a tower as a whole and far too small for the bridge beside it.
Here rays go through the pieces along x and along z, every half metre across and every metre up:
- q is 3.7 kPa at 500 m above the lowest street's bed and a little less lower down, as in the testers.
- The first thing a ray meets takes .65 q and the last .65 q: 1.3 q on the outline, as in the testers. With rock right behind it a thing takes .8 q on the face that shows, and nothing on the other.
- Shelter is only counted over gaps up to 3 m, and inside the ring of a hollow tower. A neighbour further off shelters nothing.
- Something thin, less than 1 m through, that hangs clear in front of a wall takes 1.3 q by itself: a rail, a screen, a sign. The wall behind gives it no relief, and what it takes is not counted in the building's total.
- An open frame, row behind row, never takes more than a solid box of its size would, 12 m of height at a time, each building for itself (house() says which one a piece belongs to). The outer rows keep their full pressure and the rows inside share what is left.
- A lattice bridge counts as solid. The testers take 35%. By hand its bars, deck and rail fill 3.1 m of 4.2, and the far side adds a fifth to that.
apply(d,c) writes the shares into the pieces as "gust":[x,z]. The fast tester reads them. The old one does not, so put(c) puts them on its blocks."""
import math, numpy as np
from ground import ground
from districts import TOWER
GAP=3.; DH,DV,BAND=.5,1.,12.; BASE=-262.
def q(y): return 3.7*(np.clip(np.asarray(y,float)-BASE,2.5,500)/500)**.16
def boxes(p):
    """a piece as upright boxes: middle, half size along and across, yaw, bottom, top"""
    if 'mid' in p: L,H,D=p['size']; x,y,z=p['mid']; return [(x,z,L/2,D/2,math.radians(p.get('yaw',0)),y-H/2,y+H/2)]
    u,v=np.array(p['from'],float),np.array(p['to'],float); s=p['size']; s=list(s) if isinstance(s,(list,tuple)) else [s]; w,h=s[0],s[-1]; run=math.hypot(v[0]-u[0],v[2]-u[2]); rise=p.get('rise',0); n=max(1,int(abs(v[1]-u[1])/3),10 if rise else 1); out=[]; yaw=math.atan2(-(v[2]-u[2]),v[0]-u[0]) if run>.01 else 0.
    for m in range(n):
        f0,f1=m/n,(m+1)/n; e,f=u+(v-u)*f0,u+(v-u)*f1; y0,y1=e[1]+4*rise*f0*(1-f0),f[1]+4*rise*f1*(1-f1); lean=h*min(1.,abs(v[1]-u[1])/max(run,.01))/2 if run>.01 else h/2
        out.append(((e[0]+f[0])/2,(e[2]+f[2])/2,max(run/n/2,min(lean,h/2)),w/2,yaw,min(y0,y1)-(h if run>.01 else 0.),max(y0,y1)))
    return out
def rays(ps,ax):
    """every cell a piece covers, seen along ax (0: x, 1: z): cell across, cell up, where the ray enters and leaves, how much of the cell is covered, piece"""
    C=[]
    for i,p in enumerate(ps):
        for x,z,a,b,yaw,y0,y1 in boxes(p):
            t=(math.cos(yaw),-math.sin(yaw)); n=(math.sin(yaw),math.cos(yaw)); e,f=ax,1-ax; c=(x,z); W=abs(t[f])*a+abs(n[f])*b; h0,h1=c[f]-W,c[f]+W
            I=np.arange(math.floor(h0/DH),math.ceil(h1/DH)); J=np.arange(math.floor(y0/DV),math.ceil(y1/DV)); fh=(np.minimum(h1,(I+1)*DH)-np.maximum(h0,I*DH))/DH; fv=(np.minimum(y1,(J+1)*DV)-np.maximum(y0,J*DV))/DV; dh=np.clip((I+.5)*DH-c[f],-W+1e-4,W-1e-4); lo=np.full(len(I),-1e9); hi=-lo
            for d,half in ((t,a),(n,b)):
                if abs(d[e])<1e-6: continue
                s0,s1=(-half-dh*d[f])/d[e],(half-dh*d[f])/d[e]; lo=np.maximum(lo,np.minimum(s0,s1)); hi=np.minimum(hi,np.maximum(s0,s1))
            ok=(hi>lo)&(fh>1e-3); I,fh,lo,hi=I[ok],fh[ok],lo[ok],hi[ok]; k=fv>1e-3; J,fv=J[k],fv[k]
            if len(I) and len(J): C.append(np.stack([np.repeat(I,len(J)),np.tile(J,len(I)),np.repeat(c[e]+lo,len(J)),np.repeat(c[e]+hi,len(J)),np.repeat(fh,len(J))*np.tile(fv,len(I)),np.full(len(I)*len(J),i)],1))
    return np.concatenate(C) if C else np.zeros((0,6))
def inside(x,z):
    r=np.zeros(np.shape(x),bool)
    for X,Z,R,_ in TOWER.values(): r|=np.hypot(x-X,z-Z)<R+1.
    return r
def hill(h,s,y,ax,way):
    """is there rock within 3 m of where the ray comes out"""
    r=np.zeros(len(h),bool)
    for g in (.3,1.,2.,3.): x,z=(s+way*g,h) if ax==0 else (h,s+way*g); r|=np.asarray(ground(x,z))>y
    return r
MANY={'u','d','rise','zero','ridge','ridgeback','line','high','land','road','rail'}      # the first word of a name is the building, but behind these there are many buildings, and the second word says which
def house(p): w=(p.get('group') or p['id']).split('.'); return '.'.join(w[:2 if w[0] in MANY else 1])
def push(ps):
    """kN on each piece along x and along z, and the whole push"""
    F=np.zeros((len(ps),2)); whole=[0.,0.]; names={}; root=np.array([names.setdefault(house(p),len(names)) for p in ps])
    for ax in (0,1):
        c=rays(ps,ax)
        if not len(c): continue
        c=c[np.lexsort((c[:,2],c[:,1],c[:,0]))]; h,y=(c[:,0]+.5)*DH,(c[:,1]+.5)*DV; new=np.r_[True,(np.diff(c[:,0])!=0)|(np.diff(c[:,1])!=0)]; cell=np.cumsum(new)-1; far=np.maximum.accumulate(c[:,3]+cell*1e4)-cell*1e4      # how far the things met so far reach
        gap=np.r_[1e9,np.where(new[1:],1e9,c[1:,2]-far[:-1])]; X=lambda s:(s,h) if ax==0 else (h,s); mate=np.r_[c[0,2],far[:-1]]; ring=inside(*X(c[:,2]))&inside(*X(mate)); start=(gap>GAP)&~(ring&~new); run=np.cumsum(start)-1
        i0=np.flatnonzero(start); f=c[:,4]; i1=np.r_[i0[1:],len(c)]-1; before=np.cumsum(f)-f; before-=before[i0][run]; front=np.clip(1-before,0,f)      # what is in front takes the push first, the rest of the cell goes on to the next
        o=np.lexsort((-c[:,3],run)); fo=f[o]; b=np.cumsum(fo)-fo; b-=b[i0][run]; back=np.zeros(len(c)); back[o]=np.clip(1-b,0,fo)
        near=c[i0,2]; end=np.maximum.reduceat(c[:,3],i0); hh,yy=h[i0],y[i0]; r0,r1=hill(hh,near,yy,ax,-1),hill(hh,end,yy,ax,1); k0=np.where(r0,0.,np.where(r1,.8,.65)); k1=np.where(r1,0.,np.where(r0,.8,.65)); g0,g1=q(y)*DH*DV*front*k0[run],q(y)*DH*DV*back*k1[run]
        # the solid box of each structure, band by band
        R=root[c[:,5].astype(int)]; o=np.lexsort((c[:,2],cell,R)); key=R[o]*(cell[-1]+1)+cell[o]; a=np.r_[True,np.diff(key)!=0]; ia=np.flatnonzero(a); ib=np.r_[ia[1:],len(o)]-1; grp=np.cumsum(a)-1; lastrun=np.maximum.reduceat(run[o],ia); firstrun=np.minimum.reduceat(run[o],ia); fr=np.zeros(len(c),bool); la=np.zeros(len(c),bool); fr[o]=run[o]==firstrun[grp]; la[o]=run[o]==lastrun[grp]
        outer,inner=g0*fr+g1*la,g0*~fr+g1*~la; bk=R*10000+np.floor(y/BAND).astype(int)+500; ub,bi=np.unique(bk,return_inverse=True); so,si=np.bincount(bi,outer),np.bincount(bi,inner); keep=np.ones(len(ub))
        for b in np.flatnonzero(si>1.):
            m=bi==b; hs=np.arange(c[m,0].min(),c[m,0].max()+1); vs=np.arange(c[m,1].min(),c[m,1].max()+1); H_,V_=[(v.ravel()+.5)*d for v,d in zip(np.meshgrid(hs,vs),(DH,DV))]; n0,n1=np.full(len(H_),c[m,2].min()),np.full(len(H_),c[m,3].max()); u0,u1=hill(H_,n0,V_,ax,-1),hill(H_,n1,V_,ax,1); cap=float((q(V_)*DH*DV*np.where(u0&u1,0.,np.where(u0|u1,.8,1.3))).sum()); keep[b]=min(1.,max(0.,cap-so[b])/si[b])
        n=len(c); same=np.r_[run[1:]==run[:-1],False]; ahead=np.r_[c[1:,2],0.]-c[:,3]; behind=c[:,2]-np.r_[0.,far[:-1]]; first=np.r_[True,run[1:]!=run[:-1]]; slim=c[:,3]-c[:,2]<1.; Q=q(y)*DH*DV*f
        thin=slim&first&same&(ahead>.3)&(k0[run]>0); thin2=slim&~first&~same&(behind>.3)&(k1[run]>0); extra=np.where(thin,Q*(1.3-k0[run]),0.)+np.where(thin2,Q*(1.3-k1[run]),0.); np.add.at(F[:,ax],c[:,5].astype(int),extra)
        G=outer+inner*keep[bi]; np.add.at(F[:,ax],c[:,5].astype(int),G); whole[ax]=float(G.sum())
    return F,whole
def put(c):
    """the shares onto the blocks of a tester that does not read "gust" itself. The repaired one does, so it is left alone"""
    if hasattr(c,'gust'): return c
    g=np.array([p.get('gust',(1.,1.)) for p in c.pieces],float); c.wx=c.wx*g[c.pc,0]; c.wz=c.wz*g[c.pc,1]; return c
def apply(d,c):
    """c: the old tester's City made from d with wind 1. Returns the whole push wanted, what could not be placed, both in MN"""
    k=[i for i,p in enumerate(d['pieces']) if p['kind']!='ground']; F,whole=push([d['pieces'][i] for i in k]); got=np.zeros((len(d['pieces']),2)); np.add.at(got[:,0],c.pc,c.wx); np.add.at(got[:,1],c.pc,c.wz); lost=[0.,0.]
    for f,i in zip(F,k):
        g=[0.,0.]
        for a in (0,1):
            if got[i,a]>1e-3: g[a]=float(f[a]/got[i,a])
            else: lost[a]+=float(f[a])
        d['pieces'][i]['gust']=g
    return [w/1000 for w in whole],[l/1000 for l in lost]
