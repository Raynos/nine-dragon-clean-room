from pathlib import Path
import gzip,json,hashlib,sys
P=Path(sys.argv[1]);base=Path(sys.argv[2])
q=json.load(gzip.open(P/'source-owner-queue.json.gz'))
S={(str(r['piece']),r['cell'],r['nativeMeshHash']) for r in q};assert len(S)==len(q)
paths=list((base/'nd2-v31-hour10-root/art-prior').glob('**/placements.json.gz'))+list(base.glob('nd2-v31-hour10-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour11-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour12-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour13-*/publish/placements.json.gz'))+list(base.glob('nd2-v31-hour14-*/publish/placements.json.gz'))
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
(P/'prior-nonoverlap-receipt.json').write_text(json.dumps({'priorArt':'c777584d63f8e92212804b5e46917b432ac9e795','selected':len(S),'exactPhysicalSignatureOverlaps':len(hits),'manifests':seen},indent=2)+'\n')
print('independent prior fit nonoverlap',len(seen),len(hits))

held=base/'nd2-v31-hour14-root/publish/prior-selected-owner-holds.json.gz'
H=json.load(gzip.open(held));assert not {r['piece'] for r in q}&set(H)
receipt=json.load(open(P/'prior-nonoverlap-receipt.json'));receipt.update(conservativePriorHeldOwnerOverlap=0,priorOwnerHoldLedgerSHA256=hashlib.sha256(held.read_bytes()).hexdigest());(P/'prior-nonoverlap-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
