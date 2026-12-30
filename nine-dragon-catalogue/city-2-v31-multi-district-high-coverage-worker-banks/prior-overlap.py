"""Require unique residual owner/cell/native hash, no H11 or prior selected overlap."""
from pathlib import Path
import sys,json,gzip,hashlib
P,workspace=map(Path,sys.argv[1:3]);q=json.load(gzip.open(P/'source-owner-queue.json.gz'))
hist=workspace/'nd2-v31-hour13-root/publish/ranked-remaining-46-lens-owners.json.gz'
held=workspace/'nd2-v31-hour13-root/publish/prior-selected-owner-holds.json.gz'
def sig(r):return (str(r.get('piece')),r.get('cell'),r.get('meshHash',r.get('nativeMeshHash',r.get('nativeHash'))))
S={sig(r):r for r in q};H={sig(r):r for r in json.load(gzip.open(hist)) if str(r['group']) in {'2092','6486','2539','164','2079','2652','482','2693','2316','2656','2093','473'} and r['status']=='conditional-worker-guard'}
assert len(S)==len(q) and set(S)==set(H)
assert all(not any(H[k]['priorCoverage'][name] for name in ('geometry','materialOnly','physicalLegacyHold','stableOwnerHold','targetHold')) for k in S)
pathlist=sorted((workspace/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue').glob('*/placements.json.gz'))+sorted(workspace.glob('nd2-v31-hour10-*/publish/placements.json.gz'))+sorted(workspace.glob('nd2-v31-hour11-*/publish/placements.json.gz'))+sorted(workspace.glob('nd2-v31-hour12-*/publish/placements.json.gz'))+sorted(workspace.glob('nd2-v31-hour13-*/publish/placements.json.gz'))
hits=[];checked=[]
for f in pathlist:
 d=json.load(gzip.open(f))
 if not isinstance(d,list):continue
 count=0
 for r in d:
  if not isinstance(r,dict):continue
  s=r.get('source',r)
  if not isinstance(s,dict):continue
  if sig(s) in S:hits.append({'path':str(f),'key':sig(s)})
  count+=int(s.get('piece') is not None and s.get('cell') is not None)
 checked.append({'file':str(f.relative_to(workspace)),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'explicitPhysicalRecords':count})
assert not hits,hits
(P/'prior-nonoverlap-receipt.json').write_text(json.dumps({'sourceQueue':'c777584d63f8e92212804b5e46917b432ac9e795 / nine-dragon-catalogue/city-2-v31-hour13-review/ranked-remaining-46-lens-owners.json.gz','previousExactGroupRows':len(H),'selectedRows':len(S),'previousKnownGeometryOrTargetHoldOverlap':0,'previousPhysicalManifestExactSignatureOverlap':len(hits),'priorPhysicalManifestsChecked':checked,'priorOwnerHoldLedgerSHA256':hashlib.sha256(held.read_bytes()).hexdigest(),'scope':'Stable owner/cell/native mesh hash across committed prior 46-lens residual queue and exact prior physical manifest arrays. No prior selected or material-only candidate overwritten; no claims regarding unmapped legacy ledgers.'},indent=2)+'\n')
print('checked',len(checked),'prior geometry manifest arrays, zero exact overlap')
