"""Independent monumental three-piece floodgate wall, local Y-up metres. Static architectural geometry."""
from pathlib import Path
import json,numpy as np
import geometry_material_base as G
from weathered_finish import noise,periodic,png,smooth
def mineral(name,base,seed,rough):
 a=noise(7,7,seed);b=noise(20,18,seed+1);c=noise(68,52,seed+2);f=noise(115,93,seed+3)
 long=noise(23,3,seed+4);st=smooth((long-.38)/.52)*smooth((a-.2)/.7)
 col=np.array(base)[None,None,:]*(.96+.25*(a-.5)+.09*(b-.5)+.065*(c-.5)+.03*(f-.5)-.19*st)[...,None]
 h=periodic(.007*(b-.5)+.004*(c-.5)+.002*(f-.5)-.014*st);dy,dx=np.gradient(h);N=np.stack([-dx*7,-dy*7,np.ones_like(h)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
 G.MAT[name]={'base':png(periodic(col)),'normal':png(periodic(N*.5+.5)),'orm':png(periodic(np.stack([.94+.04*(b-.5),np.clip(rough+.08*(c-.5)+.07*st,.65,.99),np.zeros_like(a)],-1)))}
for i,(n,b) in enumerate([('aged_warm_fireclay',(.60,.405,.275)),('aged_ochre_limestone',(.62,.465,.33)),('warm_flood_stone_edge',(.44,.345,.26)),('soot_mineral_ledge',(.33,.29,.24)),('dense_core_cast',(.40,.34,.28))]):
 mineral(n,b,11101+19*i,.88)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);axis=int(np.argmax(abs(n)))
  if uv is None:uv=v[:,[k for k in range(3)if k!=axis]]*np.array([.34,.28])
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
m=M()
# Original three wall volumes; central gate aperture remains open below 10.6 m.
for index,(a,b,lo) in enumerate([(-19.4,-3.7,0.),(11.3,20.,0.),(-3.7,11.3,10.6)]):
 eps=.0002;a+=eps;b-=eps
 m.box('dense_core_cast',[a,lo,-.6],[b,18,.34])
 edge=.22 if index<2 else .17
 for x,X in [(a,a+edge),(b-edge,b)]:
  m.box('warm_flood_stone_edge',[x,lo,.3402],[X,18,.5])
 # True horizontal bands as continuous retained relief within the original surface.
 bands=[(y-.095,y+.095) for y in ([.55,5.4,10.45,14.05,17.6] if index<2 else [11.30,14.02,17.6]) if lo<y-.095 and y+.095<18]
 pts=[lo]+[p for band in bands for p in band]+[18]
 for k,(y,Y) in enumerate(zip(pts,pts[1:])):
  L,R=a+edge+.001,b-edge-.001
  if any(abs(y-p)<1e-8 and abs(Y-q)<1e-8 for p,q in bands):
   m.box('soot_mineral_ledge' if y<10 else 'warm_flood_stone_edge',[L,y+.0004,.3402],[R,Y-.0004,.5]);continue
  # Fine staggered stone/fireclay panels, broad plausible structural courses rather than giant color patches.
  ys=np.linspace(y,Y,max(1,round((Y-y)/.52))+1)
  for j,(p,q) in enumerate(zip(ys,ys[1:])):
   cell=1.08;shift=cell*.5*((j+k)%2);xs=[L]+[i*cell+shift for i in range(-30,31) if L<i*cell+shift<R]+[R]
   for i,(x,X) in enumerate(zip(xs,xs[1:])):
    if X-x<.016 or q-p<.015:continue
    mat='aged_warm_fireclay' if index<2 and y<10.6 else 'aged_ochre_limestone'
    m.box(mat,[x+.004,p+.004,.3402],[X-.004,q-.004,.488])
r=m.export('monumental-aged-fireclay-and-mineral-floodgate-wall')
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps([r],indent=2)+'\n')
