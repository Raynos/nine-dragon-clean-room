# City 2 / V3.1 / New Tower — six existing upper courses

**Source:** `977ced6e4e7b61dfa7da2e5b0990efd216524ace`, real packed city release 878defec. These are five architectural far-face remaster designs for actual housing group **2700** above y=400; no new skyline building. Existing layout, roof surfaces, close geometry, worker aperture identities, interactions, egress and collision are untouched. This is a candidate asset handoff only, **not live game integration**.

## Designs and exact scope

- Drum spoke colonnade: a deep elongated vertical shear-channel / recessed ridge.
- Shadow transfer cornice: a horizontally folded transfer course with an asymmetric stepped return.
- Diagonal patina pleat: a folded diagonal solid field.
- Ashlar shoulder coffer: nested inward stepped ring and center coffer.
- Stepped copper crown: sloping upper casing and deeper lower return, on existing terminal tiers only.

All 156 current source housing OBBs match exact row, cell, active source piece index, center, half, rotation, paint phase/own and stock native geometry. 282 target surfaces include all 156 outward faces plus 126 actual camera-facing tangent candidates. Native current CityFronts/Passages independently enumerated 290 packed fronts on 144 owners, with 3,183 closed addresses, 3,191 holes, 1,877 attachments and 9 walk bays overall; counts are not unique models. The fitted subset guards 1,500 exact raw/clipped hole-address identities, 1,115 fixture identities and every phase-correct nominal opening, rim/bounce, shutter, balcony, cooler, hood, washing, pipe and overlapping worker guard. No roof triangulation changed. See actual receipts for final geometry retained/held counts and material area.

## Constrained source-cell geometry

The initial strip-grid mesh added many coplanar boundary vertices and moved a handful of exact source-camera protected samples. It was **not promoted**. The current trial reconstructs each face using the real far cell-local vertices directly from `Cells.make`; the four outer corners are byte-exact and never split. Earcut covers the original plane minus rectangular protected-by-design recess openings; the five distinct sculpted pocket profiles share those four-corner rims. Each candidate vertex remains within the original OBB. Every nonplanar triangle is contained by a safe pocket, independent rectangle checks verify nominal and raw/clipped actual guards, and the renderer-coordinate handoff preserves source identity. Unresolved camera-sensitive geometry is forcibly replaced by its exact stock plane in final placements, not just flagged for a consumer to notice.

The five GLBs are representative exact native-face exports. Their embedded textures are a CPU material proxy with warm limestone, patina-concrete, copper, and phase-aligned four-storey shadow courses. Material is applied only to opaque guard-excluded texels with smooth transitions back to the original base; guarded texels and original lamp contribution remain byte-identical. GLB count is **five unique designs**, not hundreds of repeated face fits. `placements.json.gz` includes actual per-face mesh data, original owner identity and continuous UV, cell-local origin and vertices, and final screen-holds. All art is reversibly proposed. For runtime integration, use the original face plane and analytic continuous source coordinate; **do not** round inserted vertex paint coordinates to a Uint8 or let relief normals change the original house/lot/household identity. `native-coordinate-handoff.json` records a lower-bound buffer estimate, not measured GPU costs.

## Evidence

`01-new-tower-upper-native-lens.jpg`: fixed authored Golden Mills camera, original/trial current source native raster, same crop and exposure. `02-hanging-village-upper-native-lens.jpg`: fixed authored Hanging Village camera, same methodology. Both are *offline source CPU projection* with an approximate stock procedural color and window/light proxy; actual district dressing, atmospheric/live TSL/GPU runtime and camera gameplay were not captured. Exact native current source geometry and camera positions are used, no invented buildings. The paired current source lens receipts report actual candidate-source first-hit changes and protected pixel comparisons. They describe the final shared retained geometry after conservative source-camera holds; no scene-scale aesthetic approval implied.

Proof files: `source-receipt.json` verifies exact native current owner extraction and 7 actual source cell corner checks; `worker-receipt.json` records direct current packed fronts and Passages; `constrained-topology-receipt.json` compares initial strip-grid and constrained geometry candidate triangles; `fit-receipt.json` records final retained source fit; `screen-hold-receipt.json` documents each held geometry identity; `material-receipt.json` records selected opaque-only field treatment; `independent-validation.json` verifies final exact source identities, world OBB and local coordinates, continuous guard bounds, positive geometry winding, embedded valid GLB/PNG and normal alignment.

## Reproduce

Use the pinned main tree, exact packed `city.gz` release, current frozen New Tower queue and authored route lenses supplied by the parent hourly audit. Install the project's compatible dependencies. Set `CITY2_THREE_DIR` to Three's actual package dir and `CITY2_NODE_MODULES` to the dependency dir with Rapier. Run Node24 with `--experimental-transform-types`:
1. `extract.mjs PIN CITY.GZ PUBLISH WORK QUEUE.GZ ROUTE_LENSES.JSON faces`; `worker-guards.mjs PIN CITY.GZ PUBLISH WORK QUEUE.GZ`. 
2. `python build.py PUBLISH WORK PRIOR_OR_CURRENT_SOURCE_AREA_RANK_DIR`; `python retriangulate.py PUBLISH WORK`; `python material-treatment.py PUBLISH WORK`.
3. Build `raster-in-place.cpp` (C++17 -O3). For each lens, run extract in `scene <lens>` mode with ND2_W=1280 ND2_H=800. Raster stock, run `append-candidate.py`, raster trial with ND2_RASTER_TRIAL_LIST set to the geometrically retained candidate IDs, then run `shade.py`. Hold any geometry affecting protected source-camera samples, repeat and verify both lenses. Only the final exact source-camera guarded geometry is retained.
4. `python finalize.py PUBLISH WORK FINAL_HOLD_ID_ARRAY.JSON`, then `python validate.py PUBLISH WORK`. Do not use the initial strip topology counts as final installed geometry; the source fit receipt distinguishes all scopes.

No changes to main or gameplay are included in this directory.
