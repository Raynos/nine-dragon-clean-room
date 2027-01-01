"""Build final reproducible handoff and per-design index from exact validation receipts."""
from pathlib import Path
import json,gzip,sys,hashlib,collections
from PIL import Image
P=Path(sys.argv[1]);load=lambda name:json.load(open(P/name))
fit=load('fit-receipt.json');cv=load('coverage-receipt.json');val=load('validation-receipt.json') if (P/'validation-receipt.json').exists() else {};rep=load('representatives.json');src=load('source-receipt.json');pg=load('phone-corner-receipt.json');wg=load('worker-receipt.json');rg=load('current-register-guard-receipt.json');wh=load('whole-owner-admission-receipt.json');ft=load('world-float-receipt.json');cf=load('conforming-edge-receipt.json');h=load('screen-hold-receipt.json');rows=json.load(gzip.open(P/'placements.json.gz'))
rby={r['design']:r for r in rep}
designs=[]
for name,x in fit['designs'].items():
 d=[r for r in rows if r['design']==name];g=[r for r in d if r['pockets']]
 model=rby.get(name)
 designs.append({'family':name,'sourceRows':len({(str(r['source']['piece']),r['source']['row'],r['source']['cell']) for r in d}),'stableOwners':len({str(r['source']['piece']) for r in d}),'geometryStableOwners':len({str(r['source']['piece']) for r in g}),'retainedUprightFaces':len(g),'retainedPockets':x['retainedPockets'],'finalOutwardTriangles':x['finalTriangles'],'retainedPocketM2':x['retainedPocketM2'],'model':None if model is None else {'file':model['file'],'sha256':model['sha256'],'triangles':model['triangles'],'nativeMeshHash':model['source']['meshHash'],'sourcePiece':model['source']['piece'],'sourceCell':model['source']['cell'],'dimensionsM':[2*v for v in model['source']['half']],'completeClosedWholeOwner':True}})
models=[]
for model in rep:
 name=model['design'];d=[r for r in rows if r['design']==name and r['pockets']];source=model['source']
 models.append({'file':model['file'],'sha256':model['sha256'],'source':{k:source[k] for k in ['piece','group','cell','row','meshHash','center','half','rot','paint']},'dimensionsM':[2*v for v in source['half']],'exampleTriangles':model['triangles'],'closedWatertight':True,'actualGeometryRows':len({(str(r['source']['piece']),r['source']['row'],r['source']['cell']) for r in d}),'distinctStableOwners':len({str(r['source']['piece']) for r in d}),'actualMappedGeometryFaces':len(d),'inwardPocketCount':sum(len(r['pockets']) for r in d),'profile':d[0]['profile'],'scope':'Complete exact existing source-owner fit representative, not production integrated.'})
photos=[]
for f in sorted(P.glob('*.jpg')):
 im=Image.open(f);im.verify();im=Image.open(f)
 photos.append({'file':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'width':im.width,'height':im.height,'scope':('Actual exported GLB stock/candidate orthographic contact sheet, not gameplay' if f.name.startswith('04-') else 'Matched native CPU source-lens render, not gameplay')})
(P/'asset-index.json').write_text(json.dumps({'sourceMain':src['source']['source'],'priorArt':cv['priorArt'],'pin':src['source']['source'],'uniqueGLBs':len(rep),'wholeOwnerGLBs':len(rep),'priorQueueRows':cv['priorRows'],'geometryMappedNativeRows':cv['geometryOwners'],'geometryMappedStablePieces':cv['geometryUniqueSourceOwners'],'materialOnlyNativeRows':cv['actualMappedOwners']-cv['geometryOwners'],'materialOnlyStablePieces':cv['materialOnlyUniqueSourceOwners'],'geometryFaces':fit['retainedGeometryFaces'],'totalPockets':fit['retainedPockets'],'models':models,'totalRepresentativeTriangles':sum(r['triangles'] for r in rep),'sourceOwnerRows':cv['currentNativeRows'],'actualMappedRows':cv['actualMappedOwners'],'actualMappedStableOwners':cv['actualMappedUniqueSourceOwners'],'canonicalPlacementRowsFile':'placements.json.gz','designs':designs,'scope':'Distinct recipe families are not distinct physical owners; GLB counts include complete source-fitted owner representatives only; geometry and paint arrays are integration candidates.'},indent=2)+'\n')
(P/'visual-final-receipt.json').write_text(json.dumps({'images':photos,'scope':'Actual source CPU matched diagnostic; simplified stock paint, no live game or runtime beautification proof.'},indent=2)+'\n')
scenes=[]
for f in sorted(P.glob('*-receipt.json')):
 r=json.load(open(f))
 if 'fullFrameSignificantChangePixels' in r:
  assert r['changedOutsideTargetUnionAnyRGB']==r['guardGeometryMismatches']==r['guardLampMismatches']==r['guardRGBSubstantialChanged']==0
  scenes.append((r['source'],r['stockTargetVisiblePixels'],r['fullFrameSignificantChangePixels'],r['recessGeomPixels'],r['guardRGBBitExact']))
 elif 'guardChanged' in r and r.get('source','').startswith('inspection/'):
  assert r['offTargetAnyRGBChange']==r['guardChanged']==0
  scenes.append((r['source'],r['sourceOwnerVisiblePixels'],r['changedPixels'],r['geometryPixels'],r['protectedPixelCount']))
text=f"""# Nine Dragon City V3.1 — Hour 15: existing high-screen terrace, partywall and housing banks

Candidate art handoff, pinned main `{src['source']['source']}` and packed release SHA256 `{src['source']['releaseSHA256']}`. Prior committed art `{cv['priorArt']}`. No new city, no main edits, no runtime integration.

## Exact source inventory
- {wh['exactRankedRows']} residual ranked source rows from groups 136, 2593, 1874, 56, 5044, 2084, 2638, 2681, 5049, 2617, 2081, 2124, 503, 2657, 2109 and 2096, sorted by actual screen evidence in prior 46-lens residual register. All exact full native mesh SHA and complete physical signatures rejoined at fresh pin. Whole-owner gate holds {wh['heldWholeOwners']} stable owners with {wh['heldActualNativeFragments']} actual fragments because not all native fragments were ranked/admissible. No partial source-gate owner substitution.
- {cv['currentNativeRows']} native rows / {cv['currentUniqueStableSourceOwners']} stable source pieces admitted; {fit['sourceFaces']} exact upright native stock surfaces. Current full/desktop FAR/phone FAR matches {pg['cornerMatches']} / {pg['cornerMatches']} with stock top/bottom triangles untouched. {pg['existingTopAreaM2']:.3f} m² original top face area (nominal source faces).
- {wg['matchedOwners']}/{wg['ownersExpected']} exact worker stable owners, {wg['fronts']} fronts, {wg['actualHoles']} existing apertures, {wg['hungFixtures']} hung fixtures, {wg['walk']} walk bays; current register joins {rg['exactClosedAddressGuards']} original closed address identities including {rg['newClosedAddressGuardsVsH14']} novel vs prior guard union. These are protected identities, not new windows.
- Strict stock masks retain phase64–80 nominal and actual raw/clipped worker aperture rectangle union, projected stair/passage walk and hung fixture extents, fixture state/lamp colors. Missing worker data cannot authorize geometry.

## Models / exact placement data
- {len(rep)} fully watertight closed six-face source-owner GLBs; {sum(r['triangles'] for r in rep):,} triangles summed across these distinct exports. Complete representative owner per file; no detached panes or counted single faces. Each representative has full stock upper/lower native planes. Independent prior GLB audit checked 208 H10–H14 exports with zero binary or normalized geometry overlap. The medium-home spine is an exact split-owner placement fit, not an extra counted GLB.
- {cv['actualMappedOwners']} native rows mapped / {cv['actualMappedUniqueSourceOwners']} stable owners, of which {cv['geometryOwners']} native rows / {cv['geometryUniqueSourceOwners']} stable owners have actual inward geometry, {cv['materialOnlyUniqueSourceOwners']} stable owners material-only, and {cv['fullyHeldUniqueSourceOwners']} admitted stable owners completely stock. Geometry source-fit arrays are the primary integration data, not a direct scene swap.
- {fit['retainedGeometryFaces']} native upright faces changed with {fit['retainedPockets']} tapered rectilinear shallow inset pockets covering {fit['retainedPocketM2']:.3f} nominal square metres. {fit['finalOutwardTriangles']:,} final upright triangles vs {fit['stockOutwardTriangles']} stock, adds {fit['addedOutwardTriangles']:,}. Only inward cladding; no expanding envelope, new windows, silhouette change or standalone skyline. Profiles are planar rectangular rings with consistent depth and no diagonal fold.
- {fit['unionProtectedTexels']:,} protected original texture proxy samples bit-exact and {fit['changedOpaqueTexels']:,} opaque-only edited samples.
- {len(h['holds'])} geometry holds ({fit['screenGeometryHolds']} screen failures, {fit['worldFloatGeometryHolds']} Float32, {fit['precautionaryOwnerGeometryHolds']} precautionary siblings), restored to exact source plane; {cf['facesWithStitchedAlignedEdges']} aligned edge faces conformed without adding positions/UV/depth, {cf['trianglesAddedByConforming']} triangles added by conformance. All final {ft['triangles']:,} world Float32 projected triangles positive; min projected double area {ft['minimumProjectedDoubleAreaWorldM2']:.9g} m². Holds are explicit and material remains guarded.

## Matched view validation
Matched actual fixed native camera and explicitly isolated/re-aimed source-group comparisons; exact source eye, stock camera gates and source/candidate same framing, software z-buffered base geometry, simplified stock palette/window/lamp proxy. No gameplay, live GPU shader, atmosphere, dressing or animated scene claims. All final protected geometry, lamp RGB and off-target RGB samples exactly unchanged. A separate labelled orthographic contact sheet renders all actual 12 exported/source GLB pairs with consistent per-pair framing and source textures, not source-lens gameplay.

| Source lens | Stock target pixels | RGB change ≥8 | Geometry samples | Protected exact |
|---|---:|---:|---:|---:|
"""
for a,b,c,d,e in scenes:text+=f'| {a} | {b:,} | {c:,} | {d:,} | {e:,} |\n'
text+="""
The nearest existing housing should continue rendering unchanged in the live system. Whole-city changes are modest in pixel coverage. Models and exact guarded source tables are handoff assets, not proof of actual GPU integration or game performance.

## Reproduction
Use the exact main pin and packed release, native dependency paths `CITY2_THREE_DIR` / `CITY2_NODE_MODULES`, Node transform-types, Python numpy/scipy/PIL and C++17.
```sh
node --experimental-transform-types "$P/rejoin.mjs" "$MAIN" "$CITY" "$P/prior-residual-queue.json.gz" "$P/source-owner-queue-all.json.gz" "$P/current-rejoin-receipt.json"
node --experimental-transform-types "$P/whole-owner-gate.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" faces
node --experimental-transform-types "$P/worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/source-owner-queue.json.gz"
node --experimental-transform-types "$P/phone-corner-check.mjs" "$MAIN" "$CITY" "$P"
python "$P/register-reconcile.py" "$P" CURRENT_H15_REGISTER H14_CUMULATIVE_COVERAGE
python "$P/build.py" "$P" "$W" "$P"
python "$P/retriangulate.py" "$P" "$W"
c++ -O3 -std=c++17 "$P/raster-in-place.cpp" -o "$W/raster"
# initial screen and world Float32 holds included in final-hold-face-ids.json
python "$P/finalize.py" "$P" "$W" "$P/final-hold-face-ids.json"
python "$P/stitch-collinear.py" "$P" "$W"
python "$P/validate.py" "$P" "$W"
python "$P/coverage.py" "$P" "$W"
python "$P/world-float-check.py" "$P"
python "$P/write-holds.py" "$P" "$W"
node --experimental-transform-types "$P/whole-owner-source.mjs" "$MAIN" "$CITY" "$P"
python "$P/export-whole-owners.py" "$P" "$W"
python "$P/validate-whole-owners.py" "$P"
ND2_CONTEXT_LENSES='zone/low-bridge zone/goodnight-bridge zone/hanging-village golden/whole-city inspection/residual-136 inspection/residual-2593 inspection/residual-1874 inspection/residual-2681 inspection/residual-2617 harbour/wide-3000ms harbour/dive-4500ms archive/dive-9000ms' bash "$P/preview.sh" "$P" "$W" "$MAIN" "$CITY"
python "$P/compose-bank-review.py" "$P" "$W"
python "$P/model-contact-sheet.py" "$P" "$W"
python "$P/final-package.py" "$P"
```
Keep stock source box identity, original paint, aperture/lamp and continuous phase coordinates in all future integration. Do not enable candidate relief in near/collision, phone, card-covered or skyline modes. The actual renderer must independently validate timing, memory, shading, transitions and dynamic screen identity.
"""
(P/'README.md').write_text(text)
print('final',len(rep),'models',len(scenes),'views',len(photos),'photos')
