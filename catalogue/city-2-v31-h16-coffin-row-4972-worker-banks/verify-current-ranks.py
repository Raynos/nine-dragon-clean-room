"""Replay source-ranked non-overlap and current H16 exact queue receipt."""
import gzip,json,hashlib,sys
from pathlib import Path
p,prior,cur=map(Path,sys.argv[1:4])
a=json.load(gzip.open(p/'source-owner-queue.json.gz'));ids={str(r['piece']) for r in a}
f=prior/'prior-selected-owner-holds.json.gz';f2=prior/'candidate-native-coverage.json.gz';h=json.load(gzip.open(f));d=json.load(gzip.open(f2))
overlap={k:(ids&{str(x[0]) for x in d[k]}) for k in ('exact','physicalOnly','heldOnly')}
assert not set(h)&ids and not any(overlap.values()),overlap
(p/'prior-stable-owner-hold-receipt.json').write_text(json.dumps({'selected':len(ids),'priorStableHoldCount':len(h),'priorStableHoldSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'priorCoverageSHA256':hashlib.sha256(f2.read_bytes()).hexdigest(),'stableOverlaps':0,'priorGeometryOrMaterialOrHeldStableOverlaps':0},indent=2)+'\n')
f=cur/'ranked-remaining-68-lens-owners.json.gz'
current=[r for r in json.load(gzip.open(f)) if str(r['group'])=='4972']
key=lambda r:(r['cell'],r['piece'],r['row'],r['pieceIndex'],r['nativeMeshHash'])
assert {key(x) for x in current}=={key(x) for x in a}
cl=all(not any(r['priorCoverage'][k] for k in ('geometry','materialOnly','targetHold','physicalLegacyHold','stableOwnerHold')) for r in current);assert cl
(p/'current-rank-exact-join-receipt.json').write_text(json.dumps(dict(rankSource='Fresh H16 68-lens residual queue',queueSHA256=hashlib.sha256(f.read_bytes()).hexdigest(),currentRows=len(current),joinedRows=len(a),clearFAR=sum(r['clearFAR'] for r in current),clearFARwall=sum(r['clearFARwall'] for r in current),exactNativePhysicalRowAndMeshMatches=len(a),currentPriorCoverageClear=cl),indent=2)+'\n')
print('Current source residual queue matches',len(current),'rows')
