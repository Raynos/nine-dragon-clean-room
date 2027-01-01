# Kitchen Line exterior / group 1966
Five source-native, optional facade relief design families for the **existing** Kitchen Line housing bridge, not new skyline buildings. This is an art handoff, not a gameplay or renderer integration. Source main pinned f6f01b61ee46d57aac18016778f1f1360eb7de68. Three housing blocks (314 source-registered closed window/balcony views) and their two actual adjoining concrete foundation pieces are identified by stable source ID and packed row, post-undress cell, active array index, exact center, half extents, paint bytes and original mesh hash. The broad fixed-eye triage had 22 weighted coarse hits (15 Night Market, 6 Flight, 1 Terrace); that is not a visibility or screenshot claim.

| Family | Accepted placements | Meaning |
|---|---:|---|
|01-roof-cornice|20|stepped limestone crown/storm lip|
|02-floor-belt|63|glazed green horizontal course with recessed shadow trim|
|03-pier-rib|27|vertical twin channels on blank seams|
|04-blind-panel|10|terracotta solid masonry accents with capping frame|
|05-foundation|12|stepped dark fascia and broad ceramic ledge|
|Total|132|355 shapes / 3,550 added triangles|

Eight native headless Shape cell batches; 660 deliberately wrong identity checks fail closed. 209 candidate fits rejected via conservative neighboring packed OBB, 745 independently derived per-fragment nominal stock-paint masks preserved along with 314 registered apertures and four additional walking shutters. 355 native passage-approach tests passed against current 289 cuts/334 sills. Worker and native split fragment paint seeds are NOT equivalent and the mismatch is documented, not changed. No existing stock triangle, aperture, room, walkable deck, collision or interaction is replaced. No guaranteed GPU performance/visibility/transition claim. Actual per-batch costs are in mounted-receipt.json; source stock triangle count for the 16 original fragments is 192. Every placement is fail-closed bound to exact source identities: see compressed placements and native records.

The five standalone GLBs are representative local-frame inspections of distinct native models; each uses proxy PBR materials. They were validated both via binary decoding and actual Three GLTFLoader. Per-placement native Shape data rather than duplicated GLBs is the integration path.

The paired photo is an isolated offline model render with coarse stock paint masks reconstructed on the source housing fragments; actual neighboring source pieces only where shown. Same exact source Night Market camera eye, re-aimed toward the selected group, and identical camera/light in both frames. It does not depict complete city geometry, native shader, near/far runtime, or actual gameplay. Do not promote from this photo.

## Reproduce
The scripts in this directory retain their explicit absolute arguments: inspect usage at the file heads. Acquire the exact pinned source tree, original packed release gzip and current worker archive, and native sills/approach register first. Extract, fit, validate against native calls, export GLB, validate loader, mount and verify receipts. The host-local absolute inputs in receipt metadata describe the run; hashes are the binding. Render with Blender headless and compose with Pillow. All activation should be explicit, fail closed and independently measured in native game before use; no main change is proposed.
