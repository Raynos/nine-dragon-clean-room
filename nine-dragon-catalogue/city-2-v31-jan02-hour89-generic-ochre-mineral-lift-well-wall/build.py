"""Independent tall blind lift-well masonry wall with aged structural bands. Local +Y metre model."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import noise,periodic,png,smooth,U,V
# Seamless aged masonry surface: broad rainfall streaks, subtle pitted mineral grain, restrained ochre/oxide.
def mat(n,base,seed,rough):
 a=noise(6,8,seed);b=noise(21,17,seed+1);c=noise(63,47,seed+2);f=noise(119,97,seed+3)
 flow=noise(21,4,seed+4);st=smooth((flow-.38)/.57)*smooth((a-.21)/.73)
 mineral=smooth((b-.48)/.52)*smooth((a-.26)/.69)
 col=np.array(base)[None,None,:]*(.92+.25*(a-.5)+.10*(b-.5)+.08*(c-.5)-.22*st+.07*(f-.5))[...,None]
 col=col*(1-.09*mineral[...,None])+np.array([.31,.33,.24])*.09*mineral[...,None]
 h=periodic(.007*(b-.5)+.004*(c-.5)+.003*(f-.5)-.009*st);dy,dx=np.gradient(h);N=np.stack([-dx*8,-dy*8,np.ones_like(h)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
 G.MAT[n]={'base':png(periodic(col)),'normal':png(periodic(N*.5+.5)),'orm':png(periodic(np.stack([.94+.05*(b-.5),np.clip(rough+.09*st+.08*(c-.5),.65,.99),np.zeros_like(a)],-1)))}
mat('warm_ochre_stone_infill',(.66,.47,.31),9191,.89)
mat('old_sandstone_infill',(.65,.48,.33),9192,.91)
mat('ferric_timber_tone_mineral_binding',(.49,.405,.29),9193,.88)
mat('damp_dark_mineral_coping',(.34,.36,.29),9194,.91)
G.material('structural_core',(.34,.31,.265),'mineral_fracture',.93,0.)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[k for k in range(3)if k!=axis]]*np.array([.5,.36])
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
m=M()
# Closed original-sized backing, recessed face. Three structural levels, no windows/doors invented.
m.box('structural_core',[.08,0,-2.5],[.4,12.58,2.5])
# Edge pilasters in existing wall thickness; visual elements never extend beyond authored face.
for a,b in [(-2.5,-2.28),(2.28,2.5)]:
 m.box('ferric_timber_tone_mineral_binding',[0,0,a],[.0798,12.58,b])
# Broad lower water-stained plinth and continuous aged upper coping.
m.box('damp_dark_mineral_coping',[.006,0,-2.278],[.0798,.55,2.278])
m.box('ferric_timber_tone_mineral_binding',[.003,12.24,-2.278],[.0798,12.58,2.278])
for y in [4.16,8.32]:
 m.box('ferric_timber_tone_mineral_binding',[.006,y-.105,-2.278],[.0798,y+.105,2.278])
# Actual relief-panel masonry courses are laid between the original shaft's bounds.
for k,(y,hi) in enumerate([(.552,4.053),(4.267,8.213),(8.427,12.238)]):
 cuts=np.linspace(y,hi,1+round((hi-y)/.47))
 for j,(a,b) in enumerate(zip(cuts,cuts[1:])):
  cell=1.03;shift=cell*.5*((j+k)%2)
  zs=[-2.278]+[i*cell+shift for i in range(-5,6) if -2.278<i*cell+shift<2.278]+[2.278]
  for i,(z,Z) in enumerate(zip(zs,zs[1:])):
   if Z-z<.017:continue
   mat='warm_ochre_stone_infill' if (i+2*j+k)%5<2 else 'old_sandstone_infill'
   m.box(mat,[.015,a+.004,z+.0035],[.0798,b-.004,Z-.0035])
r=m.export('tall-ochre-and-mineral-banded-blind-lift-well-wall')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
