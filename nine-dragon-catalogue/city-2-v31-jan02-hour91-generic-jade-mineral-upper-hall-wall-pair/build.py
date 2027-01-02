"""Independent complete paired monumental station upper-wall architectural lining in local metres."""
from pathlib import Path
import json,math,numpy as np
import geometry_material_base as G
from weathered_finish import noise,periodic,png,smooth
def mineral(name,base,seed,rough):
 a=noise(6,7,seed);b=noise(21,16,seed+1);c=noise(68,56,seed+2);f=noise(111,89,seed+3);run=noise(22,3,seed+4)
 tide=smooth((run-.42)/.48)*smooth((a-.22)/.7);col=np.array(base)[None,None,:]*(.94+.27*(a-.5)+.15*(b-.5)+.09*(c-.5)+.045*(f-.5)-.23*tide)[...,None]
 h=periodic(.003*(a-.5)+.007*(b-.5)+.005*(c-.5)+.002*(f-.5)-.013*tide);dy,dx=np.gradient(h);N=np.stack([-dx*7,-dy*7,np.ones_like(h)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
 G.MAT[name]={'base':png(periodic(col)),'normal':png(periodic(N*.5+.5)),'orm':png(periodic(np.stack([.95+.04*(b-.5),np.clip(rough+.06*(c-.5)+.06*tide,.69,.99),np.zeros_like(a)],-1)))}
for i,(n,b) in enumerate([('old_light_ochre_wall',(.62,.54,.405)),('warm_mineral_panel',(.575,.48,.35)),('subdued_aged_jade_low_course',(.40,.43,.35)),('brown_oxide_stone_frame',(.47,.395,.30)),('dark_damp_mineral_base',(.31,.33,.28)),('structural_mineral_core',(.38,.34,.28))]):
 mineral(n,b,12151+23*i,.9)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[k for k in range(3)if k!=axis]]*.22
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
m=M()
# Each side has its original visible inward plane; structure remains within both original volumes.
for side,a,b,x,X in [(1,-25.,28.,-13.4,-11.3),(-1,-26.2,28.,11.3,13.4)]:
 front=X if side==1 else x;back=front-.14*side
 m.box('structural_mineral_core',[x if side==1 else back,0,a],[back if side==1 else X,36.4,b])
 def panel(mat,z,Z,y,Y,dep=.13):
  l=min(back+.0002*side,front-(.14-dep)*side);h=max(back+.0002*side,front-(.14-dep)*side)
  if Z-z>.005 and Y-y>.005:m.box(mat,[l,y,z],[h,Y,Z])
 # Align wall's architectural horizontal mineral bands with actual station pier ring elevations 14.6 and29.2.
 bands=[(0,.65,'dark_damp_mineral_base'),(3.6,4.4,'brown_oxide_stone_frame'),(18.1,19.1,'brown_oxide_stone_frame'),(35.65,36.4,'dark_damp_mineral_base')]
 zcuts=np.linspace(a,b,9)
 for lo,hi,mat in bands:panel(mat,a, b,lo+.005,hi-.005,.139)
 for k,(lo,hi) in enumerate([(.655,3.595),(4.405,18.095),(19.105,35.645)]):
  for i,(z,Z) in enumerate(zip(zcuts,zcuts[1:])):
   # Rust-brown wall framing is broad but not an exaggerated grid; panels are staggered mineral courses.
   wd=.20
   panel('brown_oxide_stone_frame',z+.006,z+wd,lo,hi,.138)
   zz=z+wd+.004;ZZ=Z-.006
   if i==7:ZZ=Z-wd-.004;panel('brown_oxide_stone_frame',Z-wd,Z-.006,lo,hi,.138)
   ys=np.linspace(lo,hi,1+max(1,round((hi-lo)/1.43)))
   for j,(y,Y) in enumerate(zip(ys,ys[1:])):
    cell=2.28;shift=cell*.5*(j%2);cuts=[zz]+[n*cell+shift for n in range(-20,21) if zz<n*cell+shift<ZZ]+[ZZ]
    for u,(q,Q) in enumerate(zip(cuts,cuts[1:])):
     if Q-q<.015:continue
     mat='subdued_aged_jade_low_course' if not k else 'old_light_ochre_wall' if k==2 else 'warm_mineral_panel'
     panel(mat,q+.004,Q-.004,y+.004,Y-.004,.123)
r=m.export('paired-monumental-mineral-and-jade-station-upper-wall-lining')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
