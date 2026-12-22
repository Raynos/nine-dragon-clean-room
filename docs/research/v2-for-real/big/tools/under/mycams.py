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

J['kang']=(rd(-.6,-14.2,-56.25),rd(-7.2,-7,-54.9),76,'dusk',{},16,9); J['fromdoor']=(rd(-6,-8.6,-55.6),(120,60,140),88,'dusk',{},16,9)
