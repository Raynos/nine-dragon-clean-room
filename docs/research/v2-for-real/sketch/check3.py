
import numpy as np, math, struct, subprocess, sys, importlib, io, contextlib
from city3 import *
def hw(X0,R,Nn,top,ST_):                                  # mean wall height on each side within 10 m of the edge, over street level
    out={}
    for q in ST_:
        nm,p,w=q[0],q[1],q[2]; L=[];Rr=[]
        for a,b in zip(p,p[1:]):
            l=math.hypot(b[0]-a[0],b[1]-a[1]); nx,nz=-(b[1]-a[1])/l,(b[0]-a[0])/l
            for u in np.arange(1,l,2):
                x=a[0]+(b[0]-a[0])*u/l; z=a[1]+(b[1]-a[1])*u/l; y=a[2]+(b[2]-a[2])*u/l
                for sg,o in ((1,L),(-1,Rr)):
                    h=[top[min(Nn-1,max(0,int((z+sg*nz*r+250)/R))),min(Nn-1,max(0,int((x+sg*nx*r+250)/R)))] for r in np.arange(w/2+1,w/2+10,1.5)]; o.append(max(0,max(h)-y))
        a,b=np.mean(L),np.mean(Rr); lo=min(a,b); both=np.mean([int(x>3)+int(y>3)==2 for x,y in zip(L,Rr)]); one=np.mean([int(x>3)+int(y>3)==0 for x,y in zip(L,Rr)]); out[nm]=(w,(a+b)/2,(a+b)/2/w,lo,both,one)
    return out
import hill as H0
b4=hw(None,2,250,np.where(H0.kind==0,H0.B,H0.G),H0.ST); now=hw(None,1,500,T,ST)
alias={'Middle Lane':'Middle Lane east','Covered Road':'Covered Road'}
print('street               before W  H  H:W | after W  H  H:W  low side  walls both / none  grade  length')
tot=0
for nm,p,w,kd,on in ST:
    o=b4.get(alias.get(nm,nm)); a=now[nm]; l=sum(math.hypot(q[0]-e[0],q[1]-e[1]) for e,q in zip(p,p[1:])); tot+=l
    gr=max(abs(q[2]-e[2])/max(.1,math.hypot(q[0]-e[0],q[1]-e[1])) for e,q in zip(p,p[1:]))
    print(f'{nm:19s}  '+(f'{o[0]:3.0f} {o[1]:3.0f} {o[2]:4.1f}' if o else '  -   -   - ')+f'  | {a[0]:3.0f} {a[1]:3.0f} {a[2]:4.1f}   {a[3]:3.0f}    {100*a[4]:3.0f}% {100*a[5]:3.0f}%   {100*gr:3.0f}%  {l:4.0f}')
print('total street length',round(tot))
# sun
tanv=math.tan(math.radians(60)); lit=np.ones((N,N),bool); base=T+.6
for q in range(1,300):
    r=q*1.0; ii=np.clip((X+sx*r+250).astype(int),0,N-1); kk=np.clip((Z+sz*r+250).astype(int),0,N-1); y=base+r*tanv
    lit&=~(T[kk,ii]>y); lit&=~((OL[kk,ii]<y+.9)&(OH[kk,ii]>y-.9))
print('sun: '+', '.join(f'{nm} {100*lit[masks[nm]&(S>0)].mean():.0f}%' for nm,*_ in ST))
st=(S>0)&(SID>=0); hw_=[i for i,q in enumerate(ST) if q[0] in ('Covered Road','Dragon Gate Square','Temple Row','Stair Head','Cloth Way','Gate Hall','West Road')]
print('sun on the start level %.0f%%, on the lower streets %.0f%%'%(100*lit[st&np.isin(SID,hw_)].mean(),100*lit[st&~np.isin(SID,hw_)].mean()))
# drops at street edges, rock, rail, bridge
def shift(A,dk,di): return np.roll(np.roll(A,-dk,0),-di,1)
catch=np.where((OH>-1e8),np.maximum(OH,T),T); bad={}; alln={}
for dk,di in ((0,2),(2,0),(0,-2),(-2,0)):
    Tn=shift(catch,dk,di); m=(S>0)&real&(top_walk-Tn>1.4)
    for i in range(len(ST)):
        q=m&(masks[ST[i][0]] if ST[i][0]=='South Bridge' else (SID==i)); alln[i]=alln.get(i,0)+q.sum(); bad[i]=bad.get(i,0)+(q&(top_walk-Tn>25)).sum()
print('street edges with a drop over 25 m:',{ST[i][0]:f'{bad[i]} of {alln[i]} m' for i in bad if bad[i]})
fr=np.zeros((N,N))
for dk,di in ((0,1),(1,0),(0,-1),(-1,0)): fr=np.maximum(fr,G-shift(T,dk,di))
ww=np.argwhere((fr>25)&real); print('  rock at',[(int(xs[i]),int(xs[k]),int(fr[k,i])) for k,i in ww[::max(1,len(ww)//6)]]); print('bare rock faces over 25 m: real city %d m of edge (worst %.0f), whole cube %d m (worst %.0f)'%((fr[real]>25).sum(),fr[real].max(),(fr[2:-2,2:-2]>25).sum(),fr[2:-2,2:-2].max()))
b,yy=dist(RAIL); m=b<3; gap=(yy-1.8-T)[m]; print('railway over what is below: median %.0f, max %.0f, over 25 m on %.1f%%'%(np.median(gap),gap.max(),100*(gap>25).mean()))
b,yy=dist(sb[1]); m=b<4.5; gap=np.where(OL<249,250-OH,250-T)[m]; print('South Bridge deck over what holds it: max %.0f; it crosses open lanes on %.0f%% of its length'%(gap.max(),100*arch[m].mean()))
pr_=[(ST[i][0],int(xs[c_]),int(xs[r_])) for i in bad if bad[i] for r_,c_ in np.argwhere((S>0)&real&(masks['South Bridge'] if ST[i][0]=='South Bridge' else SID==i)&(top_walk-np.minimum(np.minimum(shift(catch,0,2),shift(catch,0,-2)),np.minimum(shift(catch,2,0),shift(catch,-2,0)))>25))[::6]]; print('  at',pr_[:14])
# can the player reach the backdrop? hook 14.7 m out and 10.4 m up, or a running fall of 21 m
stand=np.where(real|strip,T,-1e9); m=dist(RAIL)[0]<3; stand=np.where(m,261,stand); back=np.where(real|strip,1e9,T); n1=n2=0; w1=np.zeros((N,N),bool)
for dk in range(-21,22,2):
    for di in range(-21,22,2):
        q=math.hypot(dk,di)
        if q>21: continue
        o=shift(back,dk,di); ok=(stand>0)&(o<1e8)
        if q<=14.7: w1|=ok&(o-stand<=10.4)
        w1|=ok&(o<stand-2)
kk,ii=np.nonzero(w1)
for a,b in list(zip(kk,ii))[::max(1,len(kk)//6)]:
    y0,y1,x0,x1=max(0,a-21),a+22,max(0,b-21),b+22; bb_=back[y0:y1,x0:x1]; q=np.argwhere(bb_<stand[a,b]+10.4); print('  reach from',int(xs[b]),int(xs[a]),stand[a,b],'to',[(int(xs[x0+v_]),int(xs[y0+u_]),bb_[u_,v_]) for u_,v_ in q[:2]])
print('real or strip cells from which the backdrop can be reached:',int(w1.sum()),[(int(xs[i]),int(xs[k])) for k,i in np.argwhere(w1)[::max(1,int(w1.sum())//8)]])
# could it read as a hole? the widest circle that fits in ground lying more than 25 m under Halfway Street and open to the sky
def widest(top,R,m0):
    m=(top<225)&m0; r=0
    while m.any():
        e=m.copy()
        for dk,di in ((0,1),(1,0),(0,-1),(-1,0)): e&=np.roll(np.roll(m,dk,0),di,1)
        last=m; m=e; r+=1
    k,i=np.argwhere(last)[0]; return 2*r*R,(i*R-250,k*R-250)
t0=np.where(H0.kind==0,H0.B,H0.G); m0=(H0.X>RX0)&(H0.X<RX1)&(H0.Z>RZ0)&(H0.Z<RZ1)
print('widest opening deeper than 25 m: before',widest(t0,2,m0),'after',widest(T,1,real)); print('share of the real city lying deeper than 25 m: before %.0f%%, after %.0f%%'%(100*(t0<225)[m0].mean(),100*(T<225)[real].mean()))
# mass
print('buildings in the real city: %d; built-on share %.0f%%; street share %.0f%%'%(len(np.unique(lot[(S==0)&real])),100*(S==0)[real].mean(),100*(S>0)[real].mean()))
bh=(T-G)[(S==0)&real]; lowm=(S==0)&real&(G<240); print('building height in the real city: median %.0f m; on the slope below 250: median %.0f m; before %.0f m'%(np.median(bh),np.median((T-G)[lowm]),np.median((H0.B-H0.G)[(H0.kind==0)&m0&(H0.G<240)])))
v=np.clip(T-np.maximum(G,250),0,None)[S==0].sum()/1e6; w_=np.clip(np.minimum(T,250)-G,0,None)[S==0].sum()/1e6; print('built volume above 250 %.1f, below %.1f Mm3'%(v,w_))
# walkable stacking
cnt=(((S>0)&(SID>=0))|sh274).astype(int); cnt+=arch
def add(m): 
    global cnt; cnt=cnt+m.astype(int)
for nm,p,w,lo,hi,col,mat in BR: b,_=dist(p); add(b<=w/2)
for nm,y,m,doors in ROOMS: add(m&~((S>0)&(np.abs(T-y)<3.6)))
print('public floor plan %d m2, of which two or more levels %d m2 = %.1f%%; every level added up %d m2; streets %d, ledge %d'%((cnt>0).sum(),(cnt>1).sum(),100*(cnt>1).sum()/(cnt>0).sum(),cnt.sum(),(SID>=0).sum(),sh274.sum()))
np.save('cnt3.npy',cnt)
# undercity chambers sit in rock or fill, with cover above
for nm,x0,x1,z0,z1,y0,y1 in [('Ghost Station',-70,50,-90,-10,60,108),('Furnace Ward',-190,-90,-20,50,45,108),('Pump Cathedral',130,230,-30,60,50,112),("Throat's Foot",-150,-54,120,200,0,45),('Pile Forest',-22,83,60,155,0,45),('Fort Ward',125,245,105,200,0,45)]:
    print(f'{nm}: least cover above its roof {(G[rect(x0,x1,z0,z1)].min()-y1):.0f} m')
# views: structural scene only, no people
A=np.array(PR,np.float32)
with open('struct3.bin','wb') as f: f.write(T.astype(np.float32).tobytes()); f.write(G.astype(np.float32).tobytes()); f.write(S.tobytes()); f.write(((lot*2654435761>>8)&255).astype(np.uint8).tobytes()); f.write(struct.pack('i',len(A))); f.write(A.tobytes())
def survey(E,w,h):
    with open('eyes3.bin','wb') as f: f.write(struct.pack('i',len(E))); f.write(np.array(E,np.float32).tobytes())
    subprocess.run(['./look3','struct3.bin','sv3.bin','survey','eyes3.bin',str(w),str(h)],check=True); return np.fromfile('sv3.bin',np.float32).reshape(len(E),h*w,4)
realf=real.ravel(); Sf=S.ravel(); Sidf=SID.ravel(); lotf=lot.ravel(); Tf=T.ravel()
def frame(o,ey,need=.0015):
    cell=o[:,0].astype(int); prev=o[:,1].astype(int); kd=o[:,2].astype(int); t=o[:,3]; n_=len(o); c=cell>=0
    s=np.full(n_,-1); a=c&(kd==2); s[a]=np.where(Sf[cell[a]]>0,Sidf[cell[a]],-1); a=c&(kd==1); s[a]=np.where(Sf[prev[a]]>0,Sidf[prev[a]],-1)
    ids,ct=np.unique(s[s>=0],return_counts=True); streets=[ST[i][0] for i,q in zip(ids,ct) if q>=need*n_]
    cc=cell[c]; tt=t[c]; bl=Sf[cc]==0; rb=len(np.unique(lotf[cc[bl&realf[cc]]])); bb=len(np.unique(lotf[cc[bl&~realf[cc]]]))
    far=tt[realf[cc]]>60; return streets,rb,bb,100*(cell==-1).mean(),100*(far.sum()/n_),100*((~realf[cc]).sum()/n_)
sb=[q for q in ST if q[0]=='South Bridge'][0]
VV={'whole city from the train':((-14,263.9,218.1),(-52,276.5,60),52),'arrival':((79.2,251.7,-31.0),(38,254.6,-34.4),52),'Square rail':((42.6,251.7,-23.0),(46.6,246.6,12),52),'Foot':((-34.6,211.7,172.5),(-41.5,221,130),52),'Gate Hall':((-103,248.9,-14.4),(-150,252.5,-17),52),'Noodle Court':((60.5,215.7,89.5),(43,218.2,76),52),'Gauge Yard':((-38,191.7,196.5),(-60,196,182),52)}
O=survey([(*e,*l,f) for e,l,f in VV.values()],480,300)
for q,o in zip(VV,O):
    s_,rb,bb,sk,far,bd_=frame(o,0); print(f'view {q}: {len(s_)} streets ({", ".join(s_)}); {rb} real buildings, {bb} backdrop; sky {sk:.0f}%, real city past 60 m {far:.0f}%, backdrop {bd_:.0f}% of the frame')
E=[];tag=[]
for i,(nm,p,w,kd,on) in enumerate(ST):
    for a,b in zip(p,p[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1])
        for u in np.arange(min(3,l/2),l,8):
            x=a[0]+(b[0]-a[0])*u/l; z=a[1]+(b[1]-a[1])*u/l; y=a[2]+(b[2]-a[2])*u/l+2.4
            for yaw in range(12): E.append((x,y,z,x+math.cos(yaw*math.pi/6),y+.05,z+math.sin(yaw*math.pi/6),52)); tag.append((nm,round(x),round(z),yaw*30))
O=survey(E,160,100); res=[]
for tg,o in zip(tag,O):
    s_,rb,bb,sk,far,bd_=frame(o,0,.003); res.append((rb,len(s_),far,bd_,sk,tg))
ns=np.array([q[1] for q in res]); nb=np.array([q[0] for q in res]); print('all frames %d: streets in view median %d, p95 %d, max %d; real buildings median %d, p95 %d, max %d'%(len(res),np.median(ns),np.percentile(ns,95),ns.max(),np.median(nb),np.percentile(nb,95),nb.max()))
best={}
for q in sorted(res,key=lambda q:-(q[0]+q[2])): best.setdefault(q[5][0],q)
for q in list(best.values())[:8]: print('  widest from %-20s %d real buildings, %d streets, %.0f%% of the frame is real city past 60 m, backdrop %.0f%%, sky %.0f%%, at %s facing %d'%(q[5][0],q[0],q[1],q[2],q[3],q[4],q[5][1:3],q[5][3]))
rr=np.random.default_rng(3); kk,ii=np.nonzero((S==0)&real); pk=rr.choice(len(kk),260,replace=False)
for nm_,x,z in (('noodle house roof',50,-50),('Kite Ledge',50,-61),('Market roof',-130,10),('top of the Steps, roof',-30,40),('tower roof',20,-90)):
    y=T[int(z+250),int(x+250)]+2.4; o_=survey([(x,y,z,x+math.cos(q*math.pi/6),y-.1,z+math.sin(q*math.pi/6),52) for q in range(12)],160,100); print('  from',nm_,'at',y-2.4,':',max(frame(q,0,.003)[1] for q in o_),'real buildings,',max(len(frame(q,0,.003)[0]) for q in o_),'streets')
E=[];tag=[]
for q in pk:
    for yaw in range(8): x,z,y=xs[ii[q]],xs[kk[q]],T[kk[q],ii[q]]+2.4; E.append((x,y,z,x+math.cos(yaw*math.pi/4),y-.1,z+math.sin(yaw*math.pi/4),52)); tag.append((round(x),round(z),round(y-2.4),yaw*45))
for i in range(len(RAIL)-1):
    a,b=RAIL[i],RAIL[i+1]
    for f in (.25,.75):
        for yaw in range(8): x,z=a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f; E.append((x,264,z,x+math.cos(yaw*math.pi/4),263.9,z+math.sin(yaw*math.pi/4),52)); tag.append((round(x),round(z),'train',yaw*45))
O=survey(E,160,100); rs=sorted([(frame(o,0,.003)[1:3],tg,len(frame(o,0,.003)[0])) for tg,o in zip(tag,O)],key=lambda q:-q[0][0])
nbt=[q[0][0] for q in rs if q[1][2]=='train']; nbr=[q[0][0] for q in rs if q[1][2]!='train']; hi=[q[0][0] for q in rs if q[1][2]!='train' and q[1][2]>274]; lo=[q[0][0] for q in rs if q[1][2]!='train' and q[1][2]<=274]
print('from roofs: real buildings median %d, max %d; roofs above 274: median %d max %d, below: median %d max %d; from the train median %d, max %d; worst:'%(np.median(nbr),max(nbr),np.median(hi),max(hi),np.median(lo),max(lo),np.median(nbt),max(nbt)),rs[:5],[q for q in rs if q[1][2]=='train'][:3])
E=[];tag=[]
for i,(nm,p,w,kd,on) in enumerate(ST):
    for a,b in zip(p,p[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1])
        for u in np.arange(min(2,l/2),l,4):
            x=a[0]+(b[0]-a[0])*u/l; z=a[1]+(b[1]-a[1])*u/l; y=a[2]+(b[2]-a[2])*u/l+1.7; g_=(b[2]-a[2])/l
            for yaw in range(72): c,s_=math.cos(yaw*math.pi/36),math.sin(yaw*math.pi/36); E.append((x,y,z,x+c,y+g_*(c*(b[0]-a[0])+s_*(b[1]-a[1]))/l,z+s_,1)); tag.append(i)
O=survey(E,1,1)[:,0,3]; tag=np.array(tag); print('longest view along the street: '+', '.join(f'{ST[i][0]} {O[tag==i].max():.0f}' for i in range(len(ST))))
# the Spire from the start level
E=[];tag=[]
for i in hw_:
    k_,i_=np.nonzero(masks[ST[i][0]])
    for a,b in list(zip(k_,i_))[::7]: E.append((xs[b],T[a,b]+1.8,xs[a],-215,478,-170,.2)); tag.append(i)
O=survey(E,1,1)[:,0]; tag=np.array(tag); hit=O[:,0]<=-2; near_=np.array([math.dist(e[:3],e[3:6]) for e in E]); ok=hit&(np.abs(O[:,3]-near_)<12)
print('Spire mast seen: '+', '.join(f'{ST[i][0]} {100*ok[tag==i].mean():.0f}%' for i in hw_))
np.save('lit3.npy',lit)

print('air under each bridge, deck underside to what is below:')
for nm,p,w,lo,hi,col,mat in BR:
    b,yy=dist(p); m=(b<=w/2)&(T<yy-1); print('  %-20s %4.1f m most, %4.1f m typical'%(nm,(yy+lo-T)[m].max(),np.median((yy+lo-T)[m])) if m.any() else nm+' none')
# film: is any camera inside a wall or a solid piece, or closer than half a metre to one?
from film3 import frames
A=np.fromfile('film.bin',np.uint8); o=N*N*4; o2=2*o+2*N*N; n=struct.unpack('i',A[o2:o2+4].tobytes())[0]; Q=np.frombuffer(A[o2+4:o2+4+n*64].tobytes(),np.float32).reshape(n,16); F=np.array([f[1:4] for f in frames()]); bx=Q[Q[:,0]==0]; cy=Q[Q[:,0]==1]; worst=9; inside=0; low=9
for q,(x,y,z) in enumerate(F):
    c_,s_=np.cos(bx[:,7]),np.sin(bx[:,7]); ox,oy,oz=x-bx[:,1],y-bx[:,2],z-bx[:,3]; lx_=np.abs(ox*c_+oz*s_)-bx[:,4]; ly_=np.abs(oy)-bx[:,5]; lz_=np.abs(-ox*s_+oz*c_)-bx[:,6]; dd=np.sqrt(np.maximum(lx_,0)**2+np.maximum(ly_,0)**2+np.maximum(lz_,0)**2); a_=cy[:,1:4]; ba=cy[:,4:7]-a_; pa=np.array([x,y,z])-a_; h_=np.clip((pa*ba).sum(1)/np.maximum((ba*ba).sum(1),1e-9),0,1); dc=np.linalg.norm(pa-ba*h_[:,None],axis=1)-cy[:,7]; v=min(dd.min(),dc.min())
    k0,i0=int(z+250),int(x+250); near=min([math.hypot(max(0,abs(x-xs[i])-.5),max(0,abs(z-xs[k])-.5)) for k in range(k0-3,k0+4) for i in range(i0-3,i0+4) if T[k,i]>y]+[9]); inside+=int(v<=0 or near<=0); 
    if min(v,near)<worst: worst=min(v,near); wq=q
    low=min(low,y-T[k0,i0])
print('film: %d frames, cameras inside something: %d; closest any solid comes: %.2f m at frame %d; lowest eye over the floor %.2f m'%(len(F),inside,worst,wq,low))

# can a walker get everywhere from the Square on foot? steps of up to 0.9 m between neighbouring cells
W_=(S>0)&((SID>=0)|sh274); seen=np.zeros((N,N),bool); st_=[(int(-32+250),int(44+250))]; seen[st_[0]]=True
while st_:
    a,b=st_.pop()
    for dk,di in ((0,1),(1,0),(0,-1),(-1,0)):
        u_,v_=a+dk,b+di
        if W_[u_,v_] and not seen[u_,v_] and abs(T[u_,v_]-T[a,b])<=.95: seen[u_,v_]=True; st_.append((u_,v_))
print('reached on foot from the Square:'); print('  not fully:',{ST[i][0]:'%d%%'%(100*seen[SID==i].mean()) for i in range(len(ST)) if (SID==i).any() and seen[SID==i].mean()<.97},'ledge %d%%'%(100*seen[sh274].mean()))

br=masks['South Bridge']; W2=(W_|br); H2=np.where(br,250,T); seen=np.zeros((N,N),bool); st_=[(218,294)]; seen[218,294]=True
while st_:
    a,b=st_.pop()
    for dk,di in ((0,1),(1,0),(0,-1),(-1,0)):
        u_,v_=a+dk,b+di
        if W2[u_,v_] and not seen[u_,v_] and abs(H2[u_,v_]-H2[a,b])<=.95: seen[u_,v_]=True; st_.append((u_,v_))
print('  with South Bridge as a deck:',{ST[i][0]:'%d%%'%(100*seen[SID==i].mean()) for i in range(len(ST)) if (SID==i).any() and seen[SID==i].mean()<.97},'bridge %d%%'%(100*seen[br].mean()))
lose=sh274&~seen; cnt2=cnt-lose.astype(int); print('PUBLIC FLOOR without the part of the ledge no street reaches: plan %d m2, stacked %d m2 = %.1f%%, all levels %d; ledge kept %d'%((cnt2>0).sum(),(cnt2>1).sum(),100*(cnt2>1).sum()/(cnt2>0).sum(),cnt2.sum(),(sh274&seen).sum()))
print('street area by kind: streets and courts on the ground %d, stairs %d, alleys %d, roof streets and courts %d'%(sum((SID==i).sum() for i,q in enumerate(ST) if i>=8 and q[3]!=2 and q[4]=='fill'),sum((SID==i).sum() for i,q in enumerate(ST) if i>=8 and q[3]==2),sum((SID==i).sum() for i in range(8)),sum((SID==i).sum() for i,q in enumerate(ST) if i>=8 and q[4]=='roof')))
