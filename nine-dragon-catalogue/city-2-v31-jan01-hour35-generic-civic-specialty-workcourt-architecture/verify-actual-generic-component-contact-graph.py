"""Independent actual GLB component proximity graph. Detect floating groups.
Conservative world-AABB proximity only, not exact solid intersection, physical
engineering, original game collision, source fit, navigation, or installation."""
from pathlib import Path
import struct,json,hashlib,numpy as np
D=Path(__file__).parent;man=json.load(open(D/'generic-model-manifest.json'));rows=[];sha=lambda b:hashlib.sha256(b).hexdigest()
for r in man['models']:
 raw=(D/'models'/r['model']).read_bytes();assert sha(raw)==r['sha256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);l,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+l]
 def acc(i):
  q=j['accessors'][i];v=j['bufferViews'][q['bufferView']]
  return np.frombuffer(b,'<f4',count=q['count']*3,offset=v.get('byteOffset',0)+q.get('byteOffset',0)).reshape(-1,3)
 B=[]
 for nd in j['nodes']:
  q=j['meshes'][nd['mesh']]['primitives'][0];M=np.array(nd['matrix']).reshape(4,4).T;P=acc(q['attributes']['POSITION']).astype('f8')@M[:3,:3].T+M[:3,3];B.append([P.min(0),P.max(0)])
 B=np.asarray(B);lo=B[:,0];hi=B[:,1];delta=np.maximum(0,np.maximum(lo[:,None]-hi[None,:],lo[None,:]-hi[:,None]));gap=np.linalg.norm(delta,axis=2);np.fill_diagonal(gap,np.inf);adj=gap<=.025;visited=set();groups=[]
 for i in range(len(B)):
  if i in visited:continue
  v=[i];visited.add(i)
  for q in v:
   for k in np.flatnonzero(adj[q]):
    k=int(k)
    if k not in visited:visited.add(k);v.append(k)
  groups.append(v)
 assert len(B)==r['closedComponents']
 groups.sort(key=len,reverse=True);worst=float(gap.min(1).max())
 z={'model':r['model'],'actualGLBSHA256':sha(raw),'actualClosedComponentNodes':len(B),'declaredMaxAABBProximityM':.025,'actualConnectedConservativeProximityGraphGroups':len(groups),'maxNearestComponentAABBGapM':worst,'unattachedGroupNodes':[[j['nodes'][i]['name']for i in g]for g in groups[1:]],'actualEveryComponentInOneConservativeProximityGraph':len(groups)==1}
 rows.append(z);print(r['model'],len(B),len(groups),worst,flush=True)
result={'scope':'Actual independent binary transformed component AABB proximity graph (2.5cm). This can detect detached clusters, but AABB proximity is conservative and not a structural/contact-engineering proof. No source/game/collision/navigation claims.','allConservativeProximityPASS':all(x['actualEveryComponentInOneConservativeProximityGraph']for x in rows),'models':rows};(D/'independent-actual-generic-component-contact-graph-QA.json').write_text(json.dumps(result,indent=2)+'\n');assert result['allConservativeProximityPASS']
