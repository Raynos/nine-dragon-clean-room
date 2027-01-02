"""Procedural static local visual geometry for market boat and scrap lookout."""
import math,json,hashlib,collections
import numpy as np
from generic_mesh import Model,OUT,MAT,export,unit
MAT.update({
'boat-wet-jade':((.105,.24,.16),.71,.15,'painted-timber-v2'),
'boat-wet-painted-hull':((1.,1.,1.),.77,.04,'painted-timber-v2'),
'boat-jade-sea-worn':((.068,.16,.119),.72,.11,'coach-paint-v2'),
'boat-wet-strake-dark':((.036,.079,.060),.76,.1,'long-timber-v2'),
'boat-tarred-wood':((.08,.052,.031),.84,0,'long-timber-v2'),
'boat-plank-honey':((.29,.17,.081),.83,0,'long-timber-v2'),
'boat-plank-teak':((.24,.135,.061),.88,0,'long-timber-v2'),
'boat-plank-grey':((.23,.197,.141),.88,0,'long-timber-v2'),
'boat-plank-warm':((.34,.213,.112),.81,0,'long-timber-v2'),
'boat-bamboo-honey':((.43,.277,.106),.74,0,'long-timber-v2'),
'boat-bamboo-dark':((.24,.147,.058),.82,0,'long-timber-v2'),
'boat-mat-amber':((.46,.31,.145),.90,0,'reed-mat'),
'boat-mat-aged':((.36,.255,.133),.92,0,'reed-mat'),
'boat-reed-wicker':((.44,.27,.098),.87,0,'reed-mat'),
'boat-rope-fibre':((.27,.196,.111),.92,0,'reed-mat'),
'boat-iron-black':((.078,.08,.063),.75,.60,'oxidized-cast-wheel'),
'boat-iron-bolt':((.264,.266,.209),.66,.68,'metal'),
'boat-luminous-gold':((.81,.43,.095),.88,0,'canvas'),
'boat-luminous-coral':((.68,.14,.055),.86,0,'canvas'),
'luminous-market-amber':((.82,.42,.09),.83,0,'canvas'),
'luminous-market-red':((.78,.19,.08),.84,0,'canvas'),
'luminous-market-jade':((.18,.64,.38),.84,0,'canvas'),
'fish-silver':((.43,.52,.53),.34,.35,'fish-skin'),
'fish-silver-dark':((.24,.36,.39),.39,.3,'fish-skin'),
'fish-dorsal-blue':((.106,.19,.23),.52,.14,'fish-skin'),
'fish-fin-slate':((.19,.26,.265),.60,.08,'fish-skin'),
'fish-eye-black':((.012,.017,.016),.35,.11,'soft-rubber-v2'),
'produce-leaf-olive':((.13,.26,.063),.88,0,'mineral'),
'produce-leaf-green':((.085,.23,.052),.85,0,'mineral'),
'produce-lime-green':((.17,.32,.062),.76,0,'mineral'),
'produce-lime-yellow':((.30,.47,.095),.77,0,'mineral'),
'scrap-core-mixed':((1.,1.,1.),.94,.18,'scrap-packed-mosaic'),
'scrap-core-rust-dark':((.73,.72,.70),.96,.14,'scrap-packed-mosaic'),
'scrap-rust-copper':((.71,.63,.55),.78,.55,'oxidized-cast-wheel'),
'scrap-rust-heavy':((.57,.55,.48),.81,.55,'oxidized-cast-wheel'),
'scrap-old-iron':((.34,.37,.35),.82,.65,'weathered-salvage'),
'scrap-gray-steel':((.68,.70,.66),.78,.71,'oxidized-cast-wheel'),
'scrap-olive-paint':((.091,.121,.081),.75,.43,'coach-paint-v2'),
'scrap-red-paint':((.165,.076,.053),.76,.45,'coach-paint-v2'),
'scrap-mustard-paint':((.163,.121,.056),.82,.37,'coach-paint-v2'),
'scrap-blue-paint':((.058,.094,.116),.81,.43,'coach-paint-v2'),
'scrap-tyre':((.021,.024,.023),.91,0,'soft-rubber-v2'),
'scrap-cast-rim':((.58,.49,.38),.75,.7,'oxidized-cast-wheel'),
'scrap-cast-rim-edge':((.66,.60,.51),.69,.72,'oxidized-cast-wheel'),
'scrap-cast-hub':((.59,.60,.54),.69,.77,'oxidized-cast-wheel'),
'scrap-oxide-bracing':((.53,.44,.23),.80,.58,'oxidized-cast-wheel'),
'scrap-capped-plate':((.76,.68,.56),.80,.65,'oxidized-cast-wheel'),
'scrap-dark-fastener':((.28,.30,.28),.72,.67,'oxidized-cast-wheel'),
'luminous-scrap-ember':((.71,.16,.03),.88,0,'mineral'),
'cold-scrap-coal':((.043,.035,.027),.94,0,'mineral'),
})
def B(m,role,c,d,mat,b=.014,angle=0):m.box(role,c,d,mat,b,angle)
def loop(m,role,rings,mat,closed=False):
 V=np.asarray(rings,float);J,N,C=V.shape;V=V.reshape(-1,3);F=[]
 if not closed:
  # Radial caps with true interior center vertex; avoids long thin fan on a broad rim.
  ca=len(V);cb=ca+1;V=np.vstack([V,np.mean(V[:N],0),np.mean(V[(J-1)*N:J*N],0)])
  for i in range(N):
   k=(i+1)%N;F.extend([(ca,k,i),(cb,(J-1)*N+i,(J-1)*N+k)])
 for j in range(J if closed else J-1):
  a=j*N;b=((j+1)%J)*N
  for i in range(N):
   k=(i+1)%N;F.extend([(a+i,a+k,b+k),(a+i,b+k,b+i)])
 vol=sum(np.dot(V[a],np.cross(V[b],V[c]))for a,b,c in F)/6
 if vol<0:F=[(a,c,b)for a,b,c in F];vol=-vol
 e=collections.Counter((t[i],t[(i+1)%3])for t in F for i in range(3))
 assert all(q==1 and e.get((b,a),0)==1 for (a,b),q in e.items()) and vol>1e-9,role
 assert all(np.linalg.norm(np.cross(V[b]-V[a],V[c]-V[a]))>1e-10 for a,b,c in F),role
 m.parts.append((role,V,F,mat,vol))
def rod(m,role,a,b,r,mat,n=12):
 a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0]if abs(u[1])<.9 else [1,0,0]));w=np.cross(u,v)
 loop(m,role,[[p+r*(v*math.cos(k*math.tau/n)+w*math.sin(k*math.tau/n))for k in range(n)]for p in [a,b]],mat)
def lathe(m,role,center,profile,mat,n=24,axis='y',turn=0.,closed=False):
 # profile = [(axial offset,radius),...] axis y or z; local rotation around Y for upright wheel.
 x,y,z=center;c=math.cos(turn);s=math.sin(turn);rings=[]
 for a,r in profile:
  rr=[]
  for k in range(n):
   th=k*math.tau/n;cx=r*math.cos(th);cy=r*math.sin(th)
   q=(cx,a,cy)if axis=='y'else(cx,cy,a)
   rr.append((x+c*q[0]+s*q[2],y+q[1],z-s*q[0]+c*q[2]))
  rings.append(rr)
 loop(m,role,rings,mat,closed)
def curved_tube(m,role,points,r,mat,n=10,closed=False):
 qs=np.asarray(points,float);rings=[];prev=None
 for i,p in enumerate(qs):
  tangent=unit(qs[(i+1)%len(qs)]-qs[(i-1)%len(qs)])if closed else unit(qs[min(len(qs)-1,i+1)]-qs[max(0,i-1)])
  if prev is None:side=unit(np.cross(tangent,[0,1,0]if abs(tangent[1])<.85 else [1,0,0]))
  else:
   q=prev-tangent*np.dot(prev,tangent)
   side=unit(q)if np.linalg.norm(q)>1e-6 else unit(np.cross(tangent,[0,1,0]if abs(tangent[1])<.85 else [1,0,0]))
   if np.dot(side,prev)<0:side=-side
  up=np.cross(tangent,side);prev=side
  rings.append([p+r*(side*math.cos(k*math.tau/n)+up*math.sin(k*math.tau/n))for k in range(n)])
 loop(m,role,rings,mat,closed)
def frame_disc(m,role,c,r0,r1,thick,mat,n=32,axis='y',turn=0):
 lathe(m,role,c,[(-thick/2,r0),(-thick/2,r1),(thick/2,r1),(thick/2,r0)],mat,n,axis,turn,True)
def sphere(m,role,c,rx,ry,rz,mat,n=12):
 # sphere with capped tiny poles, no degenerate ring
 rings=[]
 for th in np.linspace(-math.pi/2+.08,math.pi/2-.08,9):
  rings.append([(c[0]+rx*math.cos(th)*math.cos(k*math.tau/n),c[1]+ry*math.sin(th),c[2]+rz*math.cos(th)*math.sin(k*math.tau/n))for k in range(n)])
 loop(m,role,rings,mat)
def fish(m,origin,zangle,scale,mat):
 c=math.cos(zangle);s=math.sin(zangle)
 def tr(v):x,y,z=v;return (origin[0]+(x*c-z*s)*scale,origin[1]+y*scale,origin[2]+(x*s+z*c)*scale)
 rings=[]
 for zz,rx,ry in [(-.13,.015,.018),(-.09,.04,.026),(-.02,.055,.033),(.055,.043,.028),(.105,.025,.020),(.135,.008,.009)]:
  rings.append([tr((rx*math.cos(k*math.tau/12),ry*math.sin(k*math.tau/12),zz))for k in range(12)])
 loop(m,'smooth contoured fish silver body',rings,mat)
 # tail true closed thin fan; fin at dorsal.
 for sign in [-1,1]:
  pp=[(0,0,-.114),(sign*.055,0,-.185),(0,0,-.154)]
  loop(m,'fish tapered tail fin',[[tr((x,y+d,z))for x,y,z in pp]for d in (-.004,.004)],'fish-fin-slate')
 for e in [-1,1]:
  p0=tr((e*.028,.012,.081));p1=tr((e*.031,.012,.081));rod(m,'fish small dark eye',p0,p1,.008*scale,'fish-eye-black',8)
def basket(m,c,full,seed):
 x,y,z=c;mat='boat-reed-wicker';rng=np.random.default_rng(seed)
 # Actual open mouth, closed woven vessel shell with a separate overlapping bottom.
 lathe(m,'smooth basket round open woven body',(x,y,z),[(.018,.176),(.04,.20),(.22,.254),(.29,.254),(.29,.229),(.22,.23),(.04,.172),(.018,.151)],mat,32,'y',0,True)
 lathe(m,'woven basket solid floor',(x,y,z),[(.012,.158),(.034,.174)],mat,28)
 frame_disc(m,'braided real basket open rim',(x,y+.294,z),.226,.269,.037,'boat-bamboo-dark',36)
 for k in range(18):
  a=k*math.tau/18;rod(m,'individual basket vertical cane',(x+.191*math.cos(a),y+.035,z+.191*math.sin(a)),(x+.252*math.cos(a),y+.285,z+.252*math.sin(a)),.010,'boat-bamboo-honey',6)
 for y0,r in [(.09,.216),(.167,.237),(.243,.253)]:
  frame_disc(m,'basket woven horizontal binding',(x,y+y0,z),r-.006,r+.009,.017,'boat-bamboo-dark',32)
 if full=='fish':
  for k in range(7):
   a=k*math.tau/7;rr=.09+.02*(k%2);fish(m,(x+rr*math.cos(a),y+.255+.018*(k%2),z+rr*math.sin(a)),a+.44,1.,'fish-silver'if k%3 else 'fish-silver-dark')
 elif full=='limes':
  for k in range(10):
   a=k*2.4;rr=.15*math.sqrt((k+.8)/10);sphere(m,'individual lime fruit',(x+rr*math.cos(a),y+.249+.02*(k%3),z+rr*math.sin(a)),.047,.043,.047,'produce-lime-green'if k%3 else 'produce-lime-yellow',9)
def lantern(m,c,r,mat):
 x,y,z=c;profile=[]
 for k in range(13):
  t=k/12;th=t*math.pi;profile.append((-math.cos(th)*r*1.05,r*(.43+.57*math.sin(th))+(0.003 if k%2 else 0)))
 lathe(m,'smooth rounded lantern folded paper envelope',c,profile,mat,24)
 for k in range(1,12,2):
  yy,rr=profile[k];frame_disc(m,'thin paper lantern rib',(x,y+yy,z),rr-.004,rr+.004,.004,'boat-bamboo-honey',24)
 for yy in [-r*1.06,r*1.06]:frame_disc(m,'lantern open hardware collar',(x,y+yy,z),r*.32,r*.49,.023,'boat-tarred-wood',20)
 rod(m,'lantern upper cord',(x,y+r,z),(x,y+r+.14,z),.006,'boat-rope-fibre',6)
 rod(m,'lantern lower tassel',(x,y-r,z),(x,y-r-.13,z),.008,'boat-rope-fibre',8)

def boat():
 m=Model('curved-jade-market-fishing-vessel-with-woven-hoop-canopy-and-open-deck')
 L=4.8;W=.75;R=-1;half=L/2;N=28
 def at(z):
  a=abs(z/half);return W*(1-.5*a**5),.10+.42*a**5,-.9+.55*a**6
 zs=np.linspace(-half,half,N+1)
 # broad low solid keel shell taper under water; top stays below the real deck.
 rings=[]
 for z in np.linspace(-half+.025,half-.025,N+1):
  w,ri,lo=at(z);rings.append([(-w*.70,lo+.04,z),(-w*.78,lo+.11,z),(-w*.89,-.078,z),(w*.89,-.078,z),(w*.78,lo+.11,z),(w*.70,lo+.04,z)])
 loop(m,'smooth boat hull closed underside keel',rings,'boat-wet-strake-dark')
 # Closed longitudinal inner/outer side shells, vary rim and raised ends exactly.
 for e in [-1,1]:
  rings=[]
  for z in zs:
   w,ri,lo=at(z)
   rings.append([(e*w*.78,lo,z),(e*w,ri,z),(e*(w-.048),ri,z),(e*(w*.78-.033),lo+.030,z)])
  loop(m,'smooth boat hull continuous curved side shell',rings,'boat-wet-painted-hull')
  for band in range(3):
   # Real gently overlapping painted timber strakes follow the hull profile.
   rings=[]
   for z in np.linspace(-half+.019+band*.002,half-.019-band*.002,N+1):
    w,ri,lo=at(z);a=band/3;b=(band+1)/3
    xa=w*(.78+.22*a)+.014;xb=w*(.78+.22*b)+.012;ya=lo+(ri-lo)*a+.012;yb=lo+(ri-lo)*b-.008
    rings.append([(e*xa,ya,z),(e*xb,yb,z),(e*(xb-.015),yb,z),(e*(xa-.015),ya,z)])
   loop(m,'smooth boat hull worn separate longitudinal painted strake',rings,['boat-wet-strake-dark','boat-jade-sea-worn','boat-wet-painted-hull'][band])
  points=[(e*(at(z)[0]-.018),at(z)[1],z)for z in zs]
  curved_tube(m,'smooth thick curved tubing rounded timber gunwale',points,.038,'boat-tarred-wood',10)
  points=[(e*(at(z)[0]*.918+.013),at(z)[2]+.47*(at(z)[1]-at(z)[2]),z)for z in zs]
  curved_tube(m,'smooth thick curved tubing long worn side rubbing rail',points,.023,'boat-tarred-wood',8)
 for z,e in [(-half,-1),(half,1)]:
  w,ri,lo=at(z)
  v=[(-w*.78,lo,z-e*.024),(w*.78,lo,z-e*.024),(w,ri,z-e*.024),(-w,ri,z-e*.024),(-w*.78,lo,z+e*.008),(w*.78,lo,z+e*.008),(w,ri,z+e*.008),(-w,ri,z+e*.008)]
  m.solid('closed tapered curved hull end transom',v,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'boat-wet-painted-hull')
  B(m,'solid tarred hardwood end timber',(0,ri,z),(2*w+.015,.085,.078),'boat-tarred-wood',.022)
 # True timber planks, local y=0 deck. Keep the opposite traffic side open.
 wms=['boat-plank-honey','boat-plank-teak','boat-plank-grey','boat-plank-warm']
 for k,z in enumerate(np.arange(-half+.27,half-.23,.216)):
  w=at(z)[0]-.065
  B(m,'each separate tapered weathered deck plank',(0,-.03,z),(2*w,.060,.210),wms[(k*7)%4],.008)
  for e in [-1,1]:
   rod(m,'visible dark deck fastening nail',(e*(w-.045),-.001,z),(e*(w-.045),.006,z),.009,'boat-iron-black',6)
 # Curved woven mat canopy from z=-2.05 to -0.35: open toward the middle.
 far=-2.05;near=-.35;span=near-far
 def arch(a,outer=0):
  return ((W-.07+outer)*math.cos(a),.12+(math.sin(a)**.8)*(1.50+outer))
 for k in range(5):
  z0=far+k*span/5+.004;z1=far+(k+1)*span/5-.004;rings=[]
  for a in np.linspace(0,math.pi,28):
   x,y=arch(a,.009);xx,yy=arch(a,-.013)
   rings.append([(x,y,z0),(x,y,z1),(xx,yy,z1),(xx,yy,z0)])
  loop(m,'smooth curved reed canopy individual thick woven mat field',rings,'boat-mat-amber'if k%3 else 'boat-mat-aged')
 # Five load-bearing continuous bamboo hoops and thin lashings, not textured lines alone.
 for k in range(6):
  z=far+k*span/5
  points=[(*arch(a,.022),z)for a in np.linspace(0,math.pi,32)]
  curved_tube(m,'smooth thick curved tubing structural bamboo canopy hoop',points,.022 if k in (0,5)else .016,'boat-bamboo-honey',10)
  for e in [-1,1]:
   x=e*(W-.066);B(m,'roof hoop seated hardwood socket',(x,.087,z),(.077,.142,.070),'boat-tarred-wood',.009)
   for dy in [.145,.182]:frame_disc(m,'rope lashing around bamboo spring foot',(x,dy,z),.019,.029,.026,'boat-rope-fibre',12)
 # longitudinal bamboo purlins on inner roof; clear open passage.
 for a in np.linspace(.25,math.pi-.25,6):
  x,y=arch(a,-.017);rod(m,'longitudinal canopy bamboo purlin',(x,y,far),(x,y,near),.014,'boat-bamboo-dark',8)
 rod(m,'slender stern lantern mast',(-.646,-.045,1.60),(-.646,1.98,1.60),.029,'boat-tarred-wood',12)
 rod(m,'lantern head cantilever',(-.646,1.98,1.60),(-.51,2.03,1.63),.025,'boat-tarred-wood',10)
 lantern(m,(-.51,1.625,1.63),.15,'luminous-market-red')
 rod(m,'canopy lantern hanging support',(0,1.64,-.36),(0,1.52,-.24),.014,'boat-bamboo-dark',8)
 lantern(m,(0,1.42,-.24),.15,'luminous-market-jade')
 for k,(z,kind) in enumerate([(1.24,'fish'),(.72,'fish'),(.20,'limes')]):basket(m,(-.378,.0,z),kind,90+k)
 for z in [-2.18,2.17]:
  for e in [-1,1]:
   w=at(z)[0]
   lathe(m,'small closed mooring timber bollard',(e*(w-.10),at(z)[1]-.075,z),[(0,.034),(.04,.042),(.17,.040),(.184,.032)],'boat-tarred-wood',12)
 # Coiled local mooring rope behind raised bow; no floating external rigging.
 for j in range(3):
  rr=.145-j*.027;points=[(.30+rr*math.cos(k*math.tau/24),.034+j*.016,1.91+rr*.68*math.sin(k*math.tau/24))for k in range(24)]
  curved_tube(m,'smooth thick curved tubing mooring rope coil',points,.013,'boat-rope-fibre',8,True)
 return m

def scrap():
 m=Model('eleven-step-salvage-hill-and-six-spoke-cast-flywheel-lookout')
 rng=np.random.default_rng(1188);r=5.7;high=9.4;top=10.;plate=1.35
 def out(y):return r*(1-y/11.)
 # One closed tapered supporting heap, a deliberately irregular but bounded non-conical shell.
 rings=[];N=40
 for j,y in enumerate([-.003,.40,1.35,2.43,3.55,4.65,5.75,6.87,7.96,8.89,9.4]):
  rr=5.82 if j==0 else 1.08 if j==10 else out(y)*(.96+.04*(j%2))
  ring=[]
  for k in range(N):
   a=k*math.tau/N;q=rr*(1+.060*math.sin(a*7+j*.91)+.037*math.sin(a*13-j*.5)+.026*math.sin(a*23+j*1.5))
   yy=y if j in (0,10) else y+.09*math.sin(a*5+j*.82)+.035*math.cos(a*11-j*.62)
   ring.append([q*math.sin(a),yy,q*math.cos(a)])
  rings.append(ring)
 loop(m,'rough closed tapered scrap supporting core',rings,'scrap-core-mixed')
 steps=[];a=-62.
 for k in range(11):
  rr=6.7+(2.7-6.7)*k/10;th=math.radians(a);steps.append((rr*math.sin(th),rr*math.cos(th),.9*(k+1),th));a+=2.3/rr*180/math.pi
 def vis_clear(x,y,z,span=.4):
  for X,Z,Y,th in steps:
   if abs(y-Y)<1.1 and math.hypot(x-X,z-Z)<1.38+span:return False
  if y>8.4 and math.hypot(x,z)<1.60+span:return False
  return True
 paint=['scrap-rust-heavy','scrap-old-iron','scrap-gray-steel','scrap-rust-copper','scrap-olive-paint','scrap-red-paint','scrap-mustard-paint','scrap-blue-paint']
 made=0;tries=0
 while made<330 and tries<3300:
  tries+=1;y=float(.30+(high-.65)*rng.random()**1.25);a=float(rng.uniform(0,math.tau));q=out(y)*float(rng.uniform(1.015,1.13));x=q*math.sin(a);z=q*math.cos(a);sz=float(rng.uniform(.50,1.23))
  if not vis_clear(x,y,z,sz*.55):continue
  partstart=len(m.parts);mat=paint[int(rng.choice(len(paint),p=[.25,.20,.16,.15,.08,.06,.05,.05]))];kind=int(rng.integers(0,10));th=float(rng.uniform(0,math.tau))
  if kind<=2:
   # bent corrugated pressed panel, fitted locally to mound tangent and slope
   n=7;R=[]
   u=np.array([math.cos(a),0,-math.sin(a)]);v=unit([math.sin(a)*.46,-.88,math.cos(a)*.46]);normal=unit(np.cross(u,v));center=np.array([x,y,z]);length=sz*.88;width=sz*.70
   for i in range(n):
    t=-width/2+i*width/(n-1);h=.024*math.sin(i*math.pi*.84)+.035*math.sin(i*.8+th);p=center+u*t+normal*h
    R.append([p-v*length/2,p+v*length/2,p+v*length/2-normal*.025,p-v*length/2-normal*.025])
   loop(m,'real curved corrugated salvaged sheet',R,mat)
  elif kind in (3,4):
   # twisted heavy pipe/bent conduit with capped continuous section
   direction=unit([math.cos(th),float(rng.uniform(-.42,.42)),math.sin(th)]);p=np.array([x,y,z]);end=p+direction*sz;mid=p+direction*sz*.55+np.array([0,.09,0])
   curved_tube(m,'smooth thick curved tubing bent salvage pipe',[p,mid,end],.035+sz*.035,mat,8)
  elif kind in (5,6):
   # dark plate angle iron with irregular edge and separate rivet corners
   B(m,'worn compressed scrap steel panel',(x,y,z),(sz*.85,.075+sz*.08,sz*.62),mat,.018,th)
   if kind==6:
    for i in [-1,1]:B(m,'salvage sheet seam curled edge',(x+math.cos(th)*i*sz*.24,y+.065,z+math.sin(th)*i*sz*.24),(.035,.046,sz*.53),'scrap-old-iron',.006,th)
  elif kind==7:
   # actual ring tyre on angled but locally flat bed; closed annular profile.
   sr=sz*.40+.09;lathe(m,'smooth shaped tyre discarded annular rubber',(x,y,z),[(-.065,sr*.62),(-.065,sr*.89),(-.038,sr),(.043,sr),(.065,sr*.89),(.065,sr*.62)],'scrap-tyre',20,'y',0,True)
  elif kind==8:
   # distinct rusty frame loop
   points=[(x+math.cos(k*math.tau/16)*sz*.36,y+math.sin(k*math.tau/16)*sz*.31,z+.03*math.sin(a))for k in range(16)]
   curved_tube(m,'smooth thick curved tubing discarded rolled steel loop',points,.026,mat,7,True)
  else:
   d=unit([math.cos(th),float(rng.uniform(-.35,.35)),math.sin(th)])
   p=np.array([x,y,z]);m.beam('salvaged heavy channel web',p-d*sz/2,p+d*sz/2,.085,.20,mat)
  ymin=min(float(part[1][:,1].min()) for part in m.parts[partstart:])
  if ymin<.004:
   for part in m.parts[partstart:]:part[1][:,1]+=.004-ymin
  made+=1
 assert made==330
 for k,(x,z,Y,th) in enumerate(steps):
  h=1.12;turn=-th;mat=paint[(k*3)%len(paint)];base=max(0.,Y-.90)
  # Compressed salvage bales with individual pressed corrugations and binders.
  nn=max(1,round(base/.83))
  for j in range(nn):
   if base<.08:break
   lo=base*j/nn+.0045*(k+1)*math.sin(math.pi*j/nn);hi=base*(j+1)/nn+.0045*(k+1)*math.sin(math.pi*(j+1)/nn)
   if j==nn-1:hi+=.009+.00075*k
   baleMat=paint[(k+j*3)%4] if (k+j)%5!=0 else paint[4+((k+j)%4)]
   dx=.024*math.sin(k+j*.77);dz=.021*math.cos(j*1.2+k);bx=x+dx;bz=z+dz
   bw=1.81+.055*math.sin(j*.93+k*.46);bl=1.83+.038*math.cos(j*.88-k)
   B(m,'stacked compressed metal bale route support',(bx,(lo+hi)/2,bz),(bw,hi-lo,bl),baleMat,.065,turn)
   # Shallow jagged iron stampings embedded into irregular salvage bales, no broad co-planar face.
   for face in [-1,1]:
    for kf in range(3):
     q=[-.56,.0,.56][kf]+float(rng.uniform(-.06,.06));rr=(bl/2-.008)*face
     XX=bx+q*math.cos(turn)-rr*math.sin(turn);ZZ=bz+q*math.sin(turn)+rr*math.cos(turn)
     hh=max(.055,(hi-lo)*float(rng.uniform(.24,.53)))
     yy=(lo+hi)/2+float(rng.uniform(-.12,.12))*(hi-lo)
     B(m,'individually crushed layered metal scraps on bale face',(XX,yy,ZZ),(.22+float(rng.uniform(.05,.16)),hh,.074+float(rng.uniform(.006,.05))),paint[int(rng.choice(8,p=[.20,.19,.15,.17,.10,.06,.06,.07]))],.012,turn+float(rng.uniform(-.07,.07)))
     if kf==1:
      rod(m,'crushed bundle bent side binding pin',(XX-.08,yy-.08,ZZ),(XX+.09,yy+.06,ZZ+.045),.018,'scrap-gray-steel',6)

   for b in [-.57,.53]:
    xx=x+b*math.cos(turn);zz=z+b*math.sin(turn)
    B(m,'pressed bale transverse steel binding',(xx,(lo+hi)/2,zz),(.055,hi-lo-.006,1.91),'scrap-old-iron',.006,turn)
   # Dark pressed seam plate on random sides; avoid top surface plane.
   for j2 in range(3):
    wx=[-.54,0.,.54][j2]+float(rng.uniform(-.04,.04));zz0=.965+(.003*j2)
    for e in [-1,1]:
     XX=x+wx*math.cos(turn)-e*zz0*math.sin(turn);ZZ=z+wx*math.sin(turn)+e*zz0*math.cos(turn)
     B(m,'pressed bale vertical corrugation strip',(XX,(lo+hi)/2,ZZ),(.085,hi-lo-.045,.032),'scrap-old-iron',.007,turn)
  typ=k%4
  if typ==0:
   B(m,'flat upper climb step rusty bale',(x,base+(Y-base)/2,z),(2*h,Y-base,2*h),'scrap-rust-heavy',.055,turn)
   for b in [-.59,.55]:
    xx=x+b*math.cos(turn);zz=z+b*math.sin(turn)
    B(m,'flat step top steel strip',(xx,Y-.016,zz),(.060,.030,2.14),'scrap-gray-steel',.008,turn)
  elif typ==1:
   B(m,'flat upper climb step retired cabinet body',(x,(base+Y-.052)/2,z),(2*h,Y-base-.052,2*h),mat,.035,turn)
   for j in range(3):
    yy=base+.15+j*(Y-base-.1)/3
    for e in [-1,1]:
     XX=x-e*.5*math.sin(turn);ZZ=z+e*1.125*math.cos(turn)
     B(m,'retired climb cabinet dark inset drawer',(XX,yy,ZZ),(1.92,.18,.038),'scrap-old-iron',.012,turn)
     rod(m,'retired cabinet visible bent drawer pull',(XX-.13,yy,ZZ+e*.033),(XX+.13,yy,ZZ+e*.033),.018,'scrap-gray-steel',8)
   B(m,'cabinet flat climb top pressed plate',(x,Y-.030,z),(2.19,.06,2.18),'scrap-gray-steel',.012,turn)
  elif typ==2:
   for sx in [-.52,.52]:
    for sz in [-.52,.52]:
     xx=x+sx*math.cos(turn)-sz*math.sin(turn);zz=z+sx*math.sin(turn)+sz*math.cos(turn)
     for j in range(3):
      yy=base+.14+j*.255
      lathe(m,'smooth shaped tyre stack beneath climb plate',(xx,yy,zz),[(-.125,.27),(-.125,.43),(-.095,.49),(.09,.49),(.125,.43),(.125,.27)],'scrap-tyre',24,'y',0,True)
   B(m,'flat upper climb step stacked tyre steel plate',(x,Y-.054,z),(2.24,.108,2.24),mat,.027,turn)
  else:
   lathe(m,'flat upper climb step circular boiler end lid',(x,base,z),[(0,1.10),(.74,1.10),(.86,1.04),(.90,1.03)],'scrap-cast-rim',28)
   for j in range(14):
    q=j*math.tau/14;rod(m,'boiler lid real inset hex fastener',(x+.91*math.cos(q),Y-.038,z+.91*math.sin(q)),(x+.91*math.cos(q),Y-.002,z+.91*math.sin(q)),.034,'scrap-dark-fastener',6)
   for sx in [-.87,.87]:
    for sz in [-.87,.87]:
     xx=x+sx*math.cos(turn)-sz*math.sin(turn);zz=z+sx*math.sin(turn)+sz*math.cos(turn)
     B(m,'boiler step squared corner support',(xx,(base+Y)/2,zz),(.31,Y-base-.012,.31),'scrap-rust-heavy',.015,turn)
 lathe(m,'raised lookout circular supporting collar',(0,0,0),[(8.88,1.44),(9.83,1.44),(9.96,1.35)],'scrap-rust-heavy',48)
 lathe(m,'actual flat circular lookout standing plate',(0,0,0),[(9.95,1.35),(10.0,1.35)],'scrap-capped-plate',64)
 for k in range(16):
  a=k*math.tau/16;xx=1.23*math.cos(a);zz=1.23*math.sin(a)
  rod(m,'edge inset platform rivet',(xx,9.989,zz),(xx,10.002,zz),.037,'scrap-cast-hub',8)
 yaw=math.radians(43);ca=math.cos(yaw);sa=math.sin(yaw);C=np.array([sa*(plate+.35),11.5,ca*(plate+.35)])
 def local(x,y,z):return C+np.array([ca*x+sa*z,y,-sa*x+ca*z])
 radius=1.75
 # Main heavy cast rim, thick rounded tread cross-section; separate narrow true inner flange rows.
 lathe(m,'smooth cast wheel main flanged annular rim',C,[(-.19,1.46),(-.20,1.56),(-.16,1.68),(-.09,1.75),(.09,1.75),(.16,1.68),(.20,1.56),(.19,1.46)],'scrap-cast-rim',80,'z',yaw,True)
 for e in [-1,1]:
  lathe(m,'smooth cast wheel rolled tread edge inside flange',C,[(e*.16,1.51),(e*.222,1.55),(e*.205,1.66),(e*.16,1.68)],'scrap-cast-rim-edge',72,'z',yaw,True)
 lathe(m,'smooth cast wheel central stepped cast hub',C,[(-.29,.23),(-.24,.35),(-.15,.39),(.15,.39),(.24,.35),(.29,.23)],'scrap-cast-hub',48,'z',yaw,False)
 lathe(m,'smooth cast wheel central axle and inset boss',C,[(-.50,.10),(-.47,.15),(-.27,.16),(.27,.16),(.47,.15),(.50,.10)],'scrap-gray-steel',32,'z',yaw)
 for k in range(6):
  a=(k+.5)*math.tau/6;u=np.array([math.sin(a),math.cos(a)]);v=np.array([-u[1],u[0]])
  rings=[]
  for p,w,d in [(.29,.145,.14),(.46,.143,.14),(.86,.118,.112),(1.30,.112,.102),(1.56,.145,.128)]:
   # subtle oval rectangular cross section, continuous taper with softer cast edges
   rings.append([local(*(u*p+v*w*math.cos(q)),d*math.sin(q)) for q in np.linspace(0,math.tau,12,endpoint=False)])
  loop(m,'smooth cast wheel six broad continuously tapered cast spoke',rings,'scrap-cast-rim')
  for e in [-1,1]:
   xx,yy=u*.42;point=local(xx,yy,e*.17);end=local(xx,yy,e*.21)
   rod(m,'cast spoke-root bright inset bolt',point,end,.041,'scrap-gray-steel',8)
 for e in [-1,1]:
  a=local(e*1.3,-2.9,-.25);b=local(e*.5,.60,.36);m.beam('aged splayed ochre wheel wedge bracing',a,b,.115,.14,'scrap-oxide-bracing')
  rod(m,'wedge brace round diagonal tension collar',a+.10*(b-a),a+.30*(b-a),.071,'scrap-gray-steel',10)
  B(m,'cast brace bottom salvage bearing shoe',(a[0],a[1]+.075,a[2]),(.27,.15,.34),'scrap-old-iron',.015,yaw)
 for j,(deg,y,far) in enumerate([(-88,3.4,1.3),(-116,6.2,1.1),(-40,6.6,1.),(22,7.2,.9),(80,8.7,.8)]):
  a=math.radians(deg);to=out(y)*.8+far;x=to*math.sin(a);z=to*math.cos(a)
  p=(x-far*math.sin(a),y-.1,z-far*math.cos(a));q=(x-.12*math.sin(a),y+.34,z-.12*math.cos(a));rod(m,'closed cantilever brazier bearing arm',p,q,.051,'scrap-old-iron',10)
  lathe(m,'brazier solid cast base',(x,y,z),[(.30,.10),(.35,.145)],'scrap-old-iron',20)
  for k in range(9):
   t=k*math.tau/9
   rod(m,'open brazier vertical cage rod',(x+.12*math.cos(t),y+.34,z+.12*math.sin(t)),(x+.26*math.cos(t),y+.71,z+.26*math.sin(t)),.017,'scrap-old-iron',6)
  for yy,rr in [(.33,.13),(.70,.27)]:frame_disc(m,'brazier open circular crown',(x,y+yy,z),rr-.013,rr+.014,.028,'scrap-old-iron',24)
  for k in range(8):
   t=k*2.4;rr=.11*math.sqrt((k+.8)/8);B(m,'individual decorative ember coal',(x+rr*math.cos(t),y+.405+.018*(k%3),z+rr*math.sin(t)),(.07,.075,.06),'luminous-scrap-ember'if k%3 else 'cold-scrap-coal',.009,t)
 return m
if __name__=='__main__':
 rows=[export(fn())for fn in (boat,scrap)];(OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2)+'\n')
 print([(r['file'],r['triangles'],r['components'],r['bytes'],r['bounds'])for r in rows],flush=True)
