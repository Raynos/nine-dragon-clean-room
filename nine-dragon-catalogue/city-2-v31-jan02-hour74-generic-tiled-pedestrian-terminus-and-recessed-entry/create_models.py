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
# A self-contained period station entrance + blind scenic stair alcove, local independent dimensions.
def portal():
 m=Mesh();W=14.6;depth=7.8;D=3.30;H=8.15
 def B(ma,lo,hi):m.box(ma,lo,hi)
 def beamZ(ma,a,b,w=.1,d=.1):beam(m,ma,a,b,w,d)
 def wall(ma,x0,x1,y0,y1,z0,z1):B(ma,[x0,y0,z0],[x1,y1,z1])
 # Massive bearing plinth is continuous behind, separated scenic opening at grade.
 for s in [-1,1]:
  x0,x1=sorted([s*D,s*W/2])
  wall('basalt',x0-.23,x1+.23,-.26,.16,-depth/2-.16,1.27)
  wall('stone',x0-.09,x1+.09,.16,.42,-depth/2,1.02)
  # Full side masonry return and weathered back, not a flat face.
  wall('brick',x0,x1,.40,H-.48,-depth/2, -.74)
  wall('porcelain',x0,x1,.42,4.76,-.75,.09)
  wall('plaster',x0,x1,4.76,H-.48,-.68,.10)
  wall('darkwood',x0,x1,4.69,4.80,-.75,.19)
  wall('sea',x0,x1,2.83,3.40,-.76,.18)
  wall('sea',x0,x1,.42,.91,-.76,.13)
  wall('stone',x0-.06,x1+.06,.23,.42,-.77,.18)
  # Large isolated relief pilaster, no checkerboard, actual glazed ceramic courses.
  for x in [s*(D+.27),s*(W/2-.26)]:
   wall('stone',x-.23,x+.23,.38,4.84,-.02,.35)
   wall('jade',x-.17,x+.17,.93,2.83,.30,.43)
   wall('rust',x-.19,x+.19,3.39,4.54,.30,.43)
   for y in [.45,.91,2.83,3.39,4.54,4.79]:wall('bronze',x-.25,x+.25,y-.045,y+.05,.26,.48)
  # Large recessed closed service grille in upper wall. Actual open-looking bay, sealed dark window behind.
  center=s*5.13; lo=center-.98;hi=center+.98
  wall('darkwood',lo-.10,hi+.10,4.94,6.92,.08,.27)
  wall('black',lo+.04,hi-.04,5.09,6.77,.27,.30)
  wall('stone',lo-.20,hi+.20,4.88,5.05,.10,.42)
  wall('jade',lo-.18,hi+.18,6.78,6.97,.11,.43)
  for xx in np.linspace(lo+.16,hi-.16,8):wall('iron',float(xx)-.055,float(xx)+.055,5.06,6.80,.30,.39)
  for y in [5.36,6.38]:wall('jade',lo+.08,hi-.08,y,y+.08,.28,.42)
  for xx in [lo+.04,hi-.04]:wall('bronze',xx-.055,xx+.055,5.02,6.83,.31,.43)
  # Porcelain panels at actual lower approach, with half-width seams and stained little metal plaques.
  for k in range(5):
   y=.92+k*.36
   xx0=x0+.39+(k%2)*.19
   for x in np.arange(xx0,x1-.33,.53):wall('cream',float(x),min(float(x+.505),x1-.30),y,y+.337,.09,.138)
  for k in range(2):
   y=3.43+k*.43
   for x in np.arange(x0+.48+(k%2)*.27,x1-.44,.65):wall('porcelain',float(x),min(float(x+.625),x1-.39),y,y+.40,.10,.145)
  x=s*6.16;wall('darkwood',x-.54,x+.54,1.25,2.34,.13,.22);wall('jade',x-.52,x+.52,1.28,2.31,.23,.29)
  for y in [1.47,1.73,1.99]:wall('gold',x-.36,x+.36,y,y+.032,.30,.34)
 # Central portal: actual walkable-looking opening with closed scenic inner wall and real stepped local recess.
 for s in [-1,1]:
  wall('plaster',s*D-.20,s*D+.20,.40,4.91,-4.05,.11)
  wall('sea',s*D-.225,s*D+.225,.90,1.38,-4.11,.15)
  wall('jade',s*D-.29,s*D+.29,4.37,4.91,-4.16,.17)
  wall('porcelain',s*(D-.16)-.08,s*(D-.16)+.08,.20,4.4,-3.84,.20)
  for y in np.arange(1.42,4.1,.46):wall('cream',s*(D-.24)-.035,s*(D-.24)+.035,float(y),float(y+.025),-3.98,.17)
  # Recessed timber and iron corner, visible depth along the actual stairs.
  wall('oak',s*(D-.35)-.06,s*(D-.35)+.06,.50,4.58,-3.96,.22)
  # rail mounted to inner cheek, not front crossbar; scalloped bracket shape
  for z in [-.60,-1.68,-2.76,-3.57]:
   y=.86+(.24+max(0,-z-.25)*.36)
   beamZ('iron',[s*(D-.41),y-.26,z],[s*(D-.19),y,z],.09,.09)
  beamZ('jade',[s*(D-.43),1.25,.15],[s*(D-.43),2.51,-3.84],.13,.11)
 # Rise away from viewer, rail-free center, permanent closed backing.
 for i in range(10):
  z=1.22-i*.49;top=.035+i*.19
  wall('stone',-D+.22,D-.22,-.12,top,z-.49,z+.025)
  wall('darkwood',-D+.22,D-.22,top-.026,top+.018,z-.03,z+.032)
  wall('bronze',-D+.16,D-.16,top-.015,top+.008,z+.001,z+.034)
 wall('basalt',-D+.18,D-.18,1.77,4.88,-4.20,-3.70)
 wall('black',-D+.09,D-.09,1.84,4.77,-3.73,-3.67)
 # Curved ornamental arch voussoirs outline broad rectangular lower entrance. No implicit false doorway.
 cy=3.18;ri=3.12;ro=3.63
 for i in range(18):
  aa=i*math.pi/18+.009;bb=(i+1)*math.pi/18-.009
  P=np.array([[ri*math.cos(aa),cy+ri*math.sin(aa),.22],[ro*math.cos(aa),cy+ro*math.sin(aa),.22],[ro*math.cos(bb),cy+ro*math.sin(bb),.22],[ri*math.cos(bb),cy+ri*math.sin(bb),.22]])
  m.ring('stone' if i%4 else 'cream',P,P+[0,0,-.48],P.mean(0),P.mean(0)+[0,0,-.48],sideMat='porcelain')
 # Close the spandrel above the arch with a real segmented radius backing, not an exposed skylight.
 for i in range(18):
  aa=i*math.pi/18;bb=(i+1)*math.pi/18
  p0=[ro*math.cos(aa),cy+ro*math.sin(aa),.12];p1=[ro*math.cos(bb),cy+ro*math.sin(bb),.12];P=np.array([p0,p1,[p1[0],7.05,.12],[p0[0],7.05,.12]])
  m.ring('plaster',P,P+[0,0,-.86],P.mean(0),P.mean(0)+[0,0,-.86])
 wall('brick',-D-.06,D+.06,7.05,H-.42,-depth/2,.12)
 # A genuine continuous ceiling above the blind stair, separate upper ornamental crown.
 wall('stone',-D-.12,D+.12,4.76,5.17,-depth/2,-.71)
 wall('stone',-W/2-.12,W/2+.12,H-.48,H-.25,-depth/2-.12,.35)
 wall('jade',-W/2-.22,W/2+.22,H-.25,H-.03,-depth/2-.21,.45)
 wall('stone',-W/2-.36,W/2+.36,H-.04,H+.15,-depth/2-.25,.53)
 # Roof edge and stepped stepped weather crown.
 wall('roof',-W/2-.22,W/2+.22,H+.15,H+.36,-depth/2-.15,.36)
 rex=4.8
 wall('brick',-rex,rex,H+.36,H+.97,-2.46,-.35)
 wall('stone',-rex-.15,rex+.15,H+.97,H+1.16,-2.60,-.20)
 wall('jade',-rex-.23,rex+.23,H+1.16,H+1.34,-2.69,-.11)
 for x in [-W/2+.24,W/2-.24]:wall('stone',x-.20,x+.20,H+.36,H+.83,-depth/2-.12,.24)
 # A broad shallow angled canopy, visible from approach and sides. Its center remains clear.
 for x0,x1 in [(-7.06,-3.52),(-3.52,0),(0,3.52),(3.52,7.06)]:
  A=np.array([[x0,7.04,.35],[x1,7.04,.35],[x1,6.60,2.15],[x0,6.60,2.15]]);m.ring('roof',A,A+[0,-.13,0],A.mean(0),A.mean(0)+[0,-.13,0])
  for x in np.linspace(x0+.10,x1-.08,11):beamZ('roof',[float(x),7.075,.35],[float(x),6.635,2.15],.072,.080)
  beamZ('jade',[x0,6.57,2.19],[x1,6.57,2.19],.16,.20)
 for x in [-6.57,-3.56,3.56,6.57]:
  beamZ('iron',[x,6.39,2.05],[x,5.84,.35],.14,.15)
  beamZ('bronze',[x,5.84,.35],[x,6.59,.35],.12,.12)
 # Original design marker panel broad, plain local motifs and separate station name in simple geometric strokes.
 wall('darkwood',-2.37,2.37,6.98,7.77,.40,.61);wall('jade',-2.22,2.22,7.08,7.67,.61,.66)
 # 独立 design geometric lettering "RAIL", not a copied actual station name.
 def glyph(letter,x,y,scale=.19,z=.70):
  L={'R':[[(0,0),(0,4),(2.1,4),(2.6,3.5),(2.6,2.4),(2.1,2),(0,2)],[(1.3,2),(2.8,0)]],'A':[[(0,0),(1.35,4),(2.7,0)],[(.55,1.58),(2.15,1.58)]],'I':[[(0,4),(2,4)],[(1,4),(1,0)],[(0,0),(2,0)]],'L':[[(0,4),(0,0),(2.5,0)]]}[letter]
  for line in L:
   for a,b in zip(line[:-1],line[1:]):beamZ('gold',[x+a[0]*scale,y+a[1]*scale,z],[x+b[0]*scale,y+b[1]*scale,z],.046,.042)
 for k,l in enumerate('RAIL'):glyph(l,-1.70+k*.93,7.155,.105,.71)
 for x in [-1.88,1.96]:m.rod('bronze',[x,7.35,.68],[x,7.35,.75],.11,10)
 # Wall integrated small clock, decorative static old era face with closed solid glass representation.
 m.rod('iron',[0,8.38,.40],[0,8.38,.57],.66,28);m.rod('bronze',[0,8.38,.57],[0,8.38,.64],.60,28);m.rod('white',[0,8.38,.64],[0,8.38,.68],.53,28)
 for j in range(12):
  a=2*math.pi*j/12;v=np.array([math.sin(a),math.cos(a),0]);beamZ('darkwood',np.array([0,8.38,.695])+v*.42,np.array([0,8.38,.695])+v*.47,.025,.025)
 for aa,rr in [(math.radians(88),.36),(math.radians(307),.24)]:
  m.rod('iron',[0,8.38,.70],[math.sin(aa)*rr,8.38+math.cos(aa)*rr,.70],.020,6)
 # Streetlight visual period ornamental fixtures flank portal and illuminate no native game.
 for x in [-5.65,5.65]:
  wall('basalt',x-.26,x+.26,.02,.32,1.00,1.52)
  m.rod('jade',[x,.32,1.26],[x,5.07,1.26],.12,10)
  for h in [.38,.56,3.47,4.32,4.98]:m.rod('bronze',[x,h,1.26],[x,h+.10,1.26],.16,10)
  for s in [-1,1]:
   m.rod('jade',[x,4.08,1.26],[x+s*.68,4.63,1.26],.06,8)
   m.rod('jade',[x+s*.68,4.63,1.26],[x+s*.83,4.59,1.26],.06,8)
   m.rod('bronze',[x+s*.83,4.56,1.26],[x+s*.83,4.38,1.26],.21,12,r2=.26)
   m.rod('white',[x+s*.83,4.37,1.26],[x+s*.83,4.20,1.26],.20,12,r2=.13)
 # Rear exposed weathered masonry, ventilation and upper transverse service housing.
 wall('brick',-W/2+.02,W/2-.02,.42,H-.48,-depth/2-.21,-depth/2-.02)
 for k in range(5):
  x=-5.65+k*2.8;wall('stone',x-.72,x+.72,4.85,6.51,-depth/2-.25,-depth/2-.18)
  wall('black',x-.56,x+.56,5,6.36,-depth/2-.36,-depth/2-.25)
  for y in np.linspace(5.10,6.18,9):wall('iron',x-.57,x+.57,float(y),float(y+.08),-depth/2-.40,-depth/2-.34)
 for x in [-W/2+.13,W/2-.13]:wall('jade',x-.18,x+.18,.43,H-.41,-depth/2-.33,.11)
 # Rear closure visibly belongs to the building: no exposed black back cap or fake open doorway.
 wall('brick',-3.74,3.74,1.50,4.93,-4.51,-4.275)
 for x in [-3.56,0,3.56]:
  wall('stone',x-.18,x+.18,.38,4.95,-4.63,-4.51)
  for y in [.68,2.04,3.42,4.78]:wall('darkwood',x-.23,x+.23,y-.035,y+.095,-4.69,-4.61)
 wall('stone',-7.18,7.18,.40,.72,-4.28,-4.17)
 wall('jade',-7.18,7.18,4.76,4.92,-4.64,-4.25)
 wall('stone',-3.78,3.78,4.93,5.13,-4.64,-4.39)
 for k in range(4):
  x=-2.64+k*1.76
  wall('stone',x-.52,x+.52,2.44,3.62,-4.67,-4.52)
  wall('black',x-.40,x+.40,2.59,3.49,-4.71,-4.66)
  for yy in np.arange(2.66,3.44,.14):wall('iron',x-.40,x+.40,float(yy),float(yy+.055),-4.76,-4.71)
 # Both exposed end walls receive coherent period mineral belts and high opaque vents.
 for side in [-1,1]:
  xx=side*7.47;xa,xb=sorted([side*7.30,xx])
  for z0,z1 in [(-3.83,-2.28),(-1.68,-.13)]:
   wall('stone',xa,xb,4.72,6.95,z0,z1)
   aa,bb=sorted([xx,xx+side*.055]);wall('black',aa,bb,4.88,6.79,z0+.15,z1-.15)
   for y in np.arange(4.94,6.75,.22):
    aa,bb=sorted([xx+side*.055,xx+side*.12]);wall('jade',aa,bb,float(y),float(y+.075),z0+.15,z1-.15)
  for z in [-3.88,-.22]:
   aa,bb=sorted([side*7.30,side*7.62]);wall('stone',aa,bb,.42,7.62,z-.21,z+.21)
   for y in [.72,2.83,4.66,7.42]:wall('bronze',aa-side*.015 if side<0 else aa,bb+side*.02 if side>0 else bb,y-.055,y+.09,z-.27,z+.27)
  aa,bb=sorted([side*7.30,side*7.55]);wall('stone',aa,bb,2.84,3.09,-4.45,.52);wall('rust',aa,bb,3.09,3.27,-4.45,.52);wall('jade',aa,bb,4.66,4.83,-4.45,.52)
 return m
rows=[portal().export('broad-tiled-period-pedestrian-station-portal-with-closed-recessed-stair-and-ornamental-eave')];M={'scope':'One independently authored complete static scenic transit entrance shell, no original source dimensions, gameplay fit, operational door or station installation.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
