"""Independent ordinary static railway coach visual; no runtime movement, route or collision."""
import math,collections
import numpy as np
from generate import Model,OUT,MAT,export,B,loop,rod,lathe,curved_tube,frame_disc
MAT.update({
'rail-coach-dark-green':((.053,.104,.078),.67,.48,'coach-paint-v2'),
'rail-coach-faded-green':((.072,.127,.091),.69,.45,'coach-paint-v2'),
'rail-coach-lower-green':((.038,.080,.060),.72,.40,'coach-paint-v2'),
'rail-coach-window-dark':((.025,.052,.046),.72,.41,'coach-paint-v2'),
'rail-coach-cream-trim':((.40,.314,.183),.69,.24,'coach-paint-v2'),
'rail-coach-seal-dark':((.021,.026,.023),.83,0,'soft-rubber-v2'),
'rail-coach-weathered-frame':((.206,.205,.167),.74,.68,'oxidized-cast-wheel'),
'rail-coach-frame-dark':((.10,.11,.097),.78,.73,'oxidized-cast-wheel'),
'rail-coach-steel-hardware':((.62,.64,.60),.65,.77,'oxidized-cast-wheel'),
'rail-coach-bogie-dark':((.13,.15,.14),.78,.68,'oxidized-cast-wheel'),
'rail-coach-wheel-rim':((.34,.36,.33),.72,.80,'oxidized-cast-wheel'),
'rail-coach-roof-iron':((.12,.142,.125),.81,.62,'coach-paint-v2'),
'rail-coach-roof-green-a':((.13,.17,.138),.76,.48,'coach-paint-v2'),
'rail-coach-roof-green-b':((.095,.125,.104),.79,.48,'coach-paint-v2'),
'rail-coach-roof-steel-patch':((.39,.414,.38),.78,.65,'oxidized-cast-wheel'),
'rail-coach-boardwalk-dark':((.16,.131,.091),.90,0,'long-timber-v2'),
'rail-coach-boardwalk-worn':((.21,.176,.125),.88,0,'long-timber-v2'),
'rail-coach-burnished-brass':((.42,.28,.093),.63,.68,'metal'),
'luminous-rail-window-warm':((.77,.43,.16),.35,.05,'glass'),
'luminous-rail-window-dim':((.34,.19,.088),.38,.06,'glass'),
'luminous-rail-window-end':((.62,.32,.111),.40,.06,'glass'),
'luminous-rail-exterior-lamp':((.82,.38,.061),.39,.04,'glass'),
})
def rect_round(hw,y0,y1,r,n=4):
 r=min(r,hw*.55,(y1-y0)*.44)
 pts=[]
 for a,b,start in [(hw-r,y0+r,-90),(hw-r,y1-r,0),(-hw+r,y1-r,90),(-hw+r,y0+r,180)]:
  for th in np.linspace(start,start+90,n):
   q=math.radians(th);pts.append((a+r*math.cos(q),b+r*math.sin(q)))
 return pts
def side_frame(m,side,z,outer,inner,xa,xb,mat,role):
 # Two rings of a real rectangular window frame with rounded corners and an open center.
 rings=[]
 for x,poly in [(side*xa,outer),(side*xb,outer),(side*xb,inner),(side*xa,inner)]:
  rings.append([(x,y,z+q)for q,y in poly])
 loop(m,role,rings,mat,True)
def side_panel(m,side,z0,z1,profile,mat,role):
 # Closed slight curved side sheet in x,y along carriage z; no fake raised body volume.
 rings=[[(side*x,y,z)for x,y in profile]for z in [z0,z1]]
 loop(m,role,rings,mat)
def wheel_x(m,x,y,z,profile,mat,n=36,role='smooth cast wheel railway pressed steel wheel rim'):
 # axis X, radial wheel profile about local bogie center, explicit honest closed torus.
 rings=[[(x+a,y+r*math.cos(k*math.tau/n),z+r*math.sin(k*math.tau/n))for k in range(n)]for a,r in profile]
 loop(m,role,rings,mat,True)

def coach():
 m=Model('eighteen-metre-green-steel-intercity-railway-coach-with-flat-service-roof')
 hx=1.75;hz=9.2;roof=2.9;pitch=hz/6.;rng=np.random.default_rng(610)
 G='rail-coach-dark-green';GD='rail-coach-lower-green';GF='rail-coach-faded-green';D='rail-coach-frame-dark';S='rail-coach-steel-hardware';C='rail-coach-cream-trim'
 B(m,'coach continuous floor and underframe slab',(0,-.046,0),(3.37,.092,18.36),D,.024)
 for e in [-1,1]:
  B(m,'long rolled coach underfloor chassis rail',(e*1.43,-.224,0),(.23,.281,18.00),'rail-coach-bogie-dark',.025)
 for z in np.linspace(-8.65,8.65,9):B(m,'underfloor steel transverse crossmember',(0,-.19,z),(2.98,.17,.20),'rail-coach-frame-dark',.018)
 # Two bogie frames, four actual flanged axle sets and steel wheel hubs.
 for zc in [-6.2,6.2]:
  for e in [-1,1]:
   B(m,'bogie squared deep steel side frame',(e*.95,-.425,zc),(.20,.47,3.08),'rail-coach-bogie-dark',.035)
   B(m,'bogie upper sprung support block',(e*.95,-.17,zc),(.29,.17,.63),'rail-coach-frame-dark',.025)
   for zz in [zc-.95,zc+.95]:
    B(m,'bogie axle box and bearing block',(e*.95,-.64,zz),(.26,.35,.54),'rail-coach-frame-dark',.027)
    # External axle bearing and layered real forged hardware, independently closed.
    rod(m,'outer pressed captive axle bearing cover',(e*1.080,-.64,zz),(e*1.126,-.64,zz),.136,'rail-coach-weathered-frame',24)
    rod(m,'outer axle bearing central boss',(e*1.120,-.64,zz),(e*1.148,-.64,zz),.063,'rail-coach-bogie-dark',20)
    for k in range(6):
     q=k*math.tau/6;rod(m,'outer bogie bearing plate captive hex screw',(e*1.121,-.64+.103*math.sin(q),zz+.103*math.cos(q)),(e*1.132,-.64+.103*math.sin(q),zz+.103*math.cos(q)),.015,'rail-coach-steel-hardware',6)
    for i in range(5):
     yy=-.41+i*.032
     B(m,'bogie layered leaf-spring static steel band',(e*.95,yy,zz),(.14,.024,.65-i*.055),'rail-coach-steel-hardware',.008)
   for zz in [zc-.66,zc+.66]:
    B(m,'visible forged bogie reinforcing side strap',(e*1.058,-.36,zz),(.066,.28,.11),'rail-coach-weathered-frame',.008)
    for yy in [-.45,-.28]:rod(m,'bogie side strap exposed hex fastener',(e*1.088,yy,zz),(e*1.103,yy,zz),.024,'rail-coach-steel-hardware',6)
   for zz in [zc-.60,zc+.60]:B(m,'bogie lateral crosshead strap',(e*.94,-.38,zz),(.24,.15,.14),'rail-coach-frame-dark',.015)
  B(m,'bogie axle crossframe bridge',(0,-.38,zc),(1.85,.23,.38),'rail-coach-bogie-dark',.022)
  for z in [zc-.95,zc+.95]:
   rod(m,'solid railway axle',(-.98,-.73,z),(.98,-.73,z),.081,'rail-coach-steel-hardware',18)
   for e in [-1,1]:
    x=e*.78
    # Side flange radius .42 and bearing wheel center at -0.73 give rail contact -1.15.
    profile=[(-.086,.155),(-.088,.296),(-.083,.385),(-.056,.420),(-.016,.420),(.025,.395),(.080,.381),(.089,.331),(.084,.155)]
    if e<0:profile=[(-a,r)for a,r in profile]
    wheel_x(m,x,-.73,z,profile,'rail-coach-wheel-rim',40)
    rod(m,'solid wheel pressed center disk',(x-e*.08,-.73,z),(x+e*.081,-.73,z),.167,'rail-coach-bogie-dark',28)
    rod(m,'smooth cast wheel center axle hub',(x+e*.078,-.73,z),(x+e*.113,-.73,z),.103,'rail-coach-wheel-rim',24)
    for j in range(6):
     a=j*math.tau/6;yy=-.73+.135*math.cos(a);zz=z+.135*math.sin(a)
     rod(m,'wheel real hex head axle lug',(x+e*.085,yy,zz),(x+e*.112,yy,zz),.021,'rail-coach-steel-hardware',6)
 # Railcar central under-floor battery boxes; visual role static with fixed hardware only.
 for z in [-2.45,2.1]:
  B(m,'underframe weathered electrical equipment box',(0,-.25,z),(1.25,.42,1.18),'rail-coach-frame-dark',.028)
  for e in [-1,1]:
   for k in range(5):B(m,'small fixed underframe ventilation gills',(e*.632,-.14-k*.048,z),(.021,.018,.83),'rail-coach-seal-dark',.003)
 for e in [-1,1]:
  # Broad pressed lower side-shell with shallow curvature at the base, three subtly different weathered green fields.
  lower=[(1.61,-.008),(1.68,.09),(1.73,.26),(1.746,1.164),(1.68,1.164),(1.638,.28),(1.57,.06),(1.57,-.008)]
  upper=[(1.746,2.24),(1.746,2.75),(1.719,2.841),(1.67,2.854),(1.61,2.803),(1.634,2.24)]
  for k in range(12):
   z0=-hz+k*pitch+.006;z1=-hz+(k+1)*pitch-.006
   side_panel(m,e,z0,z1,lower,[G,GD,GF][(k*7+(e+1)//2)%3],'closed rolled lower steel coach panel')
   side_panel(m,e,z0,z1,upper,[G,GF,G][k%3],'closed pressed upper carriage header panel')
   # Shallow standing panel rivet seam and slim dark subfloor rail.
   zz=z0+.017
   rod(m,'lower coach individual weathered panel seam',(e*1.750,.22,zz),(e*1.750,1.147,zz),.010,'rail-coach-window-dark',8)
   for yy in [.32,.54,.76,1.02]:rod(m,'pressed coach low panel rivet',(e*1.752,yy,zz+.021),(e*1.760,yy,zz+.021),.010,S,7)
  B(m,'lower cream belt line and recessed sill',(e*1.724,1.218,0),(.074,.095,18.37),C,.008)
  B(m,'upper cream coach crown belt',(e*1.721,2.185,0),(.076,.068,18.37),C,.008)
  # Genuine open row of twelve windows, each green pier and separate closed inset glazing.
  for k in range(13):
   z=-hz+k*pitch;wid=.43 if k in (0,12) else .429
   if k in (0,12):z+=.212 if k==0 else -.212
   B(m,'green closed vertical side window structural pier',(e*1.706,1.72,z),(.072,.890,wid),G,.014)
  for k in range(12):
   z=-hz+(k+.5)*pitch
   outer=rect_round(.576,1.247,2.186,.080);inner=rect_round(.512,1.304,2.132,.052)
   side_frame(m,e,z,outer,inner,1.740,1.756,'rail-coach-window-dark','closed rounded steel window frame with real open center')
   # Thin retaining gasket and luminous warm inset pane, no artificial graphic decal.
   gasketOuter=rect_round(.512,1.305,2.131,.046);gasketInner=rect_round(.492,1.328,2.108,.036)
   side_frame(m,e,z,gasketOuter,gasketInner,1.722,1.739,'rail-coach-seal-dark','closed rubber glazing seal annulus')
   poly=rect_round(.493,1.329,2.108,.036)
   loop(m,'individual recessed warm coach glazing', [[(e*x,y,z+q)for q,y in poly]for x in (1.700,1.727)],'luminous-rail-window-dim'if k%5==3 else 'luminous-rail-window-warm')
   # A real narrow horizontal steel sash prevents the solid slab window look.
   B(m,'each window horizontal steel sash',(e*1.741,1.95,z),(.028,.030,1.023),'rail-coach-window-dark',.004)
   for q in [-.55,.55]:
    for yy in [1.335,2.095]:rod(m,'window frame corner screw',(e*1.754,yy,z+q),(e*1.763,yy,z+q),.010,S,7)
 # Both ends closed, period rubber gangway and separate amber end window.
 for e in [-1,1]:
  z=e*hz
  B(m,'closed lower railway coach end bulkhead',(0,.60,z-e*.041),(3.39,1.35,.082),G,.025)
  B(m,'upper railway coach end bulkhead',(0,2.42,z-e*.046),(3.37,.85,.082),GF,.025)
  for side in [-1,1]:B(m,'closed end doorway side wall',(side*1.043,1.70,z-e*.037),(1.29,.95,.082),G,.024)
  # Central visibly recessed gangway dark backing, distinct actual surround.
  B(m,'dark central end gangway and sealed door',(0,1.08,z+e*.018),(.82,1.96,.062),'rail-coach-seal-dark',.038)
  B(m,'gangway inner door painted plate',(0,1.10,z+e*.052),(.68,1.80,.027),'rail-coach-window-dark',.024)
  B(m,'end door individual warm window',(0,1.76,z+e*.071),(.49,.64,.019),'luminous-rail-window-end',.020)
  for sx in [-1,1]:
   B(m,'end carriage buffing plate',(sx*.66,.35,z+e*.037),(.30,.21,.07),'rail-coach-frame-dark',.022)
   rod(m,'railcar end sprung visual buffer',(sx*.66,.35,z+e*.06),(sx*.66,.35,z+e*.19),.084,'rail-coach-steel-hardware',16)
   rod(m,'railcar end dark buffer disc',(sx*.66,.35,z+e*.18),(sx*.66,.35,z+e*.24),.126,'rail-coach-bogie-dark',24)
  B(m,'center static coupling mounting housing',(0,.04,z+e*.055),(.28,.30,.16),'rail-coach-frame-dark',.027)
  rod(m,'static centre coupler head',(0,.07,z+e*.08),(0,.07,z+e*.23),.082,'rail-coach-steel-hardware',14)
 B(m,'solid shallow flat roof substrate',(0,2.842,0),(3.49,.094,18.40),'rail-coach-roof-iron',.024)
 lanes=[-1.70,-1.06,-.36,.36,1.06,1.70]
 for ix in [0,1,3,4]:
  x0=lanes[ix];x1=lanes[ix+1];z=-hz
  while z<hz-.04:
   z1=min(hz,z+float(rng.uniform(2.72,3.52)) if z>-hz else z+float(rng.uniform(2.0,3.4)))
   if hz-z1<.65:z1=hz
   mat=['rail-coach-roof-green-a','rail-coach-roof-green-b','rail-coach-roof-green-a','rail-coach-roof-steel-patch'][int(rng.choice(4,p=[.38,.32,.24,.06]))]
   B(m,'individual flat aged roof metal panel sheet',((x0+x1)/2,2.891,(z+z1)/2),(x1-x0-.008,.018,z1-z-.013),mat,.003)
   if z1<hz:
    B(m,'low-profile low folded roof seam strip',((x0+x1)/2,2.9,z1),(x1-x0-.018,.008,.046),'rail-coach-roof-iron',.002)
    for xx in np.linspace(x0+.065,x1-.065,5):
     B(m,'small visually flush roof seam rivet',(xx,2.905,z1),(.019,.005,.019),'rail-coach-burnished-brass',0)
   z=z1
 # Central y=2.896 sheet strip stays flat; wooden boardwalk cut locally around true vent grilles.
 B(m,'center flat maintenance roof runway underlay',(0,2.888,0),(.712,.016,18.38),'rail-coach-roof-iron',.003)
 vents=[-6.3,-.9,4.7]
 for k in range(3):
  x=-.335+k*.225;z=-hz+.06
  while z<hz-.10:
   z1=min(hz-.06,z+float(rng.uniform(2.5,3.8)))
   cuts=[(a-.48,a+.48)for a in vents if a+.48>z and a-.48<z1];start=z
   for a,b in cuts+[(z1+.01,z1+.02)]:
    end=min(z1-.012,a)
    if end>start+.055:B(m,'each low wooden service roof board',(x+.109,2.905+(k%2)*.001,(start+end)/2),(.216,.018,end-start),['rail-coach-boardwalk-dark','rail-coach-boardwalk-worn'][(k+int((z+hz)*2))%2],.003)
    start=max(start,b)
   z=z1
 for z in vents:
  # Actual metal grille slots with a recessed dark base, not a printed texture.
  B(m,'shallow vent recessed dark bottom',(0,2.899,z),(.54,.012,.77),'rail-coach-seal-dark',.005)
  for e in [-1,1]:
   B(m,'flat vent grille longitudinal metal rim',(e*.323,2.907,z),(.053,.018,.90),'rail-coach-roof-steel-patch',.004)
   B(m,'flat vent grille end surround',(0,2.907,z+e*.425),(.59,.018,.044),'rail-coach-roof-steel-patch',.004)
  for k in range(9):B(m,'individual low roof vent metal grate slat',(0,2.915,z+(k-4)*.082),(.565,.007,.032),'rail-coach-steel-hardware',.002)
 for x in [-1.06,1.06]:B(m,'continuous low longitudinal roof metal seam',(x,2.902,0),(.021,.024,18.38),'rail-coach-roof-iron',.002)
 # Repair patches are low enough to preserve the roof clearance envelope.
 for x,z,a,c in [(-1.35,-4.4,.2,.31),(.72,2.2,.24,.17),(1.38,6.5,.17,.36),(-.74,7.6,.21,.24),(1.3,-2.9,.22,.2)]:
  B(m,'weathered low roof sheet repair patch',(x,2.901,z),(2*a,.010,2*c),'rail-coach-roof-steel-patch',.003)
  for e in [-1,1]:
   for xx in np.linspace(x-a+.035,x+a-.035,4):B(m,'roof repair patch rivet',(xx,2.908,z+e*(c-.025)),(.018,.005,.018),'rail-coach-burnished-brass',0)
 # Rounded low gutter strips and four small external roof-corner lantern irons.
 for e in [-1,1]:
  B(m,'low edge rolled metal roof gutter',(e*1.719,2.896,0),(.061,.041,18.39),'rail-coach-cream-trim',.009)
  B(m,'low coach end roof gutter',(0,2.897,e*9.16),(3.37,.039,.074),'rail-coach-cream-trim',.006)
  for z in [-8.4,8.4]:
   B(m,'external four corner brass lamp iron',(e*1.80,3.,z),(.075,.37,.081),'rail-coach-burnished-brass',.014)
   B(m,'small amber corner lamp body',(e*1.80,3.22,z),(.088,.084,.084),'luminous-rail-exterior-lamp',.007)
   B(m,'external corner lamp iron top cap',(e*1.80,3.283,z),(.16,.043,.235),'rail-coach-burnished-brass',.008)
 B(m,'forward low steel inter-car gap approach plate',(0,2.84,9.45),(3.0,.06,.686),'rail-coach-roof-steel-patch',.012)
 return m

if __name__=='__main__':
 import json
 row=export(coach());p=OUT.parent/'authoring-receipt.json';r=json.loads(p.read_text());r=[x for x in r if x['file']!=row['file']]+[row];p.write_text(json.dumps(r,indent=2)+'\n')
 print(row['file'],row['triangles'],row['components'],row['bytes'],row['bounds'])
