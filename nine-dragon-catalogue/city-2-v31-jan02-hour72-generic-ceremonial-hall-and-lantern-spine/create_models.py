"""Two independent original generic static environment architecture designs, freely chosen local scenic dimensions."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('hall_soot',[.38,.34,.28],'basalt',.95,0),('hall_plaster',[.58,.48,.35],'rainwall',.93,0),('hall_stone',[.60,.55,.43],'limestone',.94,0),('hall_brick',[.43,.23,.15],'brick',.91,0),('hall_copper',[.65,.42,.17],'iron',.62,.42),('hall_lacquer',[.50,.13,.085],'wood',.76,0),('hall_jade',[.22,.38,.32],'glazed_tile',.63,.04),('hall_black',[.18,.19,.18],'iron',.78,.4),('hall_roof',[.31,.39,.32],'corrugated',.74,.20),('hall_oak',[.43,.30,.17],'wood',.89,0),('hall_amber',[.91,.68,.29],'cloth',.72,0),('hall_cream',[.77,.69,.54],'ceramic',.72,0),('hall_dark',[.23,.18,.14],'wood',.91,0),('tower_stone',[.49,.45,.34],'limestone',.94,0),('tower_wet',[.38,.41,.33],'wet',.94,0),('tower_red',[.54,.20,.105],'iron',.70,.45),('tower_green',[.24,.41,.35],'iron',.71,.53),('tower_gold',[.79,.55,.20],'iron',.52,.5),('tower_black',[.25,.28,.26],'iron',.72,.39),('tower_wood',[.49,.355,.22],'wood',.86,0),('tower_tile',[.37,.44,.35],'corrugated',.67,.44),('tower_lantern',[.93,.51,.145],'cloth',.71,0),('tower_lantern_red',[.82,.17,.07],'cloth',.71,0),('tower_lantern_cream',[.84,.68,.37],'cloth',.77,0)]:material(*p)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def profile(m,mat,x,z,levels,n=12):
 A=[]
 for y,r in levels:A.append(np.array([[x+r*math.cos(i*math.tau/n),y,z+r*math.sin(i*math.tau/n)]for i in range(n)]))
 for a,b in zip(A,A[1:]):
  for j in range(n):
   k=(j+1)%n;g=(a[j]+a[k]+b[j]+b[k])*.25-[x,(a[0,1]+b[0,1])*.5,z];m.quad(mat,a[j],a[k],b[k],b[j],g)
 for q,y,sign in [(A[0],levels[0][0],-1),(A[-1],levels[-1][0],1)]:
  for j in range(n):m.tri(mat,[x,y,z],q[j],q[(j+1)%n],[0,sign,0])
def pillar(m,x,z):
 e=-1 if x>0 else 1; # recess opens toward central route; actual lower blocks leave a hollow.
 footing(m,'hall_stone',x,z,2.66,2.66,.14,.63,.82);box(m,'hall_black',x,z,2.25,2.25,.63,.83)
 box(m,'hall_soot',x-e*.24,z,1.65,2.12,.83,3.69)
 for dz in [-.83,.83]:box(m,'hall_soot',x+e*.825,z+dz,.48,.46,.83,3.69)
 box(m,'hall_soot',x+e*.825,z,.48,2.12,.83,1.24);box(m,'hall_soot',x+e*.825,z,.48,2.12,2.95,3.69)
 # Real recess back and decorative lintel on exact open aperture; it does not obstruct the main aisle.
 for zz in [-.82,.82]:box(m,'hall_lacquer',x+e*1.08,z+zz,.19,.16,1.19,3.05)
 box(m,'hall_lacquer',x+e*1.10,z,.21,1.82,2.93,3.16);box(m,'hall_copper',x+e*1.16,z,.08,1.75,3.14,3.21)
 box(m,'hall_oak',x+e*.84,z,.38,1.77,1.24,1.37)
 for dz in [-.56,-.28,0,.28,.56]:
  box(m,'hall_lacquer',x+e*.65,z+dz,.20,.20,1.37,1.80+(.14 if dz==0 else 0));box(m,'hall_copper',x+e*.77,z+dz,.04,.13,1.46,1.73)
 # Tall soot-aged mineral shaft; coarse layered color courses and long shallow inset-looking band on solid faces.
 box(m,'hall_plaster',x,z,2.12,2.12,3.69,15.70)
 for y in [3.72,7.30,11.24,15.18]:
  box(m,'hall_soot',x,z,2.23,2.23,y,y+.24);box(m,'hall_copper',x,z,2.30,2.30,y+.20,y+.25)
 for side in [-1,1]:
  for dz in [-.72,.72]:
   box(m,'hall_soot',x+side*1.08,z+dz,.07,.18,3.99,15.14)
  for dx in [-.72,.72]:
   box(m,'hall_soot',x+dx,z+side*1.08,.18,.07,3.99,15.14)
 footing(m,'hall_stone',x,z,2.64,2.64,15.70,16.27,.83)
 box(m,'hall_jade',x,z,2.55,2.55,16.27,16.48)
def ceremonial_hall():
 m=Mesh();box(m,'hall_stone',0,0,15.6,31.2,-.40,.14)
 # Stone walkway contrasts the two raised side plinths. Exact clear central aisle is kept.
 for x in [-7.05,7.05]:
  box(m,'hall_brick',x,0,1.08,30.4,.14,.54);box(m,'hall_stone',x,0,1.12,30.4,.54,.63)
 for z in np.arange(-14.5,15,1.15):
  for x in [-4.1,0,4.1]:
   box(m,'hall_cream',x,z,3.85,.94,.14,.17)
 for x in [-5.10,5.10]:
  for z in [-11.6,-3.85,3.85,11.6]:pillar(m,x,z)
 # Actual open coffer cells under the roof slab; no hidden planar checker-only underside.
 for x in [-5.1,5.1]:
  beam(m,'hall_soot',[x,16.61,-14.99],[x,16.61,14.99],.87,.72)
  for z in [-11.60,-3.85,3.85,11.60]:
   for e in [-1,1]:
    beam(m,'hall_lacquer',[x,16.35,z],[x+e*1.0,17.05,z],.30,.24);beam(m,'hall_copper',[x,16.56,z],[x+e*.63,16.89,z],.11,.13)
 for z in [-14.9,-11.6,-3.85,3.85,11.6,14.9]:
  beam(m,'hall_soot',[-7.46,17.03,z],[7.46,17.03,z],.70,.85)
  beam(m,'hall_copper',[-7.46,16.69,z],[7.46,16.69,z],.13,.10)
 for z in [-7.70,0,7.70]:
  beam(m,'hall_black',[-6.75,17.49,z],[6.75,17.49,z],.31,.45)
 for x in [-2.55,0,2.55]:
  beam(m,'hall_oak',[x,17.45,-14.93],[x,17.45,14.93],.25,.40)
 for z in [-9.7,-5.8,-1.94,1.94,5.8,9.7]:
  # Bronze fixed ceremonial coil silhouettes suspended high under the coffer roof.
  n=48;points=[]
  for j in range(n+1):
   a=j*math.tau*3.25/n;rad=.92-.77*j/n;points.append([rad*math.cos(a),14.6+1.04*j/n,z+rad*math.sin(a)])
  for a,b in zip(points,points[1:]):beam(m,'hall_copper',a,b,.065,.065)
  m.rod('hall_black',points[-1],[points[-1][0],17.18,points[-1][2]],.025,7)
 # Complete weathered upper crown, accessible to no gameplay but visible as a coherent roof silhouette.
 box(m,'hall_stone',0,0,15.5,30.4,17.72,18.30)
 box(m,'hall_roof',0,0,16.10,31.0,18.30,18.64)
 for x in [-7.74,7.74]:box(m,'hall_jade',x,0,.45,31.15,18.55,18.90)
 for z in [-15.26,15.26]:box(m,'hall_jade',0,z,15.38,.46,18.55,18.90)
 for x in np.linspace(-7.7,7.7,40):beam(m,'hall_roof',[x,18.65,-15.36],[x,18.65,15.36],.11,.085)
 box(m,'hall_soot',0,0,3.8,26.7,18.64,19.03);box(m,'hall_jade',0,0,3.22,26.85,19.03,19.25)
 return m
def rail(m,x0,x1,z,y):
 for x in np.linspace(x0,x1,max(2,int(abs(x1-x0)/.85)+1)):
  box(m,'tower_red',x,z,.12,.11,y,y+1.0);box(m,'tower_gold',x,z,.19,.16,y+.97,y+1.07)
 beam(m,'tower_green',[x0,y+.23,z],[x1,y+.23,z],.075,.09);beam(m,'tower_green',[x0,y+.54,z],[x1,y+.54,z],.065,.07);beam(m,'tower_gold',[x0,y+1.04,z],[x1,y+1.04,z],.11,.13)
def deck(m,x,z,w,d,y):
 box(m,'tower_stone',x,z,w,d,y-.58,y-.14)
 for zz in np.linspace(z-d/2+.11,z+d/2-.11,max(3,int(d/.35))):box(m,'tower_wood',x,float(zz),w-.18,min(.34,d/2),y-.14,y)
 for e in [-1,1]:rail(m,x-w/2+.08,x+w/2-.08,z+e*(d/2-.10),y)
def lantern(m,x,z,y,mat):
 profile(m,mat,x,z,[(y,.30),(y+.13,.46),(y+.57,.44),(y+.73,.29)],12)
 for h in [0,.73]:profile(m,'tower_gold',x,z,[(y+h-.06,.32),(y+h+.04,.32)],12)
 for k in range(8):
  a=k*math.tau/8;rad=.448;xx=x+rad*math.cos(a);zz=z+rad*math.sin(a);beam(m,'tower_red',[x+.30*math.cos(a),y+.03,z+.30*math.sin(a)],[xx,y+.15,zz],.025,.025);beam(m,'tower_red',[xx,y+.15,zz],[xx,y+.56,zz],.025,.025);beam(m,'tower_red',[xx,y+.56,zz],[x+.29*math.cos(a),y+.72,z+.29*math.sin(a)],.025,.025)
 m.rod('tower_black',[x,y+.73,z],[x,y+1.05,z],.026,7)
def lantern_spine():
 m=Mesh();box(m,'tower_wet',0,0,9.2,8.2,-.55,-.12)
 # Lower and upper approaches terminate at the genuinely open shaft; no simulated elevator.
 deck(m,-7.2,0,9.60,5.0,.14);deck(m,7.28,0,9.75,5.0,43.0)
 for x in [-2.03,2.03]:
  for z in [-1.78,1.78]:
   footing(m,'tower_stone',x,z,1.25,1.25,-.12,1.01,.65);box(m,'tower_red',x,z,.46,.46,1.01,45.0)
   for y in range(4,45,4):
    box(m,'tower_black',x,z,.62,.62,y-.18,y+.16);box(m,'tower_gold',x,z,.66,.66,y+.14,y+.23)
 for y in range(4,45,4):
  for z in [-1.78,1.78]:
   beam(m,'tower_green',[-2.03,y,z],[2.03,y,z],.21,.25)
   if y<43:
    beam(m,'tower_green',[-2.03,y,z],[2.03,y+3.8,z],.17,.19);beam(m,'tower_green',[2.03,y,z],[-2.03,y+3.8,z],.12,.13)
  for x in [-2.03,2.03]:
   if y<40 or x<0:
    beam(m,'tower_green',[x,y,-1.78],[x,y,1.78],.21,.25)
    if y<39:beam(m,'tower_black',[x,y,-1.78],[x,y+3.8,1.78],.14,.16)
 # Colorful vertical spine adjacent to shaft, well outside its actual open middle.
 for y in [4.8,10.8,16.8,22.8,28.8,34.8,40.8]:
  beam(m,'tower_gold',[-2.43,y+1.03,2.42],[2.43,y+1.03,2.42],.17,.16)
  for i,x in enumerate([-1.60,0,1.60]):lantern(m,x,2.42,y,['tower_lantern_red','tower_lantern','tower_lantern_cream'][i])
  for x in [-2.30,2.30]:beam(m,'tower_red',[x,y+1.03,1.78],[x,y+1.03,2.42],.17,.17)
 # Top service cap with two open side chambers and roof crown, no working mechanism.
 for z in [-1.78,1.78]:
  beam(m,'tower_black',[-2.56,45.1,z],[2.56,45.1,z],.52,.50)
  beam(m,'tower_gold',[-2.52,45.48,z],[2.52,45.48,z],.18,.14)
 for x in [-2.04,2.04]:
  beam(m,'tower_black',[x,45.12,-2.1],[x,45.12,2.1],.48,.48)
  for z in [-1.78,1.78]:box(m,'tower_red',x,z,.62,.62,45.0,46.6)
 # Closed double sloping crown roof solids above upper open shaft, independent decorative silhouette.
 for e in [-1,1]:
  a=np.array([[-2.92,46.58,e*2.30],[2.92,46.58,e*2.30],[2.92,47.88,0],[-2.92,47.88,0]])
  m.ring('tower_tile',a,a+[0,-.14,0],a.mean(0),a.mean(0)+[0,-.14,0])
  for x in np.linspace(-2.85,2.85,19):beam(m,'tower_tile',[x,46.64,e*2.30],[x,47.94,0],.085,.085)
 beam(m,'tower_gold',[-3.0,47.95,0],[3.0,47.95,0],.24,.20)
 # Wide visible attachment struts and approach deck support beams. Distinct existing visual transfer role.
 for e in [-1,1]:
  z=e*2.2;beam(m,'tower_black',[-2.06,.12,z],[-11.8,.12,z],.24,.42);beam(m,'tower_green',[-2.06,42.62,z],[12.08,42.62,z],.34,.57)
  beam(m,'tower_red',[2.03,34.4,z],[10.8,42.55,z],.43,.31);beam(m,'tower_gold',[2.06,38.0,z],[7.65,42.68,z],.21,.19)
  footing(m,'tower_stone',-10.8,z,.75,.75,-.32,-.13,.8)
 return m
spec=[('soot-aged-ceremonial-column-hall-and-deep-coffer-roof-crown',ceremonial_hall),('tall-lantern-spine-transfer-shaft-and-opposed-open-approach-terraces',lantern_spine)];rows=[fn().export(name)for name,fn in spec];M={'scope':'Two independent original generic static major city architectures in freely chosen local scenic metres; no source geometry, placement, installation, route activation or functional machinery.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
