from pathlib import Path
import gzip,json,hashlib,sys
P=Path(sys.argv[1]);base=Path(sys.argv[2])
q=json.load(gzip.open(P/'source-owner-queue.json.gz'))
S={(str(r['piece']),r['cell'],r['nativeMeshHash']) for r in q};assert len(S)==len(q)
paths=list((base/'nd2-v31-hour10-root/art-prior').glob('**/placements.json.gz'))+list(base.glob('nd2-v31-hour10-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour11-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour12-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour13-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour14-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour15-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour16-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour17-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour18-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour19-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour20-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour21-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour22-*/publish/placements.json.gz'))
seen=[];hits=[]
for f in sorted(paths):
 d=json.load(gzip.open(f))
 if not isinstance(d,list):continue
 for r in d:
  if not isinstance(r,dict):continue
  r=r.get('source',r)
  if not isinstance(r,dict):continue
  k=(str(r.get('piece')),r.get('cell'),r.get('meshHash',r.get('nativeMeshHash',r.get('nativeHash'))))
  if k in S:hits.append([str(f),k])
 seen.append({'path':str(f.relative_to(base)),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'rows':len(d)})
assert not hits,hits
(P/'prior-nonoverlap-receipt.json').write_text(json.dumps({'priorArt':'H22 frozen historical independent receipt set','selected':len(S),'exactPhysicalSignatureOverlaps':len(hits),'manifests':seen},indent=2)+'\n')
print('independent prior fit nonoverlap',len(seen),len(hits))
