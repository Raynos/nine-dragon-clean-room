"""Independent complete three-sided wet public court's masonry and ceramic dado retaining wall; +Y metres."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import noise,periodic,png
# A restrained ceramic glaze with localized aging and fine material relief instead of bright fake checkerboard.
def wet_material(n,base,seed,metal,rough):
 a=noise(6,7,seed);b=noise(22,16,seed+1);c=noise(65,55,seed+2);f=noise(113,91,seed+3)
 tide=noise(19,4,seed+4);w=np.clip((tide-.52)/.45,0,1)*np.clip((a-.26)/.68,0,1)
 col=np.array(base)[None,None,:]*(1+.18*(a-.5)+.07*(b-.5)+.04*(c-.5)-.13*w+.02*(f-.5))[...,None]
 h=periodic(.003*(a-.5)+.005*(b-.5)+.003*(c-.5)+.002*(f-.5));dy,dx=np.gradient(h);N=np.stack([-dx*8,-dy*8,np.ones_like(h)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
 G.MAT[n]={'base':png(periodic(col)),'normal':png(periodic(N*.5+.5)),'orm':png(periodic(np.stack([.92+.07*(b-.5),np.clip(rough+.12*w+.08*(c-.5),.5,.97),np.full_like(a,metal)],-1)))}
wet_material('aged_deep_jade_ceramic',(.20,.35,.28),8061,0,.69)
wet_material('aged_olive_jade_ceramic',(.22,.37,.29),8062,0,.70)
wet_material('tarnished_buff_limestone',(.53,.445,.315),8063,0,.88)
wet_material('tarnished_gold_limestone',(.56,.47,.34),8064,0,.89)
G.material('retaining_wall_core',(.27,.27,.23),'aged_plaster_soft',.9,0.)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False);self.R=np.eye(3);self.at=np.zeros(3)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[k for k in range(3)if k!=axis]]*.55
  g=None if guide is None else np.asarray(guide)@self.R.T
  return super().tri(m,*(v@self.R.T+self.at),guide=g,uv=uv,scale=scale,vn=None if vn is None else np.asarray(vn)@self.R.T,vc=vc)
m=M();layout=json.loads((Path(__file__).parent/'local-wrap-layout.json').read_text())
for j,q in enumerate(layout):
 a=math.radians(q['turn']);c,s=math.cos(a),math.sin(a);m.R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);m.at=np.array(q['at']);w=q['length']/2
 eps=.0002
 # Actual ceramic wet zone recessed into source volume. Back retaining stone remains structurally covered.
 m.box('retaining_wall_core',[-w+eps,-.5,-.3],[w-eps,1.84,-.018])
 ys=[-.5,-.15,.16,.45,.74,1.02,1.44,1.84]
 for k,(y,Y) in enumerate(zip(ys,ys[1:])):
  cell=.60 if k<5 else .80;shift=cell*(.5*(k%2))
  cuts=[-w]+[i*cell+shift for i in range(-30,31) if -w<i*cell+shift<w]+[w]
  for i,(x,X) in enumerate(zip(cuts,cuts[1:])):
   q0=x+.002;q1=X-.002
   if q1-q0<.004:continue
   mat=(['aged_deep_jade_ceramic','aged_olive_jade_ceramic'] if k<5 else ['tarnished_buff_limestone','tarnished_gold_limestone'])[(i*3+k+j)%2]
   m.box(mat,[q0,y+.0017,-.0178],[q1,Y-.0017,0])
r=m.export('three-sided-aged-jade-and-mineral-public-court-wall-wrap')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
