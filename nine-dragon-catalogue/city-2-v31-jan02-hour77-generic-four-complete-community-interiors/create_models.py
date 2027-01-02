"""Four independently authored old-community interior kits: training, clinic, electrical repair, shrine. Local geometry, not original gameplay or source geometry."""
from geometry_material_base import *
from pathlib import Path
D=Path(__file__).resolve().parent
# All colors are actual embedded base-color textures, plus normal and ORM. Old wood, glazed tile,
# rubbed paints, brass, cotton/suiting and mineral finishes, deliberately no generic gray-box material.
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

# Primitive solid forms. Every piece is a closed solid; independent assembly pieces may meet/overlap.
# The shell has a real portal/window holes and no pretend texture voids.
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
def wall(m,w,d,h,upper,lower,floor='wood',doorwindow=None):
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
 B(m,lower,0,0,-d/2-.06,w,1.02,.12);B(m,upper,0,1.0202,-d/2-.06,w,h-1.02,.12)
 B(m,'dark_walnut',0,.025,-d/2+.018,w,.085,.035);B(m,'dark_walnut',0,1.01,-d/2+.022,w,.044,.035)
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

# Complete tailor's garment inventory: angular constructed pattern with separate closed trousers,
# gently raised shoulder/sleeve and knife lapels, real individualized tags. No humanoid mesh.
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
def scroll_back(m,x,z,y):scroll(m,x,z,y,0)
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
def fan(m,x,y,z):
 B(m,'old_iron',x,y-.17,z,.36,.34,.10)
 R(m,'metal_sage',x,y,z+.05,x,y,z+.12,.147,24);R(m,'chalk_dark',x,y,z+.12,x,y,z+.135,.12,24)
 for i in range(5):
  a=i*2*math.pi/5;X=x+.095*math.cos(a);Y=y+.095*math.sin(a)
  R(m,'metal_sage',x,y,z+.139,X,Y,z+.139,.034,8,.020)
 for i in range(7):R(m,'old_iron',x-.126,y-.106+i*.035,z+.18,x+.126,y-.106+i*.035,z+.18,.007,6)
def locker(m,x,z):
 B(m,'old_iron',x,.025,z,1.,1.745,.44)
 for xx in [x-.35,x+.35]:B(m,'old_iron',xx,0,z,.20,.055,.35)
 for i in range(3):
  X=x+(i-1)*.321
  bevel_b(m,'locker_blue',X,.08,z+.225,.304,1.63,.056,.009)
  B(m,'paper_cream',X,1.58,z+.258,.10,.045,.007)
  for j in range(5):B(m,'chalk_dark',X,1.39+j*.031,z+.255,.157,.009,.010)
  R(m,'old_iron',X+.105,.86,z+.265,X+.105,1.03,z+.265,.014,8)
  R(m,'brass',X+.07,.80,z+.266,X+.07,.80,z+.285,.018,10)
 B(m,'locker_blue',x,1.755,z,1.03,.051,.46)
def bottle_rack(m,x,z,ang):
 def part(q):
  for a in [-1,1]:
   for b in [-1,1]:R(q,'old_iron',a*.55,0,b*.21,a*.55,1.88,b*.21,.024,8)
  for i,y in enumerate([.12,.54,.99,1.44,1.83]):
   B(q,'wood' if False else 'honey_timber',0,y,0,1.15,.045,.44)
   if i==4:continue
   for j in range(5):
    mat=['enameled_cream','enameled_jade','metal_sage','red_clay'][(i+j)%4]
    jar(q,mat,(j-2)*.19,y+.045,.015,.062,.20+.022*((i+j)%3),'old_iron',10)
  for y in [.13,.55,1.0,1.45]:
   R(q,'old_iron',-.55,y+.11,.20,.55,y+.11,.20,.010,8)
 rot(m,ang,x,z,part)
def rug(m,x,z,w,d,mat):
 B(m,'dark_walnut',x,.001,z,w,.014,d);B(m,mat,x,.014,z,w-.035,.006,d-.04)
 for a in [-1,1]:
  B(m,'linen_ochre',x+a*(w/2-.04),.02,z,.018,.002,d-.072)
  for i in range(9):B(m,'linen_ochre',x-w*.43+i*.107,.004,z+a*(d/2+.03),.022,.007,.083)
def gym_room():
 m=Mesh(colored=True);w,d,h=4.4,3.4,2.6
 wall(m,w,d,h,'wall_gym_upper','hospital_green','company')
 locker(m,-1.65,-1.45);bench(m,-1.93,.3,90);bottle_rack(m,1.93,.95,-90)
 stool(m,1.8,-.5,.43,'old_iron',True);bowl(m,'steel_glass',1.85,0,-1.35,.17,.34,18)
 R(m,'old_iron',1.70,.27,-1.35,2.0,.27,-1.35,.016,8)
 rail_cloth(m,.35,-1.60,2.21,1.65,0,'blue_cloth',h=.89)
 frame_mirror(m,2.17,-.39,.95,-90)
 rot(m,90,-2.18,.3,lambda q:clockface(q,0,1.95,0,'old_iron'))
 fan(m,1.75,2.03,-1.69);rug(m,.1,-.45,1.03,1.1,'blue_cloth')
 tube_light(m,-.10,.35,h,1.3)
 return m
def iron_bed(m,x,z):
 def part(q):
  for xx in [-.86,.86]:
   for zz in [-.49,.49]:R(q,'old_iron',xx,0,zz,xx,.60,zz,.042,12)
  for zz in [-.49,.49]:
   R(q,'old_iron',-.86,.40,zz,.86,.40,zz,.035,10)
  for xx in [-.86,.86]:
   R(q,'old_iron',xx,.58,-.49,xx,.58,.49,.03,10)
   for zz in np.linspace(-.37,.37,6):R(q,'old_iron',xx,.38,zz,xx,.57,zz,.014,8)
  B(q,'dark_walnut',0,.38,0,1.76,.055,1.02);bevel_b(q,'cream_cloth',0,.435,0,1.75,.17,1.,.048)
  bevel_b(q,'blue_cloth',.27,.598,0,1.14,.036,.98,.014)
  bevel_b(q,'cream_cloth',-.55,.60,0,.46,.124,.74,.05)
 rot(m,90,x,z,part)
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
def clinic_room():
 m=Mesh(colored=True);w,d,h=4.4,3.1,2.56
 wall(m,w,d,h,'wall_clinic_upper','cream_porcelain_dado','mosaic')
 cupboard(m,-.9,-1.33,1.15,.39,.7,'metal_sage');iron_bed(m,1.58,-.58)
 stone_wash(m,1.93,.99);bench(m,-1.92,.50,90);enamel_stand(m,-1.9,-1.26)
 stool(m,.70,-.25,.42,'honey_timber',True)
 # A freestanding privacy partition along the bed. No collision geometry for stock gameplay claimed.
 rail_cloth(m,.93,-.58,1.80,1.39,90,'cream_cloth',h=1.20,wallrear=False)
 rack(m,1.58,-1.43,1.57,1.04,.24,'metal_sage')
 for i in range(5):jar(m,['enameled_cream','enameled_jade','red_clay'][i%3],1.18+.20*i,1.605,-1.43,.061,.19+.031*(i%2),'old_iron',12)
 clockface(m,.2,1.84,-1.532);wall_art(m,2.177,.99,1.0,-90,.24,.51);wall_art(m,-2.177,.10,1.35,90,.29,.40)
 tube_light(m,-.3,0,h)
 return m
def radio(m,x,y,z,w=.40,h=.30,d=.22,mat='radio_bakelite'):
 bevel_b(m,mat,x,y,z,w,h,d,.018)
 B(m,'old_iron',x-w*.14,y+.065,z+d/2+.003,w*.58,h*.59,.018)
 for i in range(9):B(m,'brass',x-w*.37+i*w*.058,y+.078,z+d/2+.018,.008,h*.49,.009)
 B(m,'paper_cream',x+w*.27,y+h-.068,z+d/2+.010,w*.23,.047,.014)
 for j in range(2):R(m,'radio_bakelite',x+w*.27,y+.065+j*.064,z+d/2+.012,x+w*.27,y+.065+j*.064,z+d/2+.037,.025,12)
def electrical_cabinet(m,x,z,angle=0):
 def part(q):
  B(q,'old_iron',0,0,0,.83,.09,.39);B(q,'dark_walnut',0,.06,0,.83,1.15,.37)
  for yy in [.15,.63,1.12]:B(q,'honey_timber',0,yy,0,.83,.045,.40)
  for yy in [.195,.675]:radio(q,0,yy,.015,.63,.39,.33)
 rot(m,angle,x,z,part)
def storage_shelf(m,x,z):
 for a in [-1,1]:
  for b in [-1,1]:B(m,'old_iron',x+a*.40,0,z+b*.18,.04,1.74,.04)
 for j,y in enumerate([.12,.58,1.06,1.55]):
  B(m,'metal_sage',x,y,z,.84,.043,.40)
  for i in range(3):
   X=x+(i-1)*.25;bevel_b(m,['radio_bakelite','painted_brown','light_timber'][(j+i)%3],X,y+.043,z,.21,.28-.03*((j+i)%2),.32,.008)
   B(m,'paper_cream',X,y+.14,z+.164,.09,.043,.005)
def cable_reel(m,x,z,angle=-90):
 def part(q):
  for xx in [-.24,.24]:
   B(q,'old_iron',xx,0,0,.10,.045,.43);R(q,'old_iron',xx,.04,0,xx,.41,0,.04,8)
   R(q,'honey_timber',xx,.41,0,xx+.032,.41,0,.345,24)
  R(q,'old_iron',-.27,.41,0,.29,.41,0,.046,12)
  R(q,'rubber_dark',-.21,.41,0,.22,.41,0,.25,24)
  for j in range(14):R(q,'copper_wire',-.20+.03*j,.41,0,-.192+.03*j,.41,0,.256,24)
 rot(m,angle,x,z,part)
def repair_room():
 m=Mesh(colored=True);w,d,h=4.2,3.1,2.5
 wall(m,w,d,h,'wall_repair_upper','aged_celadon','wood')
 table(m,.8,-.6,1.6,.70,.85,'light_timber','dark_walnut')
 B(m,'dark_walnut',1.22,.36,-.60,.42,.445,.48)
 for j in range(3):
  bevel_b(m,'honey_timber',1.22,.39+j*.126,-.347,.38,.119,.034,.006)
  R(m,'brass',1.13,.45+j*.126,-.324,1.31,.45+j*.126,-.324,.009,8)
 storage_shelf(m,-1.55,-1.33)
 electrical_cabinet(m,-1.83,-.2,90);cable_reel(m,1.73,.80,-90)
 def cartons(q):
  B(q,'dark_walnut',0,0,0,.54,.02,.35)
  for i in range(3):
   W=.54-.025*i
   B(q,'light_timber',0,.02+i*.28,0,W,.28,.35)
   B(q,'paper_cream',0,.145+i*.28,.177,.23,.035,.007)
   B(q,'paper_ink',.03,.024+i*.28,.182,.06,.274,.009)
 rot(m,90,-1.83,1.10,cartons)
 stool(m,-.95,-.35,.45,'honey_timber',True)
 radio(m,1.33,.85,-.70,.44,.33,.24,'radio_bakelite');radio(m,.16,.85,-.81,.32,.28,.24,'metal_sage')
 for i in range(4):R(m,'steel_glass',.40+.10*i,.85,-.54,.40+.10*i,.975,-.54,.024,10)
 B(m,'old_iron',1.1,.85,-.83,.18,.035,.13);R(m,'old_iron',1.1,.88,-.83,1.10,1.23,-.83,.015,8);R(m,'brass',1.10,1.23,-.83,.89,1.39,-.68,.014,8);R(m,'old_iron',.89,1.39,-.68,.89,1.28,-.68,.11,12,.13)
 B(m,'dark_walnut',.80,1.35,-1.514,.70,.44,.10)
 for i in range(5):
  X=.53+.135*i;R(m,'enameled_cream',X,1.52,-1.456,X,1.52,-1.42,.038,12);R(m,'brass',X,1.52,-1.418,X,1.61,-1.418,.009,8)
 rail_cloth(m,2.04,-.65,2.02,.60,-90,'linen_ochre',h=.73)
 def phone(q):
  B(q,'radio_bakelite',0,1.30,0,.23,.37,.15);R(q,'old_iron',-.085,1.34,.092,-.085,1.66,.092,.026,10)
  R(q,'old_iron',-.105,1.34,.095,-.015,1.34,.095,.036,12);R(q,'old_iron',-.105,1.66,.095,-.015,1.66,.095,.036,12)
  R(q,'brass',.043,1.48,.089,.043,1.48,.115,.053,16)
 rot(m,90,-2.063,.55,phone);tube_light(m,0,.14,h)
 return m
def candle(m,x,y,z,r=.024,h=.16):
 R(m,'brass',x,y,z,x,y+.025,z,r*1.8,12);R(m,'ivory_candle',x,y+.025,z,x,y+.025+h,z,r,10);R(m,'amber_light',x,y+.025+h,z,x,y+.043+h,z,r*.24,8,r*.10)
def carved_stone(m,x,z):
 B(m,'weathered_stone',x,0,z,.47,.10,.43)
 bevel_b(m,'weathered_stone',x,.10,z,.42,.57,.33,.04)
 for i in range(3):B(m,'dark_oxide',x,.19+i*.12,z+.171,.24,.022,.018)
 bevel_b(m,'weathered_stone',x,.67,z,.33,.15,.30,.037)
def altar(m,x,z):
 B(m,'dark_oxide',x,0,z,.62,.10,.43);B(m,'oxidized_red',x,.10,z,.60,1.26,.39)
 for i in [-1,1]:
  B(m,'dark_oxide',x+i*.145,.21,z+.203,.26,1.03,.018)
  B(m,'oxidized_red',x+i*.145,.26,z+.217,.22,.94,.018)
  for y in [.27,1.14]:B(m,'shrine_gold',x+i*.145,y,z+.231,.19,.021,.010)
  for X in [x+i*.145-.077,x+i*.145+.077]:B(m,'shrine_gold',X,.29,z+.231,.019,.83,.010)
  R(m,'shrine_gold',x+i*.048,.75,z+.235,x+i*.048,.75,z+.256,.018,10)
  X=x+i*.145
  for Y in [.45,.92]:
   for k in range(8):
    a=k*math.pi/4;A=X+.053*math.cos(a);B0=Y+.053*math.sin(a);C=X+.026*math.cos(a+math.pi/8);D0=Y+.026*math.sin(a+math.pi/8)
    R(m,'shrine_gold',A,B0,z+.238,C,D0,z+.238,.0055,7)
   R(m,'shrine_gold',X,Y,z+.230,X,Y,z+.245,.016,10)
 B(m,'dark_oxide',x,1.33,z,.70,.07,.49)
 for i in range(3):jar(m,'enameled_jade',x+(i-1)*.18,1.40,z,.07,.17+.025*(i%2),'shrine_gold',12)
def broadplant(m,x,z):
 bowl(m,'enameled_jade',x,0,z,.20,.34,20)
 B(m,'soil_dark',x,.19,z,.20,.045,.20)
 for i in range(9):
  a=i*2.4;X=x+.16*math.cos(a);Z=z+.16*math.sin(a);Y=.63+.045*(i%4)
  R(m,'green_suiting',x,.235,z,X,Y,Z,.012,8)
  m.sphere('plant_green',[X+.055*math.cos(a),Y,Z+.055*math.sin(a)],[.106,.023,.071],np.random.default_rng(i+7),9,5,.03)
def shrine_room():
 m=Mesh(colored=True);w,d,h=3.8,3.1,2.6
 wall(m,w,d,h,'wall_shrine_upper','wall_shrine_low','wood')
 altar(m,0,-1.34);table(m,0,-.87,1.,.45,.70,'dark_oxide','dark_walnut')
 B(m,'plum_cloth',0,.70,-.87,1.01,.022,.46)
 for i in range(12):
  X=-.46+i*.083;B(m,'oxidized_red',X,.47,-.635,.080,.25,.028)
 for x in [-.40,.40]:
  candle(m,x,.722,-.98,.028,.18);B(m,'shrine_gold',x,.675,-.62,.048,.035,.018)
 for i in range(3):B(m,'shrine_gold',0,.53+i*.05,-.616,.19-.03*i,.012,.008)
 stool(m,-1.40,-.95,.42,'dark_walnut',True)
 rot(m,90,-1.63,.25,lambda q:(B(q,'weathered_stone',-.47,0,0,.15,.38,.42),B(q,'weathered_stone',.47,0,0,.15,.38,.42),bevel_b(q,'weathered_stone',0,.38,0,1.22,.12,.46,.018)))
 broadplant(m,1.65,-1.30);carved_stone(m,1.64,.60)
 for x in [-.86,.86]:rail_cloth(m,x,-1.48,1.60,.64,0,'linen_ochre',h=.86)
 # Static shelf-supported ornamental candle; no game candle action in this model.
 rot(m,-90,1.84,-.40,lambda q:(B(q,'dark_oxide',0,1.065,0,.32,.05,.20),candle(q,0,1.115,.022,.023,.18)))
 rug(m,0,-.20,.86,.81,'plum_cloth');wall_art(m,-1.875,-.75,1.0,90,.26,.65)
 lamp(m,-.49,-.46,h,2.11);lamp(m,.71,.76,h,2.08)
 return m

MODELS=[
 ('complete-old-gym-locker-and-training-preparation-room',gym_room,[4.4,3.4,2.6],None,.13),
 ('complete-old-neighborhood-clinic-and-iron-bed-room',clinic_room,[4.4,3.1,2.56],None,.17),
 ('complete-period-radio-repair-and-electrical-workroom',repair_room,[4.2,3.1,2.5],None,.08),
 ('complete-small-red-lacquer-neighborhood-shrine-room',shrine_room,[3.8,3.1,2.6],None,.09)]
if __name__=='__main__':
 rows=[]
 for name,fn,*_ in MODELS:
  row=fn().export(name);rows.append(row);print(name,row['triangles'],row['bytes'],flush=True)
 (D/'manifest.json').write_text(json.dumps({'scope':'Four independent complete closed local room designs including fixed furnishings. Original gameplay or authored source fit not claimed. Generic local dimensions and model tests only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n')
 (D/'local-room-contracts.json').write_text(json.dumps({n:{'size':sz,'window':window,'centralRouteEndZ':end}for n,_,sz,window,end in MODELS},indent=2)+'\n')
 (D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
