from pathlib import Path
import json,gzip,sys,collections
import numpy as np
p=Path(sys.argv[1]); bad=set()
for f in (p/'final-views').glob('*/bad-geometry-ids.json'):
 bad.update(json.load(open(f)))
old=json.load(gzip.open(p/'placements.json.gz')); holds=[]
for r in old:
 if r['id'] not in bad or not r['pockets']:continue
 C=np.asarray(r['vertices'][:4]);F=np.array([[0,1,2],[0,2,3]])
 flip=np.cross(C[F[:,1]]-C[F[:,0]],C[F[:,2]]-C[F[:,0]])@np.asarray(r['normal'])<0;F[flip]=F[flip,::-1]
 holds.append({'id':r['id'],'source':r['source'],'reason':'Actual real current source camera exact protected RGB/light/position sample differs with optional geometry; entire original face restored.', 'removedPockets':len(r['pockets']),'removedM2':sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets'])})
 r.update(pockets=[],vertices=r['vertices'][:4],verticesLocal=r['verticesLocal'][:4],triangles=F.tolist(),uv=[[0,0],[1,0],[1,1],[0,1]],maxInwardDepth=0.,screenGeometryHeld=True,actualNonplanarGuardTests=0)
(p/'placements.json.gz').write_bytes(gzip.compress(json.dumps(old,separators=(',',':')).encode(),mtime=0))
h=p/'screen-hold-receipt.json'
prior=json.load(open(h))['holds'] if h.exists() else []
h.write_text(json.dumps({'holds':prior+holds,'scope':'Whole exact source face held when actual matched source aperture guard fails; only opaque material remains candidate. No relaxation.'},indent=2))
print('held this pass',len(holds),'all',len(prior)+len(holds),'remaining physical',sum(bool(r['pockets']) for r in old),'pockets',sum(len(r['pockets']) for r in old))
