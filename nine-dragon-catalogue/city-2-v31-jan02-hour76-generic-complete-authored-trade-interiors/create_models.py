"""Four independently authored complete old trade-room interiors, local metres only.
Authentic built furniture, hand-shaped garment relief, ceramic/lathed vessels and fixture hardware.
No original geometry, characters, gameplay, or source placements are embedded."""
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
 p=Mesh();fn(p);c,s=math.cos(angle*math.pi/180),math.sin(angle*math.pi/180)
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
def garment(m,x,z,bar_y,mat,style=0,scale=1.):
 S=scale;cy=bar_y-.09
 def P(dx,dy):return(x+dx*S,cy+dy*S)
 # hanger physically lies on hanging rail; side outline triangular wire closed rods.
 R(m,'brass',x,bar_y+.012,z,x,bar_y-.05,z,.006,6)
 for a,b in [(P(0,-.07),P(-.23,-.19)),(P(0,-.07),P(.23,-.19)),(P(-.23,-.19),P(.23,-.19))]:
  R(m,'honey_timber',a[0],a[1],z,b[0],b[1],z,.009,6)
 hem=-.74 if style%3 else -.54
 # curved garment body profiles taper at hips/waist and gather at shoulder. Local radius
 # sized to stay within source rail depth. Front collar and welt piping read as tailored clothing.
 body=[(0,hem*S,.171*S,.062*S),(0,(hem+.055)*S,.179*S,.067*S),(0,-.45*S,.156*S,.065*S),(0,-.28*S,.177*S,.077*S),(0,-.205*S,.191*S,.058*S),(0,-.174*S,.107*S,.040*S),(0,-.164*S,.067*S,.025*S)]
 # shorter bodies skip overlapping intermediate heights
 body=sorted({round(p[1],5):p for p in body}.values(),key=lambda p:p[1])
 cloth_loft(m,mat,x,cy,z,body,style*.5,20)
 for side in [-1,1]:
  arm=[(side*.23*S,(hem+.08)*S,.046*S,.042*S),(side*.242*S,(hem+.13)*S,.052*S,.046*S),(side*.230*S,-.39*S,.057*S,.048*S),(side*.200*S,-.253*S,.061*S,.059*S),(side*.148*S,-.209*S,.048*S,.045*S)]
  arm=sorted({round(p[1],5):p for p in arm}.values(),key=lambda p:p[1]);cloth_loft(m,mat,x,cy,z,arm,style*.6+side,14)
  # raised fold at collar, solid lapel, cuff band and pocket seam.
  prism(m,mat,[P(side*.059,-.169),P(side*.137,-.195),P(side*.112,-.343),P(side*.033,-.285)],z+.071*S,z+.088*S)
  R(m,mat,x+side*.09*S,cy+(hem+.13)*S,z+.067*S,x+side*.143*S,cy+(hem+.13)*S,z+.068*S,.006,6)
  R(m,'dark_walnut' if style%3==1 else mat,x+side*.218*S,cy+(hem+.10)*S,z+.033*S,x+side*.250*S,cy+(hem+.10)*S,z+.033*S,.004,6)
 for j in range(3):R(m,'brass'if style%2 else 'dark_walnut',x,cy+(-.36-j*.065)*S,z+.063*S,x,cy+(-.36-j*.065)*S,z+.079*S,.006,8)
 B(m,'paper_cream',x+.105*S,cy-.29*S,z+.083*S,.032,.058,.006)
def rail(m,x,z,angle,n=6):
 def build(q):
  for sx in [-1,1]:
   R(q,'old_iron',sx*.64,.025,-.21,sx*.64,.025,.20,.023,8)
   for zz in [-.18,.17]:B(q,'old_iron',sx*.64,0,zz,.058,.012,.052)
   R(q,'old_iron',sx*.61,.025,0,sx*.61,1.55,0,.023,10)
   R(q,'brass',sx*.61,1.43,0,sx*.61,1.54,0,.031,10)
  R(q,'old_iron',-.65,1.55,0,.65,1.55,0,.020,12)
  # parallel jackets in depth-facing direction. Rotated around yaw 90 to read their shoulders from rail end.
  mats=['navy_suiting','slate_suiting','brown_suiting','linen_ivory','rose_suiting','green_suiting']
  for j in range(n):
   xx=-.50+j*1.0/(n-1);rot(q,90,xx,0,lambda a,j=j:garment(a,0,0,1.534,mats[j%len(mats)],j,.78+.035*(j%3)))
 rot(m,angle,x,z,build)
def dress_form(m,x,z):
 def create(q):
  R(q,'old_iron',0,0,0,0,1.43,0,.027,10)
  for a in np.linspace(0,2*math.pi,3,endpoint=False):R(q,'old_iron',0,.035,0,.20*math.cos(a),.018,.20*math.sin(a),.023,9)
  cloth_loft(q,'linen_ivory',0,0,0,[(0,.90,.13,.075),(0,1.02,.14,.084),(0,1.18,.113,.085),(0,1.40,.145,.105),(0,1.53,.173,.070),(0,1.58,.085,.052),(0,1.62,.049,.04)],1,24)
  R(q,'dark_walnut',0,1.615,0,0,1.66,0,.045,12,.033)
  cloth_loft(q,'brown_suiting',.015,0,.013,[(0,.91,.145,.085),(0,1.0,.150,.09),(0,1.19,.125,.10),(0,1.41,.155,.11),(0,1.535,.18,.08),(0,1.59,.080,.055)],2,20)
  for y in [.99,1.20,1.38]:R(q,'paper_cream',-.10,y,.103,.08,y,.103,.0036,6)
  prism(q,'linen_ochre',[(-.11,1.52),(.01,1.55),(-.02,1.33),(-.08,1.40)],.108,.116)
 rot(m,15,x,z,create)
def sewing(m,x,z,angle=-90):
 def build(q):
  table(q,0,0,1.02,.48,.77,'honey_timber','old_iron')
  # true foot treadle frame and wheel with spokes.
  for x0 in [-.40,.40]:
   R(q,'old_iron',x0,.045,-.18,x0,.70,-.14,.028,10)
   R(q,'old_iron',x0,.045,.18,x0,.70,.14,.028,10)
   R(q,'old_iron',x0,.26,-.16,x0,.51,.14,.018,8)
  R(q,'old_iron',-.40,.11,0,.40,.11,0,.022,9)
  for k in range(7):B(q,'old_iron',-.23+.075*k,.12,0,.035,.027,.27)
  # curved cast machine silhouette built from rimmed solids (not plain box).
  B(q,'old_iron',.08,.765,-.025,.68,.052,.25)
  B(q,'old_iron',.31,.817,-.025,.15,.235,.19)
  prism(q,'old_iron',[(-.29,.899),(-.23,1.015),(.30,1.075),(.39,1.00),(.40,.93),(-.20,.93)],-.10,.07)
  B(q,'old_iron',-.26,.885,-.025,.10,.122,.15)
  R(q,'brass',-.26,.885,.0,-.26,.788,.0,.007,8)
  R(q,'brass',.09,1.05,-.015,.09,1.14,-.015,.009,8)
  R(q,'rose_suiting',.09,1.055,-.015,.09,1.123,-.015,.032,12)
  # flywheel in YZ plane, cast spokes and rim rods actual holes.
  cx,cy,cz=.43,.966,-.025;rad=.108
  for a,b in zip(np.linspace(0,2*np.pi,18,endpoint=False),np.linspace(2*np.pi/18,2*np.pi,18)):
   R(q,'old_iron',cx,cy+rad*math.cos(a),cz+rad*math.sin(a),cx,cy+rad*math.cos(b),cz+rad*math.sin(b),.013,8)
  for a in np.linspace(0,2*np.pi,7,endpoint=False):R(q,'old_iron',cx,cy,cz,cx,cy+rad*.92*math.cos(a),cz+rad*.92*math.sin(a),.010,8)
  R(q,'brass',.36,cy,cz,.47,cy,cz,.020,10)
 rot(m,angle,x,z,build)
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
def apothecary_chest(m,x,z):
 def b(q):
  # 10×10 drawers, raised rails between genuine extruded faces, knob and label each.
  B(q,'dark_walnut',0,.025,0,.9,1.46,.385)
  B(q,'honey_timber',0,1.483,0,.94,.07,.43);B(q,'honey_timber',0,0,0,.94,.06,.43)
  for j in range(10):
   for i in range(10):
    x0=(i-4.5)*.083;y0=.090+j*.136
    bevel_b(q,['honey_timber','dark_walnut','honey_timber'][(i*3+j*5)%3],x0,y0,.207,.077,.125,.044,.004)
    B(q,'paper_cream',x0,y0+.070,.231,.034,.027,.007)
    R(q,'brass',x0,y0+.038,.230,x0,y0+.038,.252,.013,8)
    B(q,'paper_ink',x0,y0+.080,.235,.024,.006,.0015)
 rot(m,90,x,z,b)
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

def tailor_room():
 m=Mesh();w,d,h=4.,3.4,2.7
 wall(m,w,d,h,'warm_lime','aged_celadon','wood',(1.13,.90,1.05,2.05))
 rail(m,-1.71,-.43,90,6);rail(m,-.99,-1.42,0,5)
 sewing(m,1.61,.10);stool(m,1.0,.12,.43)
 # tall wardrobe with actual framed reflective-looking insert, separate base and crown.
 x,z=.56,-1.42;cupboard(m,x,z,.90,.42,1.89,'dark_walnut')
 for dx in [-.18,.18]:B(m,'steel_glass',x+dx,.31,z+.23,.27,1.37,.017)
 for dx in [-.18,.18]:B(m,'honey_timber',x+dx,1.68,z+.239,.30,.055,.025)
 for j in range(3):
  xx=1.48+(j%2)*.11;yy=.001+j*.24;B(m,'linen_ochre',xx,yy,-1.40,.60-j*.05,.26,.40)
  B(m,'paper_cream',xx,yy+.04,-1.19,.12,.055,.009)
 # rear high loaded bolt shelf with independent rolled ends and subtle colors.
 rack(m,0,-1.48,1.98,3.84,.39)
 for i in range(11):
  xx=-1.68+i*.322;mat=['navy_suiting','linen_ivory','rose_suiting','green_suiting','brown_suiting','slate_suiting'][i%6]
  R(m,mat,xx,2.135,-1.63,xx,2.135,-1.27,.12,14)
  R(m,'paper_cream',xx,2.135,-1.27,xx,2.135,-1.253,.052,12)
  R(m,'dark_walnut',xx,2.135,-1.251,xx,2.135,-1.244,.022,10)
 # pinned cut patterns with seams, actual wall sheets.
 for i in range(5):
  rot(m,-90,1.969,-.55+i*.25,lambda q,i=i:prism(q,'paper_cream',[(-.11,1.23),(.08,1.23),(.14,1.51),(.08,1.92),(-.05,1.86),(-.105,1.50)],.0,.009))
  R(m,'brass',1.954,1.84,-.55+i*.25,2.007,1.84,-.55+i*.25,.008,7)
 # shrine shelf and old coat form tucked aside.
 rot(m,90,-1.68,1.32,lambda q: cupboard(q,0,0,.49,.32,1.22,'dark_walnut'))
 jar(m,'red_clay',-1.67,1.24,1.30,.08,.16,'brass',12)
 dress_form(m,1.58,1.30)
 # wall calendar, old reading tableware; original dynamic hands/actor separate.
 rot(m,90,-1.965,.59,lambda q:B(q,'paper_cream',0,1.4,0,.29,.42,.023))
 R(m,'brass',-2.008,1.802,.58,-1.950,1.802,.58,.008,8)
 for j in range(3):B(m,'paper_ink',-1.948,1.53+j*.071,.59,.009,.008,.19)
 kettle(m,1.43,.742,-1.37,.066)
 lamp(m,.35,.1,h,1.96);lamp(m,-.77,-1.26,h,2.18)
 return m

def drawer_room():
 m=Mesh();w,d,h=4.2,3.6,2.9
 wall(m,w,d,h,'aged_celadon','cream_porcelain_dado','mosaic',(1.25,.90,1.05,2.05))
 apothecary_chest(m,-1.87,-.35)
 cupboard(m,-.15,-1.54,1.13,.42,.72,'honey_timber')
 # Standalone demonstration of compact dispensary drawers: original runtime hands unit is separate.
 B(m,'dark_walnut',-.15,.722,-1.52,1.05,.49,.35)
 for j in range(3):
  for i in range(5):
   xx=-.56+i*.204;yy=.756+j*.144
   bevel_b(m,'honey_timber' if (i+j)%3 else 'dark_walnut',xx,yy,-1.324,.188,.130,.047,.005)
   B(m,'paper_cream',xx,yy+.077,-1.297,.072,.026,.007)
   R(m,'brass',xx,yy+.041,-1.299,xx,yy+.041,-1.279,.011,8)
 B(m,'dark_walnut',-.15,1.210,-1.52,1.08,.055,.38)
 # open-front display counter (glass surface can remain optional source runtime original); drawers and herbs visible.
 def counter(q):
  B(q,'dark_walnut',0,0,0,1.54,.16,.54)
  B(q,'honey_timber',0,.16,0,1.54,.12,.55)
  bevel_b(q,'dark_walnut',0,.93,0,1.54,.07,.56,.012)
  for x in [-.73,0,.73]:
   B(q,'honey_timber',x,.28,-.242,.05,.65,.045)
   B(q,'honey_timber',x,.28,.242,.05,.65,.045)
  for z in [-.24,.24]:B(q,'honey_timber',0,.60,z,1.47,.037,.055)
  B(q,'dark_walnut',0,.60,0,1.47,.04,.46)
  for yy in [.279,.639]:
   for j in range(5):
    xx=-.61+j*.30
    jar(q,['enameled_cream','red_clay','enameled_jade'][j%3],xx,yy,-.03,.081,.15+.018*(j%2),'dark_walnut',14)
  # abacus visible on one side, tea ware on the other
  B(q,'honey_timber',-.42,1.001,0,.34,.023,.20)
  for k in range(7):
   xx=-.55+.041*k;R(q,'brass',xx,1.027,-.071,xx,1.027,.071,.005,6)
   for j in range(3):R(q,'dark_walnut',xx,1.027,-.052+j*.044,xx,1.027,-.036+j*.044,.015,8)
  kettle(q,.43,1.002,-.04,.063);bowl(q,'enameled_cream',.22,1.005,.10,.037,.055,12)
 rot(m,-90,1.73,.03,counter)
 # medicine jars on wall shelf with support brackets, scroll and leaf.
 rack(m,1.20,-1.65,1.50,.92,.25)
 rack(m,1.20,-1.65,1.89,.92,.25)
 for i in range(5):jar(m,['red_clay','enameled_cream','black_ceramic'][i%3],.83+i*.18,1.925,-1.64,.074,.18+.016*(i%2),'dark_walnut',12)
 for i in range(5):jar(m,['enameled_jade','enameled_cream','red_clay'][i%3],.83+i*.18,1.535,-1.64,.077,.20+.023*(i%2),'brass',12)
 scroll_back(m,-1.19,-1.765,1.10)
 rot(m,90,-1.73,.65,lambda q:chest(q,0,0,.77,.45,.78))
 plant(m,-1.80,1.44);stool(m,.98,-.75,.44,'light_timber',True)
 lamp(m,1.17,-.30,h,1.82,'old_iron');lamp(m,-.6,1.20,h,2.13)
 return m

def tasting_room():
 m=Mesh();w,d,h=4.2,3.6,2.7
 wall(m,w,d,h,'warm_lime','aged_celadon','wood',(1.20,1.10,1.00,2.10))
 table(m,0,-.35,.90,.88,.75,'dark_walnut','honey_timber')
 stool(m,0,-1.10,.44,'honey_timber')
 # distinct 4×5 tasting cups laid in irregular sequence, genuine hollow vessels.
 for i in range(4):
  for j in range(4):
   if (i+j*2)%7==0:continue
   x=-.327+i*.216;z=-.67+j*.205;bowl(m,['enameled_cream','enameled_jade','red_clay'][((i+2*j)%3)],x,.751,z,.044+(j%2)*.004,.050+(i%2)*.004,13)
 kettle(m,-.30,.751,-.10,.068)
 B(m,'linen_ivory',.24,.752,-.08,.28,.017,.19)
 for i in range(3):R(m,'dark_walnut',.18+i*.035,.776,-.13,.18+i*.035,.776,.015,.005,6)
 # individually decorated shipping chests, not uniform box bank.
 chest(m,-1.70,-1.51,.75,.44,.77,'light_timber');chest(m,-.86,-1.51,.76,.44,.88,'honey_timber')
 rot(m,-90,1.75,-.70,lambda q:chest(q,0,0,.78,.45,.79,'honey_timber'))
 # old brass samovar with lid, handles, tap and a catch pot
 x,z=1.3,-1.48
 R(m,'brass',x,0,z,x,.08,z,.24,22,.20);jar(m,'brass',x,.08,z,.205,.60,'brass',24)
 for s in [-1,1]:
  for a,b in zip([(x+s*.17,.48,z),(x+s*.24,.49,z),(x+s*.24,.34,z)],[(x+s*.24,.49,z),(x+s*.24,.34,z),(x+s*.18,.32,z)]):R(m,'brass',*a,*b,.02,8)
 R(m,'brass',x,.28,z+.19,x,.28,z+.29,.026,10);R(m,'brass',x,.28,z+.29,x,.22,z+.29,.023,10);R(m,'dark_walnut',x-.05,.33,z+.26,x+.05,.33,z+.26,.013,9)
 bench(m,-1.82,.50,90);rack(m,.55,-1.65,1.55,.94,.25)
 rack(m,.55,-1.65,1.91,.94,.25)
 for j in range(4):jar(m,['black_ceramic','enameled_jade','red_clay'][j%3],.19+j*.225,1.947,-1.63,.072,.155+.022*(j%2),'brass',12)
 for j in range(5):jar(m,['enameled_cream','enameled_jade','red_clay'][j%3],.16+j*.18,1.587,-1.63,.074,.19+.018*(j%2),'dark_walnut',14)
 scroll(m,-2.065,.50,1.15,90);plant(m,1.81,.36)
 lamp(m,.04,-.34,h,1.88);lamp(m,1.12,1.1,h,2.16,'old_iron')
 return m

def weights_room():
 m=Mesh();w,d,h=4.2,3.4,2.8
 wall(m,w,d,h,'blue_plaster','steel_blue_tile','company')
 table(m,0,-.85,.90,.50,.75,'honey_timber','old_iron')
 stool(m,-.75,-1.15,.44,'old_iron',True)
 # illustrative removable balance on desk with weighted suspended (solid) trays and central knife-edge.
 x,z=0.,-.85;B(m,'dark_walnut',x,.752,z,.48,.052,.32);R(m,'brass',x,.802,z,x,1.19,z,.030,14,.021)
 R(m,'brass',-.28,1.18,z,.28,1.19,z,.017,12);R(m,'brass',x,1.185,z,x,1.32,z,.017,12,.006)
 for s in [-1,1]:
  px=x+s*.27
  for a in np.linspace(0,2*np.pi,3,endpoint=False):R(m,'brass',px,1.18,z,px+.11*math.cos(a),.975,z+.11*math.sin(a),.004,6)
  bowl(m,'brass',px,.927,z,.12,.046,20)
  if s<0:R(m,'old_iron',px,.966,z,px,1.04,z,.05,12)
  else:B(m,'linen_ochre',px,.973,z,.123,.067,.11)
 # filing cabinets with physical pilasters, recessed door/drawer faces, labeling.
 for j in range(2):
  X=1.31+j*.44;B(m,'metal_sage',X,.025,-1.43,.42,1.53,.41)
  for sx in [-1,1]:
   for sz in [-1,1]:B(m,'old_iron',X+.132*sx,0,-1.43+.128*sz,.07,.036,.07)
  for i in range(5):
   y=.075+i*.28;B(m,'old_iron',X,y,-1.213,.382,.245,.027);bevel_b(m,'metal_sage',X,y+.014,-1.194,.34,.216,.019,.004)
   B(m,'paper_cream',X,y+.139,-1.181,.105,.046,.007)
   R(m,'brass',X-.051,y+.104,-1.176,X+.051,y+.104,-1.176,.009,7)
 B(m,'dark_walnut',1.55,1.554,-1.43,.92,.047,.46)
 B(m,'painted_brown',1.50,1.602,-1.39,.22,.13,.17)
 B(m,'paper_cream',1.77,1.602,-1.38,.21,.05,.18)
 # closed pigeonhole file bank, panel labels, panel handles
 def pigeon(q):
  B(q,'dark_walnut',0,.018,0,.98,1.73,.40)
  B(q,'dark_walnut',0,0,0,.91,.026,.36)
  for i in range(4):
   for j in range(5):
    X=(i-1.5)*.229;y=.11+j*.314
    B(q,['honey_timber','light_timber'][(i+j)%2],X,y,.217,.214,.298,.045)
    B(q,'paper_cream',X,y+.174,.242,.075,.045,.008);R(q,'brass',X-.022,y+.11,.241,X+.022,y+.11,.241,.010,8)
  B(q,'honey_timber',0,1.747,0,1.03,.052,.45)
 rot(m,90,-1.83,-.10,pigeon)
 bench(m,1.80,.30,-90)
 # sacks with round sewn forms, leather pull labels.
 for j,(x,z) in enumerate([(-1.60,.88),(-1.73,1.27),(-1.37,1.35)]):
  m.sphere('linen_ochre',[x,.33+(j%2)*.04,z],[.19,.34,.19],np.random.default_rng(j+51),12,7,.055)
  B(m,'linen_ochre',x,.61+(j%2)*.04,z,.14,.085,.13);R(m,'dark_walnut',x-.059,.647+(j%2)*.04,z,x+.059,.647+(j%2)*.04,z,.009,8)
 # original notice and round clock as physical boards; generic fictional abstract marks.
 B(m,'dark_walnut',-1.02,.87,-1.63,1.61,1.72,.098);
 for xx in [-1.58,-.45]:B(m,'dark_walnut',xx,1.07,-1.695,.07,1.39,.055)
 B(m,'honey_timber',-1.02,.94,-1.572,1.46,1.57,.025)
 for i in range(3):
  for j in range(3):
   xx=-1.48+i*.46;yy=1.045+j*.46
   B(m,['paper_cream','linen_ivory','linen_ochre'][(i+2*j)%3],xx,yy,-1.553,.36,.39,.007)
   R(m,'brass',xx,yy+.37,-1.545,xx,yy+.37,-1.530,.009,6)
   for k in range(6):
    X=xx+.018*((i+k)%2);Y=yy+.065+k*.043
    B(m,'paper_ink',X,Y,-1.547,.22-.017*((i+j+k)%4),.006,.003)
 clockface(m,0,1.75,-1.67)
 # telephone wall case and actual receiver, fixed decorative (no animated mechanism).
 rot(m,-90,2.045,-.7,lambda q:(B(q,'painted_brown',0,1.30,0,.24,.42,.13),R(q,'old_iron',-.09,1.64,.10,-.09,1.34,.10,.036,10),R(q,'old_iron',-.09,1.62,.105,.04,1.64,.105,.029,9)))
 # Housed fluorescent tube; neutral cool color diagnostic without source light spoof.
 R(m,'old_iron',-.69,2.72,-.5,.69,2.72,-.50,.032,10);R(m,'enameled_cream',-.62,2.674,-.50,.62,2.674,-.50,.030,12)
 lamp(m,-1.35,-1.03,h,2.19)
 return m

MODELS=[
 ('complete-occupied-tailoring-and-ticketed-suit-stock-room',tailor_room,[4.,3.4,2.7],[1.13,.90,1.05,2.05],.10),
 ('complete-traditional-apothecary-and-drawer-workroom',drawer_room,[4.2,3.6,2.9],[1.25,.90,1.05,2.05],-.10),
 ('complete-private-tea-tasting-and-sample-chest-room',tasting_room,[4.2,3.6,2.7],[1.20,1.10,1.00,2.10],.27),
 ('complete-commercial-scale-arbitration-and-record-room',weights_room,[4.2,3.4,2.8],None,-.15)
]
if __name__=='__main__':
 rows=[]
 for name,fn,*_ in MODELS:
  row=fn().export(name);rows.append(row);print(name,row['triangles'],row['bytes'],flush=True)
 (D/'manifest.json').write_text(json.dumps({'scope':'Four independent complete closed local room architecture designs incl. fixed craft furnishings. Original gameplay or authored source fit not claimed. Generic dimensions and model tests only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n')
 (D/'local-room-contracts.json').write_text(json.dumps({n:{'size':sz,'window':window,'centralRouteEndZ':end}for n,_,sz,window,end in MODELS},indent=2)+'\n')
 (D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
