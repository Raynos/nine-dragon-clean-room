"""Independently designed large stationary pictorial sign; no copied source artwork, code, placement or electrical simulation."""
from pathlib import Path
import json,math,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent;Mesh=g.Mesh
for q in [
('sign_blackened_steel',[.17,.235,.22],'iron',.89,.24),('sign_weathered_patina',[.30,.42,.36],'iron',.87,.22),('sign_bronze_socket',[.60,.37,.12],'iron',.76,.30),('sign_dark_amber',[.72,.35,.07],'iron',.68,.22),('golden_sign_glow',[1.,.80,.35],'iron',.35,.03),('sign_min_sandstone',[.55,.47,.33],'limestone',.92,0)]:g.material(*q)
def box(m,ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
def rod(m,ma,a,b,r=.045,n=8):m.rod(ma,a,b,r,n)
def cat(P,closed=False,step=7):
 p=np.array(P,float)
 if closed:
  if np.linalg.norm(p[0]-p[-1])<1e-9:p=p[:-1]
  pp=np.vstack([p[-1],p,p[0],p[1]])
 else:pp=np.vstack([p[0],p,p[-1]])
 o=[]
 for j in range(1,len(pp)-2):
  a,b,c,d=pp[j-1:j+3];t=np.linspace(0,1,step,endpoint=False)
  for x in t:o.append(.5*((2*b)+(-a+c)*x+(2*a-5*b+4*c-d)*x*x+(-a+3*b-3*c+d)*x*x*x))
 if not closed:o.append(p[-1])
 return np.array(o)
def sweep(m,ma,P,r,z,closed=False,N=10):
 # continuous sewn closed circular sweep: no inter-segment cap gaps, exact rings shared.
 p=cat(P,closed);n=len(p);rings=[]
 for i,v in enumerate(p):
  d=p[(i+1)%n]-p[(i-1)%n] if closed else p[min(i+1,n-1)]-p[max(0,i-1)]
  d=d/max(np.linalg.norm(d),1e-9);w=np.array([-d[1],d[0],0]);e=np.array([0,0,1.]);center=np.array([v[0],v[1],z])
  rings.append(np.array([center+r*(w*math.cos(q)+e*math.sin(q))for q in np.linspace(0,2*math.pi,N,endpoint=False)]))
 for i in range(n if closed else n-1):
  j=(i+1)%n;A=rings[i];B=rings[j];c=np.array([(p[i,0]+p[j,0])*.5,(p[i,1]+p[j,1])*.5,z])
  for k in range(N):
   l=(k+1)%N;a,b,d,e=A[k],A[l],B[l],B[k];normal=(a+b+d+e)*.25-c
   m.quad(ma,a,b,d,e,normal)
 if not closed:
  for i,o in [(0,-1),(n-1,1)]:
   c=np.array([p[i,0],p[i,1],z]);d=p[min(i+1,n-1)]-p[max(0,i-1)];normal=np.array([d[0],d[1],0])*o
   for k in range(N):m.tri(ma,c,rings[i][k],rings[i][(k+1)%N],normal)
def sign():
 m=Mesh();Z=.34;h=3.81
 # Twin fixed broad steel mount chassis, permanent red-bronze mounting plates, actual rear buttress feet.
 for x in [-5.45,5.45]:
  box(m,'sign_min_sandstone',x-.70,x+.70,-.04,.22,-1.32,.56)
  box(m,'sign_blackened_steel',x-.35,x+.35,.15,.36,-.46,.43)
  box(m,'sign_weathered_patina',x-.155,x+.155,.23,5.80,-.17,.17)
  box(m,'sign_bronze_socket',x-.21,x+.21,5.45,5.80,-.21,.21)
  for dx in [-.26,.26]:
   for z in [-.30,.29]:rod(m,'sign_bronze_socket',[x+dx,.27,z],[x+dx,.42,z],.068,12)
  g.beam(m,'sign_blackened_steel',[x,.24,-1.08],[x,2.93,-.10],.19,.21)
  box(m,'sign_blackened_steel',x-.29,x+.29,.13,.32,-1.29,-.84)
  for y in [.96,2.08,3.2,4.3]:
   box(m,'sign_blackened_steel',x-.185,x+.185,y-.045,y+.045,-.20,.20)
 # Cross rails behind artwork at two heights, thinner center frame, diagonal end struts.
 for y in [2.25,5.56]:
  box(m,'sign_blackened_steel',-5.62,5.62,y-.105,y+.105,-.15,.15)
  box(m,'sign_weathered_patina',-5.62,5.62,y+.09,y+.125,-.19,.19)
 for x in [-3.72,-1.88,0,1.88,3.72]:
  box(m,'sign_blackened_steel',x-.043,x+.043,2.18,5.63,-.075,.075)
 for x in [-5.45,5.45]:
  g.beam(m,'sign_weathered_patina',[x,4.97,0],[math.copysign(4.75,x),5.56,0],.11,.12)
 # Original independently designed flowing carp-like fish outline; soft curved silhouette with dynamic high tail.
 trans=lambda q:[(x,y+h)for x,y in q]
 outer=[(-4.58,-.13),(-4.34,.42),(-3.55,1.02),(-2.45,1.40),(-1.24,1.40),(-.03,1.15),(1.20,.70),(2.45,.17),(3.44,.83),(4.62,1.40),(4.20,.48),(4.0,.03),(4.24,-.46),(4.62,-1.34),(3.45,-.86),(2.43,-.18),(1.24,-.74),(-.10,-1.10),(-1.37,-1.23),(-2.48,-1.16),(-3.48,-.84),(-4.25,-.47)]
 def imagepath(points,r=.049,closed=False):
  # Two physical layers: darker enamel sleeve and colored continuous tube.
  sweep(m,'sign_dark_amber',trans(points),r*1.44,Z-.041,closed)
  sweep(m,'golden_sign_glow',trans(points),r,Z+.019,closed)
 imagepath(outer,.095,True)
 # gill arc, eye, waterline mouth and two long golden barbels.
 imagepath([(-2.87,1.16),(-2.58,.70),(-2.47,.07),(-2.65,-.54),(-2.94,-.92)],.064)
 imagepath([(-3.69+.19*math.cos(t),.43+.19*math.sin(t))for t in np.linspace(0,2*math.pi,12,endpoint=False)],.053,True)
 rod(m,'golden_sign_glow',[-3.69,h+.43,Z-.018],[-3.69,h+.43,Z+.07],.060,12)
 imagepath([(-4.58,-.13),(-4.16,-.15),(-3.83,-.25)],.048)
 imagepath([(-4.32,-.37),(-4.69,-.60),(-4.85,-.92),(-5.04,-.95)],.039)
 imagepath([(-4.46,.10),(-4.79,.13),(-4.98,.31),(-5.08,.55)],.036)
 # Three staggered curved scale rows make body depth legible without filling the silhouette.
 detailMounts=[]
 for j,y in enumerate([-.62,0,.61]):
  for i in range(5 if j==1 else 4):
   x=-1.97+i*.69+(j%2)*.28
   if x>1.05 and j!=1:continue
   imagepath([(x-.15,y+.22),(x+.05,y+.14),(x+.13,y),(x+.05,y-.15),(x-.15,y-.22)],.034)
   detailMounts.append((x+.13,y))
 # Broad fins with sweeping interior ribs; dorsal and paired lower fins traced separately.
 imagepath([(-2.10,1.42),(-1.71,1.71),(-.83,1.86),(-.01,1.66),(.72,1.03)],.061)
 for x in [-1.46,-.84,-.19]:
  imagepath([(x-.12,1.42),(x,1.59),(x+.22,1.29)],.034);detailMounts.append((x,1.59))
 imagepath([(-1.78,-.95),(-1.28,-1.58),(-.62,-1.68),(-.46,-1.12)],.055)
 imagepath([(-1.36,-1.19),(-1.04,-1.42),(-.69,-1.53)],.032)
 imagepath([( .58,-.89),(1.14,-1.35),(1.73,-1.27),(1.92,-.51)],.052)
 imagepath([(2.56,.1),(3.17,.28),(3.66,.79),(4.38,1.18)],.035)
 imagepath([(2.55,-.06),(3.15,-.32),(3.70,-.77),(4.40,-1.12)],.035)
 # The independent details are each physically mounted; tiny rear stays instead of floating neon scale strokes.
 detailMounts.extend([(-3.69,.62),(-2.47,.07),(-4.16,-.15),(-4.69,-.60),(-4.79,.13),(-.83,1.86),(-1.28,-1.58),(-1.04,-1.42),(1.14,-1.35),(3.17,.28),(3.15,-.32)])
 for j,(x,y) in enumerate(detailMounts):
  y+=h;src=5.56 if y>3.92 else 2.25
  if abs(src-y)>.013:g.beam(m,'sign_blackened_steel',[x,src,0],[x,y,0],.025,.028)
  rod(m,'sign_blackened_steel',[x,y,0],[x,y,Z+.013],.027,8)
  rod(m,'sign_bronze_socket',[x,y,Z-.085],[x,y,Z+.003],.034,10)
  rod(m,'golden_sign_glow',[x,y,Z-.049],[x,y,Z+.055],.038,10)
 # Nine physical product-independent mounting brackets, each attached to the horizontal chassis by real guide rods, then to continuous tube via a visible collar.
 supports=[(-4.34,.42),(-3.55,1.02),(-2.45,1.40),(-1.37,-1.23),(-.03,1.15),(1.24,-.74),(2.43,-.18),(3.44,.83),(4.62,-1.34)]
 for j,(x,y) in enumerate(supports):
  y+=h;src=5.56 if j%3==0 else 2.25
  g.beam(m,'sign_blackened_steel',[x,src,0],[x,y,0],.066,.066)
  rod(m,'sign_blackened_steel',[x,y,0],[x,y,Z+.015],.061,10)
  rod(m,'golden_sign_glow',[x,y,Z-.065],[x,y,Z+.097],.068,12)
  ## back sleeve visually separate and mechanically embedded in brace, no electrical claims.
  rod(m,'sign_bronze_socket',[x,y,Z-.098],[x,y,Z+.003],.078,12)
 return m
row=sign().export('monumental-curved-golden-river-fish-light-art-on-twin-mounted-steel-chassis');out={'scope':'One independent large fixed sculptural sign assembly; no source placement or electrical simulation.','distinctDesignFamilies':1,'triangles':row['triangles'],'bytes':row['bytes'],'models':[row]};(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print(row)
