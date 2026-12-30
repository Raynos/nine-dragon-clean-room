from pathlib import Path
import gzip,json,numpy as np,collections,sys,hashlib
P,W=map(Path,sys.argv[1:3])
q=json.load(gzip.open(P/'source-owner-queue.json.gz'));old=json.load(gzip.open(P/'prior-residual-queue.json.gz'))
f=json.load(gzip.open(P/'placements.json.gz'));src=json.load(gzip.open(P/'native-faces.json.gz'))['targets']
owner=lambda r:(r['cell'],str(r['piece']),tuple(r['center']),tuple(r['half']),json.dumps(r['rot'] or {'x':0,'y':0,'z':0,'w':1},sort_keys=True),json.dumps(r['paint'],sort_keys=True))
# Source rows independently match prior exact residual queue. These were marked as never prior mapped/held.
assert {owner(r) for r in q}.issubset({owner(r) for r in old});held=json.load(gzip.open(P/'held-whole-source-owners.json.gz'));assert len(q)+sum(len(x["rankedRows"]) for x in held)==len(old);assert not {r['piece'] for r in q}&{r['piece'] for r in held}
assert all(not any(r['priorCoverage'][k] for k in ('geometry','materialOnly','targetHold','physicalLegacyHold')) for r in q)
qmap={owner(x):x for x in q}; assert len(qmap)==len(q)
for r in src:
 a=qmap[owner(r)]
 assert a['row']==r['row'] and a['pieceIndex']==r['activePieceIndex'] and a['nativeMeshHash']==r['meshHash']
groups=collections.defaultdict(lambda:collections.Counter());ids=collections.defaultdict(set);mids=collections.defaultdict(set);geomids=collections.defaultdict(set)
for r in f:
 g=str(r['source']['group']);o=owner(r['source']);x=np.load(W/f"face-{r['id']:03}.npz");d=np.any(x['stock']!=x['trial'],axis=2)
 a=groups[g];a.update(faces=1,stockHeldUnknownWorker=int(r['geometryHeld']),geometryFaces=bool(r['pockets']),pockets=len(r['pockets']),changedMaterialFaces=bool(d.any()),changedTexels=int(d.sum()),changedM2=float(d.mean()*r['areaM2']),changedGeometryM2=sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']))
 ids[g].add(o)
 if d.any():mids[g].add(o)
 if r['pockets']:geomids[g].add(o)
result={'priorArt':'e66b50ebe76eb0f3140e6f002fae9450166ef941','priorQueue':'nine-dragon-catalogue/city-2-v31-hour14-review/ranked-remaining-46-lens-owners.json.gz','priorExcerptSHA256':hashlib.sha256((P/'prior-residual-queue.json.gz').read_bytes()).hexdigest(),'priorRows':len(old),'wholeSourceHeldOwners':len(held),'currentNativeRows':len(q),'currentUniqueStableSourceOwners':len({str(r['piece']) for r in q}),'priorMappedOverlap':0,'exactSourceMeshHashRejoins':len(q),'actualMappedOwners':sum(len(mids[g]|geomids[g]) for g in ids),'geometryOwners':sum(len(geomids[g]) for g in ids),'materialOwners':sum(len(mids[g]) for g in ids),'fullyHeldOwners':sum(len(ids[g]-(mids[g]|geomids[g])) for g in ids),'groups':{g:{**v,'exactOwners':len(ids[g]),'actualMappedOwners':len(mids[g]|geomids[g]),'geometryOwners':len(geomids[g]),'materialOwners':len(mids[g]),'fullyHeldOwners':len(ids[g]-(mids[g]|geomids[g]))} for g,v in groups.items()},'scope':'Only rows marked exact residual uncovered in prior committed 46-lens nonduplication audit and independently joined to current native physical signature+hash; not a count of unique architectural designs, windows remastered, installations or game-ready live production.'}
geomStable={str(v[1]) for g,z in geomids.items() for v in z};matStable={str(v[1]) for g,z in mids.items() for v in z};allStable={str(r['piece']) for r in q};result.update(actualMappedUniqueSourceOwners=len(geomStable|matStable),geometryUniqueSourceOwners=len(geomStable),materialOnlyUniqueSourceOwners=len(matStable-geomStable),fullyHeldUniqueSourceOwners=len(allStable-(geomStable|matStable)))
(P/'coverage-receipt.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
