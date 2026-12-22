"""The band round 0 m: the start square and its night market, the south ridge, the two 0 m streets, the station, the dam's crest and the Lantern's rim."""
from kit import *
import skeleton as K
begin('band'); rq=random.Random(77); top=lambda i,k:f'prow.9.floor{i}.{k}'
def temple(x,y,z,w,d,yw=0,k=2,on='rock',dist=None,name='temple'):
    o=on
    for q in range(k): f=1-.24*q; h=5.2; o=add('shell',f'{name}.{q}',(x,y+h/2+q*(h+1.2),z),(w*f,h,d*f),yw,on=[o],mat=11,col=RED,g=name,dist=dist,strong='timber'); add('slab',f'{name}.{q}.eave',(x,y+h+.6+q*(h+1.2),z),(w*f+4,1.2,d*f+4),yw,on=[o],mat=3,col=(.12,.17,.14),g=name,dist=dist); o=f'{name}.{q}.eave'
    lamp(x,y+3,z-d/2-2,i=6,d=dist); lamp(x-w/2-1,y+3,z,i=5,d=dist)
def house(name,x,z,w,d,nf,yw,on,front_=True,dist=1,y=0.):
    """a small house; its shop front faces -d at yaw 0 (north)"""
    h=nf*3.+.6; c,s=math.cos(math.radians(yw)),math.sin(math.radians(yw)); at=lambda u,q:(x+u*c+(q-d/2)*s,z-u*s+(q-d/2)*c); add('shell',name,(x,y+h/2,z),(w,h,d),yw,on=on,mat=1,col=rq.choice(HOME),em=.45,g=name,dist=dist,strong='rc' if nf>4 else 'timber'); PLACED.append((x,z,max(w,d)/2,y,y+h))
    a=at(0,-.15); dress((a[0],y+1.8,a[1]),(w-.4,3.6,.3),yw,8,WOOD,p=(max(2.2,(w-.4)/max(1,round(w/4))),),dist=dist,seed=rq.randrange(999)); street_things(at,w,y,0,h+3,yw,dist,rq); street_things(at,w,y,0,h+3,yw,dist,rq)
    if nf>1: grow(at,w,y+3.8,y+h-.4,0,yw,dist,rq,1.3)
    roof(at,w,y+h,0,d,yw,dist,rq,nf)
def stall(x,z,yw,i,dist=1,y=0.):
    dress((x,y+1.3,z),(3.,2.6,2.),yw,8,WOOD,p=(1.5,),dist=dist,seed=i); dress((x,y+2.8,z),(4.2,.12,3.6),yw,14,[(.45,.05,.05),(.1,.22,.27),(.42,.24,.06),(.14,.24,.15)][i%4],dist=dist); lamp(x,y+3.1,z-1.4,i=5,d=dist)
# ---- the start: a small square at the drop, 24 m wide and 17 m deep, houses on three sides, open to the north
for q,(z,nf) in enumerate(((89.2,2),(98.6,4),(109,6),(119,5),(129,7),(138.6,4))):
    house(f'square.w{q}',-23.6,z,9.6 if q else 8.4,9.,nf,-90,[top(0,min(5,int((z-84)//10)))]); house(f'square.e{q}',25.6,z,9.6 if q else 8.4,9.,(3,2,5,7,4,6)[q],90,[top(5,min(5,int((z-84)//10)))])
for q,(x,nf) in enumerate(((-14.2,3),(16.4,4))): house(f'square.n{q}',x,95 if q else 94.4,7.4,6.6,nf,90 if q else -90,[top(1 if q==0 else 4,1)])
for q,(x,z,yw) in enumerate(((-15,106.5,-90),(-15,113,-90),(-15,120,-90),(17,106,90),(17,113.4,90),(17,121,90),(-6,101.6,180),(1.4,101.4,180),(9,101.8,180),(-20,88.6,20),(12.6,88.6,-14))): stall(x,z,yw,q)
temple(1,0,137,15,8,on=top(3,5),dist=1,name='fooktak')
for z in (88.5,93,99,126.5):
    n=11
    for q in range(n): u=(q-(n-1)/2)/((n-1)/2); w_=12 if z<96 else 18; y=7.6-1.9*(1-u*u); DR.append((4,(1+u*w_,y,z),(.24,.30,.24),0,13,(1.,.25,.08),1.5,(),1,None)); lamp(1+u*w_,y-.8,z,(1.,.35,.12),2.6,1) if q%2 else None
for i in range(74):
    x,z=rq.uniform(-10,14),rq.uniform(85.5,102)
    if i>44: x,z=rq.choice((-12,14))+rq.uniform(-2.4,2.4),rq.uniform(102,133)
    person(x,0,z,rq)
tree(-10,0,100); tree(16.4,0,101.5)
for x0_,x1_ in ((-30.2,-11.7),(-6.2,32.2)): dress(((x0_+x1_)/2,.24,82.95),(x1_-x0_,.48,.42),0,0,(.19,.175,.155),dist=1)        # a low stone wall that people sit on
# ---- the south ridge
for i,z in enumerate(np.arange(151,247,9.6)):
    for q in (-1,1):
        x=1+q*11.6
        if free(x,z+4.8,4.5,0,8,0): house(f'ridge.{i}.{q}',x,z+4.8,9.2,9.,rq.choice((3,4,5,6,8,11)),-q*-90 if q>0 else -90,['rock'])
        x=1+q*30
        if free(x,z+4.8,5,0,8,0) and rq.random()<.8: house(f'ridgeback.{i}.{q}',x,z+4.8,9.,9.,rq.choice((2,3,4,5,6)),90 if q<0 else -90,['rock'])
# ---- the two 0 m streets: a row of shops behind each
for k,a,c in (('W',K.sw0,K.sw1),('E',K.se0,K.se1)): 
    ledge_houses(f'zero.{k}row','W' if k=='W' else 'E',2,a,c,w=(8,13),d=(7,10),h=lambda r:r.choice((7,7,10,10,13,16,22)),rows=3,street=11. if 0 else 9.5)
# ---- the station on the east side, and the block on the west side that the train runs straight through
# both halls stand on the rock behind the street, clear of it: the cliff's edge is at the street's other side. North, between the street and the stair; south, behind the railway's leg
for q,x0,x1 in ((-1,173.4,179.6),(1,186.,200.)):
    xm,L=(x0+x1)/2,x1-x0; zm=K.LZ+q*(13 if q<0 else 15.2)
    add('foundation',f'station.base{q}',(xm,-.6,zm),(L+.6,4.,8.6),0,on='rock',col=CONC,g=f'station{q}',dist=3)
    add('shell',f'station.house{q}',(xm,17.9,zm),(L,33,8),0,on=[f'station.base{q}'],mat=11,col=RED,em=.6,g=f'station{q}',dist=3); dress((xm,34.9,zm),(L+2,.8,10.4),0,3,(.12,.17,.14),dist=3)
    for u in (-.35,0,.35): lamp(xm+u*L,32,zm-q*5.6,i=5,d=3)
# ---- the dam's crest: the ferry house, the way out to the north
temple(-1.4,0,-239.9,13,6.5,k=2,on='dam.12.5',dist=7,name='ferry house')      # on the lake side of the crest, which is 11 m wide here: 4 m stay free for the road on the valley side
for q in range(-7,8): lamp(q*11.,4,-206-18*(1-(q/8.)**2)-2,i=3.5,d=7)
