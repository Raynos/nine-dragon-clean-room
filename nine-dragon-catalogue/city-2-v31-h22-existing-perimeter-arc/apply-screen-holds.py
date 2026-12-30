"""Hold complete source faces globally after strict first-hit protected/off-target failures.
Keep original CPU candidate file intact and produce effective placements for re-packing.
"""
import pathlib,json,gzip,hashlib,sys
P=pathlib.Path(sys.argv[1]);raw=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);paths=[pathlib.Path(x)for x in sys.argv[4:]]
a=json.load(gzip.open(raw));H=set();receipts=[]
for path in paths:
 r=json.load(open(path));assert all(x['offTargetMoveSamples']==0 for x in r['rows']),'Off-target source movement requires independent diagnosis and conservative hold (not automatically attributed)'
 hits={(v['owner'],v['cell'],v['face']) for q in r['rows']for v in q['failedFaces']};H|=hits;receipts.append({'path':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'failedExactFaces':sorted(hits)})
seen=set();changes=[]
for x in a:
 f=x['source'];k=(f['piece'],f['cell'],f['face'])
 if k in H:
  assert x['pockets'] and not x.get('geometryHeld'),k
  x['screenGeometryHeld']=True;x['H22RuntimeOnlyScreenHold']=True;seen.add(k);changes.append({'piece':k[0],'cell':k[1],'face':k[2],'priorPhysicalPockets':len(x['pockets']),'priorPocketM2':x['pocketM2'],'reason':'strict current native source protected first-hit movement; restore complete stock source face'})
assert seen==H
out.write_bytes(gzip.compress(json.dumps(a,separators=(',',':')).encode(),mtime=0))
r={'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','originalCPUPlacementSHA256':hashlib.sha256(raw.read_bytes()).hexdigest(),'effectiveRuntimeOnlyPlacementsSHA256':hashlib.sha256(out.read_bytes()).hexdigest(),'screenReceipts':receipts,'heldPhysicalFaces':len(seen),'priorPhysicalPocketsHeld':sum(x['priorPhysicalPockets']for x in changes),'priorPocketM2Held':sum(x['priorPocketM2']for x in changes),'holds':changes,'effectiveCandidateOwners':len({x['owner']for x in a if x['pockets']and not x.get('screenGeometryHeld')}),'effectiveCandidateRadialFaces':sum(bool(x['pockets'])and not x.get('screenGeometryHeld',False)for x in a),'effectivePockets':sum(len(x['pockets'])for x in a if not x.get('screenGeometryHeld')),'effectivePocketM2':sum(x['pocketM2']for x in a if not x.get('screenGeometryHeld'))}
(P/'runtime-screen-holds-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
