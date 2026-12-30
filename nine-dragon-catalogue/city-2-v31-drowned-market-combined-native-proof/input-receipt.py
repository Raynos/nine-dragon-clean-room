"""Pin exact independent frozen Hour12 packages. The combined proof adds no new models."""
from pathlib import Path
import hashlib,json,sys,gzip,collections
P,WP,OP=map(Path,sys.argv[1:4])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inputs(F,files):return {f:sha(F/f) for f in files}
wq=json.load(gzip.open(WP/'source-owner-queue.json.gz'))
oq=json.load(gzip.open(OP/'placements.json.gz'))
W={(str(r['piece']),r['cell'],r['nativeMeshHash']) for r in wq};O={(str(r['piece']),r['cell'],r['nativeHash']) for r in oq}
assert len(W)==len(wq)==119 and len(O)==len(oq)==91 and not W&O
assert not {x[0] for x in W}&{x[0] for x in O}
w=inputs(WP,['source-owner-queue.json.gz','native-faces.json.gz','placements.json.gz','worker-guards.json.gz','fit-receipt.json','whole-owner-independent-validation.json','current-register-guard-receipt.json'])
o=inputs(OP,['placements.json.gz','candidate-scene.json.gz','source-native.json.gz','fit-receipt.json','native-tier-corners.json','geometry-independent.json','provenance-validation.json'])
a={'sourcePin':'3770d6fb25b4782e8dafec6c715f1bead824e91c','releaseSHA256':'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c','workerIndependentPackageSHA256':w,'opaqueIndependentPackageSHA256':o,'workerRows':len(W),'opaqueRows':len(O),'duplicateStablePieces':0,'exactPhysicalRowOverlap':0,'totalExistingSourcePiecesCandidateSet':len(O|W),'additionalGLBsOrModels':0,'scope':'This is only a combined actual native CPU source visual proof of separately frozen packages; no new models, no game changes.'}
(P/'input-receipt.json').write_text(json.dumps(a,indent=2)+'\n')
print(a)
