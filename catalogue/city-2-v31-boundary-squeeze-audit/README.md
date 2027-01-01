# Outer-cell face integrity audit: H7–H9 native structural and façade candidates

Pinned current main: 1b237f686e71caf396917d14fcdac81e65257424, exact packed city release 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c.
This is a read-only source QA audit, not another model batch or installed game change. Existing frozen art packages remain untouched. No new geometry GLBs or progress renders. Current H9 inputs were resnapshotted after working changes; exact input file hashes are captured and verified unchanged at finalization.

## Result — no additional placement hold triggered
* 5,639/5,639 exact active source identity references; 2,163 distinct stock rows across 100 native cells.
* 4,717 placement records, of which 1,619 are outer-cell candidates; 330 extracted-but-unplaced face records, 576 material-only source carriers, and 16 explicitly held source faces (not installed or counted as new models).
* 194,937 candidate vertices checked: none beyond the 500m cube by more than 0.0001 m. All actual desktop and phone FAR source positions, paint and normal bytes agree. All 4,314 recorded source local face corner sets match actual native emission bit-exact, and all 3,984 available constrained candidate corner sets match bit-exact. 5,047 raw per-box source hashes independently match current source.
* Priority large banks: 966 5062 placements; 280 2287 and 238 2554 placements. No affected candidate face or whole structural mesh in these or other inspected packs.
* **16 actual squeezed face holds** correctly detected and already omitted from group2663 candidates; eight stable source owners, maximum in-plane/source-corner displacement 1.264360 m. The 16 other selected faces (1/5 on these same rows) individually retain actual cell corners bit-exact. No suspect duplicate geometry and no newly discovered hold.

## Why this matters
The current src/page/cells.ts Cells.make path joins each cell in local coordinates and then calls src/draw/in-cube.ts squeeze(mesh.pos, mesh.at) for outer horizontal cells. This clamps points over the +/-250 m boundary or vertical 0..500m cube to its face. A raw joinMesh([box],...,at) does NOT apply this postprocess; the original face normal/paint channels and emitted corner ordering remain, but some adjacent corners are altered. Comparing nominal OBB or raw per-box hash alone does not verify the actual drawable polygon.

The audit reconstructs the current pinned Cells and for each needed native cell calls Cells.make with real desktop and phone FAR masks. The exact owner identity is matched by cell, source row, stable piece, current active index, group, center/half, rotation (identity aliases normalized), paint and raw mesh hash when available. Actual cell-local pos slices (24 vertices/box in stock order) are compared against raw local joinMesh positions, normals, tint/window/own paint bytes and phone vs desktop. Source receipts and candidate corners are compared directly to the actual emitted face. Whole-box records compare all six faces. Vertex extents separately check every published fitted placement vertex; material-only aliases are not geometry replacements. For older world-coordinate-only records the matching tolerance is 0.1 mm, and newer local corner proofs are checked bit-exact. This verifies a geometry boundary condition only, not all possible live animation/dressing, material appearance, texture, hardware budgets or GPU behavior.

## Integration rules (do not undo existing holds)
1. Before building/replacing geometry, reconstruct actual Cells.make source buffers using the same far admission mask/origin as the runtime. Slice the exact owner face corner positions and validate both desktop and phone. Do not trust raw joinMesh extent as the final drawable geometry.
2. If any affected face differs by squeeze, retain that original stock emitted face and its paint/window identity. For whole replacement systems (trusses, piers), hold the entire stable source owner if any of its source fragments/face triangles changed or is near/covered; do not insert partial seams. The eight group2663 siblings are legitimate separate unmodified faces only; do not broaden a face-specific material/geometry remap to a whole-box replacement.
3. A future explicitly clipped-face fit must triangulate from the true stock emitted triangles, not merely re-clamp an already generated inward/recess mesh. Clamp can change one corner of a rotated quad and break planar UV assumptions. Rebuild guards on the exact post-squeeze source triangle mapping, retain original per-corner window/own/tint and normal bytes where applicable, constrain vertices inside the source envelope and cube, and validate exact stock apertures, no seam, positive-area winding and both tiers. If that fails, keep stock. No automatic remap or geometry change is needed for the currently audited packages.
4. Recheck the exact current main source and placement hash before live integration because source may evolve after this pin. Do not count previously held/nontarget faces as remastered or infer live appearance from these checks.

## Files
- source-input-snapshot.json: exact package input hashes, explicit earlier source holds and candidate scene coverage.
- audit-refs.json.gz: compact immutable QA inputs from placements/targets/renderer carrier and prior hold queue.
- boundary-audit-summary.json and boundary-audit-ledger.json.gz: complete current source output and per-reference corner/attribute checks.
- existing-boundary-holds.csv: every verified previously omitted squeeze face.
- squeeze-incident-ledger.json.gz: exact raw and drawn local corners, changed axes and extents for already held faces and their exact selected siblings.
- boundary-holds.json.gz: additional hold list, empty for this exact source and input snapshot.
- current-boundary-status.csv and final-validation.json: concise coverage counts and final unchanged input verification.

Reproduce with Python prepare.py ROOT PACKAGE, current source native Node24 audit.mjs GAME RELEASE PACKAGE (CITY2_THREE_DIR and CITY2_NODE_MODULES as in the preceding source art batches), then Python finalize.py PACKAGE ROOT. Requires actual frozen placement/target files and pinned packed release. No raw full scene buffers retained.
