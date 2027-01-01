"""Conservative whole-owner coverage and source-screen priorities, never installation metrics."""
from pathlib import Path
import gzip,json,collections,hashlib,sys
P=Path(sys.argv[1])
owners=json.load(gzip.open(P/'source-owner-queue.json.gz'))
plan={x["source"]["piece"]:x for x in json.load(gzip.open(P/"selected-current-anchor-plan.json.gz"))}
faces=json.load(gzip.open(P/'placements.json.gz'))
by=collections.defaultdict(list)
for f in faces:by[str(f['source']['piece'])].append(f)
out=[]
for q in owners:
 s=by[str(q['piece'])]
 assert len(s)==4
 phys=[x for x in s if x['pockets'] and not x.get('screenGeometryHeld')]
 hold=[x for x in s if not x['pockets']]
 design={f['design'] for f in s};assert len(design)==1
 out.append({'piece':q['piece'],'row':q['row'],'cell':q['cell'],'sourceMeshHash':q['nativeMeshHash'],'paintPhase':q['paint']['as'],'center':q['center'],'half':q['half'],
 'stockScreenFAR':plan[q['piece']]['maxFreshStockWallPixels'],'stockScreenFARwall':plan[q['piece']]['maxFreshStockWallPixels'],'design':next(iter(design)),'geometryFaceIds':[x['id'] for x in phys],'stockPlaneFaceIds':[x['id'] for x in hold],
 'wholeOwnerStatus':'fitted inward relief with all untouched stock faces retained' if phys else 'no physically admissible pocket; stock geometry retained',
 'pockets':sum(len(x['pockets']) for x in phys),'pocketSurfaceM2':sum((z-x)*(w-y)*f['areaM2'] for f in phys for x,y,z,w in f['pockets']),'addedTriangles':sum(len(f['triangles'])-2 for f in phys)})
out.sort(key=lambda r:-r['stockScreenFAR'])
totals={'exactOwners':len(out),'geometryOwners':sum(bool(r['geometryFaceIds']) for r in out),'geometryScreenScopeFAR':sum(r['stockScreenFAR'] for r in out if r['geometryFaceIds']),'geometryScreenScopeFARwall':sum(r['stockScreenFARwall'] for r in out if r['geometryFaceIds']),'stockOnlyOwners':sum(not r['geometryFaceIds'] for r in out),'pockets':sum(r['pockets'] for r in out),'pocketSurfaceM2':sum(r['pocketSurfaceM2'] for r in out),'addedTriangles':sum(r['addedTriangles'] for r in out)}
d={'sourceMain':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','placementSHA256':hashlib.sha256((P/'placements.json.gz').read_bytes()).hexdigest(),'coverage':totals,'owners':out,'scope':'H22 exact current source stock owner maximum single-view first-hit footprint is a preselection opportunity; sums across owner maxima are not unique pixels in one view; exact current source rejoin and fresh contextual camera raster receipts are separate. It is not the number of changed pixels or installed or remastered buildings. Physical geometry candidate owners require separate native shader/engine/memory/visibility approval.'}
(P/'owner-status.json').write_text(json.dumps(d,indent=2)+'\n')
print(json.dumps(totals,indent=2))
