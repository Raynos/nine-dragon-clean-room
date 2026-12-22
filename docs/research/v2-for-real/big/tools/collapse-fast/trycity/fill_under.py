"""STAND-IN for the under city, only here so that early pictures read as a city. It is used while there is no under.py."""
from kit import *
begin('under'); from fill_mix import mix
def _mix(seed,w=(.50,.24,.16,.10)):
    def f(i,j): r=random.Random(f'{seed}.{i//3}.{j}').random(); return 'L' if r<w[0] else 'F' if r<w[0]+w[1] else 'H' if r<w[0]+w[1]+w[2] else 'B'
    return f
rn=random.Random(5)
def wall(k,s0,s1,cl=(0,1,2)):
    s=s0; q=0
    while s<s1-14:
        L=min(rn.uniform(38,64),s1-s)
        for j in cl: T=TOPS[k]; lo=T[j-1] if j else FLOOR; cliff_streets(f'd.{k}{q}.{j}',k,j,s,s+L,step=rn.choice((15.5,18.,20.)),open=rn.random()<.45,style=mix(f'{k}{q}{j}'))
        s+=L+rn.uniform(3,7); q+=1
reserve('S',(at_z('S',150,-50)+at_z('S',150,50))/2,(at_z('S',150,50)-at_z('S',150,-50))/2,-250,-1)
wall('W',at_z('W',-196),at_z('W',250)); wall('E',at_z('E',250),at_z('E',-196)); wall('S',at_z('S',250,-59),at_z('S',250,59))
import skeleton as K
stack('d.damE',K.DB,K.DB.len*.20,K.DB.len*.44,[-186,-166,-146,-126,-106,-86,-66],-11,K.dface,bay=7.,style=mix('de'),dist=7,grp='dam'); stack('d.damW',K.DB,K.DB.len*.56,K.DB.len*.80,[-186,-165,-144,-123,-102],-11,K.dface,bay=7.,style=mix('dw'),dist=7,grp='dam')
for k in 'WE':
    for j in (0,1): ledge_houses(f'd.{k}ledge{j}',k,j,at_z(k,-60 if k=='W' else 80),at_z(k,80 if k=='W' else -60),h=lambda r:r.choice((8,11,14,17,20)),rows=2,street=5.)
for q,(x,b0,h1) in enumerate(((-157.,-70.,44.),(-168.4,0.,58.),(-191.,0.,50.))):      # the Kitchen Line: blocks end-on, the train through the middle of each
    ids=[]
    for e in (-1,1): f=add('foundation',f'd.line{q}.{e}.raft',(x,b0+.3,K.LZ+e*12.4),(9.6,2.,13),0,on='rock',col=CONC,g=f'd.line{q}',dist=7); ids.append(add('shell',f'd.line{q}.{e}',(x,(b0+1.3+h1)/2,K.LZ+e*12.4),(9,h1-b0-1.3,12.4),0,on=[f],mat=1,col=(.36,.30,.26),em=.55,g=f'd.line{q}',dist=7,strong='mega')); at=lambda u,d,x=x,e=e:(x+4.5-d,K.LZ+e*12.4+u); grow(at,12,max(b0,2),h1,0,90,7,rn,1.2)
    add('shell',f'd.line{q}.over',(x,(37+h1)/2,K.LZ),(9,h1-37,12.4),0,on=ids,mat=1,col=(.36,.30,.26),em=.55,g=f'd.line{q}',dist=7,strong='mega'); roof(lambda u,d,x=x:(x+u,K.LZ-18+d),9,h1,0,36,0,7,rn,8); PLACED.append((x,K.LZ-12,7,b0,h1)); PLACED.append((x,K.LZ+12,7,b0,h1))
for i in range(900):                                     # the valley floor
    x,z=rn.uniform(-205,205),rn.uniform(-190,248); w,d=rn.uniform(8,15),rn.uniform(8,13); r=max(w,d)/2; g=[float(ground(x+a,z+b)) for a in (-r,0,r) for b in (-r,0,r)]
    if max(g)>-185.5 or min(g)<-186.5: continue
    near=min(float(np.min(np.hypot(B[k].P[:,0]-x,B[k].P[:,1]-z))) for k in 'WSE')
    if near<13+r+3 or not free(x,z,r,-186,-160,3.5): continue
    h=rn.choice((6,9,9,12,12,15,18,24)); PLACED.append((x,z,r,-186,-186+h)); tower(f'd.floor{i}',x,z,w,d,-186+h,rn.uniform(-12,12),podium=False,lit=.45); lamp(x+r+1.5,-181.5,z,rn.choice(NEON+[(1.,.55,.22)]*4),9,None,22.)
# the street roofed over the buried river (the arches are the under city's to build)
pts=[p for p in GORGE]; P_=np.array(pts,float); u=np.r_[0,np.cumsum(np.hypot(*np.diff(P_,axis=0).T))]
for q in np.arange(MOUTH-8,u[-1],6.):
    x,z=np.interp(q+3,u,P_[:,0]),np.interp(q+3,u,P_[:,1])
    if z<MOUTH or z>249: continue
    a=np.array([np.interp(q+6,u,P_[:,i])-np.interp(q,u,P_[:,i]) for i in (0,1)]); yw=math.degrees(math.atan2(-a[1],a[0])); add('slab',f'd.deck{int(q)}',(x-1.5,-186.6,z),(6.6,1.2,2*GW+9),yw,on='rock',mat=2,col=PAVE,g='d.deck',walk=True)
    if rn.random()<.8:
        for e in (-1,1): c,s=math.cos(math.radians(yw)),math.sin(math.radians(yw)); xx,zz=x+e*9*s,z+e*9*c; h=rn.choice((3,3,6)); dress((xx,-186+h/2,zz),(5.4,h,6),yw,1,rn.choice(SHED),em=.6); lamp(xx-e*4*s,-182,zz-e*4*c,rn.choice(NEON+[(1.,.55,.22)]*3),7,None,20.)
