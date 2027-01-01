"""Compare exact binary and translation/axis-scale normalized geometry to available historical independent receipts."""
import json,glob,sys
from pathlib import Path
p,root=map(Path,sys.argv[1:3]);cur=json.load(open(p/'current-normalized-geometry.json'));c=cur['coffin4972-worker']['files'];G=set();B=set();fpaths=[]
for f in sorted(glob.glob(str(root/'nd2-v31-hour*-root/publish/glb-independent.json'))+glob.glob(str(root/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue/city-2-v31-hour*-review/glb-independent.json'))):
 if '-hour16-' in f:continue
 d=json.load(open(f));fpaths.append(str(Path(f).relative_to(root)))
 for k,v in d.items():
  if k=='_audit':continue
  for r in v['files']:
   if 'normalized_geometry_sha256' in r:G.add(r['normalized_geometry_sha256'])
   B.add(r['sha256'])
rec={'priorReceipts':fpaths,'priorDistinctGeometry':len(G),'priorDistinctBinary':len(B),'currentDistinctGeometry':len(c),'geometryOverlaps':[r['file'] for r in c if r['normalized_geometry_sha256'] in G],'binaryOverlaps':[r['file'] for r in c if r['sha256'] in B]};print(rec);assert not rec['geometryOverlaps'] and not rec['binaryOverlaps'];(p/'prior-glb-nondup-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
