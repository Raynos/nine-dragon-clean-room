"""Check projected winding on all final candidate world float32 triangle triples."""
import numpy as np,json,gzip,sys
from pathlib import Path
P=Path(sys.argv[1]);a=json.load(gzip.open(P/'placements.json.gz'));minarea=float('inf');count=0;bad=[]
for r in a:
 v=np.asarray(r['vertices'],np.float32);f=np.asarray(r['triangles']);cross=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=cross@r['normal'];s=float(n.min());minarea=min(s,minarea);count+=len(f)
 if s<=1e-9:bad.append([r['id'],r['design'],int((n<=1e-9).sum()),s])
assert not bad,bad
(P/'world-float-receipt.json').write_text(json.dumps({'faces':len(a),'triangles':count,'minimumProjectedDoubleAreaWorldM2':minarea,'nonPositiveWorldWinding':0,'explicitWorldFloatHolds':json.load(open(P/'world-float-hold-ids.json')),'scope':'Final actual uploaded world float32 triangle array, all triangles non-degenerate and positive oriented in stock source plane projection.'},indent=2)+'\n')
