# City 2 / V3.1 / existing stepped residential bank 2664

Source pin `5d502e81f370f7e6b195d766661a28ebf1cf45f9`, packed city release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. This is a reversible far-render art candidate for the existing stepped tenement section seen at the right of the authored Golden / Train Bridge source camera. No new silhouette/building, no main/gameplay installation, collision, layout, roof, floor, aperture or near-render changes.

![Actual native source camera comparison](01-train-bridge-stepped-bank-native.jpg)
![Inspection re-aim from exact source eye](02-train-bridge-stepped-bank-inspection.jpg)

## Source reconciliation

Every one of the 117 group2664 source fragments from the preceding exact native-owner queue matches the current active source by cell, row, active index, center, half, rotation, paint and original-cut state. 8 cut siblings are held (not admitted to stock far geometry). All 109 admitted source owners (40 phase-painted housing shells, 29 concrete components, 40 slab edges) are admitted by desktop and phone FAR, with 218 source upright train-facing or tangent surfaces. Source 5 far cell native arrays verify every selected box's actual local position, normal and packed paint coordinates byte-for-byte against the current `Cells.make` output. Source near-cell tag excluded at both test lenses. The existing city group covers stepped floors from y=248 to 330m; exact dimensions/IDs are included, not a fabricated tall tower.

Current actual packed fronts and `Passages` matched 104 authored fronts on all 40 housing owners: 454 closed raw/clipped worker addresses, 472 actual holes, 363 fixtures, 25 clipped walk bays. The selected projected source-face subset matches 52 worker fronts, 235 unique raw/clipped aperture identities, 193 fixture identities, 27 union walk addresses; 232,746 protected stock CPU material texels remain bit-exact. All source house paint phases, address seeds, window hulls, rails, shutters, pipe, hood, cooler, washing and bounce guard footprints remain unmodified; no additional fictitious windows or household lights. The paint16 concrete and paint18 slab edge surfaces are opaque stock shader domains, distinct from house paint64–79. No stock top/underside or near geometry is replaced.

## Five genuine new native replacement systems

| System | Fitted vertical surfaces | Retained geometric faces | Guard-excluded pockets | Actual geometry area |
|---|---:|---:|---:|---:|
| Lower twin-jamb recess, two folded masonry jambs and central spine |42|18|27|84.94 m²|
| Mid housing fan spandrel, shallow upper/lower fan facets |24|13|34|88.80 m²|
| Upper clerestory shingle, asymmetrical crest fold |14|6|10|35.12 m²|
| Core racetrack rebate, nested tripled-step cast panel |58|58|98|769.54 m²|
| Slab drip channel, shallow recessed vertical slab lip between intact top/bottom strips |80|80|80|222.91 m²|
| **Total** |**218**|**175**|**249**|**1,201.31 m²**|

Five representative GLBs are actual chosen native-face replacements (the model system, not a new standalone building). Their five physical profiles and five binary files differ. The exact-fit archive stores all 218 native placement candidates, including material-only and held faces. Opaque proxy paint coverage: 3,030.51 m², not additive to geometry pocket area; 6,692 added candidate triangles, unpadded estimated +144,011 B for geometry and potential +32,424 B for analytic float2 source coordinate. Four exact original far cell corners never split; the initial 14,618-triangle strip tessellation is superseded by 7,154-triangle constrained Earcut candidates, then a one-face stock geometry hold (ID 31) gives 7,128 final total candidate outward triangles. Every relief stays physically inside the original stock oriented box; every nonplanar triangle lies within an actual opaque-safe pocket. 1,744 source corner byte comparisons, 2,743 independent pocket/guard rectangle checks, and all five independently parsed embedded GLBs pass. All new normals agree with true model orientation; no degenerates or cracks along original cell boundary.

## Matched actual source camera tests

These pictures are **not real gameplay screenshots** or PS5 aesthetic signoff. They are software depth-tested current native city coarse geometry, with the same simplified source palette/window/light proxy both arms. Unlike the previous double-sided owner diagnostic the raster explicitly applies stock-style **front face culling**, so terrain backfaces are not erroneously rendered. No dynamic dressing, live TSL shader, near worker mesh, train motion, post-process, fog or GPU integration tested.

| Current source view | Native eligible first-hit pixels | Changed ≥8/255 | Inward first-hit geometry | Original guard pixels exact |
|---|---:|---:|---:|---:|
| Authored Train Bridge eye [70,290,60], target [0,270,-120], FOV54, 1152×720 |16,528|8,720 (1.05% full frame)|4,000|7,426|
| Inspection: same authored eye, re-aim [117,288,-133], FOV38, 960×600 |14,221|7,554 (1.31%)|3,414|6,296|

All protected screen samples byte exact in both final arms; zero lamp changes or geometry mismatches. No significant changes outside the stock+candidate owner union. One geometrically unsafe protected boundary sample in the initial authored-lens test resulted in the explicit stock geometry hold; that same hold applies to both final views. The re-aim is not an authored screenshot and is labeled as an inspection. Geometry first-hit contributions are logged by model, including all five systems in both views. Current native stream admission and real authored camera are used but this is a prototype evidence package, not integrated/runtime approval.

## Reproduce

Use compatible Three and Rapier dependencies, exact main pin and packed release. `PUBLISH` + `WORK` are absolute directory paths. Stock source pane identities from `worker-guards.mjs` are authoritative; do not mount using rounded vertex window coordinates. See continuous analytic coordinate handoff.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/owner-queue.json.gz PUBLISH/camera-train-bridge.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/owner-queue.json.gz
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK WORK
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
OPENBLAS_NUM_THREADS=1 python finalize.py PUBLISH WORK PUBLISH/held-geometry-ids.json
OPENBLAS_NUM_THREADS=1 python validate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
ND2_W=1152 ND2_H=720 node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/owner-queue.json.gz PUBLISH/camera-train-bridge.json scene golden/train-bridge
WORK/raster WORK/scene.bin WORK/stock.bin 1152 720 70 290 60 0 270 -120 54
python append-candidate.py PUBLISH WORK
ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 1152 720 70 290 60 0 270 -120 54
OPENBLAS_NUM_THREADS=1 python shade.py PUBLISH WORK
# Repeat same entry point for inspection (ND2_W=960 ND2_H=600; golden/train-bridge-inspection; raster eye [70 290 60], at [117 288 -133], fov 38).
```

The native source queue is supplied; use its exact row and active piece identity, never a rounded center or source row alone. The geometry and cost files are candidate arrays and lower-bound estimates, not an installed count. Authoritative live native facade shader/near/far hand-off and actual GPU capacity/profile must be tested on a game-capable host before adoption.

The pinned historical actual gameplay image `docs/media/golden/train-bridge-d.jpg` (blob `5c6912c0f4c3abb5854352146f9ab0dab3fe6acf`) visually corroborates the source eye's existing right-side stepped massing, real illuminated signs/windows, concrete arch and real harbour haze. It was inspected, not used for the offline render input. The stock live screenshot already contains much richer atmospheric and dynamic detail than the CPU model proof; the latter establishes constrained fit and direction, not that the real game now looks better.

![Five actual native replacement systems, model inspection](03-train-bridge-actual-profile-inspection.jpg)

The optional isolated model inspection is generated from actual final pinned native corners and final retained relief arrays, with identical-scale stock plane / relief pairs, same proxy UV and studio light. It is not a dressed room or gameplay capture. Regenerate with `python prepare-detail.py PUBLISH WORK`, `blender -b -t 2 -P render-detail.py -- PUBLISH WORK`, `python compose-detail.py PUBLISH WORK`.
