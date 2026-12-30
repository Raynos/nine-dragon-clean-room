"""Independent verification of combined final receipt set and frozen-input custody."""
import sys,json,gzip,hashlib
from pathlib import Path
P,WP,OP=map(Path,sys.argv[1:4]);f=json.load(open(P/'input-receipt.json'));hold=set(json.load(open(P/'combined-holds.json'))['ids'])
for path,obj in [(WP,f['workerIndependentPackageSHA256']),(OP,f['opaqueIndependentPackageSHA256'])]:
 for name,sha in obj.items():assert hashlib.sha256((path/name).read_bytes()).hexdigest()==sha,(path,name)
worker={r['id']:r for r in json.load(gzip.open(WP/'placements.json.gz'))};opaque={1000+i:r for i,r in enumerate(json.load(gzip.open(OP/'placements.json.gz')))}
receipts=[]
for tag in ['square-from-above','masks','residual-627']:
 c=json.load(open(P/(tag+'-camera.json')));r=json.load(open(P/(tag+'-receipt.json')))
 assert c['nativeInfo']['source']==f['sourcePin'] and c['matchedSourceOwners']==210
 assert set(c['explicitHeldIDs'])==set(r['explicitHoldIDs'])==hold
 assert len(set(c['markedWorkerFaces'])&set(c['markedOpaqueOwners']))==0
 assert r['workerProtectedRGBAndGeometryMismatches']==0 and r['opaqueHorizontalMismatches']==0 and r['offTargetRawSourceMismatches']==0 and r['offTargetRGBMismatches']==0
 assert len(set(c['markedWorkerFaces'])-hold)==r['admittedWorkerFaces']
 assert len(set(c['markedOpaqueOwners'])-hold)==r['admittedOpaqueOwners']
 wf=[worker[i] for i in (set(c['markedWorkerFaces'])-hold) if worker[i]['pockets'] and not worker[i].get('screenGeometryHeld')]
 op=[opaque[i] for i in (set(c['markedOpaqueOwners'])-hold)]
 receipts.append({**r,'actualWorkerReliefFaces':len(wf),'actualWorkerReliefPockets':sum(len(x['pockets']) for x in wf),'actualOpaqueWholeGeometryOwners':len(op),'wholeOwnerDynamicHoldCount':len(c['wholePieceBlocked']),'explicitAdditionalWorkerFaceHoldCount':len([i for i in hold if i<1000]),'explicitAdditionalOpaqueOwnerHoldCount':len([i for i in hold if i>=1000]),'workerCandidateTriangleDelta':sum(len(x['triangles'])-2 for x in wf),'opaqueCandidateTriangleDelta':sum(x['candidateTriangles']-x['stockTriangles'] for x in op)})
out={'source':f['sourcePin'],'nativeExactOwners':210,'workerAndOpaqueStablePieceOverlap':0,'newModels':0,'inputSHA256Unchanged':True,'finalExplicitHeldIDs':sorted(hold),'receipts':receipts,'allFinalCameraGuardAndOffTargetChecksExact':True,'scope':'Final combined independent render-only proof of the frozen worker and opaque source geometry sets. Counts are source owner, face, and projected samples, not game installations or new models.'}
(P/'final-union-verification.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
