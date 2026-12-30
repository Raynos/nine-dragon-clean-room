"""Freeze only the camera-safe constrained face variants; held geometry reverts to exact original source plane.
Representative GLBs then regenerated with final selected opaque material."""
from pathlib import Path
import sys,json,gzip,numpy as np,collections,struct,hashlib,math
P,W=map(Path,sys.argv[1:3]);bad=set(json.load(open(sys.argv[3])));floatHolds=set(json.load(open(P/'world-float-hold-ids.json'))) if (P/'world-float-hold-ids.json').exists() else set();rows=json.load(gzip.open(P/'placements.json.gz'));sources={r['id']:r for r in json.load(gzip.open(P/'native-faces.json.gz'))['targets']};fit=json.load(open(P/'fit-receipt.json'));hold=[]
precaution=set(json.load(open(P/'precautionary-owner-hold-ids.json'))) if (P/'precautionary-owner-hold-ids.json').exists() else set()
oldfit='initialStripTopologyDesigns' in fit
oldholds={x['faceId']:x for x in json.load(open(P/'screen-hold-receipt.json'))['holds']} if oldfit else {}
assert set(oldholds).issubset(bad)
counters=collections.defaultdict(collections.Counter)
for r in rows:
 s=sources[r['id']];count=counters[r['design']];count.update(sourceFaces=1,sourceAreaM2=r['areaM2'],initialConstrainedTriangles=len(r['triangles']),initialGeometryCandidates=bool(r['pockets']))
 if r['id'] in oldholds:
  assert not r['pockets'];hold.append(oldholds[r['id']])
 elif r['id'] in bad:
  assert r['pockets'];hold.append({'faceId':r['id'],'source':r['source'],'design':r['design'],'rejectedPockets':len(r['pockets']),'rejectedPocketM2':sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']),'rejectedTriangles':len(r['triangles']),'reason':('World-space float32 removed positive triangle area or winding; exact stock outward plane retained; material still opaque masked.' if r['id'] in floatHolds else 'Precautionary whole-source owner geometry rollback: sibling face showed one protected source sample mismatch.' if r['id'] in precaution else 'One or more exact current source-lens protected first-hit samples moved/changed under constrained candidate. Exact stock outward plane retained; material still opaque masked.')})
  V=np.asarray(r['vertices'][:4]);F=np.array([[0,1,2],[0,2,3]]);flip=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])@np.asarray(r['normal'])<0;F[flip]=F[flip,::-1]
  r.update(screenGeometryHeld=True,vertices=r['vertices'][:4],verticesLocal=r['verticesLocal'][:4],triangles=F.tolist(),uv=[[0,0],[1,0],[1,1],[0,1]],pockets=[],maxInwardDepth=0.)
 count.update(screenHolds=bool(r.get('screenGeometryHeld')),retainedGeometryFaces=bool(r['pockets']),retainedPockets=len(r['pockets']),retainedPocketM2=sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']),finalTriangles=len(r['triangles']),finalAddedTriangles=len(r['triangles'])-2)
 assert len(r['vertices'])>=4
assert len(hold)==len(bad)
(P/'screen-hold-receipt.json').write_text(json.dumps({'holds':hold,'scope':'Source-camera exact aperture guard failures held, stock geometry retained. No shader mask or game state changed.'},indent=2)+'\n')
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),compresslevel=9))
if not oldfit:fit['initialStripTopologyDesigns']=fit['designs'];fit['initialStripAddedTriangles']=fit['addedOutwardTriangles']
fit['designs']={k:dict(v) for k,v in counters.items()};fit['screenGeometryHolds']=len(bad-floatHolds-precaution);fit['precautionaryOwnerGeometryHolds']=len(precaution);fit['worldFloatGeometryHolds']=len(floatHolds);fit['allGeometryHolds']=len(bad);fit['retainedGeometryFaces']=sum(c['retainedGeometryFaces'] for c in counters.values());fit['retainedPockets']=sum(c['retainedPockets'] for c in counters.values());fit['retainedPocketM2']=sum(c['retainedPocketM2'] for c in counters.values());fit['addedOutwardTriangles']=sum(c['finalAddedTriangles'] for c in counters.values());fit['finalOutwardTriangles']=sum(c['finalTriangles'] for c in counters.values());fit['topology']='four exact original native cell-local corners; constrained plane holes plus up to thirteen distinct relief pocket profiles, rejected screen-sensitive geometry replaced by original plane';fit['selectedMaterial']='up to thirteen family-specific source-fitted opaque relief fields; opaque-only; transition around original aperture union. Candidate visual proof, not live game.';fit['materialReceipt']=json.load(open(P/'material-receipt.json'))
(P/'fit-receipt.json').write_text(json.dumps(fit,indent=2)+'\n')
# Render payload includes genuine geometry only, one representative per distinct profile. Choose strongest safe exact fit after final holds.
code=(P/'build.py').read_text();exec(code[code.index('def glb('):code.index('def bake(')]);reps=[]
whole_count=collections.Counter(str(r['piece']) for r in json.load(gzip.open(P/'source-owner-queue.json.gz')))
for name in counters:
 subset=[r for r in rows if r['design']==name and r['pockets'] and whole_count[str(r['source']['piece'])]==1]
 if not subset:continue
 rep=max(subset,key=lambda r:sum((c-a)*(d-b)*r['areaM2'] for a,b,c,d in r['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'faceId':rep['id'],'source':rep['source'],'design':name,**glb(rep,path)})
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
# Lower-bound data cost only. Existing native integer byte coordinate cannot encode inserted per-vertex fractional source coordinates.
new=sum(len(r['verticesLocal'])*19+len(r['triangles'])*3*4 for r in rows if r['pockets']);base=sum(4*19+2*3*4 for r in rows if r['pockets']);extraCoord=sum(len(r['verticesLocal'])*8 for r in rows if r['pockets'])
(P/'native-coordinate-handoff.json').write_text(json.dumps({'source':fit['source']['source'],'sourceGeometryBytesOnRetainedFaces':base,'candidateGeometryBytesOnRetainedFaces':new,'geometryDeltaBytesUnpaddedLowerBound':new-base,'analyticFloat2SourceCoordinateAdditionalBytesIfPerVertex':extraCoord,'actualGPUBufferCost':None,'instructions':['Preserve exact original cell-relative origin and original source piece/row/cell identity before selecting a far face. Current groups5054/5061/5055/2673/1739 phase remains the stock paint.as, never new art alias.', 'Reconstruct continuous no/across from original source face stock coordinate endpoints and source plane UV; do not pass rounded uint8 source coordinate at new vertices. Use original source-plane normal and reconstructed position for shader lot, along, gap and household identity. Physical relief normal affects lighting only.', 'Near, worker fronts, roof tops, collision and walk/egress remain stock. Held face record is already exact source plane; never reintroduce the rejected pocket geometry.', 'Renderer admission, near/far switch, native light state and real GPU capacity/timing still need integration testing. The geometry estimate is unpadded pos3f,nrm4b,paint3b,indexU32, excludes actual storage/metadata.']},indent=2)+'\n')
print('FROZEN',fit['retainedGeometryFaces'],'geometry faces',fit['retainedPockets'],'pockets',fit['retainedPocketM2'],'m²',fit['addedOutwardTriangles'],'additional outward triangles','screen holds',len(bad))
