"""Independent complete three-wall traditional craft hall lining: closed timber framing and painted timber panels, local metres."""
from pathlib import Path
import json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for i,(n,b,k,r) in enumerate([
 ('dark_oiled_timber',(.27,.17,.105),'wood',.83),('faded_oxide_timber',(.35,.22,.145),'wood',.83),
 ('soft_aged_whitewashed_board',(.66,.58,.45),'paint',.88),('soft_aged_whitewashed_alt',(.62,.55,.43),'paint',.89),
 ('aged_jade_panelling',(.27,.37,.32),'paint',.86),('aged_jade_alt',(.30,.39,.33),'paint',.86)]):
 G.MAT[n]=tex(k,b,7101+17*i,r,0)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[2,1] if axis==0 else [0,1] if axis==2 else [0,2]]*np.array([.9,.34])
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
m=M()
# One complete three-sided lining, original architecture envelope 7.10m x12.8m x3.55m.
# Each panel transforms local u (along wall), y, d (inward thickness), never projected beyond source room face.
def board(u0,u1,trans,i):
 def B(mat,a,b,y,Y,d,D):
  if b-a<.001 or Y-y<.001:return
  q=np.array([trans(x,h,z) for x in [a,b] for h in [y,Y] for z in [d,D]])
  m.box(mat,q.min(0),q.max(0))
 lo=u0+.006;hi=u1-.006;edge=.032;top=3.55
 # backing and inset panels occupy separate thickness layers.
 B('dark_oiled_timber',lo,hi,0,top,0,.036)
 B('faded_oxide_timber',lo,lo+edge,0,top,.0365,.06)
 B('dark_oiled_timber',hi-edge,hi,0,top,.0365,.06)
 for y,Y in [(0.002,.12),(1.02,1.095),(3.42,3.548)]:
  B('faded_oxide_timber',lo+edge+.001,hi-edge-.001,y,Y,.0365,.0595)
 B(['aged_jade_panelling','aged_jade_alt'][i%2],lo+edge+.001,hi-edge-.001,.121,1.019,.0365,.05)
 B(['soft_aged_whitewashed_board','soft_aged_whitewashed_alt'][i%2],lo+edge+.001,hi-edge-.001,1.096,3.419,.0365,.05)
for i in range(16): board(12.8*i/16,12.8*(i+1)/16,lambda u,y,d:(-.06+d,y,u),i)
for i in range(9):
 board(7.1*i/9,7.1*(i+1)/9,lambda u,y,d:(u,y,-.06+d),i)
 board(7.1*i/9,7.1*(i+1)/9,lambda u,y,d:(u,y,12.86-d),i+1)
r=m.export('three-sided-aged-painted-timber-craft-hall-lining')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
