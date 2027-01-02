"""Independent original generic static environment architecture; local scenic dimensions only."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('stone',[.53,.48,.37],'limestone',.91,0),('basalt',[.33,.34,.29],'basalt',.95,0),('brick',[.51,.29,.17],'brick',.93,0),('oak',[.46,.33,.20],'wood',.89,0),('wood_dark',[.27,.21,.15],'wood',.88,0),('vermilion',[.62,.20,.10],'iron',.71,.35),('jade',[.23,.42,.33],'iron',.7,.35),('iron',[.23,.26,.24],'iron',.77,.5),('brass',[.73,.53,.22],'iron',.58,.42),('plaster',[.68,.60,.42],'rainwall',.94,0),('roof',[.28,.41,.37],'corrugated',.77,.21),('hemp',[.68,.51,.27],'cloth',.96,0),('dye_red',[.61,.16,.10],'cloth',.95,0),('dye_blue',[.22,.42,.48],'cloth',.94,0),('dye_gold',[.77,.53,.16],'cloth',.94,0),('ceramic',[.68,.67,.53],'ceramic',.78,0),('tile',[.22,.40,.37],'glazed_tile',.68,.05)]:material(*p)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def rail(m,x,zs,y):
 for z in np.linspace(zs[0],zs[1],int((zs[1]-zs[0])/.9)+1):
  box(m,'vermilion',x,z,.11,.12,y,y+.95);box(m,'brass',x,z,.17,.17,y+.92,y+1.02)
 for dy,mat in [(.45,'iron'),(.94,'oak')]:beam(m,mat,[x,y+dy,zs[0]],[x,y+dy,zs[1]],.13,.10)
def gantry():
 m=Mesh();box(m,'basalt',0,0,10.8,34.0,-.8,-.18)
 for z in np.arange(-16.5,16.7,.55):
  box(m,'oak',0,float(z),8.1,.53,-.18,0)
  for x in [-4.75,4.75]:box(m,'stone',x,float(z),1.26,.54,-.18,.14)
 for x in [-5.12,5.12]:rail(m,x,[-16.1,16.1],.14)
 for z in [-14.2,-7.1,0,7.1,14.2]:
  for x in [-4.08,4.08]:
   footing(m,'stone',x,z,1.62,1.35,-.16,.76,.65);box(m,'vermilion',x,z,.48,.54,.75,5.58)
   for y in [1.02,3.62,5.29]:box(m,'iron',x,z,.65,.72,y,y+.20);box(m,'brass',x,z,.68,.75,y+.18,y+.24)
   beam(m,'jade',[x,4.05,z],[x*.52,5.30,z],.30,.34)
   for dz in [-1,1]:beam(m,'wood_dark',[x,4.26,z],[x,5.53,z+dz*1.05],.24,.26)
  beam(m,'wood_dark',[-4.62,5.48,z],[4.62,5.48,z],.65,.46)
  beam(m,'jade',[-4.60,5.81,z],[4.60,5.81,z],.28,.20)
  for x in np.linspace(-2.7,2.7,8):
   box(m,'brass',float(x),z,.19,.26,5.27,5.41)
  for x in [-3.54,3.54]:
   for zz in [-.27,.27]:box(m,'vermilion',x,z+zz,.65,.07,5.25,5.82)
 for x in [-4.08,4.08]:
  beam(m,'jade',[x,5.73,-15.5],[x,5.73,15.5],.24,.26)
  for z in [-10.65,-3.55,3.55,10.65]:beam(m,'iron',[x,3.72,z-2.1],[x,5.68,z+2.1],.13,.15)
  for z in np.arange(-15,16,2.5):
   box(m,'wood_dark',x,z,.45,.40,-.98,-.19)
 for i,x in enumerate(np.linspace(-2.56,2.56,8)):
  mat=['hemp','dye_red','dye_blue','dye_gold'][i%4];points=[]
  for k in range(65):
   z=-14.2+28.4*k/64;v=(z+14.2)/7.1;points.append([float(x),5.20-.20*math.sin(math.pi*(v%1)),z])
  for a,b in zip(points,points[1:]):m.rod(mat,a,b,.045 if i%2 else .058,6)
 # At both ends, independently shaped scenic anchor portals leave a 6.4m moving corridor.
 for z in [-16.1,16.1]:
  for x in [-3.55,3.55]:footing(m,'stone',x,z,.82,.82,0,.53,.8);box(m,'jade',x,z,.35,.35,.52,3.58)
  beam(m,'oak',[-3.92,3.58,z],[3.92,3.58,z],.35,.32)
 return m
def court():
 m=Mesh();box(m,'basalt',0,0,27,22,-.7,-.24);box(m,'stone',0,0,12,19.8,-.24,0)
 # two separate massive piers flank a deep open court. Real masonry ledges and independently layered cornices.
 for x in [-9.45,9.45]:
  box(m,'basalt',x,0,7.8,19.9,-.24,.72);box(m,'brick',x,0,7.25,19.1,.72,7.3)
  for y in [1.05,3.5,6.12,7.3]:
   box(m,'stone',x,0,7.52,19.45,y,y+.23)
  for z in [-8.3,-5,-1.65,1.65,5,8.3]:
   box(m,'basalt',x+(1 if x<0 else -1)*3.70,z,.42,.74,.95,6.10)
   box(m,'stone',x+(1 if x<0 else -1)*3.71,z,.52,.98,6.10,6.39)
  # Exterior faces of the genuine bearing masses gain relief buttress ribs, rusticated stone panels and roof-edge drainage details.
  out=1 if x>0 else -1
  for z in [-7.6,-3.8,0,3.8,7.6]:
   box(m,'basalt',x+out*3.75,z,.62,.92,.72,7.12)
   box(m,'stone',x+out*3.94,z,.45,1.18,.72,1.13);box(m,'stone',x+out*3.92,z,.46,1.17,6.74,7.20)
   box(m,'plaster',x+out*4.03,z,.10,.32,1.30,6.50)
  for z in [-9.55,9.55]:
   for dx in [-2.8,0,2.8]:
    box(m,'basalt',x+dx,z,.58,.32,.75,7.0)
    for y in [1.15,3.63,6.25]:box(m,'stone',x+dx,z,.80,.42,y,y+.20)
  for z in [-6.0,0,6.0]:
   box(m,'basalt',x,z,3.40,.85,8.40,8.63)
   box(m,'jade',x,z,3.7,1.12,8.63,8.78)
  box(m,'plaster',x,0,7.68,19.45,7.53,8.22);box(m,'jade',x,0,7.80,19.56,8.22,8.40)
  for zz in [-9.15,9.15]:box(m,'stone',x,zz,7.84,.35,8.40,9.05)
  for dx in [-3.55,3.55]:box(m,'stone',x+dx,0,.33,19.2,8.40,9.05)
  # open side approaches step from lower court to raised landing at y2.5.
  sign=1 if x>0 else -1
  for k in range(12):
   z=8.5-k*.42;box(m,'stone',sign*4.55,z,2.25,.43,-.05,(k+1)*.21)
  box(m,'stone',sign*4.55,1.65,2.25,3.9,0,2.52)
  rail(m,sign*5.62,[-.14,3.50],2.52)
 # Timber store, open lower doorway, upper timber room and exposed balcony facing lower plaza.
 sx,sz=0,-6.1;box(m,'basalt',sx,sz,7.8,5.7,0,.18)
 box(m,'brick',0,-8.65,7.6,.46,.18,3.52)
 for x in [-3.52,3.52]:box(m,'brick',x,sz,.52,5.52,.18,3.52)
 for x in [-2.64,2.64]:box(m,'plaster',x,-3.32,1.95,.50,.18,3.52)
 for x in [-1.66,1.66]:box(m,'wood_dark',x,-3.01,.24,.32,.18,3.10)
 box(m,'wood_dark',0,-3.0,3.58,.34,2.83,3.19);box(m,'brass',0,-2.83,3.63,.06,3.1,3.26)
 box(m,'stone',0,-5.9,8.08,6.3,3.52,3.76)
 box(m,'oak',0,-2.17,8.2,1.46,3.60,3.80)
 for x in [-3.6,-2.7,-1.8,-.9,0,.9,1.8,2.7,3.6]:box(m,'jade',x,-1.52,.10,.12,3.8,4.77)
 beam(m,'oak',[-4.0,4.78,-1.52],[4.0,4.78,-1.52],.15,.16)
 for x in [-3.5,3.5]:box(m,'wood_dark',x,-6.05,.34,5.67,3.76,6.72)
 box(m,'wood_dark',0,-8.75,7.2,.28,3.76,6.72)
 for x in [-3.5,-1.65,0,1.65,3.5]:box(m,'wood_dark',x,-3.28,.24,.30,3.76,6.72)
 for x in [-2.58,-.82,.82,2.58]:
  box(m,'plaster',x,-3.28,1.53,.15,3.78,4.37);box(m,'plaster',x,-3.28,1.53,.15,6.02,6.69)
  for dx in [-.66,.66]:box(m,'jade',x+dx,-3.17,.15,.10,4.37,6.02)
  for dx in [-.31,0,.31]:box(m,'wood_dark',x+dx,-3.19,.08,.08,4.42,5.97)
  box(m,'ceramic',x,-3.31,1.24,.05,4.44,5.98)
 # double sloped roof with real continuous ridge and spaced ceramic tile ribs.
 for e in [-1,1]:
  a=np.array([[-4.40,6.82,sz+e*3.20],[4.40,6.82,sz+e*3.20],[4.40,8.30,sz],[-4.40,8.30,sz]])
  m.ring('roof',a,a+[0,-.18,0],a.mean(0),a.mean(0)+[0,-.18,0])
  for x in np.linspace(-4.32,4.32,36):beam(m,'roof',[x,6.89,sz+e*3.2],[x,8.37,sz],.105,.11)
  beam(m,'jade',[-4.45,6.84,sz+e*3.24],[4.45,6.84,sz+e*3.24],.27,.24)
 beam(m,'jade',[-4.56,8.39,sz],[4.56,8.39,sz],.36,.36)
 # broad lower pavement and contrasting doorway loading apron, no false windows or added blocked central path.
 for z in np.arange(-2.65,9.0,.8):
  for x in [-2.7,-.9,.9,2.7]:box(m,'ceramic',x,z,1.75,.75,0,.025)
 for x in [-3.72,3.72]:
  for z in [1.0,4.5,8.0]:box(m,'stone',x,z,.67,.67,0,.48);box(m,'jade',x,z,.49,.49,.48,.62)
 return m
spec=[('long-open-rope-production-portal-gantry-and-anchored-deck',gantry),('paired-mineral-archfoot-abutments-split-level-medicine-court-and-timber-store',court)];rows=[fn().export(name)for name,fn in spec];M={'scope':'Two independent original generic static major city architectures in freely chosen local scenic metres; no source geometry, placement, installation, route activation or functional machinery.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
