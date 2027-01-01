"""Fresh H23 optional runtime only. Verify immutable H22 input and actual exact four failed physical face IDs."""
import pathlib,sys,json,gzip,hashlib,collections
P,E,prior,C,G=map(pathlib.Path,sys.argv[1:6]);h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();read=lambda p:json.load(open(p));load=lambda p:json.load(gzip.open(p))
assert h(C/'package-sha256.txt')=='9e5712b8bd9ae730d3806f4a27edcc15b6505d735ff02c66ac0957debf61541d'
assert h(G/'package-sha256.txt')=='cb729d162fcc6ec9e9949cb134c5dee77df4bb7c12d091477d849e549e612d07'
r=read(C/'runtime-screen-holds-receipt.json');assert h(prior/'placements.json.gz')==r['effectiveRuntimeOnlyPlacementsSHA256']
proposal=read(G/'h23-minimal-native-hold-proposal.json');trace=read(G/'actual-gpu-goodnight-guard-failure-trace.json');assert proposal['traceReceiptSHA256']==h(G/'actual-gpu-goodnight-guard-failure-trace.json')
s=load(C/'current-housing-source.json.gz');ss={(x['piece'],x['cell']):x for x in s}
holds={(r['piece'],r['cell'],r['face']):r for r in proposal['H23ProposedRuntimeOnlyFaceHolds']};assert len(holds)==4
fit=load(prior/'placements.json.gz');seen=set();rows=[]
for x in fit:
 a=x['source'];k=(a['piece'],a['cell'],a['face'])
 if k not in holds:continue
 z=holds[k];native=ss[(a['piece'],a['cell'])];assert native['nativeHash']==z['nativeMeshSHA256']==a['meshHash'] and native['nth']==a['row']==z['nativeNth']
 assert a['group']==z['group'] and len(x['pockets'])==z['pocketsHeld'] and not x.get('geometryHeld') and not x.get('screenGeometryHeld')
 x['screenGeometryHeld']=True;x['H23ActualProtectedInteriorRGBHold']=True;seen.add(k);rows.append(z)
assert seen==set(holds) and sum(z['pocketsHeld'] for z in rows)==8
out=E/'placements.json.gz';out.write_bytes(gzip.compress(json.dumps(fit,separators=(',',':')).encode(),mtime=0))
(P/'runtime-screen-holds-receipt.json').write_text(json.dumps({'sourcePin':proposal['sourcePin'],'H22FrozenCPUManifestSHA256':h(C/'package-sha256.txt'),'H22FrozenGPUManifestSHA256':h(G/'package-sha256.txt'),'H22EffectivePriorPlacementSHA256':h(prior/'placements.json.gz'),'H22PriorRuntimeFullFaceHolds':r['holds'],'H23AdditionalRuntimeFullFaceHolds':rows,'H23AdditionalPhysicalPocketsHeld':8,'H23TotalH22AndH23RuntimeFacesHeld':r['heldPhysicalFaces']+4,'H23TotalH22AndH23RuntimePocketsHeld':r['priorPhysicalPocketsHeld']+8,'effectiveRuntimeOnlyPlacementsSHA256':h(out),'scope':'Exact four H23 full-face fallback matched to immutable actual H22 protected color failures. No frozen H22 files modified.'},indent=2)+'\n')
print('H23 four exact runtime face holds, 8 pockets, source',proposal['sourcePin'])
