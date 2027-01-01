"""Replay source-ranked non-overlap and current H16 exact queue receipt."""
import gzip,json,hashlib,sys
from pathlib import Path
p,prior,cur=map(Path,sys.argv[1:4])
a=json.load(gzip.open(p/'source-owner-queue.json.gz'));ids={str(r['piece']) for r in a}
f=prior/'prior-selected-owner-holds.json.gz';f2=prior/'candidate-native-coverage.json.gz';h=json.load(gzip.open(f));d=json.load(gzip.open(f2))
overlap={k:(ids&{str(x[0]) for x in d[k]}) for k in ('exact','physicalOnly','heldOnly')}
assert not set(h)&ids and not any(overlap.values()),overlap
(p/'prior-stable-owner-hold-receipt.json').write_text(json.dumps({'selected':len(ids),'priorStableHoldCount':len(h),'priorStableHoldSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'priorCoverageSHA256':hashlib.sha256(f2.read_bytes()).hexdigest(),'stableOverlaps':0,'priorGeometryOrMaterialOrHeldStableOverlaps':0},indent=2)+'\n')
f=prior/'ranked-remaining-68-lens-owners.json.gz'
priorRank=[r for r in json.load(gzip.open(f)) if str(r['group'])=='1060' and r['status']=='conditional-worker-guard']
key=lambda r:(r['cell'],r['piece'],r['row'],r['pieceIndex'],r['nativeMeshHash'])
assert {key(x) for x in priorRank}=={key(x) for x in a}
cl=all(not any(r['priorCoverage'][k] for k in ('geometry','materialOnly','targetHold','physicalLegacyHold','stableOwnerHold')) for r in priorRank);assert cl
ledger=cur/'current-native-ledger.json.gz';current=json.load(gzip.open(ledger))['rows'];native={key(r):r for r in current}
assert all(key(r) in native for r in a)
for r in a:
 n=native[key(r)]
 for k in ('center','half','rot','paint','was','far','phone','group'): assert r[k]==n[k],(r['piece'],k)
(p/'current-rank-exact-join-receipt.json').write_text(json.dumps(dict(rankSource='Verified H16 final 68-lens residual queue + exact H17 current native ledger',priorRankSHA256=hashlib.sha256(f.read_bytes()).hexdigest(),currentNativeLedgerSHA256=hashlib.sha256(ledger.read_bytes()).hexdigest(),priorRows=len(priorRank),joinedCurrentRows=len(a),clearFAR=sum(r['clearFAR'] for r in priorRank),clearFARwall=sum(r['clearFARwall'] for r in priorRank),exactNativePhysicalRowAndMeshMatches=len(a),priorCoverageClear=cl),indent=2)+'\n')
print('H16 source residual queue matches H17 current native ledger',len(a),'rows')
