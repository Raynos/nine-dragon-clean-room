# Recorded flight-view west bank — four existing groups, five construction families

Current source main `5d502e81f370f7e6b195d766661a28ebf1cf45f9`; native packed city release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. This is a reversible existing-cell art handoff, not mounted in the game. Native stock CPU triangle projection with approximate original paint/window lighting; not a gameplay screenshot or PS5 proof.

![Actual archived dive camera pose, current source geometry](01-flight-tower-dive9000-native-lens.jpg)

![Actual archived wide camera pose, current source geometry](02-flight-tower-wide4000-native-lens.jpg)

## Source-grounded scope

All **26** source fragments in groups 1963, 2300, 2649 and 2650 reconciled to the current native source using cell, row, active piece index, stable piece ID, OBB, paint, rotation and cut-original signature. 22 stock FAR+phone-admitted uncut fragments / **18** stable source pieces / **88** mapped true source vertical faces retained. Four cut siblings remain unchanged; no near cell modifications or extra buildings. The group1963 eight phase-home cell fragments correspond to four original active home IDs. Worker owner lookup reconstitutes original center directly from active source piece index, not a rounded or fragment center. Six total phase-home owners all matched 24 original CityFronts, 1,581 actual clipped/raw bays with 1,282 closed apertures, 1,301 holes, 1,233 fixture keys, 37 walk bays. Three opaque paper-wall (paint27) source shells are not CityFronts owners; current cityWalls `is(11)` shader applies an opaque 1.5m vertical post stripe, not glass, household or emissive masks. Preserve every post stripe ±.25m in exact world-space `along`; candidate relief and colour are outside those stripes. Real worker door/occupancy/display geometry and near stream remain stock.

## Five physically distinct models

These GLBs are unique representative surfaces with real source dimensions and different constrained inner profile topology; fitted arrays cover the actual existing faces. No LOD/recolor counting. The wide field uses five construction profiles rather than changing the actual city's structure or creating a fake silhouette.

| Family | Faces | Final relief faces | Pockets | Relief area |
| --- | ---: | ---: | ---: | ---: |
| 01 lower terrace buttress — tilted nested coffer with elongated inner spine (1963 phase shells) | 32 | 22 | 45 | 141.44 m² |
| 02 paper-wall fan fold — narrow two-step opaque panel between existing posts (2300) | 12 | 12 | 108 | 331.66 m² |
| 03 terrace slab coping — three-step recessed deck/drip bead (actual slabs/courses) | 36 | 36 | 36 | 657.90 m² |
| 04 high-ward banded coffer — central diamond surrounded by four shoulder facets (2649) | 4 | 4 | 29 | 149.42 m² |
| 05 radial ward shoulder — canted nested taper with split diagonal ridge (2650) | 4 | 3 | 27 | 119.58 m² |
| **Total** | **88** | **77** | **245** | **1,400.00 m²** |

4,383.38 m² opaque material field (overlaps relief; do not sum). Candidate constrained triangulation 6,782 triangles, +6,606 over original 176 outward triangles. Cell-local four corners byte-identical. The original full strip trial used 13,412 triangles. Added unpadded geometry = 143,720 bytes, plus 29,600 bytes if float2 source coordinates stored per vertex (actual GPU capacity not measured). Every nonplanar triangle checked inside stock oriented bounds and against both nominal and actual worker rectangle guards. 1,073,112 constrained continuous triangle/rectangle comparisons attempted; independent final validation verifies 44,818 pocket/rectangle separations, 5,314 inward triangles, 704 exact world/local corner bytes and 522,520 bit-exact protected texels. Two screen-sensitive geometry faces held globally (#42 from 1963 and #85 from 2650), retaining original native plane; art material on these remains opaque-only. All five embedded meshes verified independent GLB binary, texture, source identity and normal orientation.

## Actual recorded camera poses, current native scene (CPU)

The archived gameplay camera trace supplies exact sampled eye, orientation quaternion and camera up (including roll). These are historical pose samples, **not** screenshots captured at these times from a live present game. Current source pin stock geometry is transformed/rasterized FrontSide and camera roll is preserved, then both same-camera arms compared.

| Trace | Stock target visible pixels | Material/geometry RGB changed ≥8/255 | Geometry first hits changed | Protected RGB exact |
| --- | ---: | ---: | ---: | ---: |
| dive 8982.6 ms, FOV52, 372,136 current context triangles | 27,227 | 6,729 (1.168% frame) | 1,574 | 20,375 |
| wide 3993.5 ms, FOV52, 363,696 current context triangles | 19,951 | 6,046 (1.050% frame) | 1,506 | 13,745 |

All five design systems have actual changed geometry pixels in both cameras. Both protected guard arms exactly match RGB, geometry and lamp identities after holding two camera-sensitive faces. Unrelated native first-hit RGB unchanged. Existing gray/green cliff masses are not edited by this package: the diagnostic uses real native FrontSide land geometry but does not implement the city's complete native rock shader/dynamic passage dressers. Therefore this is a narrow art improvement candidate, not a claim to have remastered the entire distant facade or terrain.

## Reproduce

Use source pin, original city release, current Go/JS source geometry dependencies and Node 24 transform-types; Python NumPy/SciPy/Pillow, Three 0.187, native Rapier/meshoptimizer. No transient raster buffers published. Run from empty scratch package copy preserving the `publish` file structure.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/flight-group-source-queue.json.gz publish/archive-trace-lenses.json faces
node --experimental-transform-types publish/worker-guards.mjs MAIN_PIN CITY.GZ publish publish/flight-group-source-queue.json.gz
python publish/build.py publish work UNUSED
python publish/retriangulate.py publish work
c++ -O3 -std=c++17 publish/raster-in-place.cpp -o work/raster
# For each recorded camera ID: current native scene is rebuilt from source and source quat up retained.
ND2_W=960 ND2_H=600 node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/flight-group-source-queue.json.gz publish/archive-trace-lenses.json camera archive/dive-9000ms
python publish/append-candidate.py publish work
# Remove camera-sensitive face IDs 42,85 from work/geometry-ids.txt (global hold union, proof saved in screen-hold-receipt.json).
python publish/render-native.py
python publish/shade.py publish work
# Rerun same recipe for archive/wide-4000ms with preserved two held IDs.
# Apply final global hold list [42,85] to freeze geometry.
python publish/finalize.py publish work HOLD_IDS_JSON
python publish/validate.py publish work
```

Integrate only through an opt-in native far path with exact source identity, original cell coordinate and continuous source paint coordinates (never rounded bytes at new vertices); outside original pose world paint and physical shading must use separate original-plane vs geometric normals. Preserve existing roof, near, collision, traversal, per-household identities, native post stripes and current phase/worker masks. Native TSL/WebGPU device compatibility, capacity switch and real game capture remain required before promotion.
