# Nine Dragon City 2 — Station Road North, existing northern ring

**Five genuinely distinct architecture design systems**, all fitted to the existing source owner group 2634, not a new city or skyline. Current game main **f6f01b61ee46d57aac18016778f1f1360eb7de68**, original public packed release 878defec (SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`). This is an art-only native source inspection/mount candidate, unintegrated, not gameplay, GPU or frame-rate certification.

![Matched source-native isolated building geometry, not gameplay](01-station-road-north-comparison.jpg)

## Source scope and fit

The active post-undress array is authoritative: the original group has 150 source pieces including 96 housing-shaped shells. In actual packed stock, 72 shells own the 867 existing closed private window/balcony views, while 24 opaque slender cores are structural paint-as-16 and have no private-view owner. Source 48 slabs, 6 footing blocks and 24 opaque cores can be independently modelled within their original stock volume. All existing apertures, collision and authored source layout are untouched. The 72 existing home shells form the native archive source for 288 exterior fronts and 1,371 bays; their near/worker and original far paint remain intact.

| Design | Source fits | Art triangles |
|---|---:|---:|
| Slab drip fascia — intact stock walking-top and footprint, stepped continuous inset channel | 48 actual slab rows | 3,648 |
| Stair-core casing — opaque tapered vertical structural relief | 24 actual opaque shell rows | 672 |
| Plinth buttress band — two-stage solid tapered footing panels | 6 actual footing rows | 456 |
| Folded end pilaster — slender trapezoidal stiffener, strictly clear stock/worker face-local band | 55 fitted overlays | 660 |
| Spandrel cassette — solid chamfered wall plate on a closed native bay | 32 fitted overlays | 1,408 |
| **Total** | **165 mounted candidates, 124 unique source row keys** | **6,844** |

78 structural rows preserve original oriented-box envelopes, are watertight with positive winding/volume and identical highest walking top plane/corners. Their original stock 936 triangles are replaced in the offline render only. Housing overlay instances are fitted on 46 source home pieces/67 exterior faces and project no more than 80 mm; stock housing geometry is not replaced. The 165 candidate records add an author-mesh net 5,908 triangles over six cells (largest cell +2,508 triangles). This is not a GPU slot reservation or measured frame time; author indexed vertex count differs from per-face native hard-normal export/capacity needs.

Every housing fit is camera-facing, seed/phase matched to the actual intact post-undress native box, and passed worker openings/fixture/route keepouts, conservative nominal far arithmetic paint masks, neighbor OBB checks including tilted 15-axis SAT, and the **actual current native Passages** approach test (87/87). Existing 289 source room cuts and 334 entrance sills used. 149 faces withheld for non-facing/route/cut reason; 229 adjacent native OBB conflicts and 58 aperture/paint intersections withheld. CPU nominal masks use native source `thrown` and far mesh `joinMesh` phase, not exact live fwidth/derivative/lighting/occupancy certification. No collision changes or new private openings. All 618 tracked source files' original Git blob identifiers are recorded.

`candidate-placements.json.gz` has the complete actual geometry/position/indices/material class per accepted source row or frontage; five representative GLBs are not all placements or unique windows. All five reloaded via Three GLTFLoader, all different normalized vertex-multiplicity hashes, zero degenerate/inverted triangles. Meshes use review PBR proxies rather than real runtime shaders. Native stock mesh hash receipt included. `mount.mjs` is an art handoff only: exact source stable piece ID, active array index, current row/cell/centre/half/rotation/paint gate. All 165 records verify world-station mounts (3,752 indexed author vertices, 6,844 triangles), 2,580 intentionally corrupted identity/state checks reject. Actual renderer integration must pass live stock row/covers/near/clearance conditions, not merely set the test state flags.

## What the camera evidence actually establishes

The historical current-at-hour3 fixed native Canyon rays (source pin 6918843) gave 29 qualified samples across 28 group2634 home row IDs. The new exact extraction verifies all 28 stable IDs, centres/halves/cells and row IDs at f6f01b6. 18 hit owner pieces receive a housing overlay here, 16 coarse hits fall on a face with a candidate, and **one** coarse sample lies in a candidate rectangle. The coarse 48×30 grid is not actual screen coverage or proof a structural modification will show in an actual game capture. These results are separate from source geometry fit. See `canyon-exposure-receipt.json`. The isolated native comparison re-aims the **actual authored Canyon camera eye (3.8, 281, 132)** at the building centre with a narrower vertical crop, around 250 m from the original shell. The entire group geometry is source-derived; no fictional surrounding buildings inserted. Stock and trial share the same camera, lights and original CPU nominal window mask. No live fog, story masks, other geometry around the city, residency, camera movement, GPU shading or game effects simulated here.

## Reproduce

In the directory containing this package, use Node 24, Three 0.187, Rapier dependency with `CITY2_RAPIER_FILE`, Python/Numpy, Blender 4.3.2. Use matching current source commit/payload (SHA above), current cut/approach data, and current group register shards:

```sh
CITY2_THREE_DIR=/path/to/three CITY2_RAPIER_FILE=/path/to/rapier.mjs \
  node --experimental-transform-types extract.mjs /path/to/pinned-main /path/to/city.gz /path/to/current-register/sills.json /tmp/station-source.gz
python build.py /tmp/station-source.gz /tmp/station /path/to/current-register
CITY2_THREE_DIR=/path/to/three CITY2_RAPIER_FILE=/path/to/rapier.mjs \
  node --experimental-transform-types validate.mjs /path/to/pinned-main /tmp/station-source.gz /tmp/station/candidate-preflight.json.gz .
python export_glb.py /tmp/station-source.gz .
CITY2_THREE_DIR=/path/to/three node validate-loader.mjs .
node verify-mount.mjs .
python canyon-exposure.py source-native.json.gz candidate-placements.json.gz /path/to/hour3/walls.json.gz canyon-exposure-receipt.json
blender -b -t 2 --python render.py -- source-native.json.gz candidate-placements.json.gz /tmp/station
python compose.py /tmp/station ./01-station-road-north-comparison.jpg
```

Current native source is read-only. Production gate: reconcile latest main, exact per-cell capacity/padded byte budget, current stock far row cover/demolition filtering, near replacement and dirty lifecycle, and actual matched game capture at Canyon and source-local approach with current hour/weather/exposure/shadows/reflections. No globally appended geometry or direct main change.
