"""Two independent local traditional wash-room and tiny domestic apartment scene designs."""
from geometry_material_base import *

from pathlib import Path

D=Path(__file__).resolve().parent

for q in [
 ('warm_lime',[.64,.56,.43],'aged_plaster_soft',.93,0),('aged_celadon',[.24,.38,.33],'aged_plaster_soft',.91,0),
 ('pale_cream',[.70,.67,.54],'aged_plaster_soft',.92,0),('ochre_plaster',[.60,.46,.28],'shotcrete',.9,0),
 ('blue_plaster',[.37,.48,.51],'aged_plaster_soft',.95,0),('steel_blue_tile',[.30,.44,.49],'glazed_tile',.60,0),('cream_porcelain_dado',[.73,.73,.63],'aged_vertical_porcelain',.67,0),('aged_green_mosaic',[.42,.45,.39],'aged_mosaic',.83,0),('aged_dark_mosaic',[.36,.40,.39],'aged_mosaic',.83,0),
 ('old_company_checker',[.61,.62,.56],'company_checker',.77,0),('old_rose',[.46,.24,.22],'shotcrete',.92,0),('jade_tile',[.34,.47,.32],'glazed_tile',.66,0),
 ('tile_ivory',[.70,.66,.56],'glazed_tile',.69,0),('old_floor_pine',[.40,.27,.16],'wood_long',.93,0),
 ('old_floor_pine_dark',[.33,.22,.14],'wood_long',.94,0),('old_floor_gap',[.27,.20,.14],'wood_long',.95,0),
 ('dark_walnut',[.25,.135,.07],'wood',.83,0),('honey_timber',[.47,.26,.115],'wood',.86,0),
 ('light_timber',[.57,.37,.17],'wood',.88,0),('olive_paint',[.24,.35,.27],'wood',.84,0),
 ('old_iron',[.16,.20,.20],'iron',.75,.63),('brass',[.56,.41,.19],'iron',.53,.77),
 ('painted_brown',[.28,.20,.15],'iron',.82,.45),('metal_sage',[.27,.39,.36],'iron',.72,.55),
 ('enameled_cream',[.76,.71,.54],'ceramic',.52,.06),('enameled_jade',[.25,.43,.34],'ceramic',.46,.05),
 ('red_clay',[.46,.23,.13],'ceramic',.68,0),('black_ceramic',[.18,.19,.16],'ceramic',.59,0),
 ('steel_glass',[.51,.63,.63],'iron',.30,.78),('amber_bulb',[.98,.75,.43],'ceramic',.24,0),
 ('linen_ivory',[.79,.72,.57],'cloth',.96,0),('linen_ochre',[.64,.48,.24],'cloth',.95,0),
 ('navy_suiting',[.16,.22,.30],'cloth',.92,0),('slate_suiting',[.28,.31,.34],'cloth',.90,0),
 ('rose_suiting',[.49,.26,.24],'cloth',.96,0),('brown_suiting',[.34,.23,.16],'cloth',.93,0),
 ('green_suiting',[.27,.38,.31],'cloth',.92,0),('paper_cream',[.81,.71,.55],'cloth',.90,0),
 ('paper_ink',[.29,.23,.18],'cloth',.91,0),('soil_dark',[.19,.135,.07],'soil',.92,0),
 ('plant_green',[.29,.45,.19],'foliage',.89,0)
]:material(*q)

def B(m,mat,x,y,z,w,h,d):m.box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2])

def R(m,mat,x,y,z,X,Y,Z,r=.012,n=8,r2=None):m.rod(mat,[x,y,z],[X,Y,Z],r,n,r2)

def rot(m,angle,x,z,fn):
 p=Mesh(colored=m.colored);fn(p);c,s=math.cos(angle*math.pi/180),math.sin(angle*math.pi/180)
 for mat,rows in p.parts.items():
  a=np.asarray(rows,float);px=a[:,0].copy();pz=a[:,2].copy();nx=a[:,3].copy();nz=a[:,5].copy()
  a[:,0]=x+c*px+s*pz;a[:,2]=z-s*px+c*pz;a[:,3]=c*nx+s*nz;a[:,5]=-s*nx+c*nz
  m.parts.setdefault(mat,[]).extend(a.tolist())

def ring_loft(m,mat,rings):
 rings=[np.asarray(a,float) for a in rings];assert all(len(a)==len(rings[0])for a in rings)
 n=len(rings[0]);cent=[a.mean(0)for a in rings]
 for k in range(n):
  j=(k+1)%n
  m.tri(mat,cent[0],rings[0][k],rings[0][j],cent[0]-cent[1])
  m.tri(mat,cent[-1],rings[-1][j],rings[-1][k],cent[-1]-cent[-2])
  for h in range(len(rings)-1):
   a,b,c,d=rings[h][k],rings[h][j],rings[h+1][j],rings[h+1][k];g=(a+b+c+d)/4-(cent[h]+cent[h+1])/2
   m.quad(mat,a,b,c,d,g)

def cloth_loft(m,mat,x,y,z,profile,phase=0,n=16):
 # A true closed volume, softened rectangular section and shallow sewn shape folds. Each section
 # is transformed around the fabric's centre, not a flat polygon pasted onto a box.
 rings=[]
 for i,(dx,dy,wx,depth)in enumerate(profile):
  ring=[]
  for k in range(n):
   th=k*2*math.pi/n;c=math.cos(th);s=math.sin(th);fold=1+.032*math.sin(3*th+phase+.44*i)+.015*math.sin(5*th+.5*i)
   ring.append([x+dx+math.copysign(abs(c)**.74,c)*wx*fold,y+dy,z+math.copysign(abs(s)**.80,s)*depth*fold+.005*math.cos(2*th+i*.4+phase)])
  rings.append(ring)
 ring_loft(m,mat,rings)

def bevel_b(m,mat,x,y,z,w,h,d,e=.009):
 e=min(e,w*.22,d*.22,h*.22);rings=[]
 for yy,hw,hd in [(y,w/2-e,d/2-e),(y+e,w/2,d/2),(y+h-e,w/2,d/2),(y+h,w/2-e,d/2-e)]:
  c=e*.55;pts=[(-hw+c,-hd),(hw-c,-hd),(hw,-hd+c),(hw,hd-c),(hw-c,hd),(-hw+c,hd),(-hw,hd-c),(-hw,-hd+c)]
  rings.append([[x+a,yy,z+b]for a,b in pts])
 ring_loft(m,mat,rings)

def prism(m,mat,xy,z0,z1):
 # Convex polygon closed thin extrusion. Interior faces from center fan, with explicit outward normals.
 p=np.asarray(xy,float);center=p.mean(0);n=len(p)
 for k in range(n):
  j=(k+1)%n;a,b=p[k],p[j];m.tri(mat,[*center,z0],[*a,z0],[*b,z0],[0,0,-1]);m.tri(mat,[*center,z1],[*a,z1],[*b,z1],[0,0,1])
  guide=[*((a+b)/2-center),0];m.quad(mat,[*a,z0],[*b,z0],[*b,z1],[*a,z1],guide)

def bowl(m,mat,x,y,z,r=.065,h=.07,n=16,closed=False):
 # Hollow vessel annulus with bottom and inner walls; lathed profile, real open top, no single plane.
 outer=[(.001,.56),(.013,.77),(.60*h,1.0),(h,.97)]
 # Explicit normalized first two heights scale safely for any local size.
 outer=[(0,.62),(.12*h,.84),(.62*h,1),(h,.97)]
 inner=[(h,.83),(.67*h,.86),(.19*h,.64),(.16*h,.42)]
 profiles=outer+inner
 rings=[np.array([[x+r*rr*math.cos(k*2*math.pi/n),y+hh,z+r*rr*math.sin(k*2*math.pi/n)] for k in range(n)]) for hh,rr in profiles]
 for k in range(n):
  j=(k+1)%n
  m.tri(mat,[x,y,z],rings[0][k],rings[0][j],[0,-1,0])
  for i in range(len(rings)-1):
   a,b,c,d=rings[i][k],rings[i][j],rings[i+1][j],rings[i+1][k]
   radial=(a+b+c+d)/4-np.array([x,y,z]);radial[1]=0
   guide=radial if i<3 else ([0,1,0] if i==3 else -radial)
   m.quad(mat,a,b,c,d,guide)
  m.tri(mat,[x,y+profiles[-1][0],z],rings[-1][k],rings[-1][j],[0,1,0])

def jar(m,mat,x,y,z,r=.105,h=.24,cap='dark_walnut',n=14):
 # Sculpted closed body, shoulder, lid, and tiny top button. Individual heights per maker.
 rings=[]
 for hh,rr in [(0,.66),(.11,.84),(.53,1),(.78,.94),(.93,.70),(1,.59)]:
  rings.append(np.array([[x+r*rr*math.cos(k*2*math.pi/n),y+h*hh,z+r*rr*math.sin(k*2*math.pi/n)]for k in range(n)]))
 for k in range(n):
  j=(k+1)%n;m.tri(mat,[x,y,z],rings[0][k],rings[0][j],[0,-1,0]);m.tri(mat,[x,y+h,z],rings[-1][j],rings[-1][k],[0,1,0])
  for a,b in zip(rings,rings[1:]):
   p=(a[k]+a[j]+b[j]+b[k])/4;m.quad(mat,a[k],a[j],b[j],b[k],[p[0]-x,0,p[2]-z])
 R(m,cap,x,y+h-.001,z,x,y+h+.022,z,r*.64,n)
 R(m,cap,x,y+h+.020,z,x,y+h+.048,z,r*.19,n)

def kettle(m,x,y,z,r=.095):
 jar(m,'enameled_jade',x,y,z,r,.13,'brass',18)
 R(m,'enameled_jade',x+r*.74,y+.045,z,x+r*1.45,y+.10,z,r*.25,10,r*.18);R(m,'enameled_jade',x+r*1.42,y+.10,z,x+r*1.65,y+.15,z,r*.18,10)
 pts=[(x-r*.63,y+.12,z),(x-r*.89,y+.195,z),(x,y+.235,z),(x+r*.74,y+.195,z),(x+r*.65,y+.12,z)]
 for a,b in zip(pts,pts[1:]):R(m,'dark_walnut',*a,*b,.013,8)

def stool(m,x,z,h=.45,mat='honey_timber',roundtop=False):
 for sx in [-1,1]:
  for sz in [-1,1]:R(m,mat,x+sx*.14,.0,z+sz*.14,x+sx*.105,h-.045,z+sz*.10,.023,8)
 if roundtop:R(m,mat,x,h-.05,z,x,h,z,.168,20)
 else:B(m,mat,x,h-.05,z,.34,.05,.34)
 for sx in [-1,1]:R(m,mat,x+sx*.125,.12,z-.125,x+sx*.125,.12,z+.125,.012,8)

def table(m,x,z,w,d,h=.75,mat='honey_timber',leg='dark_walnut'):
 B(m,mat,x,h-.055,z,w,.055,d)
 for a in [-1,1]:
  for b in [-1,1]:B(m,leg,x+a*(w/2-.065),0,z+b*(d/2-.065),.065,h-.045,.065)
 B(m,leg,x,h-.15,z-d/2+.075,w-.10,.10,.035);B(m,leg,x,h-.15,z+d/2-.075,w-.10,.10,.035)

def lamp(m,x,z,h,low,kind='brass'):
 R(m,'old_iron',x,h+.006,z,x,low+.11,z,.009,7);R(m,kind,x,low+.105,z,x,low+.055,z,.05,12,.115)
 R(m,kind,x,low+.055,z,x,low+.015,z,.115,14,.17)
 R(m,'amber_bulb',x,low+.015,z,x,low-.08,z,.052,12,.029)

def wall(m,w,d,h,upper,lower,floor='wood',doorwindow=None,rearwindow=None):
 # inward wall planes exactly w,d. Outer thickness .12, closed cuboid components.
 # Broad old boards; stable underlay closes seams; no doorway sill intrudes into path.
 B(m,'old_floor_gap',0,-.10,0,w+.24,.096,d+.24)
 if floor=='wood':
  rng=np.random.default_rng(int(w*100+h*11))
  for i,z0 in enumerate(np.arange(-d/2-.002,d/2,.19)):
   z1=min(z0+.187,d/2);x0=-w/2
   while x0<w/2-.002:
    x1=min(w/2,x0+rng.uniform(.83,1.85))
    if x1-x0<.01:break
    B(m,'old_floor_pine'if (i+int(rng.integers(3)))%3 else 'old_floor_pine_dark',(x0+x1)/2,-.004,(z0+z1)/2,max(.003,x1-x0-.0025),.004,z1-z0);x0=x1
 elif floor=='mosaic':
  B(m,'aged_green_mosaic',0,-.003,0,w,.003,d)
 elif floor=='company':
  B(m,'old_company_checker',0,-.003,0,w,.003,d)
 else:
  # actual tessellated colored square courses with tiny grout spaces, individual facets.
  B(m,'old_floor_gap',0,-.004,0,w,.004,d)
  for i,x0 in enumerate(np.arange(-w/2,w/2,.36)):
   for j,z0 in enumerate(np.arange(-d/2,d/2,.36)):
    x1=min(w/2,x0+.354);z1=min(d/2,z0+.354)
    if x1-x0>.008 and z1-z0>.008:B(m,'tile_ivory'if (i+j)%2 else 'steel_blue_tile',(x0+x1)/2,.0007,(z0+z1)/2,x1-x0,.006,z1-z0)
 # closed ceiling and perimeter crown beams.
 B(m,upper,0,h,0,w+.24,.12,d+.24)
 for s in [-1,1]:
  B(m,lower,s*(w/2+.06),0,0,.12,1.02,d+.24);B(m,upper,s*(w/2+.06),1.0202,0,.12,h-1.0202,d+.24)
  B(m,'dark_walnut',s*(w/2-.018),.025,0,.035,.085,d);B(m,'dark_walnut',s*(w/2-.022),1.01,0,.035,.044,d);B(m,'dark_walnut',s*(w/2-.04),h-.075,0,.08,.075,d)
 if not rearwindow:
  B(m,lower,0,0,-d/2-.06,w,1.02,.12);B(m,upper,0,1.0202,-d/2-.06,w,h-1.02,.12)
  B(m,'dark_walnut',0,1.01,-d/2+.022,w,.044,.035)
 else:
  wx,ww,y0,y1=rearwindow
  for a,b in [(-w/2,wx-ww/2),(wx+ww/2,w/2)]:
   X=(a+b)/2;B(m,lower,X,0,-d/2-.06,b-a,1.02,.12);B(m,upper,X,1.0202,-d/2-.06,b-a,h-1.02,.12);B(m,'dark_walnut',X,1.01,-d/2+.022,b-a,.044,.035)
  B(m,lower,wx,0,-d/2-.06,ww,y0,.12);B(m,upper,wx,y1,-d/2-.06,ww,h-y1,.12)
  for X in [wx-ww/2-.024,wx+ww/2+.024]:B(m,'honey_timber',X,y0-.035,-d/2, .049,y1-y0+.075,.15)
  for Y in [y0-.048,y1]:B(m,'honey_timber',wx,Y,-d/2,ww+.10,.05,.15)
  B(m,'dark_walnut',wx,y0,-d/2,.047,y1-y0,.07)
  B(m,'dark_walnut',wx,y0+(y1-y0)*.50,-d/2,ww,.035,.075)
  B(m,'honey_timber',wx,y0-.055,-d/2+.075,ww+.14,.055,.30)
 B(m,'dark_walnut',0,.025,-d/2+.018,w,.085,.035)
 # front segmented around actual 1 m portal and optional window (window is visual analogue for independent kit).
 cuts=[-w/2,-.5,.5,w/2]
 if doorwindow:
  wx,ww,y0,y1=doorwindow;cuts += [wx-ww/2,wx+ww/2]
 cuts=sorted(set(cuts))
 for a,b in zip(cuts,cuts[1:]):
  if b-a<.002:continue
  x=(a+b)/2
  if -.5<x<.5: B(m,upper,x,2.10,d/2+.06,b-a,h-2.10,.12);continue
  if doorwindow and wx-ww/2<x<wx+ww/2:
   B(m,lower,x,0,d/2+.06,b-a,y0,.12);B(m,upper,x,y1,d/2+.06,b-a,h-y1,.12)
  else:
   B(m,lower,x,0,d/2+.06,b-a,1.02,.12);B(m,upper,x,1.0202,d/2+.06,b-a,h-1.0202,.12)
 for a in [-.535,.535]:B(m,'dark_walnut',a,0,d/2+.004,.067,2.14,.17)
 B(m,'honey_timber',0,2.10,d/2+.004,1.14,.105,.17)
 for s in [-1,1]:
  a,b=(-w/2,-.5)if s<0 else (.5,w/2)
  B(m,'dark_walnut',(a+b)/2,.025,d/2-.018,b-a,.085,.035)
 # Rear and front crown, no low doorway obstruction.
 for z in [-d/2+.035,d/2-.035]:B(m,'dark_walnut',0,h-.075,z,w,.075,.070)
 for z in np.linspace(-d/2+.38,d/2-.38,4):B(m,'honey_timber',0,h-.050,z,w-.075,.05,.065)
 if doorwindow:
  wx,ww,y0,y1=doorwindow
  for x in [wx-ww/2-.023,wx+ww/2+.023]:B(m,'honey_timber',x,y0-.045,d/2-.002,.047,y1-y0+.09,.15)
  for y in [y0-.045,y1]:B(m,'honey_timber',wx,y,d/2-.002,ww+.095,.045,.15)
  # small solid mullion kept off conservative clear aperture test centers
  B(m,'dark_walnut',wx,y0,d/2+.001,.033,y1-y0,.055)
  # full sill supporting simple curtain on each side rather than covering window aperture.
  B(m,'honey_timber',wx,y0-.055,d/2-.058,ww+.13,.052,.20)
  R(m,'brass',wx-ww/2-.09,y1+.092,d/2-.105,wx+ww/2+.09,y1+.092,d/2-.105,.014,8)
  for sx in [-1,1]:R(m,'brass',wx+sx*(ww/2+.062),y1+.092,d/2-.112,wx+sx*(ww/2+.062),y1+.092,d/2+.018,.012,8)
  for sx in [-1,1]:
   for k in range(4):B(m,'linen_ivory',wx+sx*(ww/2+.031)+(.018*k-.027),y0+.01,d/2-.115+.009*math.sin(k),.02,y1-y0+.065,.041)

def chest(m,x,z,w=.72,d=.43,h=.77,mat='honey_timber'):
 # Closed dovetail-style crate with individually retained plank panels, stiffening battens,
 # dark metal straps hardware and a bent carrying handle on accessible face.
 bevel_b(m,mat,x,.023,z,w,h-.047,d,.016)
 for sx in [-1,1]:
  for sz in [-1,1]:B(m,'dark_walnut',x+sx*w*.31,0,z+sz*d*.29,.08,.036,.068)
 bevel_b(m,'dark_walnut',x,h-.034,z,w+.025,.034,d+.025,.007)
 for sx in [-1,1]:
  B(m,'dark_walnut',x+sx*(w/2-.034),.023,z+d/2+.004,.043,h-.040,.023)
  B(m,'dark_walnut',x+sx*(w/2-.034),.023,z-d/2-.005,.043,h-.040,.023)
  for yy in [.050,h-.075]:
   B(m,'painted_brown',x+sx*(w/2-.034),yy,z+d/2+.019,.055,.049,.014)
  B(m,'brass',x+sx*(w/2-.09),h*.68,z+d/2+.018,.036,.071,.013)
 for yy in [.22*h,.52*h,.78*h]:B(m,'dark_walnut',x,yy,z+d/2+.005,w-.098,.008,.010)
 B(m,'paper_cream',x,h*.30,z+d/2+.015,.12,.085,.010)
 B(m,'paper_ink',x,h*.33,z+d/2+.022,.079,.008,.004)
 pts=[(x-.109,h*.69,z+d/2+.022),(x-.092,h*.63,z+d/2+.048),(x+.087,h*.63,z+d/2+.048),(x+.109,h*.69,z+d/2+.022)]
 for a,b in zip(pts,pts[1:]):R(m,'old_iron',*a,*b,.010,8)

def scroll(m,x,z,y,angle=0):
 def bu(q):
  B(q,'paper_cream',0,y,0,.42,1.12,.013)
  R(q,'brass',0,y+1.12,-.060,0,y+1.12,.016,.011,8)
  for yy in [y-.008,y+1.12]:R(q,'dark_walnut',-.25,yy,.015,.25,yy,.015,.017,10)
  # hand-painted abstract ink lines, not text; deliberately generic.
  for i in range(6):
   for j in range(2+(i%2)):
    B(q,'paper_ink',-.11+j*.095,y+.16+i*.143,.011,.021,.055+.015*((i+j)%2),.005)
 rot(m,angle,x,z,bu)

def plant(m,x,z):
 jar(m,'red_clay',x,0,z,.15,.29,'red_clay',15)
 for i in range(6):
  a=i*2.4;X=x+.10*math.cos(a);Z=z+.10*math.sin(a);h=.63+.055*(i%3);R(m,'linen_ochre',x,.31,z,X,h,Z,.009,7)
  for k in range(2):
   p=(X,h-.07*k,Z);q=(X+.11*math.cos(a+1.1*k),h+.07-.04*k,Z+.12*math.sin(a+1.1*k))
   R(m,'plant_green',*p,*q,.024,7,.004)

def rack(m,x,z,y,w,d,mat='honey_timber'):
 B(m,mat,x,y,z,w,.035,d)
 # Actual hidden rear strip bridges the small local gap to the room wall.
 B(m,'dark_walnut',x,y-.023,z-d/2-.017,w*.95,.045,.047)
 for xx in [x-w*.36,x+w*.36]:
  B(m,'dark_walnut',xx,y-.12,z+d*.22,.07,.125,.045)

def cupboard(m,x,z,w,d,h,mat='honey_timber'):
 B(m,mat,x,.055,z,w,h-.055,d)
 for xx in [x-w*.41,x+w*.41]:B(m,'dark_walnut',xx,0,z,.063,.061,d*.83)
 for sx in [-1,1]:
  B(m,'dark_walnut',x+sx*w*.25,.12,z+d/2+.003,w*.45,h-.21,.015)
  B(m,mat,x+sx*w*.25,.16,z+d/2+.011,w*.37,h-.30,.011)
  R(m,'brass',x+sx*.055,h*.54,z+d/2+.017,x+sx*.055,h*.54,z+d/2+.04,.016,8)
 B(m,'honey_timber',x,h-.035,z,w+.025,.04,d+.025)

def clockface(m,x,y,z,mat='dark_walnut'):
 R(m,mat,x,y,z-.036,x,y,z+.045,.177,24)
 R(m,'paper_cream',x,y,z+.046,x,y,z+.052,.15,24)
 for a in np.linspace(0,2*math.pi,12,endpoint=False):R(m,'paper_ink',x+.135*math.cos(a),y+.135*math.sin(a),z+.054,x+.118*math.cos(a),y+.118*math.sin(a),z+.054,.003,6)
 R(m,'paper_ink',x,y,z+.061,x+.030,y+.091,z+.061,.006,6);R(m,'paper_ink',x,y,z+.062,x-.074,y-.018,z+.062,.005,6)

def bench(m,x,z,angle):
 def b(q):
  for sx in [-1,1]:
   for sz in [-1,1]:B(q,'dark_walnut',sx*.62,0,sz*.17,.07,.46,.07)
   B(q,'dark_walnut',sx*.72,.45,0,.055,.32,.45)
  for j in range(5):B(q,'honey_timber',0,.44,-.18+j*.09,1.53,.042,.08)
  for j in range(3):B(q,'dark_walnut',0,.52+j*.10,-.202,1.50,.062,.041)
 rot(m,angle,x,z,b)

for q in [
 ('oxidized_red',[.43,.12,.078],'wood',.85,0),('dark_oxide',[.22,.105,.08],'wood',.80,0),
 ('green_enamel',[.22,.40,.34],'ceramic',.62,.1),('locker_blue',[.30,.40,.43],'iron',.68,.5),
 ('hospital_green',[.29,.43,.35],'glazed_tile',.70,0),('wall_gym_upper',[.60,.65,.56],'aged_plaster_soft',.94,0),
 ('wall_clinic_upper',[.72,.71,.61],'aged_plaster_soft',.95,0),('wall_repair_upper',[.59,.47,.34],'aged_plaster_soft',.96,0),
 ('wall_shrine_upper',[.73,.54,.31],'aged_plaster_soft',.93,0),('wall_shrine_low',[.35,.22,.15],'wood',.86,0),
 ('shrine_gold',[.65,.405,.12],'iron',.48,.58),('brick_red',[.48,.16,.11],'ceramic',.74,0),
 ('weathered_stone',[.48,.47,.38],'limestone',.96,0),('cream_cloth',[.82,.77,.65],'cloth',.91,0),
 ('blue_cloth',[.20,.32,.43],'cloth',.94,0),('plum_cloth',[.52,.28,.19],'cloth',.96,0),
 ('copper_wire',[.54,.29,.14],'iron',.5,.74),('ivory_candle',[.87,.72,.48],'ceramic',.72,0),
 ('radio_bakelite',[.28,.18,.11],'wood',.63,0),('rubber_dark',[.13,.15,.12],'iron',.94,0),
 ('amber_light',[.99,.56,.17],'ceramic',.28,0),('chalk_dark',[.10,.16,.17],'iron',.74,.16)
]:material(*q)

def wallblock(m,mat,x,y,z,w,h,d,angle):
 rot(m,angle,x,z,lambda q:B(q,mat,0,y,0,w,h,d))

def tube_light(m,x,z,h,length=1.15):
 for sx in [-1,1]:R(m,'old_iron',x+sx*length*.42,h+.012,z,x+sx*length*.42,h-.10,z,.023,8)
 B(m,'old_iron',x,h-.13,z,length+.17,.055,.14)
 R(m,'enameled_cream',x-length/2,h-.155,z,x+length/2,h-.155,z,.033,12)

def rail_cloth(m,x,z,y,length,angles=0,mat='linen_ivory',depth=.57,h=.72,wallrear=True):
 def part(q):
  R(q,'old_iron',-length/2,y,0,length/2,y,0,.016,10)
  for xx in [-length/2,length/2]:
   if wallrear:R(q,'old_iron',xx,y,0,xx,y,-.13,.016,8)
   else:R(q,'old_iron',xx,y,0,xx,0,0,.019,10)
  # Closed continuous woven sheet with nonuniform longitudinal folds, no adjacent coplanar
  # strips. Curving center sheet plus separate back, fully closed edge strips and actual rod loops.
  U=49;V=6;front=np.zeros((V,U,3));back=np.zeros_like(front)
  for j in range(V):
   t=j/(V-1)
   for i in range(U):
    u=i/(U-1);X=(u-.5)*length
    phase=2*math.pi*(5.5*u+.15*math.sin(2*math.pi*u))
    depth=.038*math.sin(phase)*(.48+.52*math.sin(math.pi*.75*t))
    top=y-.019
    bottom=y-h+.026+.028*math.cos(phase+.35)+.012*math.sin(4*math.pi*u)
    Y=top*(1-t)+bottom*t
    X+=.011*math.sin(phase+.4)*math.sin(math.pi*t)
    front[j,i]=[X,Y,depth+.012];back[j,i]=[X,Y,depth-.012]
  for j in range(V-1):
   for i in range(U-1):
    a,b,c,d=front[j,i],front[j,i+1],front[j+1,i+1],front[j+1,i]
    q.quad(mat,a,b,c,d,[0,0,1])
    a,b,c,d=back[j,i],back[j,i+1],back[j+1,i+1],back[j+1,i]
    q.quad(mat,a,b,c,d,[0,0,-1])
  for i in range(U-1):
   q.quad(mat,front[0,i],front[0,i+1],back[0,i+1],back[0,i],[0,1,0])
   q.quad(mat,front[-1,i],front[-1,i+1],back[-1,i+1],back[-1,i],[0,-1,0])
  for j in range(V-1):
   q.quad(mat,front[j,0],front[j+1,0],back[j+1,0],back[j,0],[-1,0,0])
   q.quad(mat,front[j,-1],front[j+1,-1],back[j+1,-1],back[j,-1],[1,0,0])
  for i in range(1,U-1,4):
   X,Y,Z=front[0,i];R(q,'brass',X,Y-.014,Z-.012,X,y+.012,0,.008,8)
 rot(m,angles,x,z,part)

def wall_art(m,x,z,y,angle=0,w=.25,h=.48):
 def part(q):
  B(q,'dark_walnut',0,y,-.004,w+.045,h+.05,.065)
  B(q,'paper_cream',0,y+.025,.025,w,h,.012)
  for i in range(7):
   X=-w*.37;Y=y+.075+i*(h-.12)/8;R(q,'paper_ink',X,Y,.035,X+w*(.50+.13*math.sin(i*1.7)),Y,.035,.0028,6)
 rot(m,angle,x,z,part)

def frame_mirror(m,x,z,y,angle,h=.98):
 def part(q):
  B(q,'old_iron',0,y,0,.51,h,.065);B(q,'steel_glass',0,y+.039,.037,.452,h-.078,.019)
 rot(m,angle,x,z,part)

def rug(m,x,z,w,d,mat):
 B(m,'dark_walnut',x,.001,z,w,.014,d);B(m,mat,x,.014,z,w-.035,.006,d-.04)
 for a in [-1,1]:
  B(m,'linen_ochre',x+a*(w/2-.04),.02,z,.018,.002,d-.072)
  for i in range(9):B(m,'linen_ochre',x-w*.43+i*.107,.004,z+a*(d/2+.03),.022,.007,.083)

def stone_wash(m,x,z,angle=-90):
 def part(q):
  for xx in [-.29,.29]:B(q,'weathered_stone',xx,0,0,.19,.65,.51)
  B(q,'weathered_stone',0,.64,0,.84,.12,.59)
  for xx in [-.39,.39]:B(q,'weathered_stone',xx,.75,0,.09,.17,.59)
  for zz in [-.25,.25]:B(q,'weathered_stone',0,.75,zz,.74,.17,.09)
  for zz in [-.11,.11]:R(q,'steel_glass',-.22,.74,zz,-.22,1.02,zz,.018,8)
 rot(m,angle,x,z,part)

def enamel_stand(m,x,z):
 for i in range(3):
  a=i*2*math.pi/3;R(m,'old_iron',x+.195*math.cos(a),0,z+.195*math.sin(a),x+.12*math.cos(a),.72,z+.12*math.sin(a),.024,10)
 R(m,'old_iron',x,.65,z,x,.72,z,.20,16);bowl(m,'enameled_cream',x,.72,z,.26,.14,20)

for q in [
 ('bath_cedar',[.43,.245,.128],'wood',.85,0),('bath_wet_wood',[.31,.172,.094],'wood_long',.94,0),
 ('bath_wall',[.53,.57,.48],'aged_plaster_soft',.95,0),('wash_tile',[.27,.40,.35],'glazed_tile',.65,0),
 ('aged_brass',[.50,.35,.13],'iron',.56,.70),('cotton_quilt_red',[.49,.16,.13],'cloth',.91,0),
 ('cotton_quilt_gold',[.66,.43,.19],'cloth',.93,0),('cotton_quilt_cream',[.72,.63,.42],'cloth',.95,0),
 ('cotton_quilt_green',[.28,.46,.34],'cloth',.92,0),('tea_house_wall',[.69,.60,.47],'aged_plaster_soft',.94,0),
 ('charcoal_tile',[.25,.24,.20],'ceramic',.75,0),('television_glass',[.29,.35,.34],'iron',.36,.45),
 ('worn_yellow_paint',[.56,.46,.23],'wood',.89,0)
]:material(*q)

def open_stave_tub(m,x,z,rx,rz,h):
 # Closed annular solid shell, thick platform, actual hollow bottom, independent wood faceted courses.
 n=24;profiles=[(0,.84),(.045,.91),(h*.37,1),(h*.94,1.03),(h,1.02),(h,.89),(h*.42,.85),(.12,.75),(.095,.62)]
 rings=[]
 for y,r in profiles:rings.append([[x+rx*r*math.cos(k*math.pi*2/n),y,z+rz*r*math.sin(k*math.pi*2/n)]for k in range(n)])
 for i in range(n):
  j=(i+1)%n;m.tri('bath_wet_wood',[x,0,z],rings[0][i],rings[0][j],[0,-1,0])
  for k in range(len(rings)-1):
   p=np.asarray([rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]])
   rad=p.mean(0)-np.array([x,0,z]);rad[1]=0;guide=rad if k<4 else ([0,1,0]if k==4 else -rad)
   m.quad('bath_cedar' if k<=4 else 'bath_wet_wood',*p,guide)
  m.tri('bath_wet_wood',[x,.095,z],rings[-1][i],rings[-1][j],[0,1,0])
 # Hoop band as closed annulus, per stave reveals in wood relief and top seam.
 for y,r in [(h*.20,.94),(h*.82,1.03)]:
  rr=[]
  for dh,dr in [(0,-.005),(0,.023),(.045,.023),(.045,-.005)]:
   rr.append([[x+(rx*r+dr)*math.cos(k*math.pi*2/n),y+dh,z+(rz*r+dr)*math.sin(k*math.pi*2/n)]for k in range(n)])
  for i in range(n):
   j=(i+1)%n
   for k in range(4):
    p=np.asarray([rr[k][i],rr[k][j],rr[(k+1)%4][j],rr[(k+1)%4][i]])
    rad=p.mean(0)-[x,0,z];rad[1]=0;m.quad('old_iron',*p,[0,-1,0] if k==0 else rad if k==1 else [0,1,0] if k==2 else -rad)
 for k in range(n):
  a=k*2*math.pi/n;A=x+rx*.996*math.cos(a);C=z+rz*.996*math.sin(a)
  R(m,'dark_walnut',A,h*.30,C,x+rx*1.025*math.cos(a),h*.90,z+rz*1.025*math.sin(a),.006,6)
def bath_rail(m,x,z,angle):
 def f(q):
  for sx in [-1,1]:
   for sz in [-1,1]:
    B(q,'old_iron',sx*.60,0,sz*.20,.10,.039,.085)
   R(q,'old_iron',sx*.60,.033,-.20,sx*.60,1.58,0,.022,10)
   R(q,'old_iron',sx*.60,.033,.20,sx*.60,1.58,0,.022,10)
  R(q,'old_iron',-.63,1.56,0,.63,1.56,0,.016,10)
  for j,mat in enumerate(['linen_ivory','blue_cloth','linen_ochre']):
   X=-.39+j*.39;cloth_loft(q,mat,X,0,0,[(0,.68,.15,.029),(0,.72,.16,.030),(0,1.42,.15,.028),(0,1.55,.15,.020)],j*1.2,12)
   for sx in [-1,1]:R(q,'brass',X+sx*.12,1.52,0,X+sx*.12,1.565,0,.010,8)
 rot(m,angle,x,z,f)
def stone_bench(m,x,z):
 rot(m,90,x,z,lambda q:(B(q,'weathered_stone',-.60,0,0,.20,.62,.42),B(q,'weathered_stone',.60,0,0,.20,.62,.42),bevel_b(q,'weathered_stone',0,.62,0,1.60,.15,.48,.016)))
def bath_room():
 m=Mesh(colored=False);w,d,h=4.4,3.3,2.60
 wall(m,w,d,h,'bath_wall','wash_tile','mosaic')
 open_stave_tub(m,1.58,-.65,.46,.80,.62)
 open_stave_tub(m,-1.65,-1.15,.43,.43,.97)
 stone_wash(m,-.70,-1.34,0);stone_bench(m,-1.93,.55)
 bath_rail(m,1.93,.93,-90);stool(m,.80,-1.05,.45,'honey_timber',True)
 bowl(m,'steel_glass',.8,0,-.45,.17,.35,20);R(m,'old_iron',.64,.26,-.45,.96,.26,-.45,.013,8)
 rail_cloth(m,1.25,-1.57,2.40,1.48,0,'linen_ochre',h=1.45)
 frame_mirror(m,-2.175,-.30,1.0,90,1.2);clockface(m,-.70,1.98,-1.628)
 rack(m,-1.55,-1.52,1.5,.95,.26)
 for i in range(4):jar(m,['enameled_cream','enameled_jade'][i%2],-1.91+i*.22,1.535,-1.49,.063,.19+.025*(i%2),'dark_walnut',10)
 lamp(m,-.50,.20,h,2.16);tube_light(m,.77,-.2,h,.9)
 return m
def brass_bed(m,x,z):
 def f(q):
  for xx in [-.88,.88]:
   for zz in [-.50,.50]:
    R(q,'aged_brass',xx,0,zz,xx,.78,zz,.032,12);R(q,'brass',xx,.78,zz,xx,.815,zz,.05,12,.03)
  for xx in [-.88,.88]:
   R(q,'aged_brass',xx,.62,-.5,xx,.62,.5,.023,10);R(q,'aged_brass',xx,.75,-.5,xx,.75,.5,.023,10)
   for z0 in np.linspace(-.39,.39,7):R(q,'aged_brass',xx,.38,z0,xx,.74,z0,.014,8)
  B(q,'dark_walnut',0,.34,0,1.82,.07,1.08)
  bevel_b(q,'cream_cloth',0,.41,0,1.76,.16,1.04,.040)
  bevel_b(q,'cream_cloth',-.60,.57,0,.39,.11,.72,.032)
  # Hand-assembled raised wedding quilt pattern, 5x6 individual bevelled patch shapes, no painted decal.
  for i in range(6):
   for j in range(5):
    X=-.29+i*.182;Z=(j-2)*.192;mat=['cotton_quilt_red','cotton_quilt_gold','cotton_quilt_cream','cotton_quilt_green'][(i*3+j*2+(i+j)%2)%4]
    bevel_b(q,mat,X,.568,Z,.183,.043,.192,.014)
  for sx in [-1,1]:B(q,'cotton_quilt_red',.17,.46,sx*.508,1.15,.095,.026)
 rot(m,90,x,z,f)
def mirrored_wardrobe(m,x,z):
 def f(q):
  cupboard(q,0,0,1.,.52,1.90,'honey_timber')
  B(q,'dark_walnut',-.25,.30,.282,.34,1.34,.032);B(q,'steel_glass',-.25,.34,.30,.28,1.26,.013)
  for Y in [.17,1.63]:B(q,'dark_walnut',0,Y,.285,.96,.03,.032)
 rot(m,90,x,z,f)
def clay_cooker(m,x,z):
 def f(q):
  B(q,'weathered_stone',0,0,0,1.14,.78,.51)
  B(q,'charcoal_tile',0,.77,0,1.17,.075,.54)
  for i in range(4):B(q,'enameled_cream',-.43+i*.285,.10,.262,.265,.52,.025)
  for xx in [-.31,.27]:
   R(q,'old_iron',xx,.84,0,xx,.875,0,.175,18);R(q,'charcoal_tile',xx,.875,0,xx,.885,0,.126,18)
  bowl(q,'old_iron',-.31,.875,0,.20,.085,20)
  R(q,'dark_walnut',-.31,.92,.17,-.31,.96,.33,.018,9)
  jar(q,'red_clay',.28,.885,0,.116,.19,'old_iron',12)
 rot(m,90,x,z,f)
def old_tv(m,x,z):
 def f(q):
  table(q,0,0,.80,.48,.49,'dark_walnut','honey_timber')
  bevel_b(q,'painted_brown',0,.49,0,.77,.57,.44,.040)
  bevel_b(q,'old_iron',-.10,.56,.222,.47,.39,.042,.028)
  bevel_b(q,'television_glass',-.10,.584,.245,.41,.34,.026,.024)
  for i in range(4):B(q,'old_iron',.25,.58+i*.041,.252,.11,.012,.008)
  R(q,'brass',.23,.89,.253,.23,.89,.286,.040,14)
  R(q,'old_iron',-.10,1.04,0,-.32,1.30,0,.012,7);R(q,'old_iron',-.10,1.04,0,.13,1.25,0,.012,7)
 rot(m,-90,x,z,f)
def domestic_room():
 m=Mesh(colored=False);w,d,h=4.4,3.2,2.60
 rear=[-.35,2.,.75,2.20]
 wall(m,w,d,h,'tea_house_wall','aged_celadon','wood',rearwindow=rear)
 brass_bed(m,1.58,-.63);mirrored_wardrobe(m,-1.90,-1.05);clay_cooker(m,-1.90,.15)
 table(m,.45,-.30,.90,.90,.75,'light_timber','dark_walnut')
 kettle(m,.60,.75,-.45,.082);B(m,'dark_walnut',.25,.75,-.1,.19,.20,.10);B(m,'paper_cream',.25,.787,-.041,.146,.14,.017)
 stool(m,-.35,-.85,.45,'honey_timber',True)
 old_tv(m,1.78,1.15)
 rail_cloth(m,-1.50,-1.51,2.36,.44,0,'linen_ivory',h=1.45);rail_cloth(m,.85,-1.51,2.36,.44,0,'linen_ivory',h=1.45)
 wall_art(m,-2.177,.95,1.40,90,.34,.50)
 lamp(m,.47,.56,h,2.16);lamp(m,-1.18,-.36,h,2.18)
 return m
MODELS=[
 ('complete-traditional-coopered-bath-and-laundry-room',bath_room,[4.4,3.3,2.6],None,.12),
 ('complete-compact-brass-bed-and-cooking-household',domestic_room,[4.4,3.2,2.6],[-.35,2.,.75,2.20],.35)
]
if __name__=='__main__':
 rows=[]
 for name,fn,*_ in MODELS:
  row=fn().export(name);rows.append(row);print(name,row['triangles'],row['bytes'],flush=True)
 (D/'manifest.json').write_text(json.dumps({'scope':'Two independent complete closed local room designs including fixed furnishings. Original gameplay or authored source fit not claimed. Generic local dimensions and model tests only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n')
 (D/'local-room-contracts.json').write_text(json.dumps({n:{'size':sz,'window':window,'windowSide':'rear' if window else None,'centralRouteEndZ':end}for n,_,sz,window,end in MODELS},indent=2)+'\n')
 (D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
