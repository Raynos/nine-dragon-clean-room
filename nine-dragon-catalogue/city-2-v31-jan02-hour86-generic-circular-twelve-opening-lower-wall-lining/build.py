"""Independent circular door hall lower panel assembly. All dimensions local metre coordinates. Closed static visual geometry."""
from pathlib import Path
import json,numpy as np,math
import geometry_material_base as G
from weathered_finish import tex,noise,periodic,png,U,V
for i,(n,b,k,r) in enumerate([
 ('warm_dark_rosewood',(.30,.175,.105),'wood',.80),
 ('lacquered_brown_cinnabar',(.39,.20,.115),'wood',.79),
 ('aged_buff_panel',(.59,.51,.36),'paint',.88),
 ('aged_buff_panel_alt',(.615,.53,.39),'paint',.88),
 ('moody_oiled_wood_lower_panel',(.30,.23,.15),'wood',.83)]):
 G.MAT[n]=tex(k,b,7661+31*i,r,0)
# Faded woven wall board: restrained stains and very fine vertical fibers rather than oversized knots.
for i,name in enumerate(['aged_buff_panel','aged_buff_panel_alt']):
 a=noise(5,5,1313+i);b=noise(17,12,1314+i);c=noise(71,14,1315+i);f=noise(111,89,1316+i)
 color=np.array([.645,.565,.405] if i==0 else [.63,.55,.40])[None,None,:]*(1+.12*(a-.5)+.055*(b-.5)+.045*(c-.5)+.025*(f-.5))[...,None]
 h=periodic(.003*(b-.5)+.003*(c-.5)+.002*(f-.5));dy,dx=np.gradient(h);N=np.stack([-dx*5,-dy*5,np.ones_like(h)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
 G.MAT[name]={'base':png(periodic(color)),'normal':png(periodic(N*.5+.5)),'orm':png(periodic(np.stack([.96+.04*(a-.5),.87+.10*(b-.5),np.zeros_like(a)],-1)))}
class M(G.Mesh):
 def __init__(self):
  super().__init__(colored=False);self.R=np.eye(3);self.at=np.zeros(3)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[k for k in range(3)if k!=axis]]*np.array([.84,.45])
  g=None if guide is None else np.asarray(guide)@self.R.T
  return super().tri(m,*(v@self.R.T+self.at),guide=g,uv=uv,scale=scale,vn=None if vn is None else np.asarray(vn)@self.R.T,vc=vc)
m=M();layout=json.loads((Path(__file__).parent/'local-panel-layout.json').read_text())
for i,q in enumerate(layout):
 a=math.radians(q['turn']);c,s=math.cos(a),math.sin(a);m.R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);m.at=np.array(q['at']);w=q['halfWidth'];lo=q['bottom'];hi=2.74;eps=.0002
 x,X=-w+eps,w-eps
 def B(mat,a,b,y,Y,z,Z):
  if b-a>.001 and Y-y>.001:m.box(mat,[a,y,z],[b,Y,Z])
 # Protected source box recessed interior; face relief does not extend beyond z 0.
 B('warm_dark_rosewood',x,X,lo,hi,-.14,-.04)
 rail=.055 if lo else .072
 B('lacquered_brown_cinnabar',x,x+rail,lo+eps,hi-eps,-.0398,0)
 B('lacquered_brown_cinnabar',X-rail,X,lo+eps,hi-eps,-.0398,0)
 u,U=x+rail+.001,X-rail-.001
 for y,Y in [(lo+.001,lo+.09),(hi-.085,hi-.001)]:
  B('lacquered_brown_cinnabar',u,U,y,Y,-.0398,0)
 if lo:
  B('aged_buff_panel_alt',u,U,lo+.091,hi-.086,-.0398,-.009)
 else:
  B('moody_oiled_wood_lower_panel',u,U,.091,.84,-.0398,-.011)
  B('lacquered_brown_cinnabar',u,U,.841,.91,-.0398,0)
  B('aged_buff_panel' if i%4==0 else 'aged_buff_panel_alt',u,U,.911,hi-.086,-.0398,-.009)
  # Narrow intermediate vertical framework within the original broad wall face.
  if U-u>.75:
   v=(u+U)/2;B('warm_dark_rosewood',v-.022,v+.022,.92,hi-.091,-.0088,-.001)
r=m.export('circular-rosewood-and-aged-buff-panel-hall-lower-lining')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
