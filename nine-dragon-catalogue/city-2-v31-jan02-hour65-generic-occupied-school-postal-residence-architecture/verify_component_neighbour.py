import numpy as np,json,struct,collections
from pathlib import Path
R=Path(__file__).resolve().parent;res=[]
for r in json.load(open(R/'component-and-aperture-datums.json')):
 raw=(R/'models'/r['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def pos(q):
  a=g['accessors'][q['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];return np.frombuffer(B[v['byteOffset']:v['byteOffset']+v['byteLength']],'<f4').reshape(-1,3)
 mats={g['materials'][q['material']]['name']:pos(q)for q in g['meshes'][0]['primitives']}
 X=[]
 for c in r['componentDatums']:
  p=mats[c['material']][c['vertexStart']:c['vertexStart']+sum(c['faceSizes'])];X.append((p.min(0),p.max(0),c['role']))
 low=np.array([x[0]for x in X]);high=np.array([x[1]for x in X]);gaps=[];bad=[]
 for i,(a,b,name)in enumerate(X):
  gap=np.linalg.norm(np.maximum(0,np.maximum(low-b,a-high)),axis=1);gap[i]=np.inf;j=int(gap.argmin());d=float(gap[j]);gaps.append(d)
  if d>.008:bad.append(dict(role=name,nearestRole=X[j][2],gap=d,lo=a.tolist(),hi=b.tolist()))
 print(r['file'],len(X),len(bad),max(gaps),collections.Counter(x['role']for x in bad),flush=True)
 res.append(dict(file=r['file'],components=len(X),conservativeNearestAABBGapsOver8mm=len(bad),maximumConservativeGap=max(gaps),candidates=bad))
(R/'actual-component-neighbour-support-proof.json').write_text(json.dumps(res,indent=2))

assert all(not r['conservativeNearestAABBGapsOver8mm']for r in res)
