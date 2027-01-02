"""Independent actual GLB local clear-route prisms; generic metre-space only, no source fit."""
from pathlib import Path
import struct,json,hashlib
import numpy as np
R=Path(__file__).resolve().parent
def read(row):
 b=(R/'models'/row['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==row['sha256'];n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);raw=b[28+n:]
 def ac(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];return np.frombuffer(raw[v['byteOffset']:v['byteOffset']+v['byteLength']],t).reshape(a['count'],-1)
 return np.concatenate([ac(q['attributes']['POSITION'])[ac(q['indices']).reshape(-1,3)]for q in g['meshes'][0]['primitives']])
def clip(p,j,v,sg):
 if not len(p):return []
 out=[]
 for a,b in zip(p,p[1:]+p[:1]):
  x=(a[j]-v)*sg;y=(b[j]-v)*sg
  if x>=0:out.append(a)
  if (x>=0)!=(y>=0):out.append(a+(b-a)*x/(x-y))
 return out
def crosses(t,lo,hi):
 p=list(t.astype(float))
 for j in range(3):
  p=clip(p,j,lo[j],1);p=clip(p,j,hi[j],-1)
  if len(p)<3:return False
 p=np.array(p);return np.linalg.norm(np.cross(p[1:-1]-p[0],p[2:]-p[0]),axis=1).sum()*.5>1e-9
def walk(x,z,w,y,dep):return ([x+.24,y+.08,z-dep+.34],[x+w-.24,y+2.30,z-.18],'clear outer gallery walkway')
rows=[]
for row in json.load(open(R/'model-inventory.json')):
 f=row['file'];T=read(row);pr=[]
 if f.startswith('end-girder'):
  pr.append(([8.25,.15,1.04],[14.59,2.48,2.91],'open changing annex clear through-side lane'))
 elif f.startswith('four-level'):
  pr.extend(walk(0,0,14.7,i*3.28,1.72)for i in range(4))
 elif f.startswith('narrow-tall'):
  pr.extend(walk(0,0,16.6,i*3.05,1.52)for i in range(4))
 elif f.startswith('long-low'):
  for x,z,w in [(0,0,10.6),(13.8,.62,12.2)]:
   pr.extend(walk(x,z,w,i*3.20,1.45)for i in range(2))
  pr.append(([10.89,.08,-1.10],[13.51,2.42,7.08],'reserved rear arrival opening between receiving volumes; no terrain included'))
 elif f.startswith('stepped-waterworks'):
  for x,z,w,H in [(0,0,6.1,3.3),(6.72,.62,7.0,3.3)]:
   pr.append(([x+.4,H+.19,z+.35],[x+w-.40,H+2.28,z+1.82],'reserved front terrace outside upper domestic doorway'))
 out=[]
 for lo,hi,label in pr:
  lo=np.array(lo);hi=np.array(hi);mask=((T.max(1)>lo)&(T.min(1)<hi)).all(1);hit=sum(crosses(t,lo,hi)for t in T[mask]);out.append(dict(label=label,lo=lo.tolist(),hi=hi.tolist(),actualTriangleCandidatePairs=int(mask.sum()),positiveAreaTriangleCrossings=hit,minimumHeadClearanceM=float(hi[1]-lo[1]),minimumShortPlanClearWidthM=float(min(hi[0]-lo[0],hi[2]-lo[2]))))
 rows.append(dict(file=f,sha256=row['sha256'],localRoutePrisms=out));print(f,[(q['label'],q['positiveAreaTriangleCrossings'])for q in out],flush=True)
(R/'actual-local-clear-route-proof.json').write_text(json.dumps(rows,indent=2)+'\n');assert all(not q['positiveAreaTriangleCrossings']for r in rows for q in r['localRoutePrisms'])
