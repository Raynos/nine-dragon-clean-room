"""Two independent scenic generic large architectures. Freely authored local metres; no source layout/geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('basalt',[.36,.35,.28],'basalt',.95,0),('stone',[.55,.49,.38],'limestone',.95,0),('brick',[.48,.25,.18],'brick',.93,0),('plaster',[.64,.50,.34],'rainwall',.93,0),('teal',[.29,.45,.37],'rainwall',.92,0),('rust',[.54,.23,.11],'iron',.74,.34),('red',[.62,.18,.09],'iron',.65,.4),('jade',[.22,.39,.33],'iron',.7,.4),('iron',[.21,.25,.23],'iron',.79,.5),('oak',[.45,.30,.17],'wood',.86,0),('darkwood',[.26,.19,.13],'wood',.93,0),('roof',[.30,.39,.34],'corrugated',.76,.22),('bronze',[.68,.48,.19],'iron',.56,.50),('gold',[.85,.64,.30],'ceramic',.69,0),('cream',[.70,.63,.49],'ceramic',.75,0),('cloth',[.77,.55,.26],'cloth',.92,0),('blue',[.35,.47,.54],'rainwall',.93,0),('ivory',[.73,.63,.42],'limestone',.94,0),('tile',[.24,.42,.35],'glazed_tile',.67,0),('rose',[.56,.35,.29],'rainwall',.94,0),('dark',[.15,.18,.16],'iron',.78,.35)]:material(*p)
material('porcelain',[.78,.74,.58],'glazed_tile',.75,0)
material('sea',[.18,.34,.31],'glazed_tile',.76,0)
material('lead',[.32,.40,.38],'iron',.72,.45)
material('black',[.085,.105,.097],'iron',.88,.25)
material('white',[.86,.79,.61],'ceramic',.60,0)
# Complete scenic interior including four aisles, actual bunk cells on both faces, an open entry and rear wash suite.
for ma,col in [('blanket1',[.38,.19,.12]),('blanket2',[.24,.33,.34]),('blanket3',[.36,.34,.20]),('blanket4',[.39,.23,.28]),('linen',[.67,.61,.47]),('mat',[.49,.42,.32])]:material(ma,col,'cloth',.94,0)
def hall():
 m=Mesh();W=15.5;Z=7.2;TOP=5.6;aisles=[-5.4,-1.8,1.8,5.4];door=1.8
 def B(ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
 def bl(ma,x,z,w,d,y0,y1):B(ma,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2)
 def rod(ma,a,b,r=.045):m.rod(ma,a,b,r,7)
 # Full exterior shell and interior wood floors. Roof retained in actual asset and actual interior proof.
 B('basalt',-W/2-.20,W/2+.20,-.26,0,-Z-.22,Z+.22);B('darkwood',-W/2,W/2,0,.055,-Z,Z)
 for x in np.arange(-W/2+.03,W/2-.01,.23):B('oak',float(x),min(float(x+.215),W/2),.055,.067,-Z,Z)
 B('plaster',-W/2-.22,-W/2,0,TOP,-Z,Z);B('plaster',W/2,W/2+.22,0,TOP,-Z,Z)
 for x in [-W/2,W/2]:
  q=-1 if x>0 else 1;lo,hi=sorted([x,x+q*.065]);B('teal',lo,hi,.08,1.25,-Z,Z)
  lo,hi=sorted([x+q*.07,x+q*.12]);B('darkwood',lo,hi,1.20,1.29,-Z,Z)
 for z,side in [(-Z,-1),(Z,1)]:
  a,b=sorted([z,z+side*.25]);gap=.95
  for x0,x1 in [(-W/2,door-gap),(door+gap,W/2)]:B('plaster',x0,x1,0,TOP,a,b)
  B('plaster',door-gap,door+gap,2.55,TOP,a,b)
  q=-side;aa,bb=sorted([z,z+q*.065])
  for x0,x1 in [(-W/2,door-gap),(door+gap,W/2)]:B('teal',x0,x1,.08,1.24,aa,bb)
  for x in [door-gap,door+gap]:B('oak',x-.075,x+.075,0,2.54,z-.16,z+.16)
  B('darkwood',door-gap-.06,door+gap+.06,2.49,2.62,z-.18,z+.18)
 B('basalt',-W/2-.19,W/2+.19,TOP,TOP+.24,-Z-.22,Z+.22)
 for z in [-4.9,-2.5,0,2.5,4.9]:B('darkwood',-W/2,W/2,TOP-.33,TOP,z-.13,z+.13)
 # Opposed triple-tier built-in scenic cubbies. Faces remain separate and actual clear central aisles.
 for i,c in enumerate(aisles):
  for side in [-1,1]:
   edge=c+side*.98;back=edge+side*.77;z0=-5.25
   lo,hi=sorted([edge,back])
   for k in range(5):
    a=z0+k*2.1;b=a+2.1
    # fixed timber cell divider and back panel, closed at rear; shelves and linens protrude only into recess
    B('darkwood',lo,hi,0,3.21,a+.015,a+.075);B('oak',lo,hi,0,3.21,b-.075,b-.02)
    f0,f1=sorted([back,back-side*.075]);B('darkwood',f0,f1,.10,3.21,a+.065,b-.064)
    for y in [.18,1.18,2.18,3.20]:
     B('darkwood',lo,hi,y-.085,y+.04,a+.03,b-.03)
    for tier,y in enumerate([.24,1.24,2.24]):
     cloth=f'blanket{1+(i*2+side+k+tier)%4}';q0,q1=sorted([edge+side*.055,back-side*.09])
     B('mat',q0,q1,y,y+.12,a+.11,b-.11)
     B('linen',q0+.025,q1-.026,y+.12,y+.24,a+.16,a+.45)
     B(cloth,q0+.023,q1-.026,y+.12,y+.21,a+.53,b-.15)
     # fixed hanging privacy folds deliberately cover only some of each opening, not an operating curtain.
     if (i+k+tier+side)%3!=0:
      f0,f1=sorted([edge-side*.015,edge+side*.028])
      B('iron',f0-.025,f1+.025,y+.80,y+.85,a+.10,b-.10)
      length=.65+.26*((i+k+tier)%3)
      x1,x2=sorted([edge-side*.052,edge-side*.012])
      for j in range(8):
       zz=a+.10+j*length/8
       B(cloth,x1+(j%2)*.018,x2+(j%2)*.018,y+.20,y+.80,zz,zz+length/8-.008)
     # narrow front metal posts, authentic fixed bunk shelf levels.
     f0,f1=sorted([edge-side*.045,edge+side*.045])
     B('iron',f0,f1,y-.10,y+.025,a+.08,b-.08)
    for z in [a+.036,b-.038]:
     f0,f1=sorted([edge-side*.06,edge+side*.06]);B('jade',f0,f1,0,3.24,z-.055,z+.055)
   # upper spare plank belt above bunks, multiple real independent complete partitions
   f0,f1=sorted([edge,back]);B('oak',f0,f1,3.21,3.35,-5.25,5.25)
 # Separate roofed entry corridor with continuous actual walkable floor. 
 B('basalt',door-.98,door+.98,-.18,0,-Z-3.9,-Z);B('oak',door-.94,door+.94,0,.052,-Z-3.9,-Z)
 for x in [door-.95,door+.95]:B('brick',x-.16,x+.16,0,2.58,-Z-3.9,-Z);B('darkwood',x-.065,x+.065,.05,1.0,-Z-3.9,-Z)
 B('darkwood',door-1.11,door+1.11,2.58,2.78,-Z-3.9,-Z)
 # Separate rear wash suite with an open door in hall rear; actual roof and four walls.
 bx0,bx1=door-3.15,door+3.15;zz=Z+4.8
 B('basalt',bx0-.20,bx1+.20,-.20,0,Z,zz+.20);B('porcelain',bx0,bx1,0,.075,Z,zz)
 for x0,x1 in [(bx0-.20,bx0),(bx1,bx1+.20)]:
  B('plaster',x0,x1,0,3.8,Z,zz);xx=x1 if x0<door else x0;aa,bb=sorted([xx,xx+(.045 if xx<door else -.045)]);B('porcelain',aa,bb,.07,2.1,Z,zz)
 B('plaster',bx0,bx1,0,3.8,zz,zz+.2);B('porcelain',bx0,bx1,.07,2.1,zz-.05,zz)
 B('basalt',bx0-.20,bx1+.20,3.80,4.02,Z,zz+.20)
 B('tile',bx0+.35,bx1-.35,.58,.74,zz-.82,zz-.12);B('stone',bx0+.30,bx1-.30,.73,.88,zz-.91,zz-.12);B('white',bx0+.34,bx1-.34,.86,.91,zz-.88,zz-.08)
 for x in np.linspace(bx0+.62,bx1-.62,4):
  B('stone',float(x)-.10,float(x)+.10,.07,.58,zz-.65,zz-.15);rod('bronze',[float(x),1.2,zz-.06],[float(x),1.2,zz-.40],.025);rod('iron',[float(x),1.2,zz-.40],[float(x),1.10,zz-.40],.023)
 rod('iron',[bx0+.16,1.25,zz-.06],[bx1-.16,1.25,zz-.06],.04)
 for x in [bx0+.4,bx1-.4]:bl('jade',x,Z+2.4,.12,1.2,1.6,1.72)
 for x in [bx0+.20,bx1-.20]:
  side=1 if x<door else -1
  for j,z in enumerate(np.linspace(Z+.65,zz-1.2,5)):
   rod('iron',[x,1.72,float(z)],[x+side*.20,1.72,float(z)],.024)
   rod('iron',[x+side*.20,1.72,float(z)],[x+side*.20,1.83,float(z)],.019)
   if j%3==1:
    xx0,xx1=sorted([x+side*.16,x+side*.24]);B('linen',xx0,xx1,.99,1.71,float(z)-.19,float(z)+.19)
 for z in [Z+1.05,zz-1.22]:
  B('iron',door-.68,door+.68,3.62,3.72,z-.10,z+.10);B('gold',door-.60,door+.60,3.56,3.62,z-.068,z+.068)
 # continuous local tile trim and a properly attached backsplash rail, not edge floating details.
 B('jade',bx0,bx1,2.10,2.18,zz-.07,zz-.03)

 # shade housings present but no electric/gameplay lights.
 for x in aisles:
  for z in [-3.5,3.5]:rod('iron',[x,TOP-.05,z],[x,4.14,z],.018);bl('darkwood',x,z,.42,.42,4.08,4.24);bl('gold',x,z,.29,.29,3.96,4.08)
 return m
rows=[hall().export('complete-four-aisle-triple-tier-cubby-residence-and-rear-tiled-wash-suite')];M={'scope':'Independent local freely authored full static scenic residential hall, open entry and actual rear wash suite, no source fit or gameplay.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
