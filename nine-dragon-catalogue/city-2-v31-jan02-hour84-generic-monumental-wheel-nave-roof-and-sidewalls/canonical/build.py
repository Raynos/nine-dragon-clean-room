"""Independent large industrial nave architecture, local metres. Static visual meshes only; no dynamic wheels, guards, collision or game source."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for i,(n,b,k,r,m) in enumerate([('plate_aged',(.36,.34,.28),'tin',.79,.43),('plate_worn',(.39,.36,.30),'tin',.78,.42),('plate_oxide',(.35,.325,.27),'tin',.82,.39),('plate_under',(.25,.25,.22),'metal',.8,.42)]):G.MAT[n]=tex(k,b,4089+i*39,r,m)
for n,b,k in [('roof_mortar',(.35,.32,.27),'rainwall'),('roof_aged',(.48,.43,.35),'mineral_fracture'),('roof_aged_alt',(.46,.42,.35),'aged_plaster_soft'),('roof_beam',(.43,.39,.32),'rainwall'),('roof_band',(.38,.35,.29),'limestone'),('wall_back',(.28,.27,.24),'basalt'),('wall_stone',(.43,.39,.33),'mineral_fracture'),('wall_stone_alt',(.415,.38,.33),'rainwall'),('wall_stone_soft',(.44,.40,.345),'aged_plaster_soft'),('wall_damp',(.34,.355,.31),'wet'),('wall_damp_alt',(.36,.37,.32),'rainwall')]:G.material(n,b,k,.9,0)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  # Use physical metre scale rather than stretched material sheets.
  if uv is None:
   if m.startswith('plate'):uv=v[:,[k for k in range(3)if k!=axis]]*.62
   elif m.startswith('wall'):uv=v[:,[k for k in range(3)if k!=axis]]*.26
   elif m.startswith('roof'):uv=v[:,[k for k in range(3)if k!=axis]]*.31
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
def floor():
 m=M();spans=[(7.12,15.2),(-1.38,5.88),(-9.88,-2.62),(-15.54,-11.12)]
 for k,(a,b) in enumerate(spans):
  m.box('plate_under',[-2.75,-.12,a],[2.75,-.025,b]);w=(b-a)/max(1,round((b-a)/1.9));cuts=[a+i*w for i in range(round((b-a)/w)+1)];cuts[-1]=b
  for i,(c,d) in enumerate(zip(cuts,cuts[1:])):
   # Existing source black join bars remain over exact route plane; panel edges no step.
   u=[-2.75,-1.375,0,1.375,2.75] if i%2==0 else [-2.75,-2.06,-.687,.688,2.061,2.75]
   for j,(x,X) in enumerate(zip(u,u[1:])):
    mat=['plate_aged','plate_worn','plate_oxide'][(k+i*3+j)%3];m.box(mat,[x+.003,-.024,c+.003],[X-.003,0,d-.003])
 return m
def roof():
 m=M();a,b=-31.35,20.35;c,d=-15.54,17.;m.box('roof_mortar',[a,34.12,c],[b,35,d]);nx=20;nz=12
 for i in range(nx):
  x=a+(b-a)*i/nx;X=a+(b-a)*(i+1)/nx;cuts=[c]+[c+(d-c)*(k+.5*(i%2))/nz for k in range(1,nz)]+[d]
  for j,(z,Z) in enumerate(zip(cuts,cuts[1:])):
   mat=['roof_aged','roof_aged_alt','roof_aged'][(i+j)%3];m.box(mat,[x+.006,34,z+.006],[X-.006,34.119,Z-.006])
 # Preserve exactly the three original cross beam envelopes under slab, with real small recessed joint breaks and aged lower courses.
 for k,z in enumerate([10.75,2.25,-6.25]):
  a,b=-30.35,19.35;m.box('roof_beam',[a,32.59,z-1.1],[b,34,z+1.1]);n=15
  for i in range(n):
   x=a+(b-a)*i/n;X=a+(b-a)*(i+1)/n;m.box('roof_band' if i%5==0 else 'roof_aged_alt',[x+.004,32.4,z-1.099],[X-.004,32.586,z+1.099])
 return m
def walls():
 m=M();a,b=-15.54,17.;y0,y1=-3.9,34.;nz=12;nY=16
 for x,X,side in [(-32.35,-30.35,1),(19.35,21.35,-1)]:
  inn=X if side==1 else x;back=inn-.15*side
  m.box('wall_back',[x if side==1 else back,y0,a],[back if side==1 else X,y1,b]);lo=min(back,inn);hi=max(back,inn)
  # Long stone courses in the original envelope. Subtle weathered neutral palette, wet lower course, no giant patchwork blocks.
  for j in range(nY):
   y=y0+(y1-y0)*j/nY;Y=y0+(y1-y0)*(j+1)/nY;cuts=[a]+[a+(b-a)*(i+.5*(j%2))/nz for i in range(1,nz)]+[b]
   for i,(z,Z) in enumerate(zip(cuts,cuts[1:])):
    mat=['wall_damp','wall_damp_alt'][(i+j)%2] if j<3 else ['wall_stone','wall_stone_alt','wall_stone_soft'][(i*3+j)%3];m.box(mat,[lo+.001,y+.005,z+.006],[hi-.001,Y-.005,Z-.006])
 return m
rows=[fn().export(name)for name,fn in [('four-span-aged-industrial-iron-walkway-plates',floor),('monumental-industrial-roof-soffit-and-cross-beams',roof),('paired-broad-mineral-lined-industrial-sidewalls',walls)]]
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
