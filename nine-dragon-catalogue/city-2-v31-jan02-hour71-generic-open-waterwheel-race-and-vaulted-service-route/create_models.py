"""Two independent scenic civil/industrial architectural designs, freely chosen local metres. No engineering or function, no source geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for spec in [('river_stone',[.63,.48,.32],'limestone',.9,0),('river_oxide',[.54,.25,.12],'iron',.78,.35),('river_dark',[.25,.29,.25],'basalt',.96,0),('river_iron',[.30,.34,.32],'iron',.76,.58),('river_jade',[.27,.46,.38],'ceramic',.64,.1),('river_bronze',[.55,.39,.21],'iron',.62,.6),('river_speckled',[.76,.63,.42],'limestone',.9,0),('river_weathered_wood',[.55,.35,.19],'wood',.83,0)]:material(*spec)
def box(m,mat,x,z,w,d,y0,y1):m.box(mat,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def annulus(m,mat,r,ri,y,z0,z1,n=40,x=0):
 def p(a,q,z):return [x+q*math.cos(a),y+q*math.sin(a),z]
 for k in range(n):
  a=math.tau*k/n;b=math.tau*(k+1)/n;M=(a+b)*.5;g=[math.cos(M),math.sin(M),0]
  m.quad(mat,p(a,r,z0),p(b,r,z0),p(b,r,z1),p(a,r,z1),g);m.quad(mat,p(a,ri,z0),p(b,ri,z0),p(b,ri,z1),p(a,ri,z1),[-g[0],-g[1],0]);m.quad(mat,p(a,ri,z0),p(b,ri,z0),p(b,r,z0),p(a,r,z0),[0,0,-1]);m.quad(mat,p(a,ri,z1),p(b,ri,z1),p(b,r,z1),p(a,r,z1),[0,0,1])
def wheel(m,z):
 y=5.45;r=4.30
 for L in [-.76,.76]:
  annulus(m,'river_oxide',r,r-.27,y,z+L-.10,z+L+.10,44)
  annulus(m,'river_bronze',r-.10,r-.19,y,z+L-.13,z+L-.11,44)
  for i in range(8):
   a=math.tau*i/8;v=np.array([math.cos(a),math.sin(a),0]);base=np.array([0,y,z+L]);beam(m,'river_iron',base+v*.43,base+v*(r-.28),.23,.20,guide=(0,0,1));
   for t in [1.3,3.68]:m.rod('river_bronze',base+v*t+[0,0,-.14],base+v*t+[0,0,.14],.064,8)
 for i in range(32):
  a=math.tau*(i+.5)/32;v=np.array([math.cos(a),math.sin(a),0]);base=np.array([0,y,z]);beam(m,'river_iron',base+v*(r-.25)+[0,0,-.64],base+v*(r-.25)+[0,0,.64],.54,.13,guide=v)
 m.rod('river_iron',[0,y,z-1.95],[0,y,z+1.95],.28,24);m.rod('river_oxide',[0,y,z-.95],[0,y,z+.95],.57,24)
 for zz in [-1.82,1.82]:m.rod('river_bronze',[0,y,z+zz-.10],[0,y,z+zz+.10],.49,24)
def waterworks():
 m=Mesh();box(m,'river_dark',0,0,13.20,18,-.62,-.18);box(m,'river_stone',0,0,12.9,17.8,-.18,0)
 # Hollow scenic race bed with high stone side parapets and open service walk on the right.
 for x in [-6.05,6.05]:
  box(m,'river_dark',x,0,1.1,17.6,0,.36);box(m,'river_stone',x,0,.85,17.5,.36,1.35)
  for z in np.arange(-8.05,8.06,1.12):box(m,'river_speckled',x,z,.97,1.04,1.35,1.51)
 box(m,'river_iron',5.08,0,1.18,17.8,1.34,1.52)
 for z in np.linspace(-8.5,8.5,18):box(m,'river_iron',5.08,z,1.19,.05,1.52,1.55)
 for z in np.arange(-8.,8.1,1.6):
  for x in [4.48,5.70]:box(m,'river_bronze',x,z,.08,.08,1.52,2.48)
 for x in [4.48,5.70]:
  for y in [1.98,2.47]:box(m,'river_iron',x,0,.07,17.72,y-.035,y+.035)
 # Four independent stone bearing towers per pair. Wheel hangs on visible axial collar, base and tapered pier continuous.
 for z in [-4.45,4.45]:
  wheel(m,z)
  for dz in [-1.85,1.85]:
   p=z+dz;footing(m,'river_dark',0,p,1.80,1.30,0,.38,.87);box(m,'river_stone',0,p,1.37,.94,.38,4.83)
   for y in [1.2,2.45,3.7]:box(m,'river_speckled',0,p,1.49,1.03,y,y+.17)
   box(m,'river_dark',0,p,1.65,1.02,4.83,5.12);box(m,'river_oxide',0,p,.82,.83,5.12,5.48)
  for x in [-4.92,4.92]:
   box(m,'river_oxide',x,z,.38,.35,0,1.25)
 # Physical side access deck underside struts and small lamps not emissive.
 for z in [-7.8,-5.0,-2.3,2.3,5.0,7.8]:beam(m,'river_iron',[5.55,.18,z],[4.53,1.40,z],.14,.15,guide=(0,0,1))
 for z in [-8.4,-3.15,3.15,8.4]:
  box(m,'river_oxide',5.82,z,.16,.16,1.51,3.0);box(m,'river_bronze',5.82,z,.35,.35,2.92,3.08)
 return m

def arched_shell():
 m=Mesh();L=13.8;box(m,'river_dark',0,0,11.2,L,-.54,-.14);box(m,'river_stone',0,0,11.0,L,-.14,0)
 # Real open central dry water-race channel and two independently raised clear walk lanes.
 for x in [-3.88,3.88]:
  box(m,'river_dark',x,0,2.42,L,0,.38);box(m,'river_speckled',x,0,2.30,L,.38,.55)
  for z in np.arange(-6.40,6.5,.82):box(m,'river_stone',x,z,2.28,.035,.55,.56)
  for z in [-5.6,-2.8,0,2.8,5.6]:
   p=x+math.copysign(1.0,x);box(m,'river_bronze',p,z,.08,.08,.56,1.47)
 for x in [-4.88,4.88]:
  box(m,'river_stone',x,0,1.26,L,0,3.28);box(m,'river_dark',x,0,1.38,L,0,.48)
  for j,y in enumerate([.67,1.49,2.30]):
   for z in np.arange(-6.4+(j%2)*.51,6.5,1.02):box(m,'river_speckled',x,z,1.30,.94,y,y+.08)
 # Continuous semicircular vaulted shell. Inner radius 4.25, thickness .50. Closed curved shell, actual 4 rib bands.
 def wedge(mat,z0,z1,ri,ro,a,b):
  def p(q,r,z):return [r*math.cos(q),3.22+r*math.sin(q),z]
  M=(a+b)*.5;g=[math.cos(M),math.sin(M),0]
  m.quad(mat,p(a,ro,z0),p(b,ro,z0),p(b,ro,z1),p(a,ro,z1),g);m.quad(mat,p(a,ri,z0),p(b,ri,z0),p(b,ri,z1),p(a,ri,z1),[-g[0],-g[1],0]);m.quad(mat,p(a,ri,z0),p(b,ri,z0),p(b,ro,z0),p(a,ro,z0),[0,0,-1]);m.quad(mat,p(a,ri,z1),p(b,ri,z1),p(b,ro,z1),p(a,ro,z1),[0,0,1]);
  m.quad(mat,p(a,ri,z0),p(a,ro,z0),p(a,ro,z1),p(a,ri,z1),[math.sin(a),-math.cos(a),0]);m.quad(mat,p(b,ri,z0),p(b,ro,z0),p(b,ro,z1),p(b,ri,z1),[-math.sin(b),math.cos(b),0]);
 for i in range(20):wedge('river_stone',-6.9,6.9,4.25,4.80,math.pi*i/20+.0003,math.pi*(i+1)/20-.0003)
 for z in [-6.72,-3.2,.35,3.90,6.72]:
  for i in range(14):wedge('river_speckled' if i%3 else 'river_oxide',z-.17,z+.17,3.98,4.33,math.pi*i/14+.00045,math.pi*(i+1)/14-.00045)
  for x in [-4.38,4.38]:box(m,'river_stone',x,z,.50,.51,.56,3.32);box(m,'river_dark',x,z,.59,.60,.55,.72)
 # An actual two-level side valve pipe installation (static sculpture), no interference in the two main travel lanes.
 for x,y in [(-4.53,2.15),(4.53,2.72)]:
  m.rod('river_oxide',[x,y,-6.45],[x,y,6.45],.125,14)
  for z in [-5.8,-2.8,.3,3.4,6.0]:m.rod('river_bronze',[x,y,z-.04],[x,y,z+.04],.175,14);box(m,'river_iron',x+math.copysign(.15,x),z,.28,.10,y-.21,y+.21)
 return m

spec=[('paired-open-water-wheel-race-and-axial-bearing-service-walk',waterworks),('closed-layered-underground-race-vault-and-dual-side-walks',arched_shell)]
rows=[fn().export(n)for n,fn in spec];M={'scope':'Two independent generic static scenic visual environment model designs, freely chosen local metres; no copied source geometry or fit/physical function/installation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
