"""The under city's own views."""
import math
from cams import *
import cams
from ground import B,TOPS,FLOOR,LEAN
def front(k,s,y,dep=12.5): T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); lo=T[j-1] if j else FLOOR; return B[k].p(s,j)-(T[j]-lo)*LEAN-dep
def on(k,s,y,d,h=1.7): x,z=B[k].at(s,front(k,s,y+.6)+d); return (float(x),y+h,float(z))
RA=math.radians(132.8); rd=lambda u,v,y:(172.7+u*math.cos(RA)+v*math.sin(RA),y,38.9-u*math.sin(RA)+v*math.cos(RA))
W,E=16,9
J.update(coffin=((-44,-136,-172),(-84,-122,-112),78,'dusk',{},W,E), coffinup=((-60,-183.5,-150),(-80,-90,-96),84,'dusk',{},W,E),
 door=(rd(26,-11.5,-56.),rd(-8,-6,-50),80,'dusk',{},W,E), reddoor=(rd(4,-62,-44),rd(0,0,-40),66,'dusk',{},W,E),
 court=(on('W',1249,-139.4,-4.),on('W',1290,-139.4,1.,6),80,'dusk',{},W,E), last=(on('W',1188,-160,1.8),on('W',1216,-160,3.,3),84,'dusk',{},W,E),
 hearth=((-78,-183.6,-52),(-98,-172,-22),80,'dusk',{},W,E), switch=(on('E',1112,-186,-10),on('E',1084,-186,4.,14),80,'dusk',{},W,E),
 black=((-62,-236.5,128),(-66,-212,78),84,'dusk',{},W,E), quay=((-56.5,-184.2,-20),(-50,-172,-90),84,'dusk',{},W,E),
 sparrow=((101,-184,247),(116,-160,196),78,'dusk',{},W,E), kitchen=((-128,-20,34),(-160,14,-8),78,'dusk',{},W,E),
 market=((-29,-37.3,109),(6,-37.,109),84,'dusk',{},W,E), sump=((104,-183.4,128),(132,-172,150),88,'dusk',{},W,E),
 bowl=((60,-60,60),(170,-80,30),70,'dusk',{},W,E), nave=((900,-205,-60),(-53,-205,-60),30,'flat',dict(ortho=72,cut=-53,axis=0,haze=0),16,9),
 all=((60,-20,215),(-20,-120,-60),76,'dusk',{},W,E))
# street(name,...): stand in a street of the model and look along it. name is a piece one walks on, h the eye height, side -1 by the rail, 1 by the shops, turn 1 or -1 which way
import json as _j, os as _o
_P=_j.load(open('pieces.json')) if _o.path.exists('pieces.json') else []
def street(want,turn=1,side=0.,back=.35,down=2.,far=26.,fov=74,mode='dusk',**kw):
    import fnmatch; q=next((p for p in _P if fnmatch.fnmatch(p['id'],want)),None)
    if q is None: return ((0,0,0),(1,0,0),fov,mode,kw,16,9)
    a=math.radians(q['yaw']); L,H,D=q['size']; t=(math.cos(a)*turn,-math.sin(a)*turn); n=(math.sin(a),math.cos(a)); y=q['c'][1]+H/2+1.7; e=[q['c'][k]-t[i]*L*back+n[i]*side for i,k in ((0,0),(1,2))]; return ((e[0],y,e[1]),(e[0]+t[0]*far,y-down,e[1]+t[1]*far),fov,mode,kw,16,9)
for k_,w_,t_,b_ in (('s_hum','d.humm2.1.3.deck',1,.1),('s_spa','d.spam0.2.3.deck',1,.1),('s_spr','d.sprm0.*.2.deck',1,.1),('s_fos','d.fosm0.3.3.deck',1,.0),('s_fou','d.foum3.2.3.deck',-1,.1),('s_red','d.redu0.1.2.street',1,.02),('s_red2','d.red0.1.3.street',-1,.2),('s_tem','d.temb0.1.1.street',1,.2),('s_kit','d.kit1.1.2.street',1,.2),('s_spa0','d.spa0.1.2.street',1,.2)):
    J[k_]=street(w_,turn=t_,side=-2.2 if w_.endswith('deck') else .1,back=b_)

J['archfar']=((-6,60,150),(-8,20,-61),70,'day',{},16,9)      # the city's own wide view (arch-far)
J['kang']=(rd(-.6,-14.2,-56.25),rd(-7.2,-7,-54.9),76,'dusk',{},16,9); J['fromdoor']=(rd(-6,-8.6,-55.6),(120,60,140),88,'dusk',{},16,9)
# the places the missions ask for
import math as _m
def ck(k,s,y,u,d,h=1.65):
    import places as _p; return None
J.update(gate1=(rd(-2.6,8.4,-164.3),rd(3.4,6.0,-164.2),84,'dusk',{},16,9), darkst=(rd(4.6,6.6,-164.4),rd(60,6.2,-178.),80,'dusk',{},16,9), darkmid=(rd(47,8.2,-172.8),rd(20,6.,-167.),84,'dusk',{},16,9), lobby=(rd(-1.5,5.6,-55.7),rd(-2.6,12.5,-58.),88,'dusk',{},16,9), stairin=(rd(-4.6,-2.,-52.),rd(1.5,0.8,-54.),88,'dusk',{},16,9), backdoor=(rd(-1.2,3.6,-55.7),rd(-1.4,9.,-57.),84,'dusk',{},16,9), lastspot=((167.1,-51.9,129.9),(159.,-49.,80.),62,'dusk',{},16,9), stairhead=(rd(-3.6,9.4,-56.5),rd(-1.,13.6,-59.5),88,'dusk',{},16,9),
 pit=((-35.6,-179.6,-108.6),(-27.6,-186,-95.),82,'dusk',{},16,9), hoist=((-26.8,-224.9,-77.2),(-28.9,-196,-75.6),92,'dusk',{},16,9), irondoor=((-29.9,-225.2,-73.),(-28.2,-225.9,-64.8),80,'dusk',{},16,9),
 climb=((-73.5,-219.5,27.),(-66.,-213.,16.5),92,'dusk',{},16,9), barsdoor=((-69.8,-189.9,22.4),(-67.6,-187.,19.0),88,'dusk',{},16,9), valves=((-4.6,-37.1,148.6),(3.2,-37.9,156.),84,'dusk',{},16,9),
 lip=((-60.,-179.,60.),(-24.,-184.,80.),84,'dusk',{},16,9), yard=((-200.,-139.,226.),(-182.,-146.,245.),82,'dusk',{},16,9), yardlow=((-168.,-172.,200.),(-186.,-164.,230.),78,'dusk',{},16,9), kiu=((-22.,-184.2,-90.),(-12.,-179.,-74.),78,'dusk',{},16,9))
def wall(k,s,y,u,v,h,lu,lv,lh):
    """stand on a hung deck: s along the wall, u,v from the rock face there"""
    from ground import inv; b=B[k]; o=b.at(s,0); a=math.radians(b.yaw(s)); d=inv(k,s,y+1.); f=lambda u,v,h:(float(o[0]+u*math.cos(a)+(d+v)*math.sin(a)),y+h,float(o[1]-u*math.sin(a)+(d+v)*math.cos(a))); return (f(u,v,h),f(lu,lv,lh),82,'dusk',{},16,9)
J['store']=wall('W',1071.,-43.54,-6.8,-6.6,1.9,2.4,1.5,1.2); J['mouth']=wall('E',970.,-22.,2.3,-9.5,2.6,-.2,.5,.9)
from ground import inv as _i
_o=lambda u,d:(lambda b,a,o:(float(o[0]+u*math.cos(a)+d*math.sin(a)),float(o[1]-u*math.sin(a)+d*math.cos(a))))(B['W'],math.radians(B['W'].yaw(1222.)),B['W'].at(1222.,0))
_f=front('W',1222.,-185); J['shafttop']=((_o(3.6,_f+14.6)[0],-147.7,_o(3.6,_f+14.6)[1]),(_o(-1,_f+23.)[0],-149.4,_o(-1,_f+23.)[1]),86,'dusk',{},16,9); J['shaftup']=((_o(-1.9,_f+20.9)[0],-184.4,_o(-1.9,_f+20.9)[1]),(_o(.5,_f+24.)[0],-160.,_o(.5,_f+24.)[1]),92,'dusk',{},16,9)

_w=lambda r,i,y:(2+r*math.cos(2*math.pi*(i+.5)/32),y,4+r*math.sin(2*math.pi*(i+.5)/32))
J.update(wellstreet=(_w(34.6,18,-108.3),_w(36.2,22,-109.),80,'dusk',{},16,9), welldown=(_w(32.2,7,-87.6),_w(-6,8,-140.),92,'dusk',{},16,9), wellup=(_w(15.4,20,-148.2),_w(-16,18,-122),92,'dusk',{},16,9), wash=(_w(37.4,10.2,-128.3),_w(45.,11.0,-129.1),88,'dusk',{},16,9), hall=(_w(27.6,1,-196.1),_w(-10,9.5,-190.5),90,'dusk',{},16,9), stairwell=(_w(35.6,0.3,-148.2),_w(33,4.8,-139),84,'dusk',{},16,9))
J.update(clear7=((192.,3.2,44.),(183.,-1.5,62.),84,'dusk',{},16,9), passw=((-163.6,1.7,-22.5),(-172.,1.9,0.),84,'dusk',{},16,9))
# the cistern under the Red Door, the storm drain and its shaft, the way out, the tall neighbour's windows, the pump pit's steps
J.update(cistern=(rd(-5.,3.9,-63.9),rd(-9.4,-3.6,-66.4),92,'dusk',{},16,9), stormdrain=(rd(-3.2,-1.3,-64.4),rd(6.,-3.,-66.4),84,'dusk',{},16,9), drainshaft=(rd(5.,-.2,-64.4),rd(9.4,-3.6,-74.),92,'dusk',{},16,9), drainout=(rd(8.3,-19.,-124.2),rd(8.3,-8.,-124.8),84,'dusk',{},16,9),
 plank=(rd(-13.4,-9.4,-10.6),rd(-16.,-1.,-11.6),84,'dusk',{},16,9), pitsteps=((-28.4,-179.7,-109.8),(-36.6,-183.4,-108.2),84,'dusk',{},16,9), lidhomes=((-62.,-183.2,60.),(-70.,-181.,110.),84,'dusk',{},16,9), gatehouse=((-184.,26.,-34.),(-190.5,38.,2.),84,'dusk',{},16,9))
