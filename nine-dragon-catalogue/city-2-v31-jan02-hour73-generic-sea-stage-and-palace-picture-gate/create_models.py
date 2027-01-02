"""Two complete static theatrical environment structures from freely authored local scenic geometry."""
from pathlib import Path
import json,math,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent;Mesh=g.Mesh;beam=g.beam
for q in [
 ('scenic_timber',[.48,.30,.16],'wood',.92,0),('scenic_deepwood',[.33,.23,.16],'wood',.95,0),('scenic_pale_wood',[.66,.48,.28],'wood',.93,0),('scenic_red_wood',[.59,.19,.12],'wood',.91,0),('scenic_gold',[.75,.53,.22],'iron',.81,.16),('scenic_iron',[.22,.27,.22],'iron',.87,.21),('scenic_back',[.49,.38,.25],'cloth',.94,0),('scenic_cream',[.92,.81,.57],'cloth',.93,0),('scenic_slate',[.15,.23,.39],'cloth',.94,0),('scenic_sky_indigo',[.21,.18,.35],'cloth',.94,0),('scenic_mulberry',[.43,.21,.34],'cloth',.94,0),('scenic_rose',[.69,.31,.29],'cloth',.94,0),('scenic_coral',[.86,.47,.27],'cloth',.94,0),('scenic_peach',[.96,.69,.37],'cloth',.94,0),('scenic_sun',[.88,.22,.10],'cloth',.94,0),('scenic_hill_rose',[.46,.24,.30],'cloth',.94,0),('scenic_hill_indigo',[.23,.26,.38],'cloth',.94,0),('scenic_ocean_light',[.17,.53,.52],'cloth',.94,0),('scenic_ocean_mid',[.10,.35,.43],'cloth',.94,0),('scenic_ocean_dark',[.075,.23,.35],'cloth',.94,0),('scenic_foam',[.87,.90,.70],'cloth',.94,0),('scenic_palace_green',[.19,.43,.33],'cloth',.94,0),('scenic_palace_jade',[.37,.64,.47],'cloth',.94,0),('scenic_palace_darkgreen',[.12,.29,.28],'cloth',.94,0),('scenic_palace_red',[.64,.16,.10],'cloth',.94,0),('scenic_palace_pale',[.89,.65,.26],'cloth',.94,0),('scenic_palace_wall',[.62,.37,.20],'cloth',.94,0),('scenic_palace_window',[.18,.22,.26],'cloth',.94,0),('scenic_blue_light',[.29,.47,.60],'cloth',.94,0),('scenic_blue_mid',[.18,.33,.51],'cloth',.94,0),('scenic_cloudshadow',[.59,.72,.66],'cloth',.94,0)]:g.material(*q)
def box(m,ma,a,b,c,d,e,f):
 if b>a and d>c and f>e:m.box(ma,[a,c,e],[b,d,f])
def rod(m,ma,a,b,r=.04,n=8):m.rod(ma,a,b,r,n)
def fold(x):return .035*math.sin(x*3.1)+.018*math.sin(x*6.9+.6)
def band(m,ma,a,b,lo,hi,z,step=.16,depth=.015,curve=fold):
 n=max(1,math.ceil((b-a)/step))
 for i in range(n):
  x=a+(b-a)*i/n;y=a+(b-a)*(i+1)/n;l0=lo(x);l1=lo(y);h0=max(l0+.004,hi(x));h1=max(l1+.004,hi(y))
  p=np.array([[x,l0,z+curve(x)],[y,l1,z+curve(y)],[y,h1,z+curve(y)],[x,h0,z+curve(x)]])
  g.band_poly(m,ma,p,[0,0,depth])
def flat(v):return lambda _:v
def oval(m,ma,cx,cy,rx,ry,z,N=48):
 # Convex scenic paper applique, with visible physical thickness.
 p=np.array([[cx+rx*math.cos(a),cy+ry*math.sin(a),z] for a in np.linspace(0,2*math.pi,N,endpoint=False)])
 g.band_poly(m,ma,p,[0,0,.016])
def art_rod(m,ma,points,r=.015):
 for a,b in zip(points[:-1],points[1:]):rod(m,ma,a,b,r,6)
def wave(x,k,base):
 # Smooth coastal scenic silhouettes, intentionally painted rather than realistic water.
 return base+.18*math.sin(2.1*x+k)+.10*math.sin(3.7*x+1.3*k)+.07*math.sin(5.4*x+k)
def stage():
 m=Mesh();A=3.9;Z=3.6;H=6.7;W=3.75
 # Complete physical raised timber stage, joists, fairing and centred access step.
 box(m,'scenic_deepwood',-A,A,0,.23,0,Z)
 for j,x in enumerate(np.arange(-A,A,.286)):
  x=float(x);box(m,'scenic_pale_wood' if j%4 else 'scenic_timber',x+.009,min(x+.276,A)-.002,.23,.36,.025,Z-.02)
 for x in np.linspace(-3.65,3.65,11):box(m,'scenic_red_wood',float(x)-.06,float(x)+.06,.025,.27,Z-.05,Z+.025)
 box(m,'scenic_timber',-.76,.76,0,.18,Z,Z+.34)
 box(m,'scenic_pale_wood',-.82,.82,.16,.195,Z-.015,Z+.38)
 # Backboard is actual curved depth, frame and ties, dark rear.
 band(m,'scenic_back',-W,W,flat(.39),flat(H+.38),.06,step=.21,depth=.035)
 for x in [-W-.10,W+.10]:
  box(m,'scenic_deepwood',x-.10,x+.10,.25,H+.53,-.16,.14)
  beam(m,'scenic_timber',[x,.10,-1.0],[x,4.48,-.09],.12,.12)
  box(m,'scenic_iron',x-.19,x+.19,.0,.16,-1.13,-.89)
  box(m,'scenic_deepwood',x-.155,x+.155,0,.29,-.195,.18)
 for y in [.39,H+.40]:rod(m,'scenic_timber',[-W-.23,y,.09],[W+.23,y,.09],.075,10)
 for x in np.linspace(-3.48,3.48,13):rod(m,'scenic_gold',[float(x),H+.4,.12],[float(x),H+.2,.14],.025,7)
 # Six sunset bands, fully opaque paper geometry with visible folded silhouette.
 for i,ma in enumerate(['scenic_peach','scenic_coral','scenic_rose','scenic_mulberry','scenic_sky_indigo']):
  y0=.4+H*i/5;y1=.4+H*(i+1)/5;band(m,ma,-W,W,flat(y0),flat(y1),.102,step=.18,depth=.018)
 oval(m,'scenic_sun',.98,3.82,1.14,1.14,.191)
 for cx,cy,rx,ry in [(-2.52,5.43,.67,.12),(-1.36,5.78,.90,.13),(2.62,5.17,.77,.14),(-.36,4.73,.69,.12)]:
  oval(m,'scenic_cream',cx,cy,rx,ry,.189,36)
 # Distant hills and three near waves create a layered painterly set with true overlapping surfaces.
 hill1=lambda x:2.72+.58*math.cos(.89*x+1.2)**2+.13*math.sin(2.4*x)
 hill2=lambda x:2.38+.55*math.sin(1.22*x-.3)**2+.12*math.sin(2.8*x+.4)
 band(m,'scenic_hill_rose',-W,W,flat(.40),hill1,.235,step=.14)
 band(m,'scenic_hill_indigo',-W,W,flat(.40),hill2,.265,step=.14)
 for i,(base,ma) in enumerate([(2.17,'scenic_ocean_light'),(1.48,'scenic_ocean_mid'),(.94,'scenic_ocean_dark')]):
  top=lambda x,i=i,base=base:wave(x,i*1.5,base)
  band(m,ma,-W,W,flat(.40),top,.31+i*.085,step=.11)
  band(m,'scenic_foam',-W,W,lambda x:top(x)-.075,top,.342+i*.085,step=.11)
  for j,x in enumerate(np.linspace(-3.15,3.15,9)):
   if (j+i)%2==0:
    points=[[float(x)+.15*math.sin(t),top(float(x))+.06+.16*math.sin(t),.365+i*.085]for t in np.linspace(-.9,1.3,8)]
    art_rod(m,'scenic_foam',points,.018)
 # Raised separate sawn-wave scenery in two groups, with real rear braces and stage opening between.
 for a,b in [(-3.7,-.95),(.95,3.7)]:
  top=lambda x:.36+.47+.24*abs(math.sin(x*2.5))**1.2
  band(m,'scenic_ocean_mid',a,b,flat(.36),top,2.79,step=.11,depth=.055,curve=lambda _:0)
  band(m,'scenic_foam',a,b,lambda x:top(x)-.085,top,2.851,step=.11,depth=.020,curve=lambda _:0)
  for x in np.linspace(a+.22,b-.22,4):
   beam(m,'scenic_timber',[float(x),.38,2.29],[float(x),top(float(x))-.07,2.795],.05,.065)
 # Three backing shadow supports; stage floor remains clear between backdrop and front scenery.
 for x in [-2.4,0,2.4]:
  box(m,'scenic_iron',x-.12,x+.12,-.01,.12,-.43,-.17)
  beam(m,'scenic_deepwood',[x,.065,-.3],[x,2.7,.04],.07,.08)
 return m
def palace():
 m=Mesh();W=3.6;low=3.3;H=4.9;Z=0
 # Tall suspended paper gateway. The original role is a hanging picture, not an actual palace or roof.
 for x in [-W-.36,W+.36]:
  box(m,'scenic_deepwood',x-.15,x+.15,0,low+H+.44,-.15,.15)
  box(m,'scenic_red_wood',x-.19,x+.19,0,.52,-.19,.19)
  box(m,'scenic_gold',x-.205,x+.205,.46,.57,-.205,.205)
  beam(m,'scenic_timber',[x,low+H-.55,-.02],[math.copysign(W-.6,x),low+H+.27,.04],.12,.12)
  box(m,'scenic_iron',x-.24,x+.24,-.04,.04,-.25,.25)
 box(m,'scenic_timber',-W-.55,W+.55,low+H+.22,low+H+.45,-.12,.12)
 for x in np.linspace(-W+.16,W-.16,12):
  x=float(x);rod(m,'scenic_gold',[x,low+H+.25,0],[x,low+H-.04,.11],.024,7)
 band(m,'scenic_back',-W,W,flat(low),flat(low+H),.06,step=.16,depth=.038)
 for i,ma in enumerate(['scenic_blue_light','scenic_blue_mid','scenic_slate','scenic_sky_indigo']):
  band(m,ma,-W,W,flat(low+i*H/4),flat(low+(i+1)*H/4),.108,step=.14)
 for y in [low+.02,low+H]:rod(m,'scenic_pale_wood',[-W-.20,y,.108],[W+.20,y,.108],.05,9)
 # Palace consists of a vivid relief picture: crimson columns, golden windows and two green curved eaves.
 def strip(ma,a,b,lo,hi,z=.20):band(m,ma,a,b,flat(lo+low),flat(hi+low),z,step=.15)
 strip('scenic_palace_wall',-2.71,2.71,.56,1.96,.20)
 for j,x in enumerate(np.linspace(-2.55,2.55,7)):
  x=float(x);strip('scenic_palace_red',x-.095,x+.095,.52,2.03,.257)
  strip('scenic_palace_pale',x-.13,x+.13,.52,.67,.28)
  if j<6:
   cx=x+.425;strip('scenic_palace_window',cx-.27,cx+.27,.84,1.75,.255)
   strip('scenic_palace_pale',cx-.248,cx+.248,.87,1.06,.28)
   for a in [-.21,0,.21]:strip('scenic_palace_red',cx+a-.019,cx+a+.019,.92,1.68,.30)
 def roof(Y,half,h,z):
  # Swept down roof centre and lifted corners, with actual two opaque closed material fields.
  eave=lambda x:low+Y+.35*abs(x/half)**3.5
  ridge=lambda x:low+Y+h*(1-.63*abs(x/half)**1.21)+.10*abs(x/half)**3
  band(m,'scenic_palace_darkgreen',-half,half,eave,ridge,z,step=.10)
  band(m,'scenic_palace_green',-half+.04,half-.04,lambda x:eave(x)+.065,lambda x:ridge(x)-.045,z+.032,step=.10)
  band(m,'scenic_palace_jade',-half,half,lambda x:eave(x)-.015,lambda x:eave(x)+.075,z+.063,step=.10)
  for x in np.linspace(-half+.16,half-.16,29):
   x=float(x);p=[[x,eave(x)+.085,z+.078],[x*.93,ridge(x*.93)-.038,z+.078]];art_rod(m,'scenic_palace_darkgreen',p,.013)
  points=[[float(x),ridge(float(x)),z+.075]for x in np.linspace(-half,half,36)];art_rod(m,'scenic_gold',points,.028)
 roof(1.91,3.12,.82,.31)
 strip('scenic_palace_red',-1.53,1.53,2.64,3.19,.30)
 for x in [-1.13,0,1.13]:strip('scenic_palace_pale',x-.29,x+.29,2.72,3.08,.34)
 roof(3.13,2.15,.72,.37)
 strip('scenic_palace_pale',-.62,.62,3.87,4.01,.44)
 # Gold sun seal and staggered cloud scallop-applique at the hem.
 oval(m,'scenic_palace_pale',-2.73,low+3.92,.44,.44,.22,48)
 for j,x in enumerate([-3.0,-2.22,-1.1,.10,1.25,2.22,3.03]):
  cy=low+.30+.11*math.sin(j*1.5);oval(m,'scenic_cloudshadow',float(x),cy,.59,.24,.46,38);oval(m,'scenic_cream',float(x)-.12,cy+.046,.47,.20,.489,38)
 # Gilded edge bindings and decorative tassels remain above the 3.3m clear underside.
 for x in [-W+.05,W-.05]:rod(m,'scenic_gold',[x,low+.07,.15],[x,low+H-.02,.15],.03,8)
 for x in [-W+.25,W-.25]:
  rod(m,'scenic_red_wood',[x,low+.12,.13],[x,low+.02,.19],.025,7)
 return m
spec=[('raised-timber-sea-theatre-stage-with-large-layered-sunset-scene-and-physical-wave-wings',stage),('suspended-palace-picture-gateway-with-swept-jade-eaves-and-clear-lower-street',palace)]
rows=[fun().export(n)for n,fun in spec];out={'scope':'Two independent static generic theatrical scenic architecture systems; no source or gameplay placement.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
