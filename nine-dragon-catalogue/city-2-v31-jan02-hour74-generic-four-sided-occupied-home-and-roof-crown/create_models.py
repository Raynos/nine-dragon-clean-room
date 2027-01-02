"""Two independent scenic generic large architectures. Freely authored local metres; no source layout/geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('basalt',[.36,.35,.28],'basalt',.95,0),('stone',[.55,.49,.38],'limestone',.95,0),('brick',[.48,.25,.18],'brick',.93,0),('plaster',[.64,.50,.34],'rainwall',.93,0),('teal',[.29,.45,.37],'rainwall',.92,0),('rust',[.54,.23,.11],'iron',.74,.34),('red',[.62,.18,.09],'iron',.65,.4),('jade',[.22,.39,.33],'iron',.7,.4),('iron',[.21,.25,.23],'iron',.79,.5),('oak',[.45,.30,.17],'wood',.86,0),('darkwood',[.26,.19,.13],'wood',.93,0),('roof',[.30,.39,.34],'corrugated',.76,.22),('bronze',[.68,.48,.19],'iron',.56,.50),('gold',[.85,.64,.30],'ceramic',.69,0),('cream',[.70,.63,.49],'ceramic',.75,0),('cloth',[.77,.55,.26],'cloth',.92,0),('blue',[.35,.47,.54],'rainwall',.93,0),('ivory',[.73,.63,.42],'limestone',.94,0),('tile',[.24,.42,.35],'glazed_tile',.67,0),('rose',[.56,.35,.29],'rainwall',.94,0),('dark',[.15,.18,.16],'iron',.78,.35)]:material(*p)
# New independent local scenic asset. Design from scratch, no source dimensions or geometry.
def home():
 m=Mesh();W=17.8;D=13.4;H=16.8;floor=[0,3.65,6.72,9.83,12.95,16.08];low=.46
 def solid(mat,x,z,w,d,y0,y1):m.box(mat,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
 # Finely stepped base and dry eave, housing not a gray box.
 for y0,y1,ex,ma in [(-.22,.0,.76,'basalt'),(0,.26,.48,'stone'),(.26,.49,.27,'brick')]:solid(ma,0,0,W+ex,D+ex,y0,y1)
 for side in range(4):
  a=side*math.pi/2;t=np.array([math.cos(a),0,-math.sin(a)]);n=np.array([math.sin(a),0,math.cos(a)]);wid=W if side%2==0 else D;dep=D/2 if side%2==0 else W/2
  def B(ma,x0,x1,y0,y1,z0=0,z1=.38):
   if x1-x0<.005 or y1-y0<.005:return
   # Rotating orthogonal box has exact closed slab ends.
   pts=np.array([t*x+n*(dep+z)+[0,y,0]for x in [x0,x1]for y in [y0,y1]for z in [z0,z1]])
   m.box(ma,pts.min(0)+[0,0,0],pts.max(0))
  def rod(ma,x0,y0,z0,x1,y1,z1,r=.045,nside=7):
   p=lambda x,y,z:t*x+n*(dep+z)+[0,y,0]
   m.rod(ma,p(x0,y0,z0),p(x1,y1,z1),r,nside)
  # Ground service and residential windows; distinct side structures, not identical fronts.
  count=5 if side%2==0 else 4;px=wid/count;corn=.32
  bodymat=[['plaster','cream','rose','stone','teal'],['rose','teal','cream','stone'],['blue','cream','teal','plaster','stone'],['stone','rose','teal','cream']][side]
  for i in range(len(floor)-1):
   y=floor[i];top=floor[i+1];g=top-y
   for k in range(count):
    x=-wid/2+px*k;end=x+px;w0=x+(.66 if i==0 else .58+.14*((i+k+side)%3));w1=end-(.64 if i==0 else .53+.12*((2*k+i+side)%3));lo=y+.82+(0.08*((i+k)%2));hi=top-.45
    door=i==0 and k in ([1,3] if side==0 else [2] if side==1 else [0] if side==2 else [1]);bal=i>0 and (k+2*i+side)%4==0;boxy=i>0 and (k+i+3*side)%7==0
    if door:lo=y+.50;hi=top-.42
    if bal:lo=y+.35;hi=top-.37
    if (i==4 and k==count-1 and side in [1,3]):w0=x+.90;w1=end-.93;lo=y+1.05
    ma=bodymat[k];B(ma,x+.012,w0,y+.21 if i else .49,top-.24,-.50,.02);B(ma,w1,end-.012,y+.21 if i else .49,top-.24,-.50,.02)
    B(ma,w0,w1,y+.21 if i else .49,lo,-.50,.02);B(ma,w0,w1,hi,top-.24,-.50,.02)
    B('dark',w0,w1,lo,hi,-.48,-.40);B('oak',w0-.04,w0+.11,lo-.05,hi+.05,-.08,.12);B('oak',w1-.11,w1+.04,lo-.05,hi+.05,-.08,.12);B('darkwood',w0,w1,lo-.04,lo+.09,-.05,.14);B('darkwood',w0,w1,hi-.10,hi+.06,-.05,.14)
    # Genuine inset window panes, deep sill jambs and differentiated shutter/rail/cage.
    sash=['jade','darkwood','oak','red'][(i+k+side)%4];span=w1-w0
    B('stone',w0-.13,w1+.13,lo-.13,lo-.03,-.02,.32)
    B('stone',w0-.12,w1+.12,hi+.03,hi+.16,-.02,.23)
    if door:
     B('darkwood',w0+.10,w1-.10,lo+.06,hi-.12,-.26,-.13)
     for z in [w0+.23,w1-.25]:B('jade',z-.055,z+.055,lo+.14,hi-.14,-.13,-.05)
     B('bronze',w1-.31,w1-.19,lo+.78,lo+.91,-.02,.10)
     if side in [0,2]:
      B('oak',w0-.22,w1+.22,hi+.17,hi+.34,.04,.90)
      for xx in [w0-.15,w1+.15]:rod('iron',xx,hi+.23,.84,xx,hi-.04,.15,.045)
    else:
     for j in range(3):
      xx=w0+.12+(span-.24)*j/3;rr=w0+.12+(span-.24)*(j+1)/3
      mat='bronze' if (i*31+k*17+j*5+side)%11==2 else 'dark'
      B(mat,xx+.04,rr-.03,lo+.16,hi-.15,-.38,-.30);B(sash,xx-.035,xx+.04,lo+.11,hi-.12,-.29,.015)
     B(sash,w0+.08,w1-.08,lo+(hi-lo)*.48,lo+(hi-lo)*.48+.06,-.29,.025)
     if (i+k+side)%3==0:
      for sx in [w0-.23,w1-.18]:
       B(sash,sx,sx+.40,lo+.05,hi-.05,.07,.17)
       for yy in np.arange(lo+.12,hi-.10,.17):B('iron',sx+.04,sx+.36,float(yy),float(yy+.04),.17,.21)
     if bal:
      B('basalt',w0-.32,w1+.32,lo-.23,lo-.07,-.02,1.08)
      B('jade',w0-.32,w1+.32,lo-.11,lo-.05,1.03,1.17)
      for xx in np.linspace(w0-.25,w1+.25,7):rod('iron',float(xx),lo-.05,1.08,float(xx),lo+.88,1.08,.035)
      rod('darkwood',w0-.30,lo+.92,1.08,w1+.30,lo+.92,1.08,.060)
      for xx in [w0-.30,w1+.30]:rod('iron',xx,lo+.92,.02,xx,lo+.92,1.08,.046)
     elif boxy:
      B('jade',w0-.09,w0+.02,lo-.05,hi+.06,.04,.49);B('jade',w1-.02,w1+.09,lo-.05,hi+.06,.04,.49)
      B('oak',w0-.09,w1+.09,hi-.06,hi+.10,.04,.57);B('oak',w0-.09,w1+.09,lo-.12,lo-.01,.02,.57)
      for xx in np.linspace(w0+.18,w1-.18,5):rod('iron',float(xx),lo-.02,.53,float(xx),hi-.04,.53,.025)
    # Mineral rain grooves and physically projecting bay divisions.
    if k and (k+side)%2==0:B('stone',x-.12,x+.12,y+.22,top-.25,.02,.13)
   # Distinct broad horizontal belts, no pale square checkerboard.
   for y0,y1,ma,z1 in [(top-.29,top-.10,'darkwood',.25),(top-.10,top+.11,'jade' if (i+side)%3 else 'rust',.40),(top+.11,top+.21,'stone',.32)]:B(ma,-wid/2-.09,wid/2+.09,y0,y1,-.49,z1)
  for x in [-wid/2+.04,wid/2-.04]:
   B('brick',x-.15,x+.15,.42,16.01,-.22,.14)
   for yy in [.64,3.8,7.2,10.3,13.6,15.9]:B('stone',x-.26,x+.26,yy-.10,yy+.12,-.20,.22)
  if side in [1,2]:
   for x in [-wid/2+.45,wid/2-.45]:rod('rust',x,.32,.30,x,15.7,.30,.10)
 # Fixed roof weather cap and stepped occupied service room, real roof volumes.
 solid('basalt',0,0,W+.64,D+.64,16.20,16.53);solid('roof',0,0,W+.32,D+.32,16.53,16.75)
 for x in [-W/2,W/2]:solid('brick',x,0,.36,D+.3,16.73,17.62);solid('stone',x,0,.56,D+.48,17.60,17.78)
 for z in [-D/2,D/2]:solid('teal',0,z,W+.30,.38,16.73,17.48);solid('stone',0,z,W+.45,.58,17.47,17.65)
 solid('brick',-4.6,-2.0,5.4,5.0,16.73,19.2);solid('jade',-4.6,-2.0,5.9,5.4,19.2,19.51);solid('roof',-4.6,-2.0,5.9,5.4,19.51,19.69)
 for xx in np.linspace(-6.7,-2.5,9):solid('iron',float(xx),.54,.13,.10,17.85,18.90)
 # Two compact water tanks on raised static scenic rooftops, no real engineering claim.
 for cx,cz,r in [(4.1,-3.7,1.13),(5.8,.1,.83)]:
  for x in [-.68,.68]:
   for z in [-.68,.68]:solid('iron',cx+x,cz+z,.16,.16,16.75,17.47)
  m.rod('jade',[cx,17.47,cz],[cx,19.01,cz],r,18)
  for yy in [17.6,18.14,18.73]:m.rod('iron',[cx,yy,cz],[cx,yy+.10,cz],r+.055,18)
 # Lightweight side weather awning above roof maintenance recess; structurally independent sculpt.
 for x in [-1.5,1.8,5.1]:
  solid('darkwood',x,3.6,.18,.18,16.75,19.14);solid('oak',x,5.35,.18,.18,16.75,18.72)
 for x0,x1 in [(-1.72,1.82),(1.82,5.38)]:
  A=np.array([[x0,19.33,3.39],[x1,19.33,3.39],[x1,18.86,5.65],[x0,18.86,5.65]]);m.ring('roof',A,A+[0,-.13,0],A.mean(0),A.mean(0)+[0,-.13,0])
  for xx in np.linspace(x0+.10,x1-.08,12):beam(m,'roof',[float(xx),19.36,3.39],[float(xx),18.90,5.64],.075,.09)
 return m
rows=[home().export('four-sided-heavily-weathered-occupied-corner-housing-with-true-recesses-and-layered-roof-silhouettes')];M={'scope':'One freely authored local scenic four-sided housing building; no source dimensions, geometry, fit or installation.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
