"""Original source-role architecture in independent generic local metre space.
No original source arrays, addresses, placement, rig, moving/collision parts.
"""
from generic_mesh_pbr import Mesh, material, OUT, QA, beam, norm
import math, json
from math import sin,cos,pi
import numpy as np

for args in [
 ('flight_cast_ochre',[.53,.465,.37],'rainwall',.94,0),('flight_wet_lower',[.37,.40,.35],'wet',.94,0),
 ('flight_cream_tile',[.68,.62,.47],'glazed_tile',.92,0),('flight_blue_tile',[.22,.39,.37],'glazed_tile',.75,0),
 ('flight_oxide_bearing',[.43,.22,.13],'iron',.73,.54),('flight_rivet',[.51,.46,.30],'iron',.69,.58),
 ('ridge_lime_roof',[.54,.53,.45],'shotcrete',.94,0),('ridge_tar_patch',[.32,.36,.35],'raked',.86,0),('ridge_roof_tan',[.66,.56,.415],'limestone',.92,0),
 ('roof_edge_copper',[.29,.40,.35],'iron',.78,.65),('roof_edge_oxide',[.44,.28,.17],'iron',.77,.48),
 ('roofway_oiled_plank',[.46,.32,.20],'wood',.91,0),('roofway_grey_plank',[.43,.40,.31],'wood',.94,0),('roofway_hemp',[.57,.43,.25],'cloth',.94,0),
 ('catch_tawny_cane',[.58,.42,.24],'wood',.89,0),('catch_weathered_cane',[.46,.36,.23],'wood',.91,0),
 ('catch_net_hemp',[.46,.38,.26],'cloth',.94,0),('catch_lash',[.28,.21,.14],'cloth',.95,0),
 ('catch_anchor',[.31,.37,.34],'iron',.74,.62),('catch_warm_bronze',[.46,.35,.18],'iron',.73,.57),
]:material(*args)

def B(m,ma,x,X,y,Y,z,Z):
 if min(X-x,Y-y,Z-z)>1e-6:m.box(ma,[x,y,z],[X,Y,Z])
def rod(m,ma,a,b,r,n=8,r2=None):m.rod(ma,a,b,r,n,r2)
def prism(m,ma,A,C):
 a=np.asarray(A,float);c=np.asarray(C,float);m.ring(ma,a,c,a.mean(0),c.mean(0))
def compose(m,part,at,angle=0.):
 # standard local-yaw transform; all texture attributes unaffected
 c=cos(angle);s=sin(angle);M=np.array([[c,0,s],[0,1,0],[-s,0,c]])
 for ma,rows in part.parts.items():
  v=np.asarray(rows,float);v[:,:3]=v[:,:3]@M.T+np.asarray(at);v[:,3:6]=v[:,3:6]@M.T;m.parts.setdefault(ma,[]).extend(v.tolist())
def chamfer_rect(x,z,c):
 return [(-x+c,-z),(x-c,-z),(x,-z+c),(x,z-c),(x-c,z),(-x+c,z),(-x,z-c),(-x,-z+c)]
def chamfer_solid(m,ma,x,z,b,t,c=.035):
 q=chamfer_rect(x,z,c);prism(m,ma,[[a,b,i] for a,i in q],[[a,t,i]for a,i in q])
def four_flights():
 m=Mesh();rng=np.random.default_rng(116)
 # Four returning arc flights, with rounded local dimensions and no exported source coordinates.
 # Each separate closed mineral block has an independent tile surface and paired underslung corrosion-worn bearing bars.
 for i in range(88):
  k=i%22;f=i//22;q=k/21 if f%2==0 else 1-k/21;t=math.pi*.49*q
  X=17.5*(1-cos(t));Z=-15.5*sin(t);Y=.915*i
  d=np.array([17.5*sin(t)+.1,0,-15.5*cos(t)]);d=norm(d)
  # local Z is flight tangent, aligning width over arc; symmetric at each turnaround.
  ang=math.atan2(d[0],d[2]);p=Mesh();hw=.81;hd=1.24
  chamfer_solid(p,'flight_cast_ochre',hw,hd,-.32,.23,.042)
  # full underlying mineral allows the tiled seams to be real without route holes; top only.
  B(p,'flight_wet_lower',-.765,.765,-.335,-.321,-1.105,1.105)
  # Fine tiled grout comes from periodic embedded PBR rather than redundant tiny boxes.
  # Three closed coplanar-in-height (separated seam) bands keep the real tread contour.
  B(p,'flight_cream_tile',-.785,.785,.232,.264,-1.215,1.215)
  B(p,'flight_cream_tile',-.704,.704,.266,.294,-1.202,1.202)
  for side in (-1,1):
   x0,x1=(.709,.775) if side>0 else (-.775,-.709)
   B(p,'flight_blue_tile' if (i//5+side)%4==0 else 'flight_cream_tile',x0,x1,.266,.294,-1.202,1.202)
  # each edge drip has a narrow genuine cap and an originally-role lower iron bearer
  for sg in (-1,1):
   z=sg*.82
   B(p,'flight_oxide_bearing',-.67,.67,-.412,-.328,z-.075,z+.075)
   B(p,'flight_oxide_bearing',-.62,.62,-.436,-.414,z-.098,z+.098)
   # bevel wear collar under ends, visible against silhouette on long run
   for x in (-.53,.53):
    B(p,'flight_wet_lower',x-.14,x+.14,-.345,-.318,z-.12,z+.12)
    rod(p,'flight_rivet',[x,-.435,z],[x,-.469,z],.031,6)
  compose(m,p,[X,Y,Z],ang)
 return m

def uneven_roof_bank():
 m=Mesh()
 # Four height levels between the two rows, eight separate cap surfaces and one clear low link.
 # A missing bay/yard stays open along the north edge; no house bodies included.
 caps=[(-16.0,-8.0,3.65,9.75,9.1),(-7.75,-1.8,3.65,9.75,6.0),(-1.55,3.75,3.65,9.75,0.0),
 (4.0,10.2,3.65,9.75,6.0),(10.45,16.0,3.65,9.75,6.1),
 (-16.0,-8.1,-9.75,-3.65,6.0),(2.1,8.15,-9.75,-3.65,0.0),(8.4,16.0,-9.75,-3.65,.0)]
 for i,(x,X,z,Z,h) in enumerate(caps):
  # Actual closed roof slab, damp under edge, resurfaced sealed flat upper face. No fictitious raised parapets/walls.
  B(m,'ridge_lime_roof',x+.02,X-.02,h-.145,h-.045,z+.022,Z-.022)
  B(m,'ridge_roof_tan',x+.015,X-.015,h-.041,h+.008,z+.02,Z-.02)
  nx=max(2,round((X-x)/1.65));nz=4
  for a in range(nx):
   for b in range(nz):
    ox=x+(X-x)*a/nx+.027;ux=x+(X-x)*(a+1)/nx-.027;oz=z+(Z-z)*b/nz+.03;uz=z+(Z-z)*(b+1)/nz-.03
    ma='ridge_lime_roof' if (i*4+a+b)%7 else 'ridge_tar_patch'
    if i in (1,4,7) and b==2 and a==nx-1:ma='ridge_tar_patch'
    B(m,ma,ox,ux,h+.010,h+.019,oz,uz)
  # flashing and narrow aged drip edge remain below top, not new blockers
  for zz in [z,Z]:
   B(m,'roof_edge_copper',x+.025,X-.025,h-.119,h+.001,zz-.05,zz+.05)
   B(m,'roof_edge_oxide',x+.08,X-.08,h-.164,h-.125,zz-.068,zz+.068)
   for xx in np.arange(x+.42,X-.21,1.2):
    B(m,'roof_edge_copper',xx-.055,xx+.055,h-.165,h-.05,zz-.065,zz+.065)
  for xx in [x,X]:
   B(m,'roof_edge_copper',xx-.05,xx+.05,h-.118,h+.002,z+.09,Z-.09)
 # Separate diagonal board link across original low roof gap: approximately 7.7 metres, .62m half width.
 # The missing yard to its west remains open. Only two supports, gapped deck and rope visible.
 p=Mesh();L=7.7;w=.62
 for xx in [-.40,.40]:
  B(p,'roof_edge_copper',xx-.064,xx+.064,-.24,-.056,-.44,L+.44)
  for k in range(7):
   z=(k+.5)*L/7;B(p,'roof_edge_oxide',xx-.085,xx+.085,-.25,-.08,z-.07,z+.07)
 for i in range(36):
  z=-.38+i*(L+.76)/36
  a=-w+.015*(i%3);b=w-.012*((i*3)%4)
  B(p,'roofway_grey_plank' if i%6==2 else 'roofway_oiled_plank',a,b,-.050,0,z,z+.205)
 for side in (-1,1):
  x=w*side
  for z in [.10,L/2,L-.10]:
   rod(p,'roof_edge_copper',[x,-.11,z],[x,.985,z],.035,7)
   B(p,'roof_edge_oxide',x-.06,x+.06,-.11,-.055,z-.12,z+.12)
   rod(p,'roofway_hemp',[x,.905,z],[x,.965,z],.047,7)
  for y in [.56,.98]:
   for a,b in [(.1,L/2),(L/2,L-.10)]:
    points=[[x,y-.052*sin(pi*t/7),a+(b-a)*t/7]for t in range(8)]
    for u,v in zip(points,points[1:]):rod(p,'roofway_hemp',u,v,.015,5)
 # direction rises diagonally from low south to low north
 a=np.array([.0,.10,3.72]);b=np.array([3.2,.10,-3.28]);v=b-a;compose(m,p,a,math.atan2(v[0],v[2]))
 return m

def catch_net_structure():
 m=Mesh()
 # Generic seven independent roofside paired bays + north return, with stepped footprint and six gangway gaps.
 # No roof source body, protective collision, masts, soft catcher, safety logic or gangway replacement.
 lens=[8.1,7.4,7.7,5.3,6.5,6.1,5.2];cent=[0,.30,.61,1.13,2.1,3.7,6.0]
 z=0.;ranges=[]
 for i,L in enumerate(lens):ranges.append((z,z+L,cent[i]));z+=L
 openings={(0,-1):.30,(3,-1):.50,(5,-1):.61,(2,1):.50,(5,1):.41,(6,-1):.23}
 def box_segment(q,a,b,high=.058,wide=.048):
  d=np.asarray(b)-a
  if np.linalg.norm(d)>.02:beam(m,q,a,b,wide,high,guide=(0,1,0))
 # segmented rope crossing arranged with a small sag in each axis; connected by real intersections.
 def net_rect(x0,x1,z0,z1,cut=None):
  # cut is an existing gangway footprint interval in z. Geometry does not obstruct it.
  intervals=[(z0,z1)] if cut is None else [(z0,cut[0]),(cut[1],z1)]
  for a,b in intervals:
   if b-a<.1:continue
   # framing along two rim lines, separate pieces end short of shared joints
   for x in [x0,x1]:
    rod(m,'catch_tawny_cane',[x,-.045,a+.008],[x,-.045,b-.008],.073,6)
   for zz in (a+.03,b-.03):
    rod(m,'catch_weathered_cane',[x0+.015,-.045,zz],[x1-.015,-.045,zz],.062,6)
   nz=max(2,round((b-a)/.61));nx=max(2,round((x1-x0)/.61))
   # alternating woven lattice over/under; 6sided rods over only long transverse spans, rectangular thin ropes elsewhere
   for i in range(1,nz):
    zz=a+(b-a)*i/nz
    X=[x0,x0+(x1-x0)*.33,x0+(x1-x0)*.67,x1]
    for j in range(3):
     yy=-.055-.085*sin(pi*j/3);y2=-.055-.085*sin(pi*(j+1)/3)
     # sag follows actual clear spans
     box_segment('catch_net_hemp',[X[j],yy,zz],[X[j+1],y2,zz],.047,.045)
   for k in range(1,nx):
    xx=x0+(x1-x0)*k/nx
    # same sag approximant in x, rope along z lies over cross-weave.
    yy=-.026-.085*sin(pi*k/nx)
    box_segment('catch_net_hemp',[xx,yy,a],[xx,yy,b],.040,.045)
  if cut:
   # lower corner lashing at the four existing approach interruption contacts; no top crossing span.
   for xx in [x0,x1]:
    for zz in cut:
     rod(m,'catch_lash',[xx-.07,-.04,zz],[xx+.07,-.04,zz],.049,6)
 for i,(a,b,c) in enumerate(ranges):
  for side in (-1,1):
   x0=c+(4.9 if side>0 else -8.9);x1=c+(8.9 if side>0 else -4.9)
   t=openings.get((i,side));cut=None if t is None else (a+(b-a)*t-.61,a+(b-a)*t+.61)
   net_rect(x0,x1,a+.015,b-.015,cut)
   # two substantial distinct angled cane arms per original side, joined at original mounting height.
   for zz in [a+.47,b-.49]:
    host=c+side*4.90;end=c+side*8.64
    A=[host,-2.66,zz];Bv=[end,-.07,zz]
    rod(m,'catch_tawny_cane',A,Bv,.102,7)
    # short gusset and steel shoe around the cane host contact
    B(m,'catch_anchor',host-.125,host+.125,-2.86,-2.49,zz-.18,zz+.18)
    for f in [.11,.82,.94]:
     v=np.asarray(A)+(np.asarray(Bv)-A)*f;u=norm(np.asarray(Bv)-A)
     rod(m,'catch_lash',v-u*.04,v+u*.04,.124,7)
    B(m,'catch_warm_bronze',end-.135,end+.135,-.20,-.055,zz-.11,zz+.11)
 # independent return net across the north end; protected opening of centre route is at roof height above.
 c=cent[-1];net_rect(c-8.9,c+8.9,z+.035,z+3.2)
 return m

items=[
 ('tall-four-reversing-curved-flight-mineral-treads-with-tile-caps-and-undertread-bearers',four_flights),
 ('eight-unequal-flat-weathered-roof-caps-and-diagonal-gapped-plank-link',uneven_roof_bank),
 ('paired-stepped-ridge-catch-net-structure-and-northern-return-with-six-approach-gaps',catch_net_structure),
]
rows=[f().export(n) for n,f in items]
report={'scope':'Three independent source-role static art modules in generic local metres. No source mesh or placement; host connections, existing roofs/route/collision and fixtures require fit approval. No moving parts or installed gameplay.','distinctDesignFamilies':3,'triangles':sum(r['triangles'] for r in rows),'bytes':sum(r['bytes'] for r in rows),'models':rows}
(OUT.parent/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
print(json.dumps(report,indent=2))
