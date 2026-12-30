"""Conservative source selection check against earlier committed candidate ledgers and H10 queue."""
from pathlib import Path
import sys,json,gzip,hashlib,collections
P,priorRoot,priorReview,previousPath=map(Path,sys.argv[1:5]);q=json.load(gzip.open(P/'source-owner-queue.json.gz'));historical=json.load(gzip.open(priorReview/'ranked-remaining-21-lens-owners.json.gz'))
def sig(r):return (str(r.get('piece')),r.get('cell'),r.get('meshHash',r.get('nativeMeshHash',r.get('nativeHash'))))
S={sig(x):x for x in q};H={sig(x):x for x in historical if str(x['group'])=='4931'}
assert set(S)<=set(H) and len(S)==len(q)
assert all(not any(H[k]['priorCoverage'][v] for v in ('geometry','materialOnly','physicalLegacyHold','targetHold')) for k in S)
held=json.load(open(P/'prior-shape-hold.json'))+json.load(open(P/'prior-material-hold.json'))
assert set(H)==set(S)|{sig(x) for x in held};assert not set(S)&{sig(x) for x in held}
pathlist=sorted(priorRoot.glob('*/placements.json.gz'))+sorted(previousPath.glob('nd2-v31-hour10-*/publish/placements.json.gz'))
hits=[];checked=[]
for f in pathlist:
 d=json.load(gzip.open(f))
 if not isinstance(d,list):continue
 b=f.read_bytes();count=0
 for r in d:
  if not isinstance(r,dict):continue
  s=r.get('source',r)
  if not isinstance(s,dict):continue
  if sig(s) in S:hits.append({'path':str(f),'key':sig(s)})
  count+=int(s.get('piece') is not None and s.get('cell') is not None)
 checked.append({'file':str(f),'sha256':hashlib.sha256(b).hexdigest(),'explicitPhysicalRecords':count})
assert not hits,hits
(P/'prior-nonoverlap-receipt.json').write_text(json.dumps({'sourceQueue':'d1aac27845bc2ae3e56907731877351ca0425def / nine-dragon-catalogue/city-2-v31-hour10-review/ranked-remaining-21-lens-owners.json.gz','previousExactGroupRows':len(H),'selectedRows':len(S),'heldNonBoxArch':1,'heldMaterialOnlyRows':10,'previousKnownGeometryOrTargetHoldOverlap':0,'previousPhysicalManifestExactSignatureOverlap':len(hits),'priorPhysicalManifestsChecked':checked,'scope':'Stable owner/cell/native mesh hash across published prior 21-lens residual queue and explicit prior physical manifest arrays. No prior selected or material-only candidate overwritten; no claims regarding unmapped legacy ledgers.'},indent=2)+'\n')
print('checked',len(checked),'prior geometry manifest arrays, zero exact overlap')
