import sys,pathlib,json,gzip,hashlib,collections,csv
P=pathlib.Path(sys.argv[1]);R=pathlib.Path(sys.argv[2]);W=pathlib.Path(sys.argv[3]);reg=pathlib.Path(sys.argv[4])
load=lambda n:json.load(gzip.open(P/n) if n.endswith('.gz') else open(P/n))
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw=load('current-native-ranked-rows.json.gz');refs=load('current-ranked-refs.json.gz');final=load('observed-source-reconciliation.json.gz');queue=load('ranked-remaining-source-owners.json.gz')
d=load('reconciliation-receipt.json');s=load('source-receipt.json')
assert len(s['lenses'])==14
assert all(sha(R/l['rankFile'])==l['rankSHA256'] for l in s['lenses'])
assert all(sha(W/p)==h for p,h in d['priorFileSHA256'].items())
assert all(sha(reg/p)==h for p,h in d['registerSHA256'].items())
assert len(raw)==len(final)==d['nativeRows']
def sig(r):return json.dumps([r['cell'],r['row'],r['piece'],r['pieceIndex'],r['group'],r['center'],r['half'],r['rot'],r['paint'],r['was'],r['nativeMeshHash']],sort_keys=True)
assert len({sig(r) for r in final})==len(final)
assert {sig(r) for r in raw}=={sig(r) for r in final}
def refkey(r,o):return json.dumps([r['cell'],r['row'],str(r['piece']),r['group'],r['center'],r['half'], r['paint']['as'] if isinstance(r['paint'],dict) else r['paint'],o['lens'],o['pixels'],o['wallPixels'],o['nearCell'],o['possibleCards130'],o['possibleCards90'],o['skyline']],sort_keys=True)
allrefs=collections.Counter(refkey(r,r) for r in refs);joined=collections.Counter(refkey(r,a) for r in final for a in r['observations'])
assert allrefs==joined and not d['rankUnjoined']
for r in final:
 cs=[a for a in r['observations'] if not a['nearCell'] and not a['possibleCards130'] and not a['skyline']]
 assert sum(a['pixels'] for a in cs)==r['clearFAR'];assert sum(a['wallPixels'] for a in cs)==r['clearFARwall']
lookup={sig(r):r for r in final}
for r in queue:
 assert r==lookup[sig(r)] and r['clearFAR']>0 and r['far'] and r['phone'] and not r['nativeHoldReasons'] and not r['mappedGeom'] and not r['mappedTargetHold']
 assert r['status']=='ready-opaque-vertical' or r['status'].startswith('conditional')
 if r['status']=='ready-opaque-vertical':
  assert r['clearFARwall']>0 and r['workerViewsOwnerOnly']==0 and r['paint']['as'] in (16,18,19,21,38)
rank=load('ranked-groups.json')
def metric(q):
 return q.get('samples:ready-opaque-vertical',0)+.55*q.get('samples:conditional-worker-guard',0)+.1*q.get('samples:conditional-horizontal-top',0)+.3*q.get('samples:conditional-material-guard',0)
assert all(abs(q['priorityScore']-round(metric(q),1))<1e-6 for q in rank)
assert all(a['priorityScore']>=b['priorityScore'] for a,b in zip(rank,rank[1:]))
g=collections.Counter(r['rankGroup'] for r in queue)
status=collections.Counter(r['status'] for r in queue)
result=dict(lenses=14,nativeRows=len(raw),allRankReferences=len(refs),exactRankReferencesMatched=sum(joined.values()),rankGroupQueueRows=len(queue),groupQueueCount=len([k for k in g if k.startswith('group:')]),ungroupedQueueCount=len([k for k in g if not k.startswith('group:')]),queueStatus=dict(status),checkedPreviousFiles=len(d['priorFileSHA256']),currentRegisterShards=len(d['registerSHA256']),noDuplicateNativeSignatures=True,noPriorGeometryOrTargetRowsInReadyQueue=True,noNativeHoldsInQueue=True,sourceFirstHitTotalsMatch=True)
(P/'independent-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
top=[q for q in rank if q['group'].startswith('group:')][:30]
columns=['rank','group','priorityScore','clearFAR','clearFARwall','rawSampledRows','samples:prior-geometry','samples:prior-target-held','samples:ready-opaque-vertical','samples:conditional-worker-guard','samples:conditional-horizontal-top','samples:conditional-material-guard','mappedMaterialSamples','remainingPaintSamples','remainingLenses']
with open(P/'top30-covered-gap.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=columns,extrasaction='ignore');w.writeheader()
 for i,q in enumerate(top):w.writerow({**q,'rank':i+1,'remainingPaintSamples':json.dumps(q['remainingPaintSamples'],separators=(',',':')),'remainingLenses':json.dumps(q['remainingLenses'],separators=(',',':'))})
