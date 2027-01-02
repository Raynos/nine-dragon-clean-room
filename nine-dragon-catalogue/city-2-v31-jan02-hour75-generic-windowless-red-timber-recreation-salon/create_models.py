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
# Static period recreational salon, clear central floor and fixed pool tables (no gameplay/operating mechanism).
for ma,col in [('felt',[.19,.33,.21]),('burgundy',[.34,.12,.095]),('carpet',[.39,.13,.09]),('cushion',[.35,.24,.16]),('redlacquer',[.42,.17,.11])]:material(ma,col,'cloth' if ma in ['felt','carpet','cushion'] else 'wood',.87,0)
def salon():
 m=Mesh();W=20.4;D=15.8;H=4.85;edge=W/2;far=D/2
 def B(ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
 def bl(ma,x,z,w,d,y0,y1):B(ma,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2)
 def rod(ma,a,b,r=.045,n=8):m.rod(ma,a,b,r,n)
 # full low windowless urban room, all physical walls and roof retained.
 bl('basalt',0,0,W+.6,D+.6,-.28,0);bl('darkwood',0,0,W,D,0,.055)
 for x in np.arange(-edge+.01,edge-.05,.26):B('oak',float(x),min(float(x+.25),edge),.055,.065,-far,far)
 # clear red floor center set into floor; actual mineral/wood decorative border never occupies movement volume
 bl('carpet',0,0,10.6,7.9,.065,.081)
 for x in [-5.23,5.23]:bl('bronze',x,0,.075,7.78,.081,.087)
 for z in [-3.89,3.89]:bl('bronze',0,z,10.50,.075,.081,.087)
 for side in [-1,1]:
  x=side*edge;xa,xb=sorted([x,x+side*.27]);B('brick',xa,xb,0,H,-far,far);xa,xb=sorted([x,x-side*.10]);B('burgundy',xa,xb,.11,H-.17,-far,far)
  xa,xb=sorted([x-side*.10,x-side*.19]);B('darkwood',xa,xb,.08,1.16,-far,far)
  for y in [.23,1.19,3.58,4.55]:
   aa,bb=sorted([x-side*.09,x-side*.23]);B('bronze',aa,bb,y,y+.075,-far,far)
  for z in np.arange(-far+.7,far-.6,2.75):
   aa,bb=sorted([x-side*.08,x-side*.18]);B('oak',aa,bb,.13,4.62,float(z)-.10,float(z)+.10)
   aa,bb=sorted([x-side*.10,x-side*.14]);B('redlacquer',aa,bb,1.35,3.38,float(z)+.18,min(far-.15,float(z)+2.52))
  # rear and front wall continuous dado, no invented windows.
 for z,side in [(-far,-1),(far,1)]:
  za,zb=sorted([z,z+side*.27]);gap=1.3 if side==1 else 0
  regions=[(-edge,-gap),(gap,edge)] if gap else [(-edge,edge)]
  for x0,x1 in regions:
   B('brick',x0,x1,0,H,za,zb);aa,bb=sorted([z,z-side*.10]);B('burgundy',x0,x1,.1,H-.15,aa,bb)
   aa,bb=sorted([z-side*.10,z-side*.19]);B('darkwood',x0,x1,.08,1.16,aa,bb)
   for y in [.21,1.20,3.58,4.55]:
    aa,bb=sorted([z-side*.09,z-side*.22]);B('bronze',x0,x1,y,y+.075,aa,bb)
   for x in np.arange(x0+.45,x1-.27,2.9):
    aa,bb=sorted([z-side*.10,z-side*.18]);B('oak',float(x)-.10,float(x)+.10,.12,4.60,aa,bb)
  if gap:
   B('brick',-gap,gap,2.73,H,za,zb);B('darkwood',-gap-.11,gap+.11,2.70,2.85,z-.21,z+.13)
   # Source role is a permanently closed scenic doorway, not a pass-through game door.
   B('darkwood',-gap+.035,gap-.035,0,2.72,z-.03,z+.17)
   B('jade',-gap+.10,gap-.10,.08,2.60,z-.082,z-.03)
   for y in np.arange(.12,2.62,.15):B('iron',-gap+.12,gap-.12,float(y),float(y+.045),z-.11,z-.079)
   B('bronze',-.22,.22,.60,.68,z-.15,z-.11)

   for x in [-gap,gap]:B('oak',x-.09,x+.09,.07,2.72,z-.23,z+.14)
 B('basalt',-edge-.26,edge+.26,H,H+.24,-far-.25,far+.25)
 # massive upper timber transverse coffered ceiling, with ornamental edge trim and low green shades.
 for z in [-6.3,-3.15,0,3.15,6.3]:B('darkwood',-edge,edge,H-.36,H,z-.16,z+.16);B('redlacquer',-edge,edge,H-.37,H-.29,z-.20,z+.20)
 for x in [-7.2,-3.6,0,3.6,7.2]:B('darkwood',x-.13,x+.13,H-.23,H,-far,far)
 for x in [-5.5,-2.1,2.1,5.5]:
  for z in [-4.75,4.75]:
   rod('iron',[x,H-.25,z],[x,3.55,z],.018);m.rod('redlacquer',[x,3.38,z],[x,3.62,z],.21,14);m.rod('gold',[x,3.43,z],[x,3.56,z],.17,14);m.rod('bronze',[x,3.32,z],[x,3.40,z],.24,14)
 for x in [-8.35,8.35]:
  for z in [-3.9,0,3.9]:
   rod('iron',[x,H-.23,z],[x,3.55,z],.018);m.rod('bronze',[x,3.4,z],[x,3.62,z],.23,14);m.rod('gold',[x,3.39,z],[x,3.54,z],.17,14)
 rod('iron',[0,H-.22,0],[0,3.67,0],.023);m.rod('jade',[0,3.58,0],[0,3.78,0],.42,16);m.rod('gold',[0,3.57,0],[0,3.62,0],.26,16)
 # Four-sided perimeter billiard/tea tables. Real wooden rail, inset green felt, dark scenic pocket cups.
 def table(x,z,a):
  t=np.array([math.cos(a),0,-math.sin(a)]);v=np.array([math.sin(a),0,math.cos(a)]);cen=np.array([x,0,z])
  def S(ma,x0,x1,y0,y1,z0,z1):
   pts=np.array([cen+t*u+v*w+[0,y,0]for u in [x0,x1]for y in [y0,y1]for w in [z0,z1]]);m.box(ma,pts.min(0),pts.max(0))
  def R(ma,a,b,r=.035,n=8):
   p=lambda q:cen+t*q[0]+v*q[2]+[0,q[1],0];m.rod(ma,p(a),p(b),r,n)
  L=1.72;Q=.88
  for u in [-1.39,1.39]:
   for w in [-.62,.62]:
    R('darkwood',[u,.065,w],[u,.75,w],.13,12)
    S('oak',u-.19,u+.19,.065,.19,w-.18,w+.18);R('bronze',[u,.55,w],[u,.60,w],.155,12)
  S('oak',-L,L,.67,.85,-Q,Q)
  S('darkwood',-L-.04,L+.04,.84,.96,-Q-.04,Q+.04)
  S('felt',-L+.13,L-.13,.96,1.005,-Q+.13,Q-.13)
  for w in [-Q,Q]:
   for u0,u1 in [(-L+.16,-.12),(.12,L-.16)]:S('redlacquer',u0,u1,1.005,1.12,w-.09,w+.09)
   for u in [-L+.14,0,L-.14]:R('black',[u,1.005,w*.89],[u,1.025,w*.89],.10,12)
  for u in [-L,L]:S('redlacquer',u-.09,u+.09,1.005,1.12,-Q+.16,Q-.16)
  for w in [-Q,Q]:S('bronze',-L+.16,L-.16,.95,.988,w-.06,w+.06)
  # small inset inert ball shapes, made from actual short convex rods.
  for i,(u,w) in enumerate([(-.35,-.21),(.24,.31),(.38,-.18)]):R(['white','gold','red'][i],[u,1.018,w],[u,1.063,w],.035,10)
 for x in [-7.65,7.65]:
  for z in [-3.65,0,3.65]:table(x,z,math.pi/2)
 for x in [-4.2,4.2]:
  table(x,-6.12,0);table(x,6.12,0)
 # Two independent square scenic game tables flanking the clear central strip, outside +/-3.35 core.
 for x in [-4.9,4.9]:
  bl('redlacquer',x,0,1.72,1.72,.72,.88);bl('felt',x,0,1.53,1.53,.88,.93)
  for a in [-.66,.66]:
   for b in [-.66,.66]:rod('oak',[x+a,.065,b],[x+a,.74,b],.095,12);rod('bronze',[x+a,.27,b],[x+a,.34,b],.115,12)
  bl('oak',x,0,1.76,1.76,.93,.955)
  bl('felt',x,0,1.50,1.50,.955,.98)

 # rear hostess counter, wall panel (nonreflective scenic) and adjacent seating. Clear central floor stays open.
 bl('darkwood',0,-5.85,3.5,.75,.065,.86);bl('oak',0,-5.85,3.78,.95,.86,.98)
 for x in [-1.2,0,1.2]:bl('redlacquer',x,-5.42,1.05,.11,.17,.70)
 B('darkwood',-1.45,1.45,1.42,2.95,-far+.10,-far+.21);B('bronze',-1.31,1.31,1.55,2.82,-far+.21,-far+.24);B('lead',-1.26,1.26,1.60,2.77,-far+.24,-far+.26)
 for x in [-3,3]:
  B('oak',x-.74,x+.74,1.8,3.03,-far+.11,-far+.23);B('cream',x-.64,x+.64,1.90,2.92,-far+.23,-far+.26)
  # simple geometric wall panel relief, not reproduction of any source artwork
  for j in range(4):
   B('darkwood',x-.52+j*.26,x-.30+j*.26,2.04+j*.15,2.13+j*.15,-far+.26,-far+.29)
 for x in [-9.28,9.28]:
  for z in [-5.65,5.65]:
   bl('darkwood',x,z,.64,.64,.065,.65);bl('cushion',x,z,.74,.70,.65,.78)
 return m
rows=[salon().export('complete-windowless-red-timber-recreation-salon-with-clear-center-and-perimeter-pool-tables')];M={'scope':'Independent local static scenic recreational hall, decorative billiard tables, clear central strip, permanently closed scenic entrance, fixed tables with no gameplay/operating objects or source fit.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
