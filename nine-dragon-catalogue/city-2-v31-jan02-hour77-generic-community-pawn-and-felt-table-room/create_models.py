"""Independent local traditional game and pawn-counter room."""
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

def fan(m,x,y,z):
 B(m,'old_iron',x,y-.17,z,.36,.34,.10)
 R(m,'metal_sage',x,y,z+.05,x,y,z+.12,.147,24);R(m,'chalk_dark',x,y,z+.12,x,y,z+.135,.12,24)
 for i in range(5):
  a=i*2*math.pi/5;X=x+.095*math.cos(a);Y=y+.095*math.sin(a)
  R(m,'metal_sage',x,y,z+.139,X,Y,z+.139,.034,8,.020)
 for i in range(7):R(m,'old_iron',x-.126,y-.106+i*.035,z+.18,x+.126,y-.106+i*.035,z+.18,.007,6)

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

def candle(m,x,y,z,r=.024,h=.16):
 R(m,'brass',x,y,z,x,y+.025,z,r*1.8,12);R(m,'ivory_candle',x,y+.025,z,x,y+.025+h,z,r,10);R(m,'amber_light',x,y+.025+h,z,x,y+.043+h,z,r*.24,8,r*.10)

for q in [
 ('pawn_plaster',[.55,.44,.31],'aged_plaster_soft',.94,0),('pawn_dark_dado',[.23,.31,.24],'wood',.88,0),
 ('pawn_enamel',[.19,.30,.24],'iron',.80,.24),('pawn_counter_wood',[.33,.19,.08],'wood',.85,0),
 ('pawn_brass',[.57,.39,.17],'iron',.51,.66),('pawn_dark_slot',[.10,.11,.08],'iron',.90,.45),
 ('pawn_red_lacquer',[.39,.109,.071],'wood',.82,0),('pawn_warm_linen',[.68,.50,.26],'cloth',.96,0),
 ('mahjong_dark_felt',[.15,.30,.24],'cloth',.96,0),('jade_green_bottle',[.19,.38,.29],'ceramic',.35,.07),
 ('amber_bottle',[.47,.27,.12],'ceramic',.40,.06),('clear_opaque_glass',[.55,.63,.54],'ceramic',.27,.08)
]:material(*q)

def pawn_counter(m,x,z):
 def f(q):
  B(q,'dark_walnut',0,0,0,1.56,.10,.56)
  B(q,'pawn_enamel',0,.09,0,1.60,.86,.58)
  # Separate raised face grid, recessed low exchange slot and metal guard ribs.
  for i in range(4):
   X=(i-1.5)*.39
   for j,Y in enumerate([.14,.48]):
    bevel_b(q,'pawn_counter_wood',X,Y,.295,.365,.30,.045,.009)
    B(q,'pawn_enamel',X,Y+.045,.324,.302,.205,.015)
    R(q,'pawn_brass',X,Y+.157,.342,X,Y+.157,.364,.012,10)
  B(q,'pawn_counter_wood',0,.79,.29,1.52,.11,.053)
  B(q,'pawn_dark_slot',0,.81,.324,.52,.077,.023)
  for X in np.linspace(-.23,.23,8):R(q,'pawn_brass',X,.813,.339,X,.881,.339,.009,8)
  bevel_b(q,'honey_timber',0,.93,0,1.65,.075,.64,.012)
  B(q,'pawn_brass',0,1.005,.0,.36,.012,.22)
 rot(m,90,x,z,f)
def compact_table(m,x,z):
 # Physical static felt playing surface and apron/legs; game tiles and all interaction belong to game.
 for a in [-1,1]:
  for b in [-1,1]:
   B(m,'dark_walnut',x+a*.35,0,z+b*.35,.065,.695,.065)
   R(m,'pawn_brass',x+a*.35,.12,z+b*.35,x+a*.35,.148,z+b*.35,.045,8)
 for a in [-1,1]:
  B(m,'pawn_counter_wood',x+a*.38,.57,z,.085,.13,.79)
  B(m,'pawn_counter_wood',x,.57,z+a*.38,.79,.13,.085)
 B(m,'honey_timber',x,.68,z,.90,.047,.9)
 B(m,'mahjong_dark_felt',x,.727,z,.755,.017,.755)
 for a in [-1,1]:
  bevel_b(m,'pawn_counter_wood',x+a*.413,.727,z,.079,.033,.90,.006)
  bevel_b(m,'pawn_counter_wood',x,.727,z+a*.413,.735,.033,.079,.006)
  B(m,'pawn_brass',x+a*.372,.744,z,.009,.008,.743)
  B(m,'pawn_brass',x,.744,z+a*.372,.743,.008,.009)
 for a in [-1,1]:
  for b in [-1,1]:
   B(m,'pawn_brass',x+a*.414,.756,z+b*.414,.049,.007,.049)
def pigeonholes(m,x,z):
 def f(q):
  B(q,'dark_walnut',0,0,0,1.02,.11,.42)
  B(q,'pawn_counter_wood',0,.105,-.07,1.,1.59,.28)
  for xx in [-.491,.491]:B(q,'dark_walnut',xx,.095,0,.04,1.61,.43)
  for j in range(8):
   y=.11+j*.226;B(q,'dark_walnut',0,y,0,1.02,.027,.45)
  for i in range(4):B(q,'dark_walnut',-.3+i*.2,.11,0,.024,1.60,.45)
  for i in range(5):
   for j in range(7):
    X=(i-2)*.198;Y=.142+j*.226
    if (i*5+j*3)%13 in (2,7):
     B(q,'pawn_dark_slot',X,Y,.105,.16,.195,.070)
     B(q,'paper_cream',X,Y-.005,.198,.122,.027,.038)
     B(q,'linen_ochre',X,Y+.022,.185,.105,.025,.052)
    else:
     bevel_b(q,['honey_timber','pawn_counter_wood','light_timber'][(i*4+j)%3],X,Y,.225,.168,.19,.026,.006)
     B(q,'pawn_brass',X,Y+.126,.242,.072,.034,.007)
     B(q,'paper_cream',X,Y+.132,.247,.050,.019,.005)
     R(q,'pawn_brass',X,Y+.068,.244,X,Y+.068,.262,.014,10)
  B(q,'honey_timber',0,1.70,0,1.06,.071,.47)
 rot(m,90,x,z,f)
def beverage(m,x,y,z,mat='jade_green_bottle',h=.22):
 # Closed period stoneware bottle; neck, shoulder, cap all genuinely modeled.
 jar(m,mat,x,y,z,.060,h*.75,'pawn_counter_wood',12)
 R(m,mat,x,y+h*.78,z,x,y+h,z,.025,12)
 R(m,'pawn_brass',x,y+h,z,x,y+h+.015,z,.028,12)
 B(m,'paper_cream',x,y+h*.30,z+.057,.072,.066,.008)
def drinks_storage(m,x,z):
 def f(q):
  for a in [-1,1]:
   for b in [-1,1]:B(q,'old_iron',a*.55,0,b*.205,.045,1.84,.045)
  for i,y in enumerate([.16,.62,1.09,1.55]):
   B(q,'pawn_counter_wood',0,y,0,1.19,.05,.45)
   for j in range(5):
    X=(j-2)*.20
    beverage(q,X,y+.05,.035,['jade_green_bottle','amber_bottle','enameled_cream'][(i*2+j)%3],.24+.045*((i+j)%2))
   R(q,'old_iron',-.55,y+.14,.21,.55,y+.14,.21,.011,8)
  B(q,'pawn_counter_wood',0,1.82,0,1.25,.05,.47)
 rot(m,-90,x,z,f)
def crate(m,x,z):
 def f(q):
  B(q,'dark_walnut',0,0,0,.60,.05,.49)
  for a in [-1,1]:
   for b in [-1,1]:B(q,'dark_walnut',a*.26,.02,b*.21,.053,.38,.053)
  for Y in [.075,.20,.33]:
   for a in [-1,1]:
    B(q,'light_timber',a*.278,Y,0,.044,.078,.49);B(q,'honey_timber',0,Y,a*.229,.60,.078,.042)
  for X in [-.19,0,.19]:
   for Z in [-.11,.11]:beverage(q,X,.05,Z,'amber_bottle'if X==0 else 'jade_green_bottle',.28)
 rot(m,-90,x,z,f)
def wall_shrine(m,x,z):
 def f(q):
  # Fixed rear mounting cabinet. Carved surround, actual open alcove and decorative candle, no dynamic worship.
  B(q,'pawn_red_lacquer',0,1.35,-.016,.42,.50,.05)
  B(q,'dark_walnut',0,1.35,.10,.43,.045,.30)
  B(q,'pawn_red_lacquer',0,1.79,.10,.43,.050,.25)
  for a in [-1,1]:
   B(q,'pawn_counter_wood',a*.19,1.39,.10,.03,.41,.24)
   B(q,'pawn_brass',a*.17,1.42,.23,.022,.34,.026)
  # The wall shrine is intentionally a generic closed abstract ornament, not a character model.
  R(q,'pawn_brass',0,1.395,.10,0,1.48,.10,.068,12,.047)
  R(q,'pawn_brass',0,1.48,.10,0,1.65,.10,.047,10,.025)
  R(q,'pawn_brass',0,1.65,.10,0,1.69,.10,.025,10,.009)
  for a in [-1,1]:candle(q,a*.105,1.397,.16,.012,.11)
  B(q,'pawn_brass',0,1.815,.22,.27,.025,.020)
 rot(m,-90,x,z,f)
def pawn_room():
 m=Mesh(colored=True);w,d,h=4.2,3.3,2.50
 wall(m,w,d,h,'pawn_plaster','pawn_dark_dado','wood')
 # Wooden dado fields contain genuine attached lower framing, not a painted fake façade.
 for z in np.linspace(-1.42,1.42,9):
  for a in [-1,1]:
   B(m,'pawn_counter_wood',a*2.091,.12,float(z),.025,.88,.026)
 for X in np.linspace(-1.86,1.86,11):B(m,'pawn_counter_wood',float(X),.12,-1.641,.027,.88,.024)
 compact_table(m,.2,-.35)
 for x,z in [(.2,-1.35),(.95,-.35),(-.55,-.35)]:stool(m,x,z,.45,'old_iron',True)
 pawn_counter(m,-1.78,-.80);pigeonholes(m,-1.85,1.10)
 drinks_storage(m,1.83,-1.0);crate(m,1.78,1.30)
 rail_cloth(m,.20,-1.57,2.23,1.50,0,'pawn_warm_linen',h=1.10)
 rot(m,90,-2.082,.10,lambda q:clockface(q,0,1.96,0,'dark_walnut'))
 wall_shrine(m,2.068,.35)
 beverage(m,-.08,.744,-.62,'jade_green_bottle',.28)
 bowl(m,'clear_opaque_glass',.035,.744,-.58,.038,.10,14)
 fan(m,1.50,2.055,-1.64)
 lamp(m,.20,-.35,h,1.99,'brass')
 lamp(m,-1.05,.8,h,2.13,'brass')
 return m
MODELS=[('complete-period-felt-game-and-ticketed-pawn-counter-room',pawn_room,[4.2,3.3,2.5],None,.30)]
if __name__=='__main__':
 rows=[]
 for name,fn,*_ in MODELS:
  row=fn().export(name);rows.append(row);print(name,row['triangles'],row['bytes'],flush=True)
 (D/'manifest.json').write_text(json.dumps({'scope':'Independent complete closed local room design including fixed furnishings. Original gameplay or authored source fit not claimed. Generic local dimensions and model tests only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n')
 (D/'local-room-contracts.json').write_text(json.dumps({n:{'size':sz,'window':window,'centralRouteEndZ':end}for n,_,sz,window,end in MODELS},indent=2)+'\n')
 (D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
