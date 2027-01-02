"""One complete independent static timber local architecture structure; no original placement or gameplay."""
from pathlib import Path
import json,math,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent;Mesh=g.Mesh;beam=g.beam
for q in [
 ('hall_timber_core',[.47,.34,.22],'wood',.94,0),('hall_timber_ochre',[.61,.45,.28],'wood',.91,0),('hall_timber_walnut',[.41,.30,.20],'wood',.94,0),('hall_timber_green',[.37,.48,.32],'wood',.93,0),('hall_timber_red',[.54,.25,.15],'wood',.92,0),('hall_timber_lacquer',[.62,.32,.19],'wood',.89,0),('hall_timber_worn',[.62,.53,.36],'wood',.93,0),('hall_timber_dark',[.27,.23,.16],'wood',.95,0),('hall_bronze',[.58,.44,.25],'iron',.86,.22),('hall_plaster_cream',[.64,.55,.42],'rainwall',.94,0),('hall_brick_plinth',[.42,.34,.24],'brick',.94,0),('hall_timber_tin',[.30,.43,.34],'corrugated',.9,.18)]:g.material(*q)
def box(m,ma,a,b,c,d,e,f):
 if b>a and d>c and f>e:m.box(ma,[a,c,e],[b,d,f])
def plate(m,ma,a,b,c,d,e,f):box(m,ma,a,b,c,d,e,f)
def rod(m,ma,a,b,r=.05):m.rod(ma,a,b,r,8)
def long_timber_void():
 m=Mesh();X=3.35;Z=5.3675;H=17.5;h=2.84
 # Ground lower bearing comprises one full-length deep wall and two local bottom bays, kept physically open on east side.
 box(m,'hall_timber_core',-X,X,-.18,.02,-Z,Z)
 box(m,'hall_timber_core',-X,-1.07,.02,h,-Z,Z)
 for a,b in [(-Z,-4.34),(.30,.68),(5.32,Z)]:box(m,'hall_timber_core',-1.07,X,.02,h,a,b)
 # Four closed weathered timber upper storey slabs and bulk walls. No fabricated window hole.
 for level,(lo,hi,base) in enumerate([(h,6.50,'hall_timber_ochre'),(6.50,10.12,'hall_timber_green'),(10.12,13.82,'hall_timber_ochre'),(13.82,H,'hall_timber_worn')]):
  box(m,base,-X,X,lo,hi,-Z,Z)
  # Deep projecting timbers on each horizontal storey, complete return bands on all four faces.
  for e in [-1,1]:
   for y in [lo+.09,hi-.19]:
    z0,z1=sorted([e*Z,e*(Z+.17)]);box(m,'hall_timber_dark',-X-.11,X+.11,y-.07,y+.10,z0,z1)
    x0,x1=sorted([e*X,e*(X+.17)]);box(m,'hall_timber_dark',x0,x1,y-.07,y+.10,-Z,Z)
   # Horizontal weathered board bands over coherent carved timber frame; broad dark and warm color breaks.
   for axis,width,span in [(0,2*X,Z),(1,2*Z,X)]:
    n=5 if axis==0 else 7
    for i in range(n):
     a=-width/2+width*i/n;b=-width/2+width*(i+1)/n
     def F(ma,p0,p1,y0,y1,d0,d1):
      dd=sorted((e*(span+d0),e*(span+d1)))
      (box(m,ma,p0,p1,y0,y1,*dd) if axis==0 else box(m,ma,*dd,y0,y1,p0,p1))
     M='hall_timber_worn' if (i+level)%4==1 else 'hall_timber_ochre' if base=='hall_timber_green' and i%3==0 else base
     F(M,a+.065,b-.065,lo+.19,hi-.29,.001,.05)
     # Actual raised board edges and vertical battens, irregular panel repairs.
     for k,x in enumerate(np.linspace(a+.15,b-.15,5)):
      x=float(x);F('hall_timber_walnut' if k==0 else M,x-.016,x+.016,lo+.21,hi-.32,.05,.078)
     F('hall_timber_walnut',a-.045,a+.045,lo+.14,hi-.23,.03,.13)
     F('hall_timber_red' if level in [1,3] else 'hall_timber_walnut',a+.05,b-.05,lo+.68,lo+.79,.05,.105)
     if (i+level)%7==3:
      F('hall_timber_tin',a+.3,b-.25,lo+1.10,min(lo+2.05,hi-.31),.061,.105)
   # broad wood column edge transitions and tapering bridge bearing.
   for x in [-X,X]:
    x0,x1=sorted((x-.10,x+.10));z0,z1=sorted((e*Z-.105,e*Z+.105));box(m,'hall_timber_dark',x0,x1,lo,hi,z0,z1)
  # colored lower skirt under each ledge, moldings and bracket shoulders.
  y=lo+.22
  for e in [-1,1]:
   for x in np.linspace(-X+.4,X-.4,5):
    beam(m,'hall_timber_red',[float(x),y,e*(Z+.02)],[float(x),y+.48,e*(Z+.22)],.09,.10)
   for z in np.linspace(-Z+.4,Z-.4,7):
    beam(m,'hall_timber_red',[e*(X+.02),y,float(z)],[e*(X+.22),y+.48,float(z)],.09,.10)
 # Lower accessible generic bays: thick exposed lintel, posts, back wall slats; no window/collision assumptions.
 for a,b in [(-4.34,.30),(.68,5.32)]:
  box(m,'hall_timber_dark',X-.24,X+.08,h-.25,h+.06,a-.04,b+.04)
  for z in [a+.055,b-.055]:
   box(m,'hall_timber_red',X-.31,X+.16,.08,h-.20,z-.10,z+.10)
   box(m,'hall_bronze',X-.34,X+.19,.50,.60,z-.115,z+.115)
  # Preserve the open lower bay footprint; only decorate actual deep inside backing.
  for z in np.arange(a+.04,b-.05,.33):
   z=float(z);box(m,'hall_timber_walnut',-1.07,-1.02,.16,h-.10,z,min(z+.065,b))
  for x in np.arange(-.96,X-.25,.48):box(m,'hall_timber_worn',float(x),min(float(x)+.46,X-.1),.02,.065,a+.02,b-.02)
 # Roof cap as metal flashing and weathered four return edges, no invented gabled skyline.
 box(m,'hall_timber_tin',-X-.22,X+.22,H,H+.16,-Z-.20,Z+.20)
 for e in [-1,1]:
  z0,z1=sorted([e*(Z+.03),e*(Z+.21)]);box(m,'hall_timber_red',-X-.23,X+.23,H-.13,H+.12,z0,z1)
  x0,x1=sorted([e*(X+.03),e*(X+.21)]);box(m,'hall_timber_red',x0,x1,H-.13,H+.12,-Z,Z)
 return m
spec=[('four-storey-deep-weathered-timber-structural-mass-with-two-open-lower-bays-and-closed-roof',long_timber_void)]
rows=[fun().export(n)for n,fun in spec];out={'scope':'One independent generic static architecture structures; no source fit or gameplay installation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
