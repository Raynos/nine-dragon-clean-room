"""Summarize frozen source-fitted geometry, independent proofs and exact model counts."""
from pathlib import Path
import json,gzip,hashlib,sys,collections
P=Path(sys.argv[1]);J=lambda f:json.load(open(P/f));source='854c5ef61bb0f3c9c8b8d782481c63d98c72c081';prior='a9661b51d450db75c55106e60e96a5152adf9b15'
reps=J('representatives.json');fit=J('fit-receipt.json');owner=J('owner-status.json')['coverage'];reg=J('current-register-guard-receipt.json');front=J('worker-receipt.json');phone=J('phone-corner-receipt.json');dup=J('prior-glb-nondup-receipt.json');normal=J('current-normalized-geometry.json')['_audit'];valid=J('independent-validation.json');world=J('world-float-receipt.json');gate=J('final-screen-gate.json');maker=J('worker-source-admission-receipt.json');queue=J('prior-plan-actual-closed-key-parity.json')
assert gate['allPassed'] and world['nonPositiveWorldWinding']==0 and len(reps)==len(list(P.glob('*.glb')))==normal['glb_count']
models=[]
for r in reps:
 s=r['source'];models.append({'design':r['design'],'file':r['file'],'sourcePiece':s['piece'],'sourceGroup':s['group'],'exactSourceRow':s['row'],'cell':s['cell'],'triangles':r['triangles'],'sha256':r['sha256'],'status':'Source-fitted closed candidate, not game installed'})
(P/'asset-index.json').write_text(json.dumps({'sourceCommit':source,'actualUniqueCompleteModels':len(reps),'wholeCityInstallationCount':0,'distinctSourceFitRows':owner['exactOwners'],'physicalGeometryRows':owner['geometryOwners'],'guardedWindowAddresses':reg['exactClosedAddressGuards'],'models':models},indent=2)+'\n')
groups=', '.join(sorted({str(r['group']) for r in json.load(gzip.open(P/'source-owner-queue.json.gz'))}))
rows=[
'# H22 / Cross-district existing source housing and support remaster',
f'Current native main source `{source}`; prior published art `{prior}`. Exact existing source physical owners across groups {groups}. No new layout, skyline substitutes, installed game claim, near/collision or roof-top changes.',
'',
'## Candidate scope and complete models',
f'- {owner["exactOwners"]} exact original owners selected from H22 selected actual current large visible source queue (15 alternative high-visible stock owners, 1 original ordinal128 Swallow tower, 11 broad fallback original owners), all independently rejoined to current source row and pieceIndex; current native mesh identity preserved, no overlap with historical owners. {owner["geometryOwners"]} owners receive actual inward opaque geometric pockets; {owner["stockOnlyOwners"]} retain stock geometry.',
f'- {len(reps)} unique complete closed representative GLBs, {normal["triangles_across_exports"]:,} actual exported triangles; all individually binary and normalized geometry unique, zero overlap vs {dup["priorDistinctGeometry"]} prior geometry hashes. Whole mesh, source stock six faces; distinct families rather than recolors or mere scaled copies. Nonexported families lack safe retained pockets.',
f'- {fit["retainedGeometryFaces"]} exact upright faces retain {fit["retainedPockets"]} inward architectural recesses covering {fit["retainedPocketM2"]:,.3f} m². {fit["finalOutwardTriangles"]:,} final upright triangles vs {fit["stockOutwardTriangles"]} raw native triangles. Bounds, outer vertices and stock top/bottom exact; {phone["existingTopAreaM2"]:,.3f} m² original top surfaces maintained. {phone["cornerMatches"]} exact desktop+phone full stock meshes compared.',
f'- {front["matchedOwners"]}/{front["ownersExpected"]} original native worker owners, {front["fronts"]} real packed fronts, {front["clippedBays"]} actual clipped bays, {front["actualHoles"]} protected holes, {front["hungFixtures"]} actual hung fixtures, {front["walk"]} walk bays, {front["cutBands"]} source cut bands. {reg["exactClosedAddressGuards"]} exact closed original window/balcony addresses from current 22 register shards protected, {reg["previouslyInGuardSet"]} overlap with H21. These are addresses protected, not window GLBs or windows remastered.',
f'- Current actual Painted → Fronts.stands → Maker.in source admission matches {maker["exactNoCoverArchiveClippedMatches"]} native clipped bays with no covers. Open-ready covers yield {maker["openCoverAdmittedBays"]} admitted bays; per-owner cover states are recorded. All {queue["exactOwnerKeySetParity"]} per-owner closed key hashes byte-identical to planned exact source associations. Geometry cannot force inactive/near fronts to render.',
f'- {fit["screenGeometryHolds"]} captured source-lens sensitive face IDs held globally at exact original plane. Guarded actual and nominal apertures/fixture union remains untouched. Current authored source lens values independently rederived exactly at current main. Any candidate faces with local float precision failures remain stock (see constrained-topology receipt).',
'',
'## Actual complete candidate GLB families','', '| File | Current source piece / group | Triangles |','|---|---:|---:|']
for m in sorted(models,key=lambda x:x['file']):
 rows.append(f'| {m["file"]} | {m["sourcePiece"]} / {m["sourceGroup"]} | {m["triangles"]:,} |')
rows+=['',
'## Matching source-camera evidence (not gameplay)',
'CPU native source geometry and exact current authored source cameras or same-current-authored-eye reaims (target only changed). Simplified source-color stock phase with guarded opaque proxy material and proxy lamp texture; no actual game renderer, changing weather, dressed scene, animation, collision or performance claim. All tested reaims preserve the actual current source eye and hero and retain full stock near/far frustum context; target only changes. Complete exported GLB stock/candidate boards render genuine geometry, not AI concept art.',
'',
'| Camera | RGB changed ≥8/255 | Physical inward samples | Protected samples exact |',
'|---|---:|---:|---:|']
for g in gate['lenses']:
 rows.append(f'| {g["source"]} | {g["changedPixels"]:,} | {g["geometryPixels"]:,} | {g["protectedPixels"]:,} |')
rows+=['','Source layout and identities remain stock. All candidate fill is physically within original outward envelope; stock material UV semantic must be reconstructed analytically using original cell-local source surface position and source phase/owner. Do not quantize new vertices to a single stock byte coordinate; never modify near, collision, worker aperture or roof-top output. Candidate subset independent validation is not runtime mounting authorization.']
(P/'README.md').write_text('\n'.join(rows)+'\n')
files=[]
for f in sorted(P.iterdir()):
 if f.is_file() and f.name!='package-manifest.json':
  files.append({'file':f.name,'size':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
(P/'package-manifest.json').write_text(json.dumps({'source':source,'artBase':prior,'finalPlacementSHA256':hashlib.sha256((P/'placements.json.gz').read_bytes()).hexdigest(),'fileCountExcludingManifest':len(files),'bytesExcludingManifest':sum(f['size'] for f in files),'files':files},indent=2)+'\n')
print('Frozen',len(reps),'complete models;',owner['geometryOwners'],'geometry owners;',len(files),'files')
