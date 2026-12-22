"""The band round 0 m: the start square and its night market, the south ridge, the two 0 m streets, the station, the dam's crest and the Lantern's rim."""
from kit import *
import skeleton as K, missionrooms
begin('band'); rq=random.Random(77); top=lambda i,k:f'prow.9.floor{i}.{k}'
def temple(x,y,z,w,d,yw=0,k=2,on='rock',dist=None,name='temple',posts=()):
    """tiled roofs on a timber house. posts: what the six round posts stand on that carry the lowest eaves"""
    o=on
    if posts:
        for u in (-1,0,1):
            for v in (-1,1): add('column',f'{name}.post{u}.{v}',(x+u*(w/2+1.2),y+2.6,z+v*(d/2+1.2)),(.6,5.2,.6),yw,on=list(posts),mat=11,col=RED,g=name,dist=dist,strong='timber',frame=True)
    for q in range(k): f=1-.24*q; h=5.2; o=add('shell',f'{name}.{q}',(x,y+h/2+q*(h+1.2),z),(w*f,h,d*f),yw,on=[o],mat=11,col=RED,g=name,dist=dist,strong='timber'); add('slab',f'{name}.{q}.eave',(x,y+h+.6+q*(h+1.2),z),(w*f+4,1.2,d*f+4),yw,on=[o]+([f'{name}.post{u}.{v}' for u in (-1,0,1) for v in (-1,1)] if posts and not q else []),mat=11,col=(.12,.17,.14),g=name,dist=dist,strong='timber',frame=True); o=f'{name}.{q}.eave'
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
for q,(x,nf) in enumerate(((-14.2,3),(16.4,4))): house(f'square.n{q}',x,98.4 if q else 94.4,7.4,6.6,nf,90 if q else -90,[top(1 if q==0 else 4,1)])
for q,(x,z,yw) in enumerate(((-15,106.5,-90),(-15,113,-90),(-15,120,-90),(17,106,90),(17,113.4,90),(17,121,90),(-6,101.6,180),(1.4,101.4,180),(9,101.8,180),(-20,88.6,20),(6.4,88.6,-14))): stall(x,z,yw,q)
temple(1,0,137,15,8,on=top(3,5),dist=1,name='fooktak',posts=[top(i_,j_) for i_ in (2,3) for j_ in (4,5)])
for z in (88.5,93,99,126.5):
    n=11
    for q in range(n): u=(q-(n-1)/2)/((n-1)/2); w_=12 if z<96 else 18; y=7.6-1.9*(1-u*u); DR.append((4,(1+u*w_,y,z),(.24,.30,.24),0,13,(1.,.25,.08),1.5,(),1,None)); lamp(1+u*w_,y-.8,z,(1.,.35,.12),2.6,1) if q%2 else None
for i in range(74):
    x,z=rq.uniform(-10,14),rq.uniform(85.5,102)
    if i>44: x,z=rq.choice((-12,14))+rq.uniform(-2.4,2.4),rq.uniform(102,133)
    person(x-6*(10.6<x and z<94.6),0,z,rq)      # not in the stairwell
tree(-10,0,100); tree(13.2,0,103.6)
for x0_,x1_ in ((-30.2,-11.7),(-6.2,32.2)): dress(((x0_+x1_)/2,.24,82.95),(x1_-x0_,.48,.42),0,0,(.19,.175,.155),dist=1)        # a low stone wall that people sit on
# ---- the south ridge
for i,z in enumerate(np.arange(151,247,9.6)):
    for q in (-1,1):
        x=1+q*11.6
        if free(x,z+4.8,4.5,0,8,0): house(f'ridge.{i}.{q}',x,z+4.8,9.2,9.,rq.choice((3,4,5,6,8,11)),-q*-90 if q>0 else -90,['rock'])
        x=1+q*30
        if free(x,z+4.8,5,0,8,0) and rq.random()<.8: house(f'ridgeback.{i}.{q}',x,z+4.8,9.,9.,rq.choice((2,3,4,5,6)),90 if q<0 else -90,['rock'])
# ---- the two 0 m streets: a row of shops behind each. None in the ends of the dam
for q in (-1,1): keep(f'end of the dam {q}',*sorted((q*82,q*97.4)),-31,20,-217,-200)
for k,a,c in (('W',K.sw0,K.sw1),('E',K.se0,K.se1)): 
    ledge_houses(f'zero.{k}row','W' if k=='W' else 'E',2,a,c,w=(8,13),d=(7,10),h=lambda r:r.choice((7,7,10,10,13,16,22)),rows=3,street=11. if 0 else 9.5)
# ---- the station on the east side, and the block on the west side that the train runs straight through
# one red gatehouse on the rock behind the street, right in front of the cliff: a hall in the south, a pier in the north, a bridge room across, and the train runs through between them
SX0,SX1=190.3,196.8; SXM,SXL=(SX0+SX1)/2,SX1-SX0; TILE=(.07,.20,.15); LACQ=(.50,.035,.03); GOLD=(.95,.62,.18)
for id_,z0,z1 in ((-1,-10.2,-6.4),(1,5.0,18.8)):
    zm,w=(z0+z1)/2,z1-z0; add('foundation',f'station.base{id_}',(SXM,-.6,zm),(SXL+.8,4.,w+.8),0,on='rock',col=(.42,.40,.36),g='station',dist=3); 
    if id_<0: add('shell',f'station.house{id_}',(SXM,18.4,zm),(SXL,34,w),0,on=[f'station.base{id_}'],mat=0,col=LACQ,g='station',dist=3)
    else: P[-1]['walk']=True; WALK.append((SXM,1.4,zm,SXL/2+.4,w/2+.4,0.,3,f'station.base{id_}')); missionrooms.station(SX0,SX1,z0,z1,K.RAIL)      # the hall at the street and the platform at the track
add('shell','station.lintel',(SXM,38.4,4.3),(SXL,6,29),0,on=['station.house-1','station.upper'],mat=0,col=LACQ,g='station',dist=3)          # the room over the track
add('slab','station.roof',(SXM,41.8,4.3),(SXL+5.,.8,34.4),0,on=['station.lintel'],mat=3,col=TILE,g='station',dist=3)
add('shell','station.tower',(SXM,45.2,11.9),(SXL-1.,6,9.),0,on=['station.roof'],mat=0,col=LACQ,g='station',dist=3); add('slab','station.tower roof',(SXM,48.6,11.9),(SXL+3.,.8,13.4),0,on=['station.tower'],mat=3,col=TILE,g='station',dist=3)
for y,z0,z1,o in ((9.4,5.,18.8,3.4),(18.6,5.,18.8,2.4),(27.2,5.,18.8,2.4),(35.3,-10.2,18.8,2.0)):          # tiled eaves along the front, their outer edge turned up
    dress((SX0-o/2,y,(z0+z1)/2),(o,.35,z1-z0+1.2),0,3,TILE,dist=3); dress((SX0-o,y+.28,(z0+z1)/2),(.35,.55,z1-z0+1.6),0,3,TILE,dist=3); dress((SX0-o+.3,y-.35,(z0+z1)/2),(.2,.18,z1-z0+1.),0,13,GOLD,em=1.6,dist=3)
    for z in (z0+.2,z1-.2): dress((SX0-o-.2,y+.75,z),(.8,.5,.6),0,3,TILE,dist=3)
for y0,h in ((10.6,6.6),(19.8,6.2)):                                                      # rows of tall lit windows between red posts
    for z in (6.7,9.4,12.1,14.8,17.4): dress((SX0-.12,y0+h/2,z),(.3,h,1.7),0,1,(.55,.40,.20),em=1.1,dist=3,p=(.85,))
for z in (5.4,8.,10.7,13.4,16.1,18.4): dress((SX0-.3,18.2,z),(.7,33.6,.55),0,0,(.36,.02,.02),dist=3)
for z in (7.8,16.2): dress((SX0-.15,3.4,z),(.34,4.4,2.6),0,8,WOOD,dist=3,p=(1.3,)); lamp(SX0-2.4,6.6,z,(1.,.5,.2),7,3); DR.append((4,(SX0-2.9,7.4,z+1.6),(.55,.7,.55),0,13,(1.,.22,.06),2.2,(),3,None))
for z in (-9.6,-7.,18.2,5.6): dress((SX0-.25,(37.8 if z>5 or z<-6 else 38),z),(.6,5.4,.6),0,0,(.36,.02,.02),dist=3)
dress((SX0-.45,38.5,6.),(.5,3.6,9.),0,4,(1.,.55,.16),em=2.2,dist=3,seed=1000); dress((SX0+.4,46.,11.9),(.4,3.,6.),0,1,(.55,.40,.20),em=1.4,dist=3,p=(1.,))
missionrooms.terminus(); missionrooms.stormdoors(); missionrooms.supper(); missionrooms.gallery(); missionrooms.tunnel('W',-1,178.8,243.,227.4); missionrooms.tunnel('E',1,130.,231.,220.5)
[lamp(SX0-3.4,y,z,(1.,.45,.2),11,3,30.) for y,z in ((33.,-8.),(33.,12.),(16.,12.),(24.,-8.4),(24.,8.),(44.,4.))]
keep('the station and its forecourt',182.,197.2,0,50,-10.6,19.2)
# ---- the dam's crest: the ferry house, the way out to the north
temple(-1.4,0,-239.9,13,6.5,k=2,on='dam.12.5',dist=7,name='ferry house')      # on the lake side of the crest, which is 11 m wide here: 4 m stay free for the road on the valley side
for q in range(-7,8): lamp(q*11.,4,-206-18*(1-(q/8.)**2)-2,i=3.5,d=7)
import top      # the village over the main tower's mouth. Last, because it seeds the dice anew
