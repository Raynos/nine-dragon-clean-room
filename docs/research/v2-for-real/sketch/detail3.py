
# Scale cues only: people, stalls, signs, balconies, rails, tanks, washing. Random, and not a layout.
from city3 import *
from film3 import frames
import subprocess, sys
rg=np.random.default_rng(5)
V={'v1':((-14,263.9,218.1),(-52,276.5,60),52,420),'v2':((79.2,251.7,-31.0),(38,254.6,-34.4),52,330),'v3':((42.6,251.7,-23.0),(46.6,246.6,12),52,330),'v4':((-34.6,211.7,172.5),(-41.5,221,130),52,330),
   'v5':((-103,248.9,-14.4),(-150,252.5,-17),52,330),'v6':((60.5,215.7,89.5),(43,218.2,76),52,330),'v7':((-38,191.7,196.5),(-60,196,182),52,330)}
PATHS=np.array([(f[1],f[3]) for f in frames() if f[0]<3][::4])
def clear(x,z,d): return ((PATHS[:,0]-x)**2+(PATHS[:,1]-z)**2).min()>d*d
def lvl(x,z): 
    i=int(x+250);k=int(z+250); return T[k,i] if 0<=i<N and 0<=k<N else 0
COL=[(.70,.18,.14),(.18,.42,.44),(.80,.62,.22),(.24,.30,.48),(.55,.52,.48),(.30,.26,.24),(.78,.74,.66),(.42,.20,.30)]
def person(x,y,z):
    if any((x-e[0])**2+(z-e[2])**2<49 for e,_,_,_ in V.values()): return
    if not clear(x,z,1.5): return
    c=COL[rg.integers(8)]; cyl((x,y+.14,z),(x,y+.72,z),.15,[(.16,.16,.20),(.30,.26,.22),(.22,.26,.34)][rg.integers(3)]); cyl((x,y+.86,z),(x,y+1.24,z),.23,c); cyl((x,y+1.58,z),(x,y+1.61,z),.125,(.66,.48,.38)); cyl((x,y+1.66,z),(x,y+1.67,z),.12,(.12,.10,.10))
def cloth(a,c,n_):
    for q in range(n_):
        f=(q+.6)/(n_+.2); w=.45+.35*rg.random(); hgt=.5+.35*rg.random(); box(a[0]+(c[0]-a[0])*f,a[1]+(c[1]-a[1])*f-hgt-.6*math.sin(f*math.pi),a[2]+(c[2]-a[2])*f,w,hgt,.03,math.atan2(c[2]-a[2],c[0]-a[0]),[(.86,.84,.78),(.70,.30,.28),(.30,.50,.62),(.84,.70,.40),(.82,.62,.68)][rg.integers(5)])
# streets: people, stalls on the walls, signs, wires of washing
for nm,p,w,kd,on in ST:
    m=masks[nm]&(S>0); kk,ii=np.nonzero(m); dens=.055 if kd!=2 else .035
    for q in np.nonzero(rg.random(len(kk))<dens)[0]: person(xs[ii[q]]+rg.random()-.5,T[kk[q],ii[q]],xs[kk[q]]+rg.random()-.5)
    for a,c in zip(p,p[1:]):
        l=math.hypot(c[0]-a[0],c[1]-a[1]); ux,uz=(c[0]-a[0])/l,(c[1]-a[1])/l; yaw=math.atan2(uz,ux)
        for sg in (1,-1):
            q=2.5
            while q<l-2:
                x=a[0]+ux*q-uz*sg*w/2; z=a[1]+uz*q+ux*sg*w/2; y=lvl(a[0]+ux*q,a[1]+uz*q); wall=lvl(x-uz*sg*1.5,z+ux*sg*1.5)
                if wall>y+7:
                    if rg.random()<.62 and kd!=2:
                        c1=COL[[0,1,2,0][rg.integers(4)]]; box(x+uz*sg*.9,y+.45,z-ux*sg*.9,1.5,.45,.5,yaw,[(.46,.30,.20),(.24,.36,.38),(.52,.44,.34),(.40,.18,.14)][rg.integers(4)]); [box(x+uz*sg*.9+ux*q_,y+1.0,z-ux*sg*.9+uz*q_,.42,.14,.38,yaw,[(.80,.42,.16),(.36,.56,.24),(.78,.70,.42),(.66,.20,.18),(.40,.62,.62)][rg.integers(5)]) for q_ in (-1.0,0,1.0)]; box(x+uz*sg*1.0,y+2.75,z-ux*sg*1.0,1.9,.07,1.0,yaw,c1,4)
                    if rg.random()<.5 and nm!='Covered Road' and not(-67<x<-47 and 178<z<184):
                        c1=[(.95,.32,.22),(.25,.85,.75),(.95,.75,.30),(.92,.35,.62)][rg.integers(4)]; h_=1.2+1.4*rg.random(); box(x+uz*sg*.75,y+4.6+h_,z-ux*sg*.75,.10,h_,.6,yaw,c1,5)
                q+=4.2+2*rg.random()
        for q in np.arange(9,l,13):
            x,z=a[0]+ux*q,a[1]+uz*q; y=lvl(x,z)+8+5*rg.random(); A=(x-uz*w/2,y,z+ux*w/2); C=(x+uz*w/2,y,z-ux*w/2)
            if lvl(A[0]-uz*1.5,A[2]+ux*1.5)>y+1 and lvl(C[0]+uz*1.5,C[2]-ux*1.5)>y+1 and nm!='Dragon Gate Square': cyl(A,C,.03,(.2,.2,.2)); cloth(A,C,int(w/1.3))
# red rails on every open street edge, with a gap where a stair leaves
for ax,(dk,di) in enumerate(((0,1),(1,0),(0,-1),(-1,0))):
    Tn=np.roll(np.roll(T,-dk,0),-di,1); Sn=np.roll(np.roll(S,-dk,0),-di,1); m=(S>0)&(T-Tn>1.4)&(real|(np.abs(X)<120))
    for k_,i_ in zip(*np.nonzero(m)):
        x=xs[i_]+di*.45; z=xs[k_]+dk*.45; y=T[k_,i_]; hx,hz=(.06,.52) if di else (.52,.06)
        for h_ in (1.08,.62): box(x,y+h_,z,hx,.045,hz,0,RED)
        if (i_+k_)%2==0: box(x,y+.55,z,.07,.55,.07,0,RED)
# buildings near the cameras: each one gets its own kind of front, from the same number the walls are painted with
Lb=((lot*2654435761>>8)&255).astype(int)
def hsh(a,b,c):
    h=(a*374761393+b*668265263+c*2147483647)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; return ((h^(h>>16))&0xffff)/65535.
EY=np.vstack([PATHS[::3],np.array([(x_,z_) for x_ in range(-110,100,20) for z_ in (175,)]),np.array([(e[0],e[2]) for k_,(e,_,_,_) in V.items() if k_!='v1'])]); CLOSE=np.zeros((N,N),bool)
for x,z in EY: CLOSE|=(X-x)**2+(Z-z)**2<58**2
PAL=[(.40,.42,.42),(.52,.27,.19),(.22,.42,.40),(.56,.53,.46),(.70,.56,.28),(.30,.38,.52)]; NEON=[(1.,.28,.20),(.20,.95,.85),(1.,.78,.25),(1.,.32,.66),(.35,.60,1.),(.45,1.,.45)]
CLO=[(.86,.84,.78),(.70,.30,.28),(.30,.50,.62),(.84,.70,.40),(.82,.62,.68)]; nrun=0; TT=T.tolist(); 
for (dk,di) in ((0,1),(1,0),(0,-1),(-1,0)):
    Tn=np.roll(np.roll(T,-dk,0),-di,1); Sn=np.roll(np.roll(S,-dk,0),-di,1); m=(S==0)&(T-Tn>6)&CLOSE; A=m if di else m.T; Tt=T if di else T.T; Tb=Tn if di else Tn.T; Lt=lot if di else lot.T; Sb=Sn if di else Sn.T
    for i_ in range(1,N-1):
        col=A[:,i_] 
        if not col.any(): continue
        k_=0
        while k_<N:
            if not col[k_]: k_+=1; continue
            j=k_
            while j+1<N and col[j+1] and Lt[j+1,i_]==Lt[k_,i_] and abs(Tt[j+1,i_]-Tt[k_,i_])<.1 and abs(Tb[j+1,i_]-Tb[k_,i_])<4: j+=1
            n_=j-k_+1; c0=(k_+j+1)/2-250; f0=xs[i_]+.5*(di or dk); top=Tt[k_,i_]; base=max(Tb[k_:j+1,i_]); front=(Sb[k_:j+1,i_]>0).mean()>.5; id_=int((Lb if di else Lb.T)[k_,i_]); sg=(di or dk)
            def B_(along,y,ha,hy,hd,colr,mat=0,em=0,out=0):   # a box on this wall: along the wall, height, half sizes, how far its centre stands out
                p=c0+along; q=f0+sg*(out+hd); (box(q,y,p,hd,hy,ha,0,colr,mat,em) if di else box(p,y,q,ha,hy,hd,0,colr,mat,em))
            sh=2.8+.2*int(hsh(id_,1,7)*3.99); a4=hsh(id_,4,5); fl=[q*sh-a4*sh for q in range(int((base+3.6)/sh)+1,int((top-2.4)/sh)+2) if base+3.5<q*sh-a4*sh<top-2.4]; sty=int(hsh(id_,6,2)*7); half=n_/2; pc=PAL[int(hsh(id_,8,8)*5.99)]
            if n_>=2 and fl:
                nrun+=1; seed=rg.random
                if sty in (0,1) and n_>=3:              # open balconies the width of the house
                    for y in fl:
                        if seed()<.18: continue
                        B_(0,y-.06,half-.15,.09,.5,(.50,.48,.44)); B_(0,y+.5,half-.15,.46,.04,pc if seed()<.8 else PAL[rg.integers(6)],0,0,.94)
                        if seed()<.40: B_(rg.uniform(-half+.8,half-.8),y+1.55,.7,.5,.03,CLO[rg.integers(5)],0,0,.8)
                        if seed()<.35: B_(rg.uniform(-half+.6,half-.6),y+1.1,.5,.28,.2,(.30,.48,.24),0,0,.7)
                        if seed()<.22: B_(rg.uniform(-half+1,half-1),y+1.2,.9,1.2,.42,PAL[rg.integers(6)],1)
                elif sty==2:                            # columns of caged balconies
                    for a_ in np.arange(-half+1.3,half-1.0,3.1):
                        for y in fl:
                            if seed()<.24: continue
                            B_(a_,y+.95,1.05,1.15,.45,PAL[rg.integers(6)] if seed()<.45 else pc,1 if seed()<.6 else 0); 
                            if seed()<.3: B_(a_,y-.5,.9,.5,.03,CLO[rg.integers(5)],0,0,.75)
                elif sty==3 and n_>=3:                  # a gallery of small shops every third floor
                    for y in fl[::3]:
                        B_(0,y-.08,half-.1,.1,.6,(.46,.44,.40)); B_(0,y+1.25,half-.3,1.2,.04,(.9,.7,.4),7); B_(0,y+.5,half-.1,.05,.04,RED,0,0,1.15); B_(0,y+1.0,half-.1,.05,.04,RED,0,0,1.15); B_(0,y+2.6,half-.2,.07,.55,COL[rg.integers(4)],4)
                        for a_ in np.arange(-half+.9,half-.5,2.2):
                            if seed()<.5: B_(a_,y+.75,.24,.75,.2,COL[rg.integers(8)],0,0,.55)
                        if n_>=4: B_(rg.uniform(-half+1.6,half-1.6),y+3.25,1.5,.42,.06,NEON[rg.integers(6)],5,0,.9)
                    for y in fl:
                        if seed()<.4: B_(rg.uniform(-half+.7,half-.7),y+.55,.42,.3,.22,(.74,.75,.72))
                elif sty==4 and n_>=3:                  # one or two bays from first floor to roof
                    for a_ in ((0,) if n_<8 else (-half/2,half/2)):
                        y0=fl[0]; y1=top-1.2 if seed()<.6 else y0+sh*max(1,int(len(fl)*.6)); B_(a_,(y0+y1)/2,1.35,(y1-y0)/2,.5,pc,1)
                elif sty==5:                            # pipes, tanks and cooling boxes
                    a_=rg.uniform(-half+.4,half-.4); q=f0+sg*.35; y1=top+.8; (cyl((q,base+3.2,c0+a_),(q,y1,c0+a_),.17,(.46,.24,.17)) if di else cyl((c0+a_,base+3.2,q),(c0+a_,y1,q),.17,(.46,.24,.17)))
                    for y in fl:
                        for a_ in np.arange(-half+.7,half-.4,2.0):
                            if seed()<.42: B_(a_,y+.55,.42,.3,.24,(.74,.75,.72) if seed()<.7 else (.52,.50,.46))
                            elif seed()<.2: B_(a_,y+2.35,.8,.05,.4,COL[rg.integers(8)],4)
                else:                                   # tin rooms built on, here and there
                    for y in fl:
                        if seed()<.42: B_(rg.uniform(-half+1.2,max(-half+1.21,half-1.2)),y+1.2,1.2,1.25,.5,PAL[rg.integers(6)],1)
                if n_>=3 and front and not(-66<c0<-47 and 178<f0<184) and seed()<.50:      # tall sign standing out from the wall
                    h_=rg.uniform(1.6,3.4); y=min(base+4.4+h_+rg.uniform(0,3),top-h_-1); a_=rg.uniform(-half+.4,half-.4); p,q=c0+a_,f0+sg*.95; cn=NEON[rg.integers(6)]; 
                    if y-h_>base+3.8: (box(q,y,p,.62,h_,.10,0,cn,5) if di else box(p,y,q,.10,h_,.62,0,cn,5))
                elif n_>=5 and top-base>16 and seed()<.20:
                    y=rg.uniform(base+9,min(top-4,base+26)); hz_=min(half-.6,2.6); B_(0,y,hz_,1.9 if seed()<.6 else 3.0,.12,(.3,.6,.8),6 if seed()<.6 else 5,0,.95)
                if front and n_>=3 and seed()<.55: B_(0,base+3.25,half-.3,.07,.55,COL[rg.integers(4)],4)
            if top-base>8 and n_>=3 and hsh(id_,9,9)<.5: B_(0,top-.25,half,.28,.18,(.44,.41,.37))
            k_=j+1
print('wall runs dressed',nrun)
# doors: a lit doorway where each indoor floor opens on a street
DOORS=[]
def door(x,z,y,wide=1.7,c1=(1.,.78,.25)):
    best=None
    for k_ in range(int(z+250)-7,int(z+250)+8):
        for i_ in range(int(x+250)-7,int(x+250)+8):
            if S[k_,i_]==0 or abs(T[k_,i_]-y)>1.3: continue
            for dk,di in ((0,1),(1,0),(0,-1),(-1,0)):
                if S[k_+dk,i_+di]==0 and T[k_+dk,i_+di]>y+3.6:
                    q=math.hypot(xs[i_]-x,xs[k_]-z)
                    if best is None or q<best[0]: best=(q,i_,k_,di,dk)
    if best is None: print('NO WALL FOR DOOR',x,z,y); return
    _,i_,k_,di,dk=best; yy=T[k_,i_]; fx=xs[i_]+.5*di; fz=xs[k_]+.5*dk; hx,hz=(.12,wide) if di else (wide,.12); DOORS.append((fx,yy,fz))
    box(fx,yy+1.5,fz,hx,1.5,hz,0,(1,.8,.5),7); box(fx,yy+3.35,fz,hx+.12,.42,hz+.3,0,c1,5)
    for s_ in (1,-1): box(fx+(0 if di else s_*(wide+.15)),yy+1.6,fz+(s_*(wide+.15) if di else 0),.25,1.7,.25,0,RED)
for nm,y,m_,doors in ROOMS:
    for x,yy,z,to in doors:
        if to!='Market Hall': door(x,z,yy)
# bridges end in a porch against the house, with a light over it
for nm,p,w,lo,hi,col_,mat in BR:
    for a,c in ((p[0],p[-1]),(p[-1],p[0])):
        l=math.hypot(c[0]-a[0],c[1]-a[1]); ux,uz=(c[0]-a[0])/l,(c[1]-a[1])/l; t_=0
        while t_<l/2 and lvl(a[0]+ux*t_,a[1]+uz*t_)>a[2]+1: t_+=.25
        x,z=a[0]+ux*(t_+.35),a[1]+uz*(t_+.35); box(x,a[2]+(hi+lo)/2+.15,z,.5,(hi-lo)/2+.35,w/2+.35,math.atan2(uz,ux),RED); 
# caged balconies on faces further away, never more than 1 m out
for (dk,di) in ((0,1),(1,0),(0,-1),(-1,0)):
    Tn=np.roll(np.roll(T,-dk,0),-di,1); m=(S==0)&(T-Tn>7)&rect(-190,135,-140,250)&~CLOSE; kk,ii=np.nonzero(m); drop=(T-Tn)[m]
    for k_,i_,dr in zip(kk,ii,drop):
        fl=int(dr/3)
        for f in range(1,fl):
            if rg.random()<.075:
                x=xs[i_]+di*.95; z=xs[k_]+dk*.95; y=T[k_,i_]-dr+3*f+.9; c=[(.40,.42,.42),(.50,.28,.20),(.24,.42,.40),(.55,.52,.46)][rg.integers(4)]
                box(x,y,z,.45 if di else 1.1,.85,1.1 if di else .45,0,c,1 if rg.random()<.5 else 0)
                if rg.random()<.35: box(x+di*.6,y-.4,z+dk*.6,.05 if di else .8,.55,.8 if di else .05,0,[(.86,.84,.78),(.70,.30,.28),(.30,.50,.62),(.35,.52,.28)][rg.integers(4)])
# roofs: shacks, tanks, people, parapets
m=(S==0)&rect(-200,140,-140,260); kk,ii=np.nonzero(m); pick=rg.random(len(kk))*np.where(xs[kk]>95,.55,1)
for q in np.nonzero(pick<.030)[0]:
    k_,i_=kk[q],ii[q]; y=T[k_,i_]; x,z=xs[i_],xs[k_]; 
    if min(lvl(x+2,z),lvl(x-2,z),lvl(x,z+2),lvl(x,z-2))<y-.1: continue
    if z>95 and rg.random()<.5: box(x,y+.45,z,1.6+rg.random(),.45,1.2+rg.random(),0,[(.30,.48,.24),(.36,.52,.30),(.60,.34,.24),(.30,.44,.50)][rg.integers(4)])
    elif pick[q]<.010: box(x,y+1.3,z,1.2+rg.random(),1.3,1.1+rg.random(),0,COL[[1,4,6,0][rg.integers(4)]],1)
    elif pick[q]<.015 and min((x-e[0])**2+(z-e[2])**2 for e,_,_,_ in V.values())>700: (box(x,y+1.7,z,.95,.75,.95,.4,[(.40,.50,.52),(.50,.34,.26),(.44,.46,.44)][rg.integers(3)]), [cyl((x+q_,y,z+w_),(x+q_,y+1,z+w_),.06,(.3,.3,.3)) for q_ in (-.6,.6) for w_ in (-.6,.6)])
    elif pick[q]<.024 and abs(x-46)<60 and abs(z)<60: person(x,y,z)
    elif pick[q]<.026 and min((x-e[0])**2+(z-e[2])**2 for e,_,_,_ in V.values())>900: cyl((x,y,z),(x,y+5+4*rg.random(),z),.05,(.3,.3,.3))
    elif rg.random()<.6 and min((x-e[0])**2+(z-e[2])**2 for e,_,_,_ in V.values())>900: cloth((x-3,y+2.2,z),(x+3,y+2.2,z),6)
# the Square: temple roof, tea tables, the great tree at Stair Head
for q,(h_,w_) in enumerate(((256.6,9.2),(257.6,7.8),(259.0,6.0),(260.0,4.4))): box(19,h_,-36.6,w_,.3,w_*.95,0,(.16,.46,.38))
box(19,258.2,-36.6,5,1.0,5,0,(.72,.16,.12))
box(26.3,253,-37,.4,2.6,5,0,(.72,.16,.12)); box(26.6,255.6,-37,.3,.7,3,0,(.9,.7,.25),0,.4)
for a in range(4): cyl((27.4,250,-41+a*2.7),(27.4,256,-41+a*2.7),.32,(.74,.15,.11))
cyl((-50,250,7),(-50,256,7),.6,(.32,.24,.18))
for a in range(16): c=(-50+3*math.cos(a*2.4)*rg.random(),256+2.6*rg.random(),7+3*math.sin(a*2.4)*rg.random()); cyl(c,(c[0]+.6,c[1]+.4,c[2]),1.5,(.26,.42,.20))
for x in np.arange(37,61,4.6):                             # the Square: food stalls uphill, tea tables by the rail
    if abs(x-48)>1: c1=COL[[0,1,2][rg.integers(3)]]; box(x,250.5,-39.2,1.7,.5,.6,0,(.46,.30,.20)); box(x,252.8,-38.8,2.1,.07,1.5,0,c1,4); [person(x+q,250,-37.2+rg.random()) for q in (-1.0,.6)]
for x in np.arange(33,60,5.2):
    if abs(x-42)>4: box(x,250.72,-25.4,.75,.05,.75,.4,(.62,.30,.22)); cyl((x,250,-25.4),(x,250.6,-25.4),.08,(.3,.2,.16)); [person(x+1.2*math.cos(q),249.7,-25.4+1.2*math.sin(q)) for q in (0.4,2.2,4.1)]
for x in np.arange(29,60,3.4):
    if abs(x-43)>7: cyl((x,254.6,-25.5+ (x%2)),(x,254.75,-25.5+(x%2)),.30,(.95,.42,.22),0,.5)
# the roofs under the Square's rail: sheds, tanks, tables, washing, people
for x0,x1,z0,z1 in [(30,37,-20,-15),(38,46,-20,-15),(47,55,-20,-15),(56,63,-20,-15),(30,37,-14,-8),(38,46,-14,-8),(47,55,-14,-8),(56,63,-14,-8),(30,37,-7,1),(38,46,-7,1),(47,55,-7,1),(56,63,-7,1)]:
    y=lvl((x0+x1)/2,(z0+z1)/2); c=[(.62,.24,.18),(.22,.46,.46),(.74,.60,.30),(.50,.52,.50),(.36,.44,.30)][rg.integers(5)]; w=(x1-x0)/2
    box(x0+w*.75,y+1.25,(z0+z1)/2-.6,w*.6,1.25,1.5,0,(.60,.55,.48),1); box(x0+w*.75,y+2.6,(z0+z1)/2-.5,w*.72,.09,1.9,0,c,4)
    if rg.random()<.6: cyl((x1-1.3,y+.9,z0+1.2),(x1-1.3,y+2.0,z0+1.2),.75,(.60,.64,.66))
    for q in range(3): person(x0+1+rg.random()*(x1-x0-2),y,z1-.5-1.6*rg.random())
    for q in range(3): box(x0+.8+q*1.1,y+.3,z1-.4,.4,.3,.25,0,(.30,.48,.26))
    if rg.random()<.7: cloth((x0+.5,y+2.3,z1-1.6),(x1-.5,y+2.3,z1-1.2),6)
# Noodle Court: the stall in the middle, its awning, stools and a shrine
for sx_,sz_,hx_,hz_ in ((47,79.4,3.6,.45),(47,84.6,3.6,.45),(43.6,82,.45,2.4),(50.4,82,.45,2.4)): box(sx_,214.5,sz_,hx_,.5,hz_,0,(.44,.24,.14)); box(sx_,215.05,sz_,hx_+.1,.05,hz_+.12,0,(.70,.52,.32))
for q_ in range(4): box(47,217.3+.22*q_,82,4.9-.9*q_,.12,3.9-.8*q_,0,(.66,.14,.11),4)
for a_ in (-3.7,3.7):
    for c_ in (-2.7,2.7): cyl((47+a_,214,82+c_),(47+a_,217.2,82+c_),.10,(.30,.16,.11))
box(47,216.75,85.75,2.1,.42,.08,0,(1.,.78,.25),5); box(51.75,216.75,82,.08,.42,1.8,0,(1.,.28,.20),5); box(47,216.3,82,2.6,.3,1.4,0,(1,.75,.4),0,.8)
for q_ in range(3): cyl((45.4+q_*1.5,214.9,82),(45.4+q_*1.5,216.0,82),.42,(.68,.70,.70))
for q_ in np.arange(-3,3.1,1.0): cyl((47+q_,214,86),(47+q_,214.45,86),.2,(.62,.16,.12)); cyl((52.0,214,82+q_*.7),(52.0,214.45,82+q_*.7),.2,(.62,.16,.12)); (person(47+q_,213.85,86.1) if rg.random()<.6 else None); (person(52.1,213.85,82+q_*.7) if rg.random()<.5 else None)
[person(47+q_,214,82.6) for q_ in (-1.8,1.2)]
# the green ring sign over Gate Hall
for y_,r_ in ((255.6,2.6),(253.0,2.6)): box(-122,y_,-16,r_+.2,.12,r_+.2,0,(.12,.16,.15))
box(-122,254.3,-16,2.6,1.2,2.6,0,(.25,1.,.55),5); cyl((-122,255.7,-16),(-122,262,-16),.12,(.2,.2,.2))
# lamps under the Covered Road's houses, and kites over the Kite Loft
for x_ in (96.2,83.5,70.7): cyl((x_,255.2,-32),(x_,255.3,-32),.35,(1.,.80,.5),0,1.1)
for q_,(x_,y_,z_) in enumerate(((60,284,-66),(67,289,-63),(74,283,-66),(53,293,-61))): box(x_,y_,z_,1.1,1.3,.05,.5+q_,[(.9,.25,.18),(.95,.75,.25),(.25,.70,.65),(.9,.45,.65)][q_],4); cyl((x_,y_,z_),(63,275.5,-69),.02,(.3,.3,.3))
box(69,276.6,-64.3,3,.8,.1,0,(1.,.78,.25),5); box(69,278.9,-70,4.2,.12,3.2,0,(.66,.14,.11),4); [cyl((69+a_,274,-70+c_),(69+a_,278.8,-70+c_),.12,(.45,.16,.12)) for a_ in (-3.8,3.8) for c_ in (-2.8,2.8)]; box(60.5,274.75,-66.2,1.0,.05,.7,0,(.62,.30,.22))
# the Tower Garden: planters and small trees on the through-tower
for x_ in np.arange(4,36,5):
    for z_ in (-94,-84): box(x_,322.5,z_,1.6,.5,.8,0,(.42,.30,.22)); cyl((x_,323,z_),(x_,325.4,z_),.14,(.32,.24,.18)); [cyl((x_+dx_,326+dy_,z_+.3*dx_),(x_+dx_+.4,326.2+dy_,z_),1.05,(.28,.46,.22)) for dx_,dy_ in ((-.7,0),(.6,.3),(0,1.0))]
# a small opera stage at the foot of the wall across, as in the approved rim picture
box(40,235.2,9.6,4.6,3.4,.6,0,(.95,.70,.28),0,.7); box(40,238.9,8.6,5.2,.25,1.6,0,(.62,.15,.12)); box(40,232.3,8.6,4.6,.5,1.6,0,(.42,.16,.12)); [box(40+q*3.9,235.2,8.9,.7,3.2,.25,0,(.70,.12,.12),0,.2) for q in (-1,1)]; [person(40+q,232.8,8.4) for q in (-1.4,.2,1.5)]
def write(fn='scene.bin'):
    A=np.array(PR,np.float32)
    with open(fn,'wb') as f: f.write(T.astype(np.float32).tobytes()); f.write(G.astype(np.float32).tobytes()); f.write(S.astype(np.uint8).tobytes()); f.write(((lot*2654435761>>8)&255).astype(np.uint8).tobytes()); f.write(struct.pack('i',len(A))); f.write(A.tobytes())
    print(len(A),'small parts')
def hero(e,l,dist_=4.2):
    f=np.array([l[0]-e[0],l[2]-e[2]]); f=f/np.linalg.norm(f); x,z=e[0]+f[0]*dist_-f[1]*1.15,e[2]+f[1]*dist_+f[0]*1.15; y=lvl(x,z)
    cyl((x,y+.45,z),(x,y+1.25,z),.30,(.14,.18,.34)); cyl((x,y+.1,z),(x,y+.45,z),.2,(.10,.10,.12)); cyl((x,y+1.42,z),(x,y+1.44,z),.24,(.70,.16,.13)); cyl((x,y+1.62,z),(x,y+1.63,z),.14,(.62,.46,.36)); [box(x,y+1.74+.05*q_,z,.40-.11*q_,.03,.40-.11*q_,q_*.6+w_,(.80,.66,.42)) for q_ in range(4) for w_ in (0,.785)]; 
    for a in range(5): cyl((x,y+1.70+.035*a,z),(x,y+1.701+.035*a,z),.42-.08*a,(.82,.68,.44)) if a>9 else None
if __name__=='__main__':
    write('film.bin')
    for kx,(e,l,f,fg) in V.items():
        if kx not in ('v1','v3'): hero(e,l,4.6)
    write(); W,Hh=(1300,812) if 'big' in sys.argv else (960,600)
    for kx,(e,l,f,fg) in V.items():
        if len(sys.argv)>1 and sys.argv[1] not in ('big','all') and kx not in sys.argv[1:]: continue
        subprocess.run(['./look3','scene.bin',kx+'.ppm',str(W),str(Hh),*map(str,e),*map(str,l),str(f),str(fg)],check=True)
