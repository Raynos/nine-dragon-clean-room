import numpy as np,json,struct,itertools,collections
from pathlib import Path
R=Path(__file__).resolve().parent
out=[]
for r in json.load(open(R/'component-and-aperture-datums.json')):
 raw=(R/'models'/r['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def pos(q):
  a=g['accessors'][q['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];return np.frombuffer(B[v['byteOffset']:v['byteOffset']+v['byteLength']],'<f4').reshape(-1,3)
 mats={g['materials'][q['material']]['name']:pos(q)for q in g['meshes'][0]['primitives']}
 groups=collections.defaultdict(list);count=0
 for i,c in enumerate(r['componentDatums']):
  P=mats[c['material']];start=c['vertexStart']
  for k in c['faceSizes']:
   f=P[start:start+k];start+=k;d=f.max(0)-f.min(0);axis=int(np.argmin(d))
   if k!=4 or d[axis]>1e-5:continue
   norm=np.cross(f[1]-f[0],f[2]-f[0]);sign=int(np.sign(norm[axis]));axes=[x for x in range(3)if x!=axis];q=f[:,axes];low=q.min(0);hi=q.max(0)
   key=(axis,sign,round(float(f[0,axis]),5));groups[key].append((low,hi,i,c['role'],c['material'],float(f[0,axis])))
 bad=[]
 for group,fs in groups.items():
  for a,b in itertools.combinations(fs,2):
   if a[2]==b[2]:continue
   d=np.minimum(a[1],b[1])-np.maximum(a[0],b[0])
   if np.min(d)>.003 and d.prod()>.004:
    bad.append((round(float(d.prod()),5),group,a[3],b[3],a[4],b[4],a[2],b[2]))
 nbad=sorted(bad,reverse=True);report={'file':r['file'],'axisAlignedSameFacingOverlapCount':len(bad),'largest':nbad[:50]}
 out.append(report);print(r['file'],len(bad),nbad[:8])
(R/'actual-coplanar-face-proof.json').write_text(json.dumps(out,indent=2))

assert all(not r['axisAlignedSameFacingOverlapCount']for r in out)
