"""Independent generic local large architectural systems: stacked rooftop bank and waterfront board fields. No source placement or gameplay."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent;Mesh=g.Mesh;beam=g.beam
for ma,c,kind,rough,metal in [
('roof_base',[.52,.44,.31],'rainwall',.96,0),('roof_base_teal',[.43,.51,.40],'rainwall',.95,0),('roof_base_ochre',[.60,.48,.32],'rainwall',.95,0),('roof_base_aged',[.55,.51,.39],'rainwall',.95,0),('roof_patch_warm',[.62,.55,.39],'shaft_mineral',.93,0),('roof_patch_moss',[.43,.49,.36],'rainwall',.95,0),('roof_damp',[.33,.37,.31],'wet',.94,0),('roof_clay',[.62,.43,.29],'brick',.95,0),('roof_sand',[.66,.59,.44],'shaft_mineral',.93,0),('roof_teal',[.33,.53,.47],'corrugated',.83,.18),('roof_oxide',[.56,.30,.20],'corrugated',.85,.19),('roof_slate',[.36,.45,.48],'corrugated',.85,.19),('roof_cream',[.59,.57,.45],'corrugated',.85,.19),('roof_black',[.25,.30,.28],'iron',.81,.30),('roof_wood',[.48,.35,.23],'wood',.93,0),('roof_worn_board',[.58,.47,.31],'wood',.92,0),('roof_glass',[.19,.27,.29],'iron',.70,.20),('roof_window_amber',[.56,.42,.23],'ceramic',.82,0),('roof_trim',[.56,.40,.24],'iron',.78,.35),('dock_wood',[.48,.36,.23],'wood',.93,0),('dock_plank',[.56,.43,.29],'wood',.92,0),('dock_worn_plank',[.62,.49,.35],'wood',.91,0),('dock_deep_wood',[.32,.29,.20],'wood',.95,0),('dock_red',[.56,.18,.10],'wood',.89,0),('dock_gold',[.67,.48,.23],'iron',.72,.26),('dock_green',[.29,.42,.35],'corrugated',.85,.18),('dock_rust',[.48,.30,.18],'iron',.78,.30),('dock_stone',[.59,.51,.38],'shaft_mineral',.94,0),('dock_dark_cast',[.36,.38,.31],'rainwall',.95,0),('dock_ceramic_aqua',[.32,.60,.48],'ceramic',.72,0),('dock_ceramic_rose',[.66,.29,.35],'ceramic',.72,0),('dock_ceramic_amber',[.78,.55,.23],'ceramic',.72,0),('dock_ceramic_blue',[.31,.46,.68],'ceramic',.72,0)]:g.material(ma,c,kind,rough,metal)
def box(m,ma,x0,x1,y0,y1,z0,z1):
 if x1>x0 and y1>y0 and z1>z0:m.box(ma,[x0,y0,z0],[x1,y1,z1])
def oblong(m,ma,x0,x1,z0,z1,y,depth=.12):
 box(m,ma,x0,x1,y-depth,y,z0,z1)
def slope_z(m,ma,x0,x1,z0,z1,y0,y1,th=.12):
 A=np.array([[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]]);B=A+[0,th,0];m.quad(ma,A[0],A[3],A[2],A[1],[0,-1,0]);m.quad(ma,*B,[0,1,0]);mid=(A.mean(0)+B.mean(0))/2
 for i in range(4):
  k=(i+1)%4;m.quad(ma,A[i],A[k],B[k],B[i],(A[i]+A[k]+B[k]+B[i])/4-mid)
def gable(m,ma,x0,x1,z0,z1,y,h):
 z=(z0+z1)/2;P=np.array([[x0,y,z0],[x0,y,z1],[x0,y+h,z]]);g.band_poly(m,ma,P,[x1-x0,0,0])
def panel_wall(m,mat,a,b,lo,hi,z,depth=.045):
 for i in range(max(1,int(math.ceil((b-a)/.65)))):
  n=max(1,int(math.ceil((b-a)/.65)));l=a+(b-a)*i/n;r=a+(b-a)*(i+1)/n
  box(m,mat,l+.007,r-.007,lo,hi,z,z+depth)
  if mat.startswith('roof_') and mat not in ['roof_wood','roof_worn_board']:
   for x in np.linspace(l+.09,r-.09,4):box(m,mat,float(x)-.015,float(x)+.015,lo,hi,z+depth,z+depth+.023)
def hut(m,cx,cz,W,L,Y,H,material,roof,stand=0,idx=0):
 X0=cx-W/2;X1=cx+W/2;Z0=cz-L/2;Z1=cz+L/2
 if stand:
  for x in [X0+.25,X1-.25]:
   for z in [Z0+.25,Z1-.25]:
    box(m,'roof_wood',x-.13,x+.13,Y-stand,Y,z-.13,z+.13)
    box(m,'roof_black',x-.21,x+.21,Y-stand,Y-stand+.18,z-.21,z+.21)
  for z in [Z0+.25,Z1-.25]:beam(m,'roof_wood',[X0+.25,Y-stand+.20,z],[X1-.25,Y-.1,z],.11,.13)
  for x in [X0+.25,X1-.25]:beam(m,'roof_black',[x,Y-stand+.10,Z0+.25],[x,Y-.12,Z1-.25],.10,.12)
 box(m,'roof_wood',X0,X1,Y-.18,Y,Z0,Z1)
 # Continuous bulk walls with recessed opaque windows and real framed openings, not fake overlay panels.
 for z in [Z0,Z1-.12]:
  for i in range(3):
   a=X0+(X1-X0)*i/3;b=X0+(X1-X0)*(i+1)/3;midx=(a+b)/2
   dw=.86 if i==1 and z>Z0 else .91;wl=Y+.10 if i==1 and z>Z0 else Y+1.0;wh=Y+2.04 if i==1 and z>Z0 else Y+1.82
   box(m,material,a,midx-dw/2,Y,Y+H,z,z+.12);box(m,material,midx+dw/2,b,Y,Y+H,z,z+.12)
   if wl>Y:box(m,material,midx-dw/2,midx+dw/2,Y,wl,z,z+.12)
   box(m,material,midx-dw/2,midx+dw/2,wh,Y+H,z,z+.12)
   # shallow recess backed by window/solid visual door.
   back=z+.035 if z>Z0 else z+.08
   box(m,'roof_wood' if i==1 and z>Z0 else ('roof_window_amber' if i==idx%3 else 'roof_glass'),midx-dw/2,midx+dw/2,wl,wh,back,back+.026)
   for x in [midx-dw/2,midx+dw/2]:box(m,'roof_trim',x-.045,x+.045,wl-.05,wh+.055,z-.045,z+.166)
   for y in [wl,wh]:box(m,'roof_trim',midx-dw/2-.05,midx+dw/2+.05,y-.046,y+.046,z-.045,z+.166)
   if i!=1 or z==Z0:box(m,'roof_trim',midx-.028,midx+.028,wl,wh,z-.04,z+.165)
   # small independent rain hoods on two bays at the visible wall.
   if z>Z0 and i!=1:slope_z(m,roof,midx-.68,midx+.68,Z1-.015,Z1+.55,wh+.14,wh-.03,.062)
 for x in [X0,X1-.12]:box(m,material,x,x+.12,Y,Y+H,Z0+.12,Z1-.12)
 for x in [X0,X1]:
  for z in [Z0,Z1]:box(m,'roof_wood',x-.055,x+.055,Y,Y+H+.09,z-.055,z+.055)
 # closed mono-slope tin roof, differentiated sheets and gutters.
 rooflo=Y+H+.03;roofhi=rooflo+.55
 box(m,'roof_black',X0-.36,X1+.36,rooflo-.12,rooflo,Z0-.36,Z1+.36)
 for j in range(max(3,int(W/.85))):
  n=max(3,int(W/.85));a=X0-.40+(W+.8)*j/n;b=X0-.40+(W+.8)*(j+1)/n
  slope_z(m,roof if j%6 else 'roof_cream',a,b,Z0-.42,Z1+.42,roofhi,rooflo,.085)
  for q in np.linspace(a+.1,b-.1,3):m.rod(roof,[float(q),roofhi+.095,Z0-.42],[float(q),rooflo+.095,Z1+.42],.023,6)
 m.rod('roof_black',[X0-.48,rooflo-.02,Z1+.48],[X1+.48,rooflo-.02,Z1+.48],.065,8)
 for x in [X0-.10,X1+.10]:
  m.rod('roof_black',[x,rooflo-.02,Z1+.48],[x,Y+.12,Z1+.10],.035,7)
def roof_bank():
 m=Mesh();# four existing-role caps as independently authored long imperfect roof row.
 modules=[(-17.0,-7.9,4.2),(-7.6,2.1,7.15),(2.35,13.0,4.95),(13.25,23.2,6.65)]
 for i,(a,b,Y) in enumerate(modules):
  ma=['roof_base_ochre','roof_base_teal','roof_base_aged','roof_base'][i]
  box(m,ma,a,b,-.50,Y,-4.95,4.20)
  box(m,'roof_damp',a,b,-.50,.30,4.19,4.31)
  for z in [-4.95,4.20]:
   e=1 if z>0 else -1
   def F(mat,x0,x1,y0,y1,d0,d1):
    z0,z1=sorted([z+e*d0,z+e*d1]);box(m,mat,x0,x1,y0,y1,z0,z1)
   # Deep aged cast panels in staggered bands, broad chunk color rather than raw gray rib grid.
   w=(b-a)/5
   for k in range(5):
    l=a+w*k;r=a+w*(k+1);mid=(l+r)/2
    F(ma,l+.12,r-.12,.42,Y-.25,.015,.055)
    F('roof_patch_moss' if (i+k)%4==0 else 'roof_patch_warm',l+.16,r-.17,Y*.18,Y*.26,.056,.085)
    F('roof_damp',l+.13,r-.13,.44,.68,.045,.082)
    F('roof_sand',l+.06,l+.12,.28,Y-.14,.06,.15)
   for yy in [Y*.33,Y*.63]:
    F('roof_sand',a,b,yy-.055,yy+.045,.045,.115)
   F('roof_damp',a,b,Y-.34,Y-.16,.055,.15)
  # broad parapet and floor cap with roof-scanning seams and visible upper dark strip.
  box(m,'roof_black',a-.09,b+.09,Y-.12,Y+.06,-5.02,4.29)
  for x in np.arange(a+.05,b-.08,1.2):box(m,'roof_damp',float(x),min(float(x)+1.15,b),Y+.06,Y+.09,-4.92,4.12)
  for k in range(2):
   y=Y-.48-k*1.12
   box(m,'roof_sand',a,b,y,y+.065,4.22,4.31)
 # Both gable volumes have closed triangular ends, recessed dormers, real roof geometry; no open gable leak.
 for n,(a,b,Y,roof) in enumerate([(-16.75,-9.0,4.32,'roof_oxide'),(3.0,10.25,5.07,'roof_teal')]):
  z0,z1=-4.4,3.55;mid=(z0+z1)/2;h=2.6
  for x in [a,b-.18]:gable(m,'roof_wood' if n else 'roof_clay',x,x+.18,z0,z1,Y,h)
  for z in [z0,z1-.14]:box(m,'roof_wood',a,b,Y,Y+.58,z,z+.14)
  for k in range(9):
   x=a+(b-a)*k/9;X=a+(b-a)*(k+1)/9
   for zz0,zz1,yy0,yy1 in [(z0,mid,Y,Y+h),(mid,z1,Y+h,Y)]:
    slope_z(m,roof if k%4 else 'roof_cream',x,X,zz0,zz1,yy0,yy1,.12)
    m.rod(roof,[x,yy0+.13,zz0],[x,yy1+.13,zz1],.023,6)
  m.rod('roof_trim',[a-.1,Y+h+.12,mid],[b+.1,Y+h+.12,mid],.095,10)
  # dormers protrude above sloping roof, backed triangular sides and window frames.
  for x in [a+(b-a)*.29,a+(b-a)*.68]:
   dz=mid+1.24;yy=Y+h*(1-1.24/(z1-mid));W=1.24
   box(m,'roof_wood',x-W/2,x+W/2,yy-.18,yy+.90,dz-.55,dz+.30)
   box(m,'roof_glass',x-.44,x+.44,yy+.22,yy+.70,dz+.30,dz+.34)
   for u in [-.46,0,.46]:box(m,'roof_trim',x+u-.033,x+u+.033,yy+.20,yy+.72,dz+.34,dz+.39)
   for v in [.17,.73]:box(m,'roof_trim',x-.49,x+.49,yy+v,yy+v+.055,dz+.32,dz+.39)
   slope_z(m,'roof_slate',x-.75,x+.75,dz-.66,dz+.45,yy+1.10,yy+.92,.09)
 hut(m,-4.4,-.55,5.3,4.4,7.25,2.75,'roof_teal','roof_slate',idx=0)
 hut(m,.02,-.45,3.4,4.0,10.66,2.4,'roof_wood','roof_oxide',stand=3.41,idx=2)
 hut(m,13.85,-1.10,2.9,4.7,6.77,2.8,'roof_oxide','roof_cream',idx=1)
 hut(m,18.28,-.85,4.8,5.0,6.77,2.95,'roof_slate','roof_teal',idx=0)
 hut(m,20.1,-.65,3.8,3.8,10.4,2.35,'roof_worn_board','roof_oxide',stand=.62,idx=2)
 return m
def dock():
 m=Mesh(); # 3 large deck fields and end hall, bend visible but not a bridge.
 intervals=[(-12.0,-4.0,-.7,5.5),(-4.,3.6,-.7,6.1),(3.6,12.0,-.7,7.0)]
 for i,(a,b,z0,z1) in enumerate(intervals):
  box(m,'dock_deep_wood',a,b,-.25,-.13,z0,z1)
  for x in np.arange(a,b,.32):
   x=float(x);box(m,'dock_plank' if int((x-a)*10)%4 else 'dock_worn_plank',x+.008,min(x+.309,b)-.002,-.13,0,z0,z1)
  for z in [z0+.22,(z0+z1)/2,z1-.28]:box(m,'dock_deep_wood',a,b,-.44,-.24,z-.14,z+.14)
  for x in np.linspace(a+.43,b-.43,4):
   x=float(x)
   for z in [z0+.25,z1-.32]:
    box(m,'dock_deep_wood',x-.16,x+.16,-7.25,-.22,z-.16,z+.16)
    box(m,'dock_rust',x-.19,x+.19,-4.2,-4.02,z-.19,z+.19)
   beam(m,'dock_wood',[x,-.40,z1-.32],[x,-4.4,z0+.25],.19,.20)
  # existing river edge rail; no beam blocks the interior.
  for x in np.linspace(a+.10,b-.1,6):box(m,'dock_deep_wood',float(x)-.060,float(x)+.060,0,1.10,z1-.10,z1+.02)
  for y in [.48,1.08]:box(m,'dock_wood',a,b,y-.045,y+.045,z1-.10,z1+.035)
  if i>0:
   old=intervals[i-1][3]
   for y in [.48,1.08]:box(m,'dock_wood',a-.05,a+.05,y-.041,y+.041,old,z1)
 # Mooring shore backing and visibly staggered base piers.
 box(m,'dock_dark_cast',-12.1,12.2,-6.8,0,-1.05,-.70)
 for x in np.linspace(-11.6,11.6,9):box(m,'dock_stone',float(x)-.31,float(x)+.31,-7.01,-.08,-1.13,-.63)
 # open single high hall over the farthest deck; deeply colored red/gold and tile-metal weathered gable.
 a,b=4.0,11.6;z0,z1=.72,6.05
 for x in [a,(a+b)/2,b]:
  for z in [z0,z1]:
   box(m,'dock_stone',x-.24,x+.24,0,.32,z-.24,z+.24)
   box(m,'dock_red',x-.15,x+.15,.32,3.84,z-.15,z+.15)
   box(m,'dock_gold',x-.20,x+.20,3.12,3.24,z-.20,z+.20)
   beam(m,'dock_wood',[x,3.55,z],[x+(.55 if x==a else -.55),3.78,z],.12,.13)
  beam(m,'dock_red',[x,3.83,z0],[x,3.83,z1],.24,.25)
  beam(m,'dock_red',[x,3.84,z0],[x,5.25,(z0+z1)/2],.15,.16)
  beam(m,'dock_red',[x,3.84,z1],[x,5.25,(z0+z1)/2],.15,.16)
 for z in [z0,z1]:box(m,'dock_red',a-.25,b+.25,3.74,3.98,z-.12,z+.12)
 mid=(z0+z1)/2
 for x in np.arange(a-.62,b+.55,.73):
  x=float(x);X=min(x+.73,b+.65)
  slope_z(m,'dock_green',x,X,z0-.62,mid,3.75,5.30,.13)
  slope_z(m,'dock_green',x,X,mid,z1+.62,5.30,3.75,.13)
  m.rod('dock_rust',[x,3.89,z0-.62],[x,5.44,mid],.031,6);m.rod('dock_rust',[x,5.44,mid],[x,3.89,z1+.62],.031,6)
 m.rod('dock_gold',[a-.72,5.45,mid],[b+.72,5.45,mid],.094,10)
 # decorative colored fixed shades and empty hangers only, no runtime lights.
 palette=['dock_ceramic_aqua','dock_ceramic_rose','dock_ceramic_amber','dock_ceramic_blue']
 for i,x in enumerate(np.linspace(a+.45,b-.45,9)):
  x=float(x)
  for z in [z0+.15,z1-.15]:
   m.rod('dock_deep_wood',[x,3.76,z],[x,3.51,z],.018,6)
   m.rod('dock_gold',[x,3.44,z],[x,3.50,z],.14,10)
   m.rod(palette[i%4],[x,3.15,z],[x,3.44,z],.128,12)
   m.rod('dock_gold',[x,3.10,z],[x,3.15,z],.14,10)
 return m
spec=[('staggered-four-bay-rooftop-bank-with-stilted-sheet-huts-and-closed-dormered-gables',roof_bank),('three-bent-riverbank-timber-deck-fields-with-raised-open-pavilion-and-deep-bearing-piles',dock)]
rows=[fun().export(n)for n,fun in spec];out={'scope':'Two independent generic static large local architectural assemblies. No source fit, moving parts, runtime gameplay or installation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
