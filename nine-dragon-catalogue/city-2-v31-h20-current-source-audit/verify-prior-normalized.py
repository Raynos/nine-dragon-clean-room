#!/usr/bin/env python3
import pathlib,json,hashlib,sys
r=pathlib.Path(sys.argv[1]);out=r/'publish';d=json.load(open(out/'glb-independent.json'))
cur=[x for k,v in d.items() if not k.startswith('_') for x in v['files']]
prior=[];files=[]
for hour in range(10,20):
 f=r.parent/f'nd2-v31-hour{hour}-root'/'publish'/'glb-independent.json'
 if not f.exists():continue
 s=json.load(open(f));rows=[x for k,v in s.items() if isinstance(v,dict) and not k.startswith('_') and isinstance(v.get('files'),list) for x in v['files'] if 'normalized_geometry_sha256' in x]
 prior.extend(rows);files.append(dict(hour=hour,count=len(rows),sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
ng={x['normalized_geometry_sha256'] for x in prior};nb={x['sha256'] for x in prior}
assert len(ng)==434,(len(ng),len(prior),files)
cg={x['normalized_geometry_sha256'] for x in cur};cb={x['sha256'] for x in cur}
assert len(cg)==len(cur)==len(cb)
assert not cg&ng and not cb&nb
(out/'glb-prior-nondup-receipt.json').write_text(json.dumps(dict(currentCount=len(cur),currentDistinctNormalized=len(cg),priorFiles=len(prior),priorDistinctNormalized=len(ng),normalizedOverlap=[],binaryOverlap=[],sourceReceipts=files,scope='Independent normalized complete representative GLB geometry SHA256 and binary SHA256 across parsable H10–H19 prior root independent ledgers. No LOD/recolor/instance inflation.'),indent=2)+'\n')
print('New distinct',len(cg),'prior distinct',len(ng))
