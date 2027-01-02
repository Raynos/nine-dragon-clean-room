"""Procedural local metre-scale static render meshes. No collision, animation or engineering function."""
import math,json,hashlib
import numpy as np
from generic_mesh import Model,export,MAT,unit,OUT
MAT.update({'pump-green-enamel':((.067,.187,.117),.72,.5,'patinated-panel'),'pump-rust-bronze':((.22,.105,.039),.72,.52,'oxidized-plate'),'machined-steel':((.31,.34,.33),.42,.72,'metal'),'rubber-black':((.035,.04,.037),.96,0,'mineral'),'lorry-olive':((.065,.18,.122),.61,.35,'patinated-panel'),'lorry-dark-trim':((.10,.13,.11),.7,.5,'oxidized-plate'),'lorry-glass':((.038,.067,.077),.23,.16,'glass'),'lorry-canvas':((.53,.42,.26),.92,0,'wood'),'training-teal':((.23,.39,.34),.90,0,'runoff-cast'),'training-plaster':((.68,.60,.47),.90,0,'concrete-formwork'),'sports-canvas':((.58,.54,.43),.87,0,'mineral'),'sports-red':((.35,.075,.06),.78,0,'wood'),'sports-blue':((.055,.12,.25),.77,0,'metal')})
MAT.update({'blackened-steel':((.045,.06,.058),.77,.58,'metal'),'dark-bronze':((.16,.105,.054),.61,.57,'metal'),'warm-brass':((.58,.35,.109),.51,.66,'metal')})
MAT.update({
'station-foundation-dark':((.19,.23,.21),.95,0,'masonry-panel-v2'),
'station-masonry-warm-a':((.37,.333,.270),.88,0,'masonry-panel-v2'),
'station-masonry-warm-b':((.35,.319,.263),.90,0,'masonry-panel-v2'),
'station-masonry-warm-c':((.40,.354,.283),.89,0,'masonry-panel-v2'),
'station-masonry-olive-d':((.345,.336,.282),.90,0,'masonry-panel-v2'),
'station-cap-dressed-stone':((.40,.37,.292),.83,0,'masonry-panel-v2'),
'station-grout-weathered':((.18,.175,.141),.95,0,'masonry-panel-v2'),
'station-pedestal-ochre-stone':((.36,.29,.21),.91,0,'masonry-panel-v2'),
'soft-rubber':((.018,.021,.020),.85,.0,'soft-rubber-v2'),
'coach-paint-main':((.045,.10,.065),.60,.40,'coach-paint-v2'),
'coach-paint-dark':((.034,.065,.045),.71,.35,'coach-paint-v2'),
'coach-paint-edge':((.073,.138,.089),.59,.42,'coach-paint-v2'),
'coach-painted-wheel':((.09,.105,.087),.65,.50,'coach-paint-v2'),
'coach-seal-rubber':((.018,.021,.019),.84,0,'soft-rubber-v2'),
'coach-roof-canvas':((.22,.235,.193),.92,0,'canvas'),
'cargo-wood-a':((.25,.135,.072),.86,0,'long-timber-v2'),
'cargo-wood-b':((.20,.105,.052),.87,0,'long-timber-v2'),
'cargo-wood-c':((.29,.166,.091),.82,0,'long-timber-v2'),
'cargo-wood-d':((.24,.131,.069),.88,0,'long-timber-v2'),
'cargo-wood-e':((.265,.177,.104),.89,0,'long-timber-v2'),
'cargo-endgrain':((.24,.128,.069),.86,0,'long-timber-v2'),
'cargo-faded-olive-paint-on-timber':((1.,1.,1.),.89,0,'painted-timber-v2'),
'coach-wheel-weathered-pressed-steel':((.15,.18,.17),.68,.60,'coach-paint-v2'),
'coach-bumper-black':((.036,.042,.035),.79,.45,'coach-paint-v2'),
'produce-crate-oxidized-brown':((.18,.079,.037),.83,0,'coach-paint-v2'),
'produce-crate-faded-green':((.07,.14,.085),.86,0,'coach-paint-v2'),
'produce-crate-faded-cobalt':((.055,.09,.14),.81,0,'coach-paint-v2'),
'produce-crate-mustard':((.23,.16,.045),.86,0,'coach-paint-v2'),
'hall-leather-aged':((.135,.053,.024),.73,.0,'soft-rubber-v2'),
'hall-leather-aged-tan':((.19,.082,.039),.71,.0,'soft-rubber-v2'),
'hall-raw-concrete':((.38,.372,.348),.93,0,'masonry-panel-v2'),
'hall-wall-moss-plaster':((.63,.575,.47),.92,0,'masonry-panel-v2'),
'hall-floor-board-a':((.22,.135,.073),.91,0,'long-timber-v2'),
'hall-floor-board-b':((.245,.155,.09),.89,0,'long-timber-v2'),
'hall-floor-board-c':((.26,.165,.097),.91,0,'long-timber-v2'),
'hall-locker-dark-green':((.046,.105,.079),.73,.45,'coach-paint-v2'),
'hall-locker-blue-green':((.047,.079,.089),.76,.45,'coach-paint-v2'),
'hall-locker-dark-olive':((.067,.093,.059),.78,.44,'coach-paint-v2'),


})
def B(m,role,c,d,mat,b=.025):m.box(role,c,d,mat,b)
def rod(m,role,a,b,r,mat,n=16):
 a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0]if abs(u[1])<.9 else [0,0,1]));w=np.cross(u,v);V=[list(p+r*(v*math.cos(k*2*math.pi/n)+w*math.sin(k*2*math.pi/n)))for p in (a,b)for k in range(n)];m.solid(role,V,[list(range(n)),list(range(n,2*n))]+[[k,(k+1)%n,(k+1)%n+n,k+n]for k in range(n)],mat)
def annulus(m,role,a,b,r0,r1,mat,n=32):
 a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0]if abs(u[1])<.9 else [0,0,1]));w=np.cross(u,v)
 V=np.array([p+r*(v*math.cos(k*2*math.pi/n)+w*math.sin(k*2*math.pi/n))for p,r in [(a,r1),(a,r0),(b,r1),(b,r0)]for k in range(n)])

 fs=[]
 for i in range(n):
  j=(i+1)%n
  fs.extend([(i,j,2*n+j),(i,2*n+j,2*n+i),(n+i,3*n+j,n+j),(n+i,3*n+i,3*n+j),(i,n+j,j),(i,n+i,n+j),(2*n+i,2*n+j,3*n+j),(2*n+i,3*n+j,3*n+i)])
 vol=sum(np.dot(V[a],np.cross(V[b],V[c]))for a,b,c in fs)/6
 if vol<0:fs=[(a,c,b)for a,b,c in fs];vol=-vol
 from collections import Counter
 ed=Counter(tuple(sorted((t[i],t[(i+1)%3])))for t in fs for i in range(3));assert set(ed.values())=={2} and vol>1e-9
 m.parts.append((role,V,fs,mat,vol))
def profile_y(m,role,c,radii,mat,n=20):
 x,z=c;V=np.array([[x+r*math.cos(2*math.pi*i/n),y,z+r*math.sin(2*math.pi*i/n)]for y,r in radii for i in range(n)])

 faces=[list(range(n)),list(range((len(radii)-1)*n,len(radii)*n))]+[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i]for j in range(len(radii)-1)for i in range(n)]
 m.solid(role,V,faces,mat)
def pipe(m,role,points,r,mat,n=14):

 for i,(a,b)in enumerate(zip(points,points[1:])):rod(m,role,a,b,r,mat,n)
def boltring(m,role,x,y,z,R,n,mat='machined-steel'):
 for k in range(n):
  a=k*2*math.pi/n;rod(m,role,(x+R*math.cos(a),y-.025,z+R*math.sin(a)),(x+R*math.cos(a),y+.025,z+R*math.sin(a)),.038,mat,6)

def pumps():
 m=Model('six-green-vertical-motor-pump-bank-and-long-stone-service-ledge')




 B(m,'broad dark foundation toe',(0,-2.741,0),(2.10,.318,17.60),'station-foundation-dark',.045)
 B(m,'recessed masonry plinth core',(0,-1.406,0),(1.79,2.352,17.45),'station-grout-weathered',.027)
 B(m,'projecting base course',(0,-2.5000,0),(2.055,.165,17.56),'station-masonry-olive-d',.035)

 rng=np.random.default_rng(1192)
 mats=['station-masonry-warm-a','station-masonry-warm-b','station-masonry-warm-c','station-masonry-olive-d']
 for j,(lo,hi) in enumerate([(-2.410,-1.625),(-1.612,-.795),(-.782,-.246)]):
  for side in (-1,1):
   cuts=[-8.77]
   x=-8.77+(1.04 if (side+j)%2 else 1.89)
   while x<8.52:
    cuts.append(x);x+=float(rng.uniform(1.32,2.10))
   cuts.append(8.77)
   for i,(z0,z1) in enumerate(zip(cuts,cuts[1:])):
    mat=mats[(i*3+j*2+(1 if side>0 else 2))%len(mats)]
    B(m,'staggered long masonry ashlar course',(side*.945,(lo+hi)/2,(z0+z1)/2),(.129,hi-lo,z1-z0-.018),mat,.01)
 for side in (-1,1):
  for j,(lo,hi) in enumerate([(-2.410,-1.625),(-1.612,-.795),(-.782,-.246)]):
   for x0,x1 in [(-.875,-.02),(.02,.875)]:
    B(m,'dressed plinth end-block masonry',((x0+x1)/2,(lo+hi)/2,side*8.731),(x1-x0-.014,hi-lo,.126),mats[(j+side)%4],.012)

 B(m,'weathered dressed stone under-cap band',(0,-.209,0),(2.04,.070,17.56),'station-masonry-warm-b',.013)
 B(m,'overhanging dressed stone cap',(0,-.12,0),(2.10,.108,17.60),'station-cap-dressed-stone',.033)
 B(m,'narrow quiet stone top wearing course',(0,-.033,0),(2.05,.066,17.54),'station-cap-dressed-stone',.018)
 for i in range(6):
  z=-6.6+i*2.64;x=.10;G='pump-green-enamel';R='pump-rust-bronze';M='machined-steel'

  B(m,'individual dressed pump foundation bedding',(x,.038,z),(1.06,.076,1.25),'station-pedestal-ochre-stone',.026)
  B(m,'cast mounting foot',(x,.115,z),(.90,.158,1.10),'blackened-steel',.04)
  for sx in [-1,1]:
   for sz in [-1,1]:
    rod(m,'foundation anchor and washer',(x+sx*.34,.14,z+sz*.43),(x+sx*.34,.22,z+sz*.43),.064,M,8)
  profile_y(m,'vertical contoured pump main cast casing',(x,z+.10),[(.17,.32),(.23,.36),(1.01,.36),(1.05,.32)],G)
  for y in [.34,.86]:
   annulus(m,'separate circular cast joint collar',(x,y-.028,z+.10),(x,y+.028,z+.10),.356,.42,R,28)
   boltring(m,'exposed collar fasteners',x,y+.042,z+.10,.389,10)
  profile_y(m,'vertical contoured pump upper cast motor',(x,z+.10),[(1.05,.249),(1.12,.26),(1.49,.25),(1.55,.205)],G)
  rod(m,'motor cap',(x,1.55,z+.10),(x,1.595,z+.10),.285,'dark-bronze',24)
  for k in range(10):
   a=k*2*math.pi/10
   m.beam('vertical motor cooling ribs',(x+.25*math.cos(a),1.125,z+.10+.25*math.sin(a)),(x+.25*math.cos(a),1.48,z+.10+.25*math.sin(a)),.036,.048,G)
  B(m,'rectangular terminal inspection box',(x+.325,.75,z-.31),(.19,.34,.29),R,.018)
  B(m,'terminal enamel face',(x+.43,.75,z-.31),(.022,.24,.22),M,.006)
  for sz in [-1,1]:rod(m,'terminal head screw',(x+.44,.75,z-.31+sz*.075),(x+.466,.75,z-.31+sz*.075),.015,'black-iron',6)

  pipe(m,'cast outlet pipe and descending wet race leg',[(x,.50,z+.10),(x-.61,.50,z+.10),(x-.86,.30,z+.10),(x-.86,-1.60,z+.10)],.13,G)
  annulus(m,'outlet collar visible fastener plate',(x-.35,.50,z+.10),(x-.29,.50,z+.10),.133,.196,R,20)
  annulus(m,'downpipe connector',(x-.86,-.30,z+.10),(x-.86,-.24,z+.10),.128,.181,R,20)
  B(m,'pump base inspection plaque',(x+.43,.30,z-.39),(.02,.16,.20),'warm-brass',.004)

  pipe(m,'fixed covered power conduit',[(x+.35,.59,z-.3),(x+.35,.32,z-.3),(x+.3,.20,z-.42)],.034,'dark-bronze',9)
 return m

def extrude_xy(m,role,poly,z0,z1,mat):
 n=len(poly);vs=[[x,y,z]for z in (z0,z1)for x,y in poly];m.solid(role,vs,[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)],mat)
def extrude_zy(m,role,poly,x0,x1,mat):
 n=len(poly);vs=[[x,y,z]for x in (x0,x1)for z,y in poly];m.solid(role,vs,[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)],mat)

def loop_mesh(m,role,rings,mat,closed_along=False):

 V=np.array(rings,float);J,N,D=V.shape;V=V.reshape(-1,3);fs=[]
 if not closed_along:
  for i in range(1,N-1):fs.extend([(0,i+1,i),((J-1)*N,(J-1)*N+i,(J-1)*N+i+1)])
 for j in range(J if closed_along else J-1):
  o=j*N;t=((j+1)%J)*N
  for i in range(N):
   k=(i+1)%N
   fs.extend([(o+i,o+k,t+k),(o+i,t+k,t+i)])
 volume=sum(np.dot(V[a],np.cross(V[b],V[c]))for a,b,c in fs)/6
 if volume<0:fs=[(a,c,b)for a,b,c in fs];volume=-volume
 from collections import Counter
 E=Counter(tuple(sorted((t[i],t[(i+1)%3])))for t in fs for i in range(3))
 directed=Counter((t[i],t[(i+1)%3])for t in fs for i in range(3))
 assert set(E.values())=={2} and volume>1e-9 and all(directed[(i,j)]==directed[(j,i)]==1 for i,j in E),role
 assert all(np.linalg.norm(np.cross(V[b]-V[a],V[c]-V[a]))>1e-9 for a,b,c in fs),role
 m.parts.append((role,V,fs,mat,volume))
def rounded_rect(hw,y0,y1,r,n=5):

 r=min(r,hw*.65,(y1-y0)*.48);p=[]
 for cx,cy,start in [(hw-r,y0+r,-90),(hw-r,y1-r,0),(-hw+r,y1-r,90),(-hw+r,y0+r,180)]:
  for q in np.linspace(start,start+90,n):
   k=math.radians(q);p.append((cx+r*math.cos(k),cy+r*math.sin(k)))
 return p
def coach_loft(m,role,sections,mat):
 rings=[[(x,y,z)for x,y in rounded_rect(w,lo,hi,r)]for z,w,lo,hi,r in sections]
 loop_mesh(m,role,rings,mat)
def wheel_lathe(m,role,x,y,z,profile,mat,n=48):

 rings=[[(x+off,y+r*math.cos(2*math.pi*k/n),z+r*math.sin(2*math.pi*k/n))for k in range(n)]for off,r in profile]
 loop_mesh(m,role,rings,mat,True)
def continuous_fender(m,side,zc):

 rings=[]
 for q in np.linspace(13,167,32):
  a=math.radians(q);t=(q-13)/154;flare=.16+.08*math.sin(math.pi*t)

  section=[(.53,.51),(.58,.575),(.68,.61),(.88,.628),(.99,.608),(1.035,.544),(1.026,.505),(.945,.516),(.66,.522)]
  rings.append([(side*x,.44+r*math.sin(a),zc+r*math.cos(a)) for x,r in section])
 loop_mesh(m,'rolled seamless fender with smooth crown and lower skirt',rings,'coach-paint-main')
def horizontal_bumper(m,z):
 coach_loft(m,'coach curved rolled bumper',[(z-.056,.995,.55,.678,.055),(z-.034,1.022,.557,.69,.06),(z+.039,1.022,.557,.69,.06),(z+.053,.992,.563,.68,.054)],'coach-bumper-black')
def lorry():
 m=Model('rounded-olive-freight-lorry-with-open-tailboard-timber-stake-bed-and-crate-load');G='coach-paint-main';E='coach-paint-edge';GD='coach-paint-dark';D='lorry-dark-trim';M='machined-steel';R='soft-rubber'
 woods=['cargo-wood-a','cargo-wood-b','cargo-wood-c','cargo-wood-d','cargo-wood-e']
 rng=np.random.default_rng(726)
 for x in [-.42,.42]:B(m,'long chassis double I rails',(x,.635,-.23),(.13,.17,5.66),D,.016)
 for z in [-2.78,-1.48,.12,1.57,2.49]:B(m,'rolled crossmember underframe',(0,.63,z),(1.07,.12,.12),D,.014)
 for z in [2,-1.95]:
  rod(m,'axle housing',(-.84,.44,z),(.84,.44,z),.075,D,16)
  for side in [-1,1]:
   x=side*.846;xx=[x-side*.218,x]if z<0 else[x]
   for k,cx in enumerate(xx):
    tyre=[(-.103,.235),(-.113,.286),(-.111,.351),(-.094,.404),(-.064,.434),(-.028,.440),(.028,.440),(.064,.434),(.094,.404),(.111,.351),(.113,.286),(.103,.235)]
    wheel_lathe(m,'rubber tyre profiled shoulder curved sidewall and actual inner bead',cx,.44,z,tyre,R,36)

    for s in [-1,1]:
     wheel_lathe(m,'rubber tyre profiled molded sidewall rib',cx,.44,z,[(s*.112,.308),(s*.116,.312),(s*.114,.321),(s*.109,.324)],'coach-seal-rubber',32)
    rim=[(-.104,.235),(-.089,.247),(.090,.247),(.104,.235),(.093,.194),(-.093,.194)]
    wheel_lathe(m,'wheel spun rim outer pressed bead lip',cx,.44,z,rim,'coach-wheel-weathered-pressed-steel',32)
    rod(m,'inset dark pressed wheel disk',(cx-.082,.44,z),(cx+.082,.44,z),.196,'coach-painted-wheel',36)
    fx=cx+side*.106
    wheel_lathe(m,'wheel spun hub dish stepped shoulder',cx,.44,z,[(side*.084,.193),(side*.107,.186),(side*.116,.152),(side*.131,.121),(side*.13,.093),(side*.086,.093)],'coach-wheel-weathered-pressed-steel',28)
    rod(m,'rounded lamp housing wheel centre hub',(fx,.44,z),(fx+side*.039,.44,z),.101,D,28)
    for j in range(6):
     a=j*2*math.pi/6;y=.44+.154*math.cos(a);zz=z+.154*math.sin(a)
     rod(m,'wheel lug recessed steel seat',(fx-side*.01,y,zz),(fx+side*.014,y,zz),.028,D,12)
     rod(m,'individual hex wheel lug nut',(fx+side*.012,y,zz),(fx+side*.028,y,zz),.019,M,6)

    for j in range(24):
     a=j*2*math.pi/24;cy=.44+.429*math.cos(a);cz=z+.429*math.sin(a)
     s=1 if j%2 else -1
     m.beam('alternating low tyre tread rubber blocks',(cx-.055,cy,cz),(cx+.055,cy+.010*math.sin(a)*s,cz-.010*math.cos(a)*s),.018,.018,R)

  for x in [-.40,.40]:
   for i in range(3):B(m,'layered curved suspension plate stock',(x,.51+i*.022,z),(.105,.020,.73-i*.08),D,.012)

 coach_loft(m,'coach rounded lower cab with corner radii',[(.58,.754,.78,1.48,.15),(.65,.883,.72,1.52,.18),(.82,.926,.70,1.55,.18),(1.55,.923,.70,1.55,.18),(1.73,.866,.75,1.53,.16),(1.79,.71,.80,1.48,.14)],G)

 coach_loft(m,'coach rounded rear cab bulkhead',[(.56,.760,1.15,2.18,.13),(.60,.882,1.09,2.25,.17),(.67,.91,1.07,2.25,.15),(.73,.89,1.09,2.22,.14)],G)

 for s in [-1,1]:
  x=s*.918
  B(m,'coach door lower pressed panel',(x,1.18,1.22),(.065,.56,.95),G,.025)
  B(m,'lower inset door stamped rectangle',(s*.947,1.12,1.18),(.025,.32,.67),GD,.011)
  B(m,'door rolled pressed bead',(s*.964,.94,1.22),(.027,.032,.76),E,.008)

  m.beam('coach sloping front side window jamb',(s*.884,1.50,1.76),(s*.862,2.116,1.59),.081,.08,G)
  m.beam('coach curved back side window jamb',(s*.89,1.52,.75),(s*.879,2.12,.77),.085,.075,G)
  m.beam('coach lower side window belt',(s*.92,1.54,.75),(s*.92,1.54,1.75),.066,.076,GD)

  poly=[(.81,1.60),(1.66,1.60),(1.54,2.058),(.81,2.058)]
  extrude_zy(m,'side window inset rubber seal',poly,min(s*.889,s*.915),max(s*.889,s*.915),'coach-seal-rubber')
  poly2=[(.844,1.637),(1.616,1.637),(1.512,2.025),(.844,2.025)]
  extrude_zy(m,'side window recessed clear dark glass',poly2,min(s*.912,s*.927),max(s*.912,s*.927),'lorry-glass')
  B(m,'side exterior polished door grip',(s*.981,1.40,1.10),(.035,.048,.205),M,.009)
  B(m,'external latch pivot plate',(s*.971,1.40,1.185),(.027,.095,.042),D,.006)

  B(m,'stepped anti-slip running board',(s*.86,.681,1.18),(.345,.06,.97),D,.035)
  for j in range(8):B(m,'running board grip strip',(s*.86,.714,.78+j*.11),(.27,.018,.027),M,.007)
  m.beam('coach roof rolled drip gutter',(s*.873,2.14,.73),(s*.872,2.14,1.60),.052,.049,GD)
  for zz in [.81,1.65]:B(m,'real pressed steel door hinge',(s*.968,1.05,zz),(.032,.12,.057),D,.012)

 for s in [-1,1]:
  def win(x0,x1,y0,y1,z0,z1,role,mat,th):
   verts=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1),(x0,y0,z0-th),(x1,y0,z0-th),(x1,y1,z1-th),(x0,y1,z1-th)]
   m.solid(role,verts,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
  a=.027 if s>0 else -.826;b=.826 if s>0 else -.027
  win(a,b,1.553,2.1,1.79,1.63,'windscreen tapered framing rubber','coach-seal-rubber',.034)
  a2=a+.026;b2=b-.026
  win(a2,b2,1.585,2.067,1.798,1.656,'windshield twin recessed glass','lorry-glass',.02)

  m.beam('windscreen wiper arm',(s*.39,1.60,1.805),(s*.52,1.82,1.744),.017,.015,D)
  m.beam('windscreen wiper rubber blade',(s*.38,1.78,1.754),(s*.66,1.86,1.731),.022,.014,'coach-seal-rubber')
 m.beam('windscreen rolled centre divider',(0,1.54,1.805),(0,2.13,1.626),.058,.068,G)
 coach_loft(m,'coach rounded windscreen lower curved cowl',[(1.67,.835,1.462,1.555,.043),(1.785,.873,1.46,1.56,.044),(1.824,.83,1.467,1.544,.032)],G)

 coach_loft(m,'coach rounded pressed steel cab roof',[(.53,.733,2.12,2.24,.052),(.59,.83,2.108,2.327,.095),(.73,.925,2.093,2.388,.13),(.95,.929,2.094,2.395,.142),(1.37,.925,2.093,2.392,.145),(1.57,.872,2.097,2.343,.117),(1.69,.76,2.111,2.285,.080)],G)

 coach_loft(m,'coach curved tapering bonnet stamped engine shell',[(1.73,.571,.752,1.465,.156),(1.87,.594,.744,1.491,.178),(2.12,.56,.742,1.462,.185),(2.40,.509,.743,1.415,.186),(2.63,.456,.761,1.352,.17),(2.75,.405,.786,1.270,.143),(2.80,.349,.821,1.198,.114)],G)

 poly=rounded_rect(.369,.827,1.235,.096,5)
 extrude_xy(m,'radiator surround rolled painted steel',poly,2.782,2.825,GD)
 poly2=rounded_rect(.319,.861,1.20,.071,5)
 extrude_xy(m,'radiator dark recessed mesh backing',poly2,2.822,2.838,D)
 for i in range(9):
  yy=.889+i*.033;wid=.56-.045*(abs(yy-1.02)/.14)**2
  B(m,'aged radiator grille individual horizontal slat',(0,yy,2.846),(wid,.014,.023),M,.003)
 pipe(m,'curved continuous bonnet top trim',[(0,1.492,1.89),(0,1.468,2.12),(0,1.421,2.40),(0,1.358,2.63),(0,1.276,2.75)],.012,M,10)
 B(m,'small original-style radiator crest badge',(0,1.215,2.836),(.105,.047,.017),M,.006)
 for s in [-1,1]:
  continuous_fender(m,s,2)

  for i in range(5):
   B(m,'small pressed bonnet side gill louvers',(s*.523,1.19,1.94+i*.083),(.028,.143-i*.009,.038),GD,.004)


  pts=[[(s*.741+r*math.cos(2*math.pi*k/32),1.122+r*math.sin(2*math.pi*k/32),z)for k in range(32)]for z,r in [(2.29,.09),(2.33,.133),(2.42,.161),(2.53,.157),(2.565,.144)]]
  loop_mesh(m,'rounded lamp housing convex pressed steel bowl',pts,D)
  annulus(m,'headlamp bright retaining ring',(s*.741,1.122,2.558),(s*.741,1.122,2.582),.117,.145,M,32)
  rod(m,'headlamp warm frosted lens',(s*.741,1.122,2.572),(s*.741,1.122,2.59),.125,'warm-paused-lamp',32)
  m.beam('side mirror curved support',(s*.895,1.68,1.59),(s*1.011,1.84,1.69),.025,.026,D)
  B(m,'rectangular mirror rolled housing',(s*1.012,1.86,1.69),(.051,.147,.058),D,.007)
  B(m,'inset rear-facing mirror plate',(s*1.012,1.86,1.65),(.047,.126,.013),M,.005)
 horizontal_bumper(m,2.97)
 B(m,'front registration plate mount',(0,.759,3.022),(.43,.14,.019),D,.004)
 B(m,'front registration plate ivory face',(0,.759,3.035),(.392,.106,.009),'station-cap-dressed-stone',.002)

 for i in range(9):
  x=-1.02+(i+.5)*2.04/9;B(m,'weathered timber cargo floorboard',(x,.944,-1.28),(2.04/9-.007,.069,3.62),woods[(i*3)%5],.008)
 for z in np.linspace(-2.83,.35,6):B(m,'cargo underfloor steel bearer',(0,.81475,z),(2.0,.1895,.11),D,.016)
 for s in [-1,1]:
  for z in np.linspace(-3.02,.45,5):
   B(m,'painted cargo stake',(s*1.0,1.27,z),(.079,.90,.084),GD,.012)
   B(m,'stake upper pressed cap',(s*1.0,1.715,z),(.09,.02,.093),D,.008)
   for yy in [1.11,1.36,1.62]:
    rod(m,'dark individual iron cargo stake bolt',(s*1.040,yy,z),(s*1.048,yy,z),.022,M,8)
  for j,y in enumerate([1.15,1.37,1.59]):


   B(m,'weathered timber sideboard inner face',(s*.954,y,-1.278),(.029,.205,3.56),woods[(j*2+(1 if s>0 else 3))%5],.007)
   B(m,'worn olive exterior painted timber sideboard',(s*.982,y,-1.278),(.027,.198,3.553),'cargo-faded-olive-paint-on-timber',.005)

 for j in range(4):
  yy=.46+j*.116
  B(m,'lowered cargo access tailboard individual plank',(0,yy,-3.106),(1.91,.11,.049),woods[(j*2+3)%5],.009)
 for e in [-1,1]:
  m.beam('tailboard retaining side cable',(e*.956,1.55,-3.02),(e*.956,.458,-3.13),.014,.018,D)
  B(m,'tailboard dipped side metal strap',(e*.90,.65,-3.135),(.052,.45,.027),D,.006)
 for y in [1.14,1.38,1.62,1.86,2.10]:B(m,'cab protection front headboard',(0,y,.51),(1.91,.19,.056),woods[int((y*11))%5],.009)
 for s in [-1,1]:
  B(m,'tail lamp metal housing',(s*.80,.78,-3.138),(.13,.10,.035),D,.008)
  B(m,'red tail reflector lens',(s*.80,.78,-3.163),(.096,.066,.015),'sports-red',.005)




 cmats=['produce-crate-oxidized-brown','produce-crate-faded-green','produce-crate-faded-cobalt','produce-crate-mustard']
 for ix,z in enumerate([.19,-.37,-.93,-1.49,-2.05]):
  for j,x in enumerate([-.66,-.05,.58]):
   number=[1,2,1,2,1][(ix+j*2)%5]
   if ix==3 and j==0:number=3
   for stack in range(number):
    mat=cmats[(ix*2+j+stack)%4];w=.495+float(rng.uniform(-.012,.017));length=.478+float(rng.uniform(-.012,.018));h=.294;yo=.9785+stack*.294;yc=yo+h/2
    if stack==0 and (ix+j*3)%6==0:

     B(m,'occasional mixed-load wooden produce carton body',(x,yc,z),(w-.036,h-.017,length-.036),woods[(ix+j)%5],.008)
     for ss in [-1,1]:
      for tt in [-1,1]:B(m,'wooden carton corner reinforcing brace',(x+ss*(w/2-.027),yc,z+tt*(length/2-.027)),(.036,h,.037),woods[(ix+j+2)%5],.006)
     for k in range(3):B(m,'wooden carton distinct top boards',(x,yo+h+.006,z-length/2+(k+.5)*length/3),(w-.025,.015,length/3-.006),woods[(ix+j+k+1)%5],.004)
     continue
    B(m,'vented market crate solid footed base',(x,yo+.023,z),(w,.046,length),mat,.015)
    for ss in [-1,1]:
     for tt in [-1,1]:
      B(m,'vented market crate thick corner kingpost',(x+ss*(w/2-.018),yc,z+tt*(length/2-.018)),(.038,h,.039),mat,.009)
     for top in [yo+.075,yo+h-.021]:
      B(m,'vented crate thick rolled side rails',(x+ss*(w/2-.012),top,z),(.025,.037,length-.036),mat,.007)
      B(m,'vented crate thick rolled end rails',(x,top,z+ss*(length/2-.012)),(w-.075,.037,.024),mat,.006)
     for k in range(3):
      zz=z+(k-1)*length*.23
      B(m,'vented crate open side upright ribs',(x+ss*(w/2-.012),yc,zz),(.025,h-.118,.028),mat,0)
      xx=x+(k-1)*w*.22
      B(m,'vented crate end open ribs',(xx,yc,z+ss*(length/2-.012)),(.029,h-.118,.025),mat,0)
     for yy in [yo+.129,yo+.19]:
      B(m,'vented crate thin horizontal side crossrib',(x+ss*(w/2-.012),yy,z),(.021,.018,length-.077),mat,0)
      B(m,'vented crate thin horizontal end crossrib',(x,yy,z+ss*(length/2-.012)),(w-.095,.018,.021),mat,0)

    if (ix+j+stack)%3==1:B(m,'opaque recessed brown goods and carton liner inside vented crate',(x,yo+.121,z),(w-.115,.159,length-.115),'cargo-endgrain',.008)
 return m

def boxing():
 m=Model('rock-cut-boxing-hall-with-three-deep-barred-window-shafts-and-raised-ring')


 for i in range(34):
  x=-9+(i+.5)*13/34;B(m,'separate hall aged wood floorboard',(x,-.005,-1.20),(13/34-.006,.09,7.40),['hall-floor-board-a','hall-floor-board-b','hall-floor-board-c'][(i*7)%3],.008)
 B(m,'rock ceiling closed slab',(-2.5,4.75,-1.2),(13,.1,7.4),'hall-raw-concrete',.012)
 def wall(x0,x1,z,y0,y1,th=.15):
  if x1-x0<.015 or y1-y0<.015:return
  for a,b,mat in [(y0,min(y1,1.3),'training-teal'),(max(y0,1.3),y1,'hall-wall-moss-plaster')]:
   if b-a>.004:B(m,'closed painted hall masonry wall',((x0+x1)/2,(a+b)/2,z),(x1-x0-.002,b-a-.002,th),mat,.003)

 wall(-9,-3.9,-4.85,0,4.7);wall(-1.9,4,-4.85,0,4.7);wall(-3.9,-1.9,-4.85,2.6,4.7)
 for x in [-8.93,3.93]:
  B(m,'side rock cut dado',(x,.65,-1.2),(.13,1.298,7.14),'training-teal',.003);B(m,'side rock cut plaster',(x,3.0,-1.2),(.13,3.398,7.14),'hall-wall-moss-plaster',.003)
 cursor=-9
 for x in [-7,-2.5,2]:
  wall(cursor,x-.8,2.45,0,4.7);wall(x-.8,x+.8,2.45,0,1.9);wall(x-.8,x+.8,2.45,3.6,4.7);cursor=x+.8

  B(m,'deep mineral shaft sill',(x,1.85,5.17),(1.598,.1,5.40),'dark-wet-stone',.008)
  B(m,'deep mineral shaft lintel',(x,3.65,5.17),(1.598,.1,5.40),'old-concrete',.008)
  for s in [-1,1]:
   B(m,'deep shaft side return',(x+s*.85,2.75,5.17),(.10,1.70,5.40),'dark-wet-stone',.008)
  B(m,'inside worn timber window sill',(x,1.868,2.30),(1.69,.063,.30),'old-mahogany',.015)
  for j in range(1,7):
   xx=x-.8+j*1.6/7;rod(m,'vertical protective window bars',(xx,1.90,2.65),(xx,3.60,2.65),.021,'black-iron',10)
  for yy in [2.40,3.35]:rod(m,'horizontal shaft bars',(x-.79,yy,2.675),(x+.79,yy,2.675),.019,'black-iron',10)
 wall(cursor,4,2.45,0,4.7)
 for x in [-3.966,-1.834]:B(m,'doorway wood frame uprights',(x,1.34,-4.60),(.13,2.68,.38),'aged-bronze',.012)
 B(m,'doorway wooden lintel',(-2.9,2.67,-4.60),(2.21,.14,.38),'old-mahogany',.012)

 for x in [-5.6,3.1]:
  B(m,'structural ceiling girder lower flange',(x,4.38,-1.2),(.23,.06,7.22),'black-iron',.006);B(m,'structural ceiling girder vertical web',(x,4.55,-1.2),(.075,.27,7.22),'deep-steel',.006);B(m,'structural ceiling girder top flange',(x,4.69,-1.2),(.23,.06,7.22),'black-iron',.006)
 for z,r in [(2.2,.07),(2.02,.04),(-4.6,.05)]:rod(m,'roof service pipe',(-8.95,4.45,z),(3.95,4.45,z),r,'weathered-zinc',14)

 X=-.49;Z=-1.18;O=2.82
 B(m,'raised ring structural timber pedestal',(X,.15,Z),(2*O,.20,2*O),'hall-floor-board-a',.018)
 B(m,'worn canvas ring apron and deck',(X,.27,Z),(2*O+.04,.06,2*O+.04),'sports-canvas',.018)
 for sx in [-1,1]:
  for sz in [-1,1]:B(m,'concealed deck bearing support pad',(X+sx*(O-.15),.045,Z+sz*(O-.15)),(.18,.01,.18),'blackened-steel',.008)
 for s in [-1,1]:
  for t in [-1,1]:
   x=X+s*2.66;z=Z+t*2.66;colour='sports-red'if s==t else 'sports-blue'
   rod(m,'ring corner upright',(x,.30,z),(x,1.75,z),.058,colour,18)
   B(m,'padded corner cushion',(x-s*.10,.83,z-t*.1),(.17,.87,.17),colour,.032)
   rod(m,'corner turnbuckle sleeve',(x-s*.10,.39,z-t*.10),(x-s*.10,.47,z-t*.10),.071,'machined-steel',12)
 for i,y in enumerate([.75,1.15,1.55]):
  mat=['sports-canvas','sports-red','sports-canvas'][i]
  for e in [-1,1]:
   rod(m,'three horizontal training ring ropes',(X-2.57,y,Z+e*2.60),(X+2.57,y,Z+e*2.60),.018,mat,10)
   rod(m,'three horizontal training ring ropes',(X+e*2.60,y,Z-2.57),(X+e*2.60,y,Z+2.57),.018,mat,10)
 B(m,'fixed ring access step',(X-O-.275,.095,Z),(.55,.11,1.40),'hall-floor-board-b',.012)

 for x,z,k in [(-7.7,.9,1),(-6.4,1.1,.85),(-7.6,-.9,1.1)]:
  y=1.15;L=1.15*k
  profile_y(m,'padded rounded leather bag stitched curved training weight',(x,z),[(y,.105),(y+.028,.15),(y+.065,.179),(y+L*.49,.185),(y+L-.063,.175),(y+L-.025,.15),(y+L,.125)],'hall-leather-aged-tan' if k>1 else 'hall-leather-aged',28)
  annulus(m,'repair band on heavy bag',(x,y+L*.42,z),(x,y+L*.42+.13,z),.183,.191,'sports-canvas',28)
  for j in range(3):
   a=j*2*math.pi/3;rod(m,'hanging bag rigging',(x+.13*math.cos(a),y+L,z+.13*math.sin(a)),(x,y+L+.36,z),.008,'machined-steel',8)
  rod(m,'fixed overhead bag suspension cable',(x,y+L+.36,z),(x,4.62,z),.009,'machined-steel',10)

 for x in [-6.3,-1.1,3]:
  rod(m,'ceiling light housing pendant',(x,4.25,-.1),(x,4.52,-.1),.12,'black-iron',18)
  rod(m,'closed warm frosted lamp shade',(x,4.17,-.1),(x,4.25,-.1),.20,'warm-paused-lamp',24)


 lockers=['hall-locker-dark-green','hall-locker-blue-green','hall-locker-dark-olive']
 for i in range(6):
  l=-1.7+i*.62;z=-l;mat=lockers[(i*2)%3]
  B(m,'end-wall steel locker case',(-8.71,.925,z),(.40,1.75,.58),mat,.016)
  B(m,'raised locker door face',(-8.493,.925,z),(.035,1.675,.535),mat,.009)
  for k in range(4):B(m,'individual locker dark ventilation recess',(-8.472,1.51+k*.05,z),(.009,.015,.32),'blackened-steel',.002)
  B(m,'locker inset steel grab handle',(-8.467,1.01,z+.16),(.023,.12,.035),'machined-steel',.005)
  for dz in [-.18,.18]:B(m,'separate locker foot bearing floor',(-8.71,.044,z+dz),(.29,.008,.13),'blackened-steel',.004)

 for z in [-1.3,1.7]:B(m,'locker end bench support leg',(-8.08,.23,z),(.24,.38,.06),'blackened-steel',.009)
 B(m,'locker end wall bench seat',(-8.085,.445,.2),(.32,.05,3.40),'hall-floor-board-c',.014)

 for x in [-3.4,-5.0]:B(m,'ring-side seating bench support leg',(x,.22,1.9),(.08,.36,.28),'hall-floor-board-a',.008)
 B(m,'ring-side wall seating bench',(-4.2,.425,1.9),(2,.05,.34),'hall-floor-board-b',.014)
 for x,z in [(2.7,1.6),(-3.4,1.7)]:

  annulus(m,'open period service bucket wall',(x,.055,z),(x,.32,z),.137,.153,'weathered-zinc',24)
  rod(m,'bucket recessed closed base',(x,.041,z),(x,.066,z),.145,'weathered-zinc',24)
  annulus(m,'bucket turned rim',(x,.315,z),(x,.327,z),.138,.16,'machined-steel',24)
 return m
if __name__=='__main__':
 rows=[export(m())for m in (pumps,lorry,boxing)];(OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['triangles'],r['bounds'],r['bytes'])for r in rows])
