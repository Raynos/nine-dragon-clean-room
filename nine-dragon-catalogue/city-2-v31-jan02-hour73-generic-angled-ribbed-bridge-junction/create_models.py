"""Independent original generic scenic architecture assembly local sizes and original details."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [('rock',[.36,.35,.29],'basalt',.97,0),('stone',[.58,.53,.4],'limestone',.93,0),('drain',[.42,.41,.36],'wet',.95,0),('brick',[.46,.24,.16],'brick',.93,0),('plaster',[.69,.55,.39],'rainwall',.92,0),('tile',[.24,.43,.36],'glazed_tile',.66,0),('iron',[.25,.28,.25],'iron',.75,.45),('red',[.62,.21,.10],'iron',.69,.4),('bronze',[.67,.45,.19],'iron',.62,.45),('jade',[.23,.43,.35],'iron',.68,.52),('oak',[.44,.30,.18],'wood',.88,0),('roof',[.28,.35,.31],'corrugated',.76,.25),('gold',[.86,.59,.24],'ceramic',.72,0),('dark',[.16,.20,.18],'iron',.80,.35),('cream',[.70,.65,.49],'ceramic',.74,0)]:material(*p)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def cap(m,x,z,y,mat='stone'):box(m,mat,x,z,.81,.81,y,y+.16)
def bridge():
 m=Mesh();centers=np.array([[-23.8,0],[-3.4,0],[10.2,4.85],[20.0,9.6]])
 # For each cross section preserve exact adjoining continuous deck with independent bevel/rib pattern.
 tang=[]
 for i,p in enumerate(centers):
  a=centers[max(0,i-1)];b=centers[min(i+1,len(centers)-1)];t=(b-a)/np.linalg.norm(b-a);tang.append(np.array([-t[1],t[0]]))
 S=[(p-4.10*n,p+4.10*n)for p,n in zip(centers,tang)]
 def vec(p,y):return [float(p[0]),y,float(p[1])]
 for i,((a,b),(c,d)) in enumerate(zip(S,S[1:])):
  A=np.array([vec(a,-.13),vec(c,-.13),vec(d,-.13),vec(b,-.13)])
  m.ring('stone',A,A+[0,-.72,0],A.mean(0),A.mean(0)+[0,-.72,0])
  A=np.array([vec(a,0),vec(c,0),vec(d,0),vec(b,0)])
  m.ring('drain',A,A+[0,-.13,0],A.mean(0),A.mean(0)+[0,-.13,0])
  for e in [0,1]:
   P=S[i][e];Q=S[i+1][e];L=np.linalg.norm(Q-P);dir=(Q-P)/L
   # actual deep side support beam and individual ribbed courses, not just colored flat panels
   beam(m,'rock',vec(P,-2.08),vec(Q,-2.08),.47,2.46)
   for y,mat,w,h in [(-.91,'stone',.68,.22),(-1.32,'brick',.50,.14),(-3.20,'stone',.65,.24),(.07,'stone',.52,.15)]:
    beam(m,mat,vec(P,y),vec(Q,y),w,h)
   for dist in np.linspace(.25,L-.25,max(3,int(L/3.05)+1)):
    p=P+dir*dist;beam(m,'stone',vec(p,-3.28),vec(p,-.48),.38,.47)
    beam(m,'bronze',vec(p,-1.12),vec(p,-.91),.43,.51)
    beam(m,'iron',vec(p,.13),vec(p,1.16),.13,.14);cap(m,float(p[0]),float(p[1]),1.16,'bronze')
   for y,mat in [(.48,'jade'),(1.10,'oak')]:beam(m,mat,vec(P,y),vec(Q,y),.13,.15)
  # deep cross-frames carry actual underside and visible span seams.
  L=np.linalg.norm(centers[i+1]-centers[i]);
  for t in np.linspace(.12,.88,max(3,int(L/3.1))):
   P=a*(1-t)+c*t;Q=b*(1-t)+d*t
   beam(m,'brick',vec(P,-2.90),vec(Q,-2.90),.30,.46)
   beam(m,'stone',vec(P,-.96),vec(Q,-.96),.53,.21)
   beam(m,'iron',vec(P,-2.78),vec(Q,-1.06),.14,.15);beam(m,'iron',vec(P,-1.06),vec(Q,-2.78),.14,.15)
  # side border lanes are raised only a little; open central road retained.
  for e in [-1,1]:
   P=(a+b)/2+(b-a)/2*e*.89;Q=(c+d)/2+(d-c)/2*e*.89;beam(m,'stone',vec(P,.045),vec(Q,.045),.42,.085)
 # monumental visible end bearings, junction turn intermediate supports and deep foundations
 for ii,p in enumerate(centers[[0,2,3]]):
  x,z=p
  for s in [-1,1]:
   zz=z+s*2.4;footing(m,'rock',float(x),float(zz),2.15,2.15,-12.7,-11.5,.82)
   box(m,'brick',float(x),float(zz),1.68,1.68,-11.5,-3.5)
   for y in [-10.1,-7.6,-5.1]:box(m,'stone',float(x),float(zz),1.87,1.87,y,y+.30)
   footing(m,'stone',float(x),float(zz),2.20,2.20,-3.66,-2.75,.82)
  beam(m,'stone',[float(x),-3.42,float(z-3.7)],[float(x),-3.42,float(z+3.7)],1.2,.70)
 return m
spec=[('open-angled-seaview-bridge-junction-ribbed-deep-side-structure',bridge)];rows=[fn().export(name)for name,fn in spec];M={'scope':'One independent original generic static major city architecture in freely chosen local scenic metres; no source geometry, placement, installation, route activation or functional machinery.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
