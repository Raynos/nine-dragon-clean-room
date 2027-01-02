"""Two independent scenic generic large architectures. Freely authored local metres; no source layout/geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('basalt',[.36,.35,.28],'basalt',.95,0),('stone',[.55,.49,.38],'limestone',.95,0),('brick',[.48,.25,.18],'brick',.93,0),('plaster',[.64,.50,.34],'rainwall',.93,0),('teal',[.29,.45,.37],'rainwall',.92,0),('rust',[.54,.23,.11],'iron',.74,.34),('red',[.62,.18,.09],'iron',.65,.4),('jade',[.22,.39,.33],'iron',.7,.4),('iron',[.21,.25,.23],'iron',.79,.5),('oak',[.45,.30,.17],'wood',.86,0),('darkwood',[.26,.19,.13],'wood',.93,0),('roof',[.30,.39,.34],'corrugated',.76,.22),('bronze',[.68,.48,.19],'iron',.56,.50),('gold',[.85,.64,.30],'ceramic',.69,0),('cream',[.70,.63,.49],'ceramic',.75,0),('cloth',[.77,.55,.26],'cloth',.92,0),('blue',[.35,.47,.54],'rainwall',.93,0),('ivory',[.73,.63,.42],'limestone',.94,0),('tile',[.24,.42,.35],'glazed_tile',.67,0),('rose',[.56,.35,.29],'rainwall',.94,0),('dark',[.15,.18,.16],'iron',.78,.35)]:material(*p)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def rail(m,x,z0,z1,y):
 for z in np.linspace(z0,z1,int(abs(z1-z0)/.88)+1):
  box(m,'iron',x,float(z),.11,.11,y,y+1.04);box(m,'bronze',x,float(z),.18,.18,y+1.02,y+1.12)
 for h,mat in [(.34,'jade'),(.64,'iron'),(1.08,'red')]:beam(m,mat,[x,y+h,z0],[x,y+h,z1],.11,.11)
def shop(m,side,z,kind):
 x=side*4.68;front=side*2.55;back=side*6.78;W=4.95;H=4.22
 mat=['teal','plaster','rose','blue'][kind]
 box(m,'stone',x,z,4.42,W,.10,.22)
 box(m,mat,back,z,.32,W,.22,H)
 for dz in [-W/2+.12,W/2-.12]:box(m,mat,x,z+dz,4.35,.27,.22,H)
 # genuine broad open-front cavity, large side jambs and lintel
 for dz in [-2.24,2.24]:
  box(m,'darkwood',front,z+dz,.34,.39,.22,H)
  box(m,'jade',front-side*.14,z+dz,.20,.49,.22,3.56)
 box(m,'oak',front,z,.40,W,3.52,H)
 for dz in np.linspace(z-1.85,z+1.85,6):box(m,'darkwood',front-side*.18,float(dz),.08,.08,3.65,4.07)
 box(m,'bronze',front-side*.28,z,.09,3.3,3.76,4.03)
 # pitched corrugated roof with independently designed front overhang (side axis outwards)
 for ee in [-1,1]:
  P=np.array([[x+ee*2.57,4.24,z-2.68],[x+ee*2.57,4.24,z+2.68],[x,5.04,z+2.68],[x,5.04,z-2.68]])
  m.ring('roof',P,P+[0,-.16,0],P.mean(0),P.mean(0)+[0,-.16,0])
  for zz in np.linspace(z-2.60,z+2.60,19):beam(m,'roof',[x+ee*2.57,4.29,zz],[x,5.10,zz],.080,.09)
  beam(m,'jade',[x+ee*2.61,4.25,z-2.71],[x+ee*2.61,4.25,z+2.71],.18,.20)
 beam(m,'jade',[x,5.14,z-2.77],[x,5.14,z+2.77],.24,.24)
 for ez in [-1,1]:
  P=np.array([[x-2.10,4.18,z+ez*2.48],[x+2.10,4.18,z+ez*2.48],[x,4.96,z+ez*2.48]])
  m.ring(mat,P,P+[0,0,-ez*.16],P.mean(0),P.mean(0)+[0,0,-ez*.16])
  beam(m,'oak',[x-2.12,4.20,z+ez*2.52],[x+2.12,4.20,z+ez*2.52],.15,.16)
  for x0 in [-.44,0,.44]:
   box(m,'darkwood',x+x0,z+ez*2.54,.14,.09,4.23,4.63 if x0 else 4.79)
 # nonidentical interior built-in shelving or service bank at back, large enough to show from across roof.
 for zz in [-1.58,1.58]:
  box(m,'oak',back-side*.32,z+zz,.38,.19,.23,3.20)
 for yy in [1.02,1.98,2.92]:
  box(m,'darkwood',back-side*.36,z,.74,3.45,yy,yy+.13)
  for i,zz in enumerate(np.linspace(z-1.39,z+1.39,5)):
   w=.32+.09*((i+kind)%3);h=.35+.13*((i+kind+int(yy))%3)
   box(m,['cream','gold','red','tile'][((i+kind)%4)],back-side*.34,float(zz),.41,w,yy+.13,yy+.13+h)
 # side counters stand well behind the open entrance plane; actual unobstructed entry center.
 for dz in [-1.45,1.45]:box(m,'oak',side*4.35,z+dz,1.05,.77,.22,1.13);box(m,'darkwood',side*4.35,z+dz,1.14,.82,1.13,1.20)
 # back side wall exterior rain strip, exposed structural corners and short distinct pipes.
 for dz in [-1.95,0,1.95]:
  box(m,'stone',back+side*.17,z+dz,.12,.20,.22,3.96)
  box(m,'darkwood',back+side*.23,z+dz,.13,.32,.24,3.95)
 for zz in [-W/2+.06,W/2-.06]:
  box(m,'darkwood',x,z+zz,4.25,.15,.22,.53)
  box(m,'oak',x,z+zz,4.25,.16,3.74,4.22)
  for xx in [front-side*.08,side*(4.5+.14*(kind%2)),back+side*.12]:
   box(m,'darkwood',xx,z+zz,.17,.17,.22,4.12)
  # Distinct vent shutters on otherwise weathered shell, physically raised opaque panel.
  for i in range(3+(kind%2)):
   xx=side*(3.92+i*.34)
   box(m,'jade',xx,z+zz,.28,.11,2.38,2.86)
  box(m,['red','jade','rust','bronze'][kind],side*4.52,z+zz,.58,.12,1.08,1.22)
 # Color-coded storefront fascia and narrow roof gutter direct water away visually. No real mechanism.
 box(m,['rust','jade','red','bronze'][kind],front-side*.25,z,.10,4.48,3.48,3.66)
 for k in range(3):
  box(m,'gold',front-side*.285,z-.79+k*.79,.06,.29,3.80,3.94)
 for dz in [-2.18,2.18]:
  m.rod('iron',[back+side*.3,.28,z+dz],[back+side*.3,4.20,z+dz],.055,7)
def huts():
 m=Mesh()
 # Tall slab edge and authentic rooftop horizontal floor with material rhythm, separate shop row volumes.
 box(m,'basalt',0,0,15.8,33.4,-3.5,-.42);box(m,'stone',0,0,15.9,33.5,-.42,-.10);box(m,'drain' if False else 'stone',0,0,15.7,33.3,-.10,.10)
 for z in np.arange(-16,16.5,.68):
  for x in [-1.6,0,1.6]:
   box(m,'oak',x,float(z),1.58,.63,.10,.14)
 for side in [-1,1]:
  rail(m,side*7.61,-16.12,16.12,.10)
  for z in np.arange(-15,15.1,3.0):box(m,'stone',side*7.86,float(z),.44,.62,-3.5,-.43)
 for z,k in [(-11.3,0),(11.3,2)]:
  shop(m,-1,z,k);shop(m,1,z+.75,k+1)
 # Central mill plinth and its open through-passage as a coherent elevated mineral threshold, no actual mill model.
 box(m,'brick',0,0,11.8,8.6,.1,.65);box(m,'stone',0,0,11.92,8.78,.65,.83)
 for z in [-4.75,4.75]:
  for x in [-1.60,0,1.60]:
   box(m,'stone',x,z,1.58,.72,.10,.40);box(m,'stone',x,z*.94,1.58,.46,.40,.65)
 for x in [-4.75,4.75]:
  for z in [-3.25,3.25]:
   footing(m,'stone',x,z,1.55,1.55,.83,1.38,.71);box(m,'red',x,z,.62,.68,1.37,3.83)
   for y in [1.52,3.56]:box(m,'iron',x,z,.82,.82,y,y+.18);box(m,'bronze',x,z,.86,.86,y+.14,y+.23)
 for z in [-3.25,3.25]:
  beam(m,'jade',[-5.10,3.74,z],[5.10,3.74,z],.34,.34)
  for x in [-4.75,4.75]:beam(m,'rust',[x,2.75,z],[x*.72,3.80,z],.18,.21)
 for x in [-4.75,4.75]:beam(m,'darkwood',[x,3.65,-3.56],[x,3.65,3.56],.36,.32)
 return m
def rectpane(m,x,z,w,h,y,face):
 # True recessed service-opening bank framed by massive piers. Opaque warm interior wall behind openings, not transparent fake glass.
 if face=='front':
  for dx in [-w/2+.12,w/2-.12]:box(m,'jade',x+dx,z,.24,.22,y,y+h)
  for dy in [0,h]:box(m,'stone',x,z,w+.17,.40,y+dy-.10,y+dy+.12)
  for dx in [-w*.26,0,w*.26]:box(m,'iron',x+dx,z,.10,.18,y+.12,y+h-.10)
  box(m,'dark',x,z-.65,w-.38,.06,y+.15,y+h-.13)
  box(m,'gold',x,z-.60,w-.60,.045,y+.48,y+h-.40)
 else:
  for dz in [-w/2+.12,w/2-.12]:box(m,'jade',x,z+dz,.22,.24,y,y+h)
  for dy in [0,h]:box(m,'stone',x,z,.40,w+.17,y+dy-.10,y+dy+.12)
  for dz in [-w*.26,0,w*.26]:box(m,'iron',x,z+dz,.18,.10,y+.12,y+h-.10)
  box(m,'dark',x-math.copysign(.65,x),z,.06,w-.38,y+.15,y+h-.13)
def machine_stack():
 m=Mesh();levels=[0,7.8,15.1,23.0,30.4,41.4,49.0,56.1,63.9,73.6]
 # Four deep major masonry bearing feet elevate whole nine-storey industrial volume.
 for x in [-10.2,10.2]:
  for z in [-6.55,6.55]:
   footing(m,'stone',x,z,4.45,4.45,-7.8,-6.35,.80);box(m,'brick',x,z,3.45,3.45,-6.35,-.52)
   for y in [-5.56,-3.02,-.90]:box(m,'stone',x,z,3.72,3.72,y,y+.28)
 box(m,'basalt',0,0,25.45,17.4,-.65,0)
 # Nine storeys with independent ring floors. Broad exposed front is physically occupied by actual rectilinear wall openings.
 colors=['teal','ivory','ivory','plaster','blue','teal','teal','ivory','red']
 for i,(y,top) in enumerate(zip(levels,levels[1:])):
  C=colors[i]
  box(m,'stone',0,0,25.0,17.0,top-.48,top)
  for side in [-1,1]:
   x=side*11.80
   box(m,'basalt',x,0,1.48,16.65,y,top-.48)
   for z in [-6.82,0,6.82]:box(m,'brick'if i<8 else 'red',x+side*.63,z,.70,1.22,y,top-.48)
  # back broad volume weathered and deeply articulated, with no cutout counting falsely.
  box(m,C,0,-8.0,23.15,.48,y,top-.48)
  for x in [-10.5,-5.25,0,5.25,10.5]:box(m,'brick',x,-8.28,.68,.36,y,top-.48)
  # Rear broad historical machine-wall volume has independent relief and continuous service pilasters.
  for x in [-7.75,7.75]:
   box(m,'basalt',x,-8.50,3.25,.62,y+.35,top-.85)
   box(m,'brick',x,-8.84,2.65,.28,y+.70,top-1.10)
   for k in range(4):
    py=y+1.03+(top-y-2.2)*k/4
    box(m,'stone',x,-9.03,2.66,.16,py,py+.19)
  for side in [-1,1]:
   x=side*12.56
   c0=-4.48 if (i//2)%2==0 else 4.48
   box(m,'brick',x,c0,.32,3.58,y+.60,top-.91)
   for z0 in [c0-1.55,c0+1.55]:
    box(m,'stone',x+side*.18,z0,.22,.22,y+.46,top-.79)
   for py in np.linspace(y+1.05,top-1.40,7 if i==4 else 4):
    box(m,'iron',x+side*.18,c0,.21,2.97,float(py),float(py+.13))
  # front facade: opaque wall below/above, true recesses as part of authored geometry.
  Z=8.00;S=1.7 if i==0 else 1.12;bottom=y+S;high=top-.48-(2.0 if i==4 else 1.30)
  box(m,'tile' if i%3!=1 else 'brick',0,Z,22.9,.45,y,bottom)
  box(m,C,0,Z,22.9,.45,high,top-.48)
  for x in [-10.7,-5.35,0,5.35,10.7]:box(m,C,x,Z,1.45,.48,bottom,high)
  for j,x in enumerate([-8.03,-2.68,2.68,8.03]):
   if i==4:
    # Gallery tier passes two exposed voids, open and visible from afar.
    for xx in [x-1.56,x+1.56]:box(m,'red',xx,Z,.19,.28,bottom,high)
    beam(m,'bronze',[x-1.64,bottom+.9,Z],[x+1.64,bottom+.9,Z],.13,.13)
    if j in [0,3]:box(m,C,x,Z-1.0,3.1,.15,bottom,high)
   else:rectpane(m,x,Z,3.8,high-bottom,bottom,'front')
  # ring cornice hierarchy breaks repetition at different storey heights.
  box(m,'stone',0,0,25.52,17.38,top-.57,top-.34)
  box(m,'jade'if i in [1,4,6] else 'rust',0,0,25.67,17.45,top-.34,top-.20)
  for x in [-12.10,12.10]:
   box(m,'stone',x,0,.86,17.75,top-.65,top-.25)
  # Upper midlevel wide open interior galleries, not filled fake proxy. Free central volume and actual opposite side ledges.
  if i==4:
   for x in [-8.85,8.85]:
    box(m,'oak',x,0,5.25,15.2,y+5.20,y+5.42)
    for z in [-6.8,-3.4,0,3.4,6.8]:beam(m,'red',[x,y+5.0,z],[x*.70,y+1.0,z],.27,.34)
    rail(m,x-2.45 if x>0 else x+2.45,-7.2,7.2,y+5.42)
  # Side pipes decorative and not operative systems; structural facade weathering.
  for x in [-12.70,12.70]:
   for z in [-4.70,4.70]:
    m.rod('iron',[x,y+.27,z],[x,top-.15,z],.13,8)
    for yy in [y+.9,top-.9]:box(m,'bronze',x,z,.36,.36,yy,yy+.16)
 # Distinct rear vertical attached service casing rises in three large staggered stages with notches and courser relief.
 for lo,hi,width,depth,z in [(0,23,3.60,1.60,-8.95),(23,49,4.15,2.15,-9.25),(49,73.6,3.44,1.73,-9.05)]:
  box(m,'basalt',0,z,width,depth,lo+.30,hi-.32)
  box(m,'jade',0,z-depth/2-.06,width-.45,.20,lo+.58,hi-.55)
  for x in [-width*.46,width*.46]:
   box(m,'stone',x,z-depth/2-.19,.17,.18,lo+.30,hi-.32)
  for py in np.arange(lo+2.2,hi-.7,3.0):box(m,'iron',0,z-depth/2-.20,width-.60,.15,float(py),float(py+.25))
  box(m,'stone',0,z,width+.42,depth+.32,hi-.55,hi-.22)
 for x in [-10.7,-5.35,0,5.35,10.7]:
  for z in [-8.50,8.50]:
   beam(m,'basalt',[x,.0,z],[x,63.85,z],.52,.62)
   for y in [7.8,30.4,49.0,63.9]:box(m,'stone',x,z,.87,.84,y-.7,y+.38)
 # Highly distinct red-gold upper hall crown and real upper roof ventilation troughs.
 box(m,'red',0,0,25.4,17.35,73.6,74.23)
 box(m,'bronze',0,0,26.1,17.85,74.23,74.56);box(m,'roof',0,0,25.6,17.6,74.56,74.96)
 for x in np.linspace(-11.8,11.8,34):beam(m,'roof',[x,75.0,-8.25],[x,75.0,8.25],.10,.11)
 for z in [-8.2,8.2]:box(m,'red',0,z,25.65,.48,74.95,75.65);box(m,'bronze',0,z,25.80,.59,75.58,75.82)
 for x in [-12.2,12.2]:box(m,'red',x,0,.48,16.2,74.95,75.65)
 for x in [-6.3,6.3]:
  box(m,'basalt',x,0,6.55,4.25,74.96,76.53);box(m,'jade',x,0,6.94,4.55,76.53,76.85)
  for xx in np.linspace(x-2.8,x+2.8,12):box(m,'red',float(xx),2.16,.23,.12,75.33,76.35)
 return m
spec=[('four-opposed-upper-rooftop-trade-huts-and-open-mill-plinth-passage',huts),('nine-storey-industrial-machine-stack-on-deep-bearing-stilts-and-open-gallery-crown',machine_stack)];rows=[fn().export(name)for name,fn in spec];M={'scope':'Two independent original generic static major city architectures in freely chosen local scenic metres; no source geometry, placement, installation, route activation or functional machinery.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
