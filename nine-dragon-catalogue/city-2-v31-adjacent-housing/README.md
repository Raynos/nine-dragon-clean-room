# Adjacent housing slabs · source-fitted distant articulation
**Prototype-only handoff; not installed in the game.** This follows the actual native distant geometry for two already-built slabs; no new skyline building, no relocated city structure, no modified source shell, and no game logic or collision changes.

## Exact existing targets
Pinned main `f6f01b61ee46d57aac18016778f1f1360eb7de68`, packed release/hash and front archive/hash in source-receipt.json (620 source dependency blob IDs). Native room cuts and standing roof operations were rerun after the source-native undress mutation.

| Group / stable city piece | Active piece index / row / cell | Source centre (world metres) | Source half-extents (local) | Native windows/balconies | Added fitted modules |
|---|---|---|---|---:|---:|
| 2639 / 21788 | 21642 / 260491 / 1,4,2 | −129.007,270.55,−108.778 | 7.4,20.55,5.75 | 212 | 67 |
| 2649 / 21893 | 21747 / 260596 / 0,5,3 | −219.624,353.75,−18.853 | 6.4,28.75,5.75 | 255 | 50 |

These are the original 41.1m and 57.5m-tall shells, respectively. The previous independent actual-camera native ray census selected these groups with ten weighted samples each across the existing Canyon, Terrace, Title and Flight eyes. A local OBB-only centre-sample check now finds 15 clear of 35 outward-facing sampled candidate centres from the Canyon eye on 21788 and 19 of 22 on 21893 from Terrace. That is a conservative local diagnostic, **not** full-city visibility, live renderer residency, or evidence of on-screen visual quality.

## Five unique models, 117 source-fitted assemblies
- Folded ceramic story belt: six-sided extruded section (20 triangles); 39 placements. Adds strong horizontal architectural structure across selected safe blank fascia spans.
- Tapered corner rib: five-sided extruded section (16 triangles); 32 placements. Reinforces vertical visual structure without replacing corners.
- Solid service panel: opaque plate and three trapezoid wall flutes (48 triangles); 27 placements. No fake door/window or relocated aperture.
- Stepped crown: two stacked extrusions (36 triangles); 4 placements beneath the original roofline, retaining the source skyline silhouette.
- Splayed drip hood: four-sided extruded section (12 triangles); 15 placements above existing nominal openings only.

The five files under models/ are genuine geometry, native Y-up; their standalone GLB preview material colours are scan-mean PBR approximations, rather than a copy of the game's atlas shader. They are not five new building designs. Exact fitted source-local dimensions, asset family ID, source face/seed/row/cell and world transforms are stored in placements.json.gz. The candidate scene retains actual Shape attributes and triangles. Design files distinguish profile shapes independently of palette. Native candidate materials use source Shape scan/tint semantics, not baked game lighting.

## Evidence, scope and integration safety
- Extracted 59,506 original pieces and 59,236 post-undress active pieces, 2,552 surrounding native source OBBs, 444 far-eligible rows. Eight original front faces and 573 native bays include 479 openings (467 window/balcony views, seven of them walk-marked and held), 526 nominal CPU painted apertures, 289 native room cuts and 334 current approach sills. Original phase seed and archive corners compared against source joinMesh native vertices with worst 0.00002047m positional difference.
- Rejected 491 of 608 proposed placements against original worker openings/routes/fixtures, nominal far-paint masks, existing neighboring source OBBs and prior model assemblies. 51,854 exact worker rectangle and 88,907 nominal mask comparisons and 3,111 SAT axes. No accepted overlaps of protected CPU rectangles or neighboring OBBs; all 117 native Passages approach checks passed. The source CPU nominal masks cannot establish exact GPU derivative/anti-aliased mask visibility. Source paint and geometry stayed unchanged.
- Extruded positive depth is ≤0.42m from the original plane, within the fitted face rectangle. Pure-visual relief extends beyond the stock solid surface, which is intentional and does not alter its collision. No new roof floor or egress route. All accepted geometry was native Shape validated: no degenerate or reversed triangles, maximum local excess 0.000000185m. All five GLBs independently parsed by Three GLTFLoader, which confirms import, not renderer quality. Runtime trial mount uses source active identifiers, exact bounds, seed, cell, and face; 117 accepted and 819 wrong identity mutations rejected. Maximum world coordinate transform deviation 0.00001419m.
- Native candidate total 5,580 vertices, 2,912 triangles, 1,456 triangles per cell; source stock two boxes remain 24 triangles total. The two separate candidate cell buffers use 120,096 and 120,576 bytes of unpadded native attributes+indices. **Not** a reserved slot or GPU/timing budget. No blanket city promotion. A downstream integrator should reserve the separate far-only draw/lifecycle, bind the exact target cells and identity checks, leave near workers and current phone rendering alone, and run actual live renderer camera comparisons before promotion. Packed capacity, visibility/masking, streaming transitions, near egress, phone FPS and GPU performance are not certified.
- render.py is an optional independent Cycles matched-photo diagnostic: actual source eye re-aimed/cropped to target, actual local native stock box context, nominal opening CPU proxy, exact additional Shape geometry, same light/lens each arm. No terrain, global city rendering, game shader, live masks, or gameplay capture.

## Reproduce
Use Node with experimental TypeScript transform support and Python/NumPy/Blender, a read-only checkout of the pinned source, the packed city release, and compatible existing Three/Rapier packages. Set CITY2_THREE_DIR and CITY2_RAPIER_FILE to local module paths. Run:
```
node --experimental-transform-types extract.mjs PIN PACKED CURRENT_SILL_REPORT source-native.json.gz
python fit.py source-native.json.gz .
node --experimental-transform-types validate.mjs PIN PACKED source-native.json.gz candidate-mounts.json.gz .
python export_glb.py .
node validate-loader.mjs .
node --experimental-transform-types verify-mounted.mjs PIN .
python local-visibility.py .
python project.py . PIN PREVIOUS_VERIFIED_PROBE_WALLS_JSON_GZ
blender -b -t 3 --python render.py -- source-native.json.gz placements.json.gz native-candidate-scene.json.gz OUTPUT
```
The passed register is only a provenance input; current native sills are independently rebuilt. Re-run all checks whenever stable ID, packed row, source dependency, release or front seed changes.

The optional `adjacent-housing-geometry-inspection.jpg` and `inspect_geometry.py` provide a depth-buffer schematic from opposite orthographic angles with surrounding rows deliberately omitted so all four original faces are visible. It is a CAD-like fit diagnostic, not a game-quality beauty render. Inspection shows modest visual change from the shallow 0.42m-safe relief: more readable horizontal bands/corners in some faces, but not a complete architectural replacement. At live city resolution these details may be too small, so no quality or gameplay claim is made.

## Actual authored lens-size finding
`project.py` projects the exact native candidate mesh vertices under the current camera script (same checked source blob as the previous coarse probe), 1440×900 original frame with no crop. For the Canyon 21788 source lens, all 13 outward-facing projected belt modules (median height 0.861 px) and all eight hoods (0.616 px) are under 1.5 pixels in minimum bounding dimension; five panel modules have median minimum span 5.069 px. For Terrace 21893, six of six ribs have a median minimum span 0.915 px; five of eight belts are <1.5 px, two projected crowns have median 1.792 px, and six panels have median 3.009 px. These are face-facing screen bounding dimensions, not individual visible or rendered pixels; full-city occlusion and shader derivatives may further reduce them. At 160px thumbnail width all these centre-facing modules are below 1.5px minimum span. The close-re-aimed evidence is therefore an inspection aid, not proof the actual broad vista improves. For a real far-city improvement, prioritize district-scale material banding/architectural window and shadow readability tied to current stock shells, with source-lens in-game testing rather than adding all small modules globally. `screen-bounds-receipt.json` covers all four source lenses and both pieces. 

## Completed comparison photos
- `21788-adjacent-housing-comparison.jpg`: source Canyon eye 275.174m from centre, matched 156.385mm inspection lens, 223 local native box rows, 230 nominal CPU painted aperture proxies, 67 extra fitted assemblies. Actual local geometry obstructs much of the test target; the visible sliver shows more horizontal belt and corner detail.
- `21893-adjacent-housing-comparison.jpg`: source Terrace eye 465.526m from centre, matched 189.106mm inspection lens, 213 local native box rows, 296 nominal CPU painted aperture proxies, 50 extra fitted assemblies. More readable crop; modest crown and horizontal articulation, not a finished skyline.
- Both compare the same lighting and eye/lens; zoom is expressly an inspection crop rather than the game's authored FOV. Rendered Cycles 72 samples, 820×1040 per arm. No terrain or live game shaders; neighboring context is native far box geometry, not fully dressed objects.
