"""First-hit candidate material visibility in the same coarse stock cell triangle context.
Exact per-face source UV nearest-neighbour alpha at actual camera ray intersections.
No GPU masks, frame timings, lighting or native runtime admission proof."""
import sys,json,math,pathlib,collections
from PIL import Image
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]);M=pathlib.Path(sys.argv[sys.argv.index('--')+2]);name=sys.argv[sys.argv.index('--')+3]
D=json.load(open(P/'route-render-manifest.json'));Q=D['route'];fs=json.load(open(M/'material-receipt.json'))['faces']
def mesh(prefix):
 v=np.fromfile(P/(prefix+'-pos.bin'),np.float32).reshape(-1,3);t=np.fromfile(P/(prefix+'-idx.bin'),np.uint32).reshape(-1,3)
 return BVHTree.FromPolygons(v.tolist(),t.tolist(),all_triangles=True,epsilon=.0001)
stock=mesh('stock');relief=mesh('trial')
pts=[];tris=[];UV=[];faceOwner=[]
for i,f in enumerate(fs):
 a=math.radians(f['turn']);R=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
 W,H=f['wide'],f['high'];at=np.array(f['faceAt'])
 j=len(pts)
 pts.extend([(at+R@p).tolist() for p in ([0,0,.003],[W,0,.003],[W,H,.003],[0,H,.003])]);tris.extend([[j,j+1,j+2],[j,j+2,j+3]])
 faceOwner.extend([i,i]);UV.append((R,at,np.array(Image.open(M/'material-fields'/f['file']))))
layer=BVHTree.FromPolygons(pts,tris,all_triangles=True,epsilon=.0001)
eye=Vector(Q['eyes']); F=(Vector(Q['target'])-eye).normalized();R=F.cross(Vector((0,1,0))).normalized();U=R.cross(F)
V=np.array(pts)-np.array(eye);vz=V@np.array(F);foc=450/math.tan(math.radians(Q['fov']/2));proj=np.column_stack((720+foc*(V@np.array(R))/vz,450-foc*(V@np.array(U))/vz))
results=[]
for W,H in [(1440,900),(160,100)]:
 sc=W/1440;fp=foc*sc;lo=np.floor(proj.min(axis=0)*sc).astype(int);hi=np.ceil(proj.max(axis=0)*sc).astype(int);first=collections.Counter();hidden=collections.Counter();material=collections.Counter();alphaSum=0;raycount=0
 for yy in range(max(0,lo[1]),min(H,hi[1]+1)):
  for xx in range(max(0,lo[0]),min(W,hi[0]+1)):
   raycount+=1;ray=(F+R*((xx+.5-W/2)/fp)+U*((H/2-yy-.5)/fp)).normalized()
   pos,_,ix,d=layer.ray_cast(eye,ray,2400)
   if ix is None:continue
   j=faceOwner[ix];r,at,im=UV[j];f=fs[j];H0,W0=im.shape[:2]
   u,v,_=(np.array(pos)-at)@r;i=min(W0-1,max(0,int(u/f['wide']*W0)));k=min(H0-1,max(0,int((1-v/f['high'])*H0)))
   alpha=im[k,i,3]
   if alpha==0:continue
   material[f['face']]+=1
   _,_,st,ds=stock.ray_cast(eye,ray,d+.008)
   _,_,tr,dt=relief.ray_cast(eye,ray,d+.008)
   if ((st is not None and ds<d-.001) or (tr is not None and dt<d-.001)):hidden[f['face']]+=1;continue
   first[f['face']]+=1;alphaSum+=float(alpha)/255
 results.append(dict(width=W,height=H,tracedRays=raycount,nonzeroAlphaFirstHitsIgnoringStock=dict(material),visibleMaterialSamples=dict(first),occludedMaterialSamples=dict(hidden),totalVisibleNonzeroAlphaSamples=sum(first.values()),sumVisibleAlphaEquivalentSamples=alphaSum))
report={'source':D['source'],'route':Q,'scope':'Source native texture planes sampled with nearest-neighbor alpha, visible at least 1mm in front of coarse stock and geometric relief triangles. Existing shader masks/renderer remain untested. Material-only added counts are not independent area/asset counts.','results':results}
(M/(name+'-material-visibility.json')).write_text(json.dumps(report,indent=2)+'\n');print(results)
