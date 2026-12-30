"""Exact triangle ray visibility versus the source-native coarse frustum cells.
BVH comparison for the same fixed authored lens, with no crop.
No game renderer, dressed objects, terrain beyond native extracted cells or GPU masks."""
import sys,json,gzip,math,collections,pathlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]);out=pathlib.Path(sys.argv[sys.argv.index('--')+2])
D=json.load(open(P/'route-render-manifest.json'));Q=D['route'];r=json.load(gzip.open(out/'placements.json.gz'))['accepted']
def read(prefix):
 v=np.fromfile(P/(prefix+'-pos.bin'),np.float32).reshape(-1,3)
 t=np.fromfile(P/(prefix+'-idx.bin'),np.uint32).reshape(-1,3)
 return v,t
stockV,stockT=read('stock');trialV,trialT=read('trial')
eye=Vector(Q['eyes']); center=Vector(Q['target']);F=(center-eye).normalized();R=F.cross(Vector((0,1,0))).normalized();U=R.cross(F)
def make(v,t):return BVHTree.FromPolygons(v.tolist(),t.tolist(),all_triangles=True,epsilon=.0001)
A=make(stockV,stockT);B=make(trialV,trialT)
owner=[]
for p in r:owner += [p['id']]*p['triangles']
assert len(owner)==len(trialT)
V=trialV-np.array(eye);vZ=V@np.array(F); foc=450/math.tan(math.radians(Q['fov']/2))
pts=np.column_stack((720+foc*(V@np.array(R))/vZ,450-foc*(V@np.array(U))/vZ))
result=[]
for W,H in [(1440,900),(160,100)]:
 scale=W/1440;fp=foc*scale
 lo=np.floor(pts.min(axis=0)*scale).astype(int);hi=np.ceil(pts.max(axis=0)*scale).astype(int)
 potential=collections.Counter();visible=collections.Counter();hidden=collections.Counter();ties=collections.Counter();raycount=0
 for y in range(max(0,lo[1]),min(H,hi[1]+1)):
  for x in range(max(0,lo[0]),min(W,hi[0]+1)):
   raycount+=1
   ray=(F+R*((x+.5-W/2)/fp)+U*((H/2-y-.5)/fp)).normalized()
   _,_,idx,dist=B.ray_cast(eye,ray,2400.)
   if idx is None:continue
   k=owner[idx];potential[k]+=1
   _,_,j,ds=A.ray_cast(eye,ray,dist+.008)
   if j is None or ds>dist+.005:visible[k]+=1
   elif abs(ds-dist)<=.005:ties[k]+=1
   else:hidden[k]+=1
 result.append(dict(width=W,height=H,tracedRays=raycount,projectedCandidateFirstHitsIgnoringStock=dict(potential),visibleCandidateFirstHits=dict(visible),stockOccluded=dict(hidden),nearTiesHeld=dict(ties),totalVisible=sum(visible.values()),candidateCoveragePct=100*sum(visible.values())/(W*H),frameBounds=[*lo.tolist(),*hi.tolist()]))
report={'source':D['source'],'route':Q,'scope':'Fixed current source camera perspective ray grid, native coarse frustum cell triangles stock vs exact overlay triangles. First hit candidate must precede stock by >5mm. Not game renderer or GPU visibility; excludes independent district dressing, near worker masks and lighting. Thumbnail is separate rays, not a count from scaled rounded area.','results':result}
(out/'wide-visibility.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(result,indent=2))
