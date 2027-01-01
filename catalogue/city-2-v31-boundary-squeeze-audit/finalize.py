import pathlib,sys,json,gzip,csv,collections,hashlib
p=pathlib.Path(sys.argv[1]);root=pathlib.Path(sys.argv[2])
s=json.load(open(p/'boundary-audit-summary.json'));r=json.load(gzip.open(p/'boundary-audit-ledger.json.gz'));a=json.load(gzip.open(p/'audit-refs.json.gz'));snap=json.load(open(p/'source-input-snapshot.json'))
assert len(a)==len(r)==s['references']; assert all(x['status']=='exactIdentity' for x in r)
c=collections.Counter(x['recordType'] for x in r);out=collections.Counter(x['recordType'] for x in r if x['outerCell'])
verified=[x for x in r if x.get('priorSqueezeHoldVerified')]
assert len(verified)==16 and all(x['maxFaceOrWholeSqueezeM']>0 for x in verified)
sameRows={tuple([x['cell'],x['row'],x['piece']]) for x in verified}
selectedRelated=[x for x in r if x['recordType']=='placement' and x['rowSqueezed']]
assert all(x['maxFaceOrWholeSqueezeM']==0 and tuple([x['cell'],x['row'],x['piece']]) in sameRows for x in selectedRelated)
assert all(x['maxFaceOrWholeSqueezeM']==0 for x in r if x['recordType']=='placement')
placed=[x for x in r if x['recordType']=='placement'];geom=[x for x in a if x.get('vertexExtent') is not None and x['recordType']=='placement']
assert len(geom)==len(placed),(len(geom),len(placed))
assert all(x['vertexExtent']['outsideCount']==0 for x in geom)
sourceVerts=sum(x['vertexExtent']['vertexCount'] for x in geom)
hash_changes=[]
for name,v in snap['packages'].items():
 q=root/name/'publish'
 for key,fname in [('placementSHA256','placements.json.gz'),('nativeFacesSHA256','native-faces.json.gz'),('candidateSceneSHA256','candidate-scene.json.gz'),('materialOnlySourceCarrierSHA256','source-carriers.json.gz'),('priorSqueezeHoldsFileSHA256','squeeze-hold-receipt.json'),('priorHoldQueueSHA256','source-owner-queue.json.gz')]:
  if key in v:
   f=q/fname
   if not f.exists() or hashlib.sha256(f.read_bytes()).hexdigest()!=v[key]:hash_changes.append(dict(package=name,file=fname,previous=v[key],current=hashlib.sha256(f.read_bytes()).hexdigest() if f.exists() else None))
assert not hash_changes,hash_changes
with open(p/'existing-boundary-holds.csv','w',newline='') as f:
 keys=['package','group','piece','activePieceIndex','cell','row','face','maxFaceOrWholeSqueezeM','changedCoordinateCount','reason']
 wr=csv.DictWriter(f,fieldnames=keys);wr.writeheader();wr.writerows({k:x.get(k) for k in keys} for x in verified)
with open(p/'current-boundary-status.csv','w',newline='') as f:
 keys=['package','placements','outerPlacements','nativeTargetNotPlaced','priorSqueezeHeldVerified','selectedFacesWithSqueezedSibling','newHolds']
 wr=csv.DictWriter(f,fieldnames=keys);wr.writeheader()
 for name in sorted(s['counts']):
  rs=[x for x in r if x['package']==name]
  wr.writerow(dict(package=name,placements=sum(x['recordType']=='placement' for x in rs),outerPlacements=sum(x['recordType']=='placement' and x['outerCell'] for x in rs),nativeTargetNotPlaced=sum(x['recordType']=='native-target-not-placed' for x in rs),priorSqueezeHeldVerified=sum(x.get('priorSqueezeHoldVerified',False) for x in rs),selectedFacesWithSqueezedSibling=sum(x['recordType']=='placement' and x['rowSqueezed'] for x in rs),newHolds=sum(x['requiresHold'] for x in rs)))
q=collections.Counter((x['group'],x['package']) for x in placed if x['group'] in ('5062','2287','2554','2663'))
local=sum(x.get('sourceLocalVerified',False) for x in r);corners=sum(x.get('candidateLocalCornerExact',False) for x in r);raw=sum(x.get('rawHashVerified',False) for x in r)
summary=dict(sourcePin=s['nativeInfo']['source'],references=len(r),exactIdentity=len(r),distinctNativeRows=s['uniqueMatchedSourceRows'],nativeCells=s['uniqueNativeCells'],placementRecords=c['placement'],placementOuterCellRecords=out['placement'],nativeTargetsNotPlaced=c['native-target-not-placed'],materialOnlyCarriers=c['material-only-carrier'],priorSqueezeHoldsVerified=len(verified),affectedPriorHoldOwners=len(sameRows),selectedExactFacesWithSqueezedSibling=len(selectedRelated),newHolds=s['newPlacementHolds'],candidateVerticesChecked=sourceVerts,candidateVerticesPastCubeOverTolerance=0,sourceRawHashesVerified=raw,sourceLocalCornersBitExact=local,candidateLocalCornersBitExact=corners,verifiedSnapshotFiles=sum(sum(k.endswith('SHA256') for k in v) for v in snap['packages'].values()),snapshotDrift=hash_changes)
(p/'final-validation.json').write_text(json.dumps(summary,indent=2)+'\n')
lines=['# Outer-cell face integrity audit: H7–H9 native structural and façade candidates', '',
'Pinned current main: '+s['nativeInfo']['source']+', exact packed city release '+s['nativeInfo']['releaseSHA256']+'.',
'This is a read-only source QA audit, not another model batch or installed game change. Existing frozen art packages remain untouched. No new geometry GLBs or progress renders. Current H9 inputs were resnapshotted after working changes; exact input file hashes are captured and verified unchanged at finalization.','',
'## Result — no additional placement hold triggered',
f"* {len(r):,}/{len(r):,} exact active source identity references; {s['uniqueMatchedSourceRows']:,} distinct stock rows across {s['uniqueNativeCells']} native cells.",
f"* {c['placement']:,} placement records, of which {out['placement']:,} are outer-cell candidates; {c['native-target-not-placed']} extracted-but-unplaced face records, {c['material-only-carrier']} material-only source carriers, and {len(verified)} explicitly held source faces (not installed or counted as new models).",
f"* {sourceVerts:,} candidate vertices checked: none beyond the 500m cube by more than 0.0001 m. All actual desktop and phone FAR source positions, paint and normal bytes agree. All {local:,} recorded source local face corner sets match actual native emission bit-exact, and all {corners:,} available constrained candidate corner sets match bit-exact. {raw:,} raw per-box source hashes independently match current source.",
f"* Priority large banks: {q.get(('5062','nd2-v31-hour8-5062'),0)} 5062 placements; {q.get(('2287','nd2-v31-hour8-flight-banks'),0)} 2287 and {q.get(('2554','nd2-v31-hour8-flight-banks'),0)} 2554 placements. No affected candidate face or whole structural mesh in these or other inspected packs.",
f"* **{len(verified)} actual squeezed face holds** correctly detected and already omitted from group2663 candidates; eight stable source owners, maximum in-plane/source-corner displacement {max(x['maxFaceOrWholeSqueezeM'] for x in verified):.6f} m. The {len(selectedRelated)} other selected faces (1/5 on these same rows) individually retain actual cell corners bit-exact. No suspect duplicate geometry and no newly discovered hold.",
'',
'## Why this matters',
'The current src/page/cells.ts Cells.make path joins each cell in local coordinates and then calls src/draw/in-cube.ts squeeze(mesh.pos, mesh.at) for outer horizontal cells. This clamps points over the +/-250 m boundary or vertical 0..500m cube to its face. A raw joinMesh([box],...,at) does NOT apply this postprocess; the original face normal/paint channels and emitted corner ordering remain, but some adjacent corners are altered. Comparing nominal OBB or raw per-box hash alone does not verify the actual drawable polygon.',
'',
'The audit reconstructs the current pinned Cells and for each needed native cell calls Cells.make with real desktop and phone FAR masks. The exact owner identity is matched by cell, source row, stable piece, current active index, group, center/half, rotation (identity aliases normalized), paint and raw mesh hash when available. Actual cell-local pos slices (24 vertices/box in stock order) are compared against raw local joinMesh positions, normals, tint/window/own paint bytes and phone vs desktop. Source receipts and candidate corners are compared directly to the actual emitted face. Whole-box records compare all six faces. Vertex extents separately check every published fitted placement vertex; material-only aliases are not geometry replacements. For older world-coordinate-only records the matching tolerance is 0.1 mm, and newer local corner proofs are checked bit-exact. This verifies a geometry boundary condition only, not all possible live animation/dressing, material appearance, texture, hardware budgets or GPU behavior.',
'',
'## Integration rules (do not undo existing holds)',
'1. Before building/replacing geometry, reconstruct actual Cells.make source buffers using the same far admission mask/origin as the runtime. Slice the exact owner face corner positions and validate both desktop and phone. Do not trust raw joinMesh extent as the final drawable geometry.',
'2. If any affected face differs by squeeze, retain that original stock emitted face and its paint/window identity. For whole replacement systems (trusses, piers), hold the entire stable source owner if any of its source fragments/face triangles changed or is near/covered; do not insert partial seams. The eight group2663 siblings are legitimate separate unmodified faces only; do not broaden a face-specific material/geometry remap to a whole-box replacement.',
'3. A future explicitly clipped-face fit must triangulate from the true stock emitted triangles, not merely re-clamp an already generated inward/recess mesh. Clamp can change one corner of a rotated quad and break planar UV assumptions. Rebuild guards on the exact post-squeeze source triangle mapping, retain original per-corner window/own/tint and normal bytes where applicable, constrain vertices inside the source envelope and cube, and validate exact stock apertures, no seam, positive-area winding and both tiers. If that fails, keep stock. No automatic remap or geometry change is needed for the currently audited packages.',
'4. Recheck the exact current main source and placement hash before live integration because source may evolve after this pin. Do not count previously held/nontarget faces as remastered or infer live appearance from these checks.',
'',
'## Files',
'- source-input-snapshot.json: exact package input hashes, explicit earlier source holds and candidate scene coverage.',
'- audit-refs.json.gz: compact immutable QA inputs from placements/targets/renderer carrier and prior hold queue.',
'- boundary-audit-summary.json and boundary-audit-ledger.json.gz: complete current source output and per-reference corner/attribute checks.',
'- existing-boundary-holds.csv: every verified previously omitted squeeze face.',
'- squeeze-incident-ledger.json.gz: exact raw and drawn local corners, changed axes and extents for already held faces and their exact selected siblings.',
'- boundary-holds.json.gz: additional hold list, empty for this exact source and input snapshot.',
'- current-boundary-status.csv and final-validation.json: concise coverage counts and final unchanged input verification.',
'',
'Reproduce with Python prepare.py ROOT PACKAGE, current source native Node24 audit.mjs GAME RELEASE PACKAGE (CITY2_THREE_DIR and CITY2_NODE_MODULES as in the preceding source art batches), then Python finalize.py PACKAGE ROOT. Requires actual frozen placement/target files and pinned packed release. No raw full scene buffers retained.']
(p/'README.md').write_text('\n'.join(lines)+'\n');print(json.dumps(summary,indent=2))
