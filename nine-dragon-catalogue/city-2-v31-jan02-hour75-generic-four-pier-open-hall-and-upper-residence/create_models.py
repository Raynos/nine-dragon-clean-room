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
# Independently authored open-four-pier public court with closed scenic residential volume above.
def hall():
 m=Mesh();ward=12.8;deep=11.7;F=5.7;P=[(-4.75,-4.2),(-4.75,4.2),(4.75,-4.2),(4.75,4.2)]
 def B(ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
 def bl(ma,x,z,w,d,y0,y1):B(ma,x-w/2,x+w/2,y0,y1,z-d/2,z+d/2)
 for x,z in P:
  for w,y0,y1,ma in [(1.65,-.1,.22,'basalt'),(1.48,.22,.6,'stone'),(1.24,.60,.85,'brick'),(1.08,.85,4.84,'red'),(1.24,4.84,5.12,'darkwood'),(1.46,5.12,5.35,'jade'),(1.63,5.35,5.68,'stone')]:bl(ma,x,z,w,w,y0,y1)
  for y in [1.,3.87,4.66]:bl('bronze',x,z,1.16,1.16,y,y+.07)
  if x>0:
   o=-1 if z<0 else 1;m.rod('rust',[x+.42,4.9,z+o*.57],[x+.42,.45,z+o*.57],.05,8)
   for y in [1.06,3.48,4.65]:m.rod('iron',[x+.42,y,z+o*.42],[x+.42,y,z+o*.67],.03,8)
 # Real structural underside, continuous roof slab and shallow patterned coffered ceiling.
 bl('basalt',0,0,13.75,12.65,5.53,F+.07)
 for z in [-4.2,4.2]:
  B('darkwood',-6.78,6.78,5.12,5.57,z-.39,z+.39);B('red',-6.85,6.85,5.35,5.53,z-.50,z+.50)
 for x in [-4.75,4.75]:
  B('darkwood',x-.39,x+.39,5.12,5.57,-6.15,6.15);B('red',x-.49,x+.49,5.35,5.53,-6.23,6.23)
 for x in [-2.4,0,2.4]:B('oak',x-.12,x+.12,5.31,5.59,-4.05,4.05)
 for z in [-2.1,0,2.1]:B('oak',-4.60,4.60,5.31,5.59,z-.12,z+.12)
 for x in [-3.55,-1.2,1.2,3.55]:
  for z in [-3.08,-1.05,1.05,3.08]:
   bl('plaster',x,z,2.12,1.77,5.47,5.54);bl('darkwood',x,z,1.38,.96,5.40,5.47);bl('jade',x,z,1.08,.72,5.36,5.41)
 for x,z in [(-3.1,-4.2),(0,-4.2),(3.1,-4.2),(-3.1,4.2),(0,4.2),(3.1,4.2),(-4.75,0),(4.75,0)]:
  m.rod('iron',[x,5.27,z],[x,4.73,z],.024,6);bl('gold',x,z,.29,.29,4.47,4.75);bl('darkwood',x,z,.38,.38,4.40,4.47);bl('darkwood',x,z,.38,.38,4.75,4.82)
  for xx in [-.13,.13]:
   for zz in [-.13,.13]:bl('bronze',x+xx,z+zz,.045,.045,4.46,4.76)
 for y0,y1,w,d,ma in [(F+.07,F+.25,14.,12.9,'stone'),(F+.25,F+.56,13.65,12.65,'red'),(F+.56,F+.71,13.30,12.23,'jade')]:bl(ma,0,0,w,d,y0,y1)
 floor=[F+.71,9.12,11.78,14.45]
 # Complete four-side volume: lower occupied floor broad weathered mineral walls, smaller upper casement fields.
 for side in range(4):
  a=side*math.pi/2;t=np.array([math.cos(a),0,-math.sin(a)]);n=np.array([math.sin(a),0,math.cos(a)]);wid=ward if side%2==0 else deep;dep=deep/2 if side%2==0 else ward/2
  def S(ma,x0,x1,y0,y1,z0,z1):
   pts=np.array([t*x+n*(dep+z)+[0,y,0]for x in [x0,x1]for y in [y0,y1]for z in [z0,z1]]);m.box(ma,pts.min(0),pts.max(0))
  def R(ma,a,b,r=.035):
   f=lambda p:t*p[0]+n*(dep+p[2])+[0,p[1],0];m.rod(ma,f(a),f(b),r,7)
  count=4 if side%2==0 else 3;pitch=wid/count
  for i in range(3):
   y=floor[i];top=floor[i+1]
   for k in range(count):
    x=-wid*.5+k*pitch;end=x+pitch;lo=y+.64;hi=top-.42;w0=x+.53+.06*(k%2);w1=end-.50-.10*(i%2)
    ma=[['plaster','teal','cream','rose'],['blue','ivory','plaster'],['teal','stone','rose','cream'],['ivory','blue','plaster']][side][k]
    S(ma,x+.016,w0,y+.11,top-.20,-.46,.025);S(ma,w1,end-.016,y+.11,top-.20,-.46,.025);S(ma,w0,w1,y+.11,lo,-.46,.025);S(ma,w0,w1,hi,top-.20,-.46,.025);S('black',w0,w1,lo,hi,-.45,-.37)
    trim=['jade','darkwood','oak','red'][(k+i+side)%4]
    for xx in [w0,w1]:S('oak',xx-.08,xx+.08,lo-.02,hi+.06,-.09,.12)
    S('stone',w0-.14,w1+.14,lo-.12,lo,-.04,.32);S('darkwood',w0-.10,w1+.10,hi-.03,hi+.12,-.04,.18)
    span=w1-w0
    for j in range(2):
     left=w0+.12+j*(span-.24)/2;right=w0+.12+(j+1)*(span-.24)/2
     S('bronze' if (k*7+j+i*2+side)%11==0 else 'dark',left+.03,right-.025,lo+.15,hi-.13,-.37,-.28);S(trim,left-.045,left+.045,lo+.12,hi-.10,-.29,.019)
    S(trim,(w0+w1)/2-.04,(w0+w1)/2+.04,lo+.12,hi-.10,-.29,.025);yy=lo+.45*(hi-lo);S(trim,w0+.08,w1-.08,yy-.035,yy+.035,-.28,.025)
    if (k+i+side)%4==0:
     S('stone',w0-.20,w1+.20,lo-.19,lo-.065,-.02,.70);S('jade',w0-.20,w1+.20,lo-.065,lo+.015,.60,.77)
     for xx in np.linspace(w0-.12,w1+.12,7):R('iron',[float(xx),lo,.72],[float(xx),lo+.80,.72],.028)
     R('jade',[w0-.20,lo+.80,.73],[w1+.20,lo+.80,.73],.052)
     for xx in [w0-.20,w1+.20]:R('iron',[xx,lo+.80,.02],[xx,lo+.80,.73])
    elif(k+2*i+side)%5==0:
     S('darkwood',w0,w0+.40,lo+.05,hi-.035,.02,.10)
     for yy in np.arange(lo+.10,hi-.08,.16):S('iron',w0+.035,w0+.355,float(yy),float(yy+.035),.10,.135)
   for y0,y1,ma,z1 in [(top-.22,top-.07,'darkwood',.21),(top-.07,top+.09,'red' if i==0 else 'jade',.30),(top+.09,top+.17,'stone',.24)]:S(ma,-wid/2-.07,wid/2+.07,y0,y1,-.47,z1)
  for xx in [-wid/2+.05,wid/2-.05]:
   S('brick',xx-.15,xx+.15,F+.73,14.5,-.25,.18)
   for yy in [F+.78,9.14,11.82,14.29]:S('stone',xx-.24,xx+.24,yy-.08,yy+.14,-.17,.30)
 # roof crown, lower utility hut, tank, true solid rooftop platform.
 for y0,y1,w,d,ma in [(14.45,14.63,13.4,12.3,'stone'),(14.63,14.88,13.8,12.8,'darkwood'),(14.88,15.09,13.46,12.48,'jade')]:bl(ma,0,0,w,d,y0,y1)
 for x in [-6.48,6.48]:bl('brick',x,0,.27,12.10,15.09,15.62);bl('stone',x,0,.39,12.22,15.62,15.78)
 for z in [-5.96,5.96]:bl('brick',0,z,12.98,.27,15.09,15.62);bl('stone',0,z,13.08,.39,15.62,15.78)
 bl('plaster',-2.4,-1.5,3.45,3.75,15.09,17.01);bl('roof',-2.4,-1.5,3.99,4.30,17.01,17.21)
 for x in [-3.55,-1.25]:
  bl('darkwood',x,.405,.52,.10,15.60,16.65)
  for y in np.arange(15.72,16.58,.15):bl('jade',x,.47,.47,.05,float(y),float(y+.055))
 bl('bronze',2.65,-2.60,1.6,1.4,15.09,15.31);m.rod('iron',[2.65,15.31,-2.60],[2.65,16.85,-2.60],.69,20);m.rod('jade',[2.65,16.85,-2.60],[2.65,17.01,-2.60],.77,20)
 for y in [15.49,16.65]:m.rod('darkwood',[2.65,y,-2.60],[2.65,y+.09,-2.60],.74,20)
 return m
rows=[hall().export('four-bearing-pier-open-pedestrian-hall-and-four-sided-occupied-upper-residence')];M={'scope':'One independently authored complete static scenic open four-bearing-pier hall with closed occupied upper residence; source-neutral dimensions, no source placement or gameplay.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
