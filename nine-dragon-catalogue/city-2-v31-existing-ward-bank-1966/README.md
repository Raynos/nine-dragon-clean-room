# Existing Distant Ward Portal 1966 — whole source-fitted bank

**Pinned main:** `1b237f686e71caf396917d14fcdac81e65257424`. Native packed city release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Offline reversible native-cell art handoff. No installation, skyline replacement, collision, gameplay, or near/roof changes.

![Complete existing ward bank, native group only, original dive eye reaimed](03-isolated-existing-ward-bank.jpg)

![Actual archived flight wide pose and current native geometry](01-ward-bank-wide-4000ms-native-lens.jpg)

## Current native source

All 16 exact source cell fragments (group1966, five stable piece IDs 18821–18825) reconciled to current native source cell, row, active index, OBB, paint, rotation and cut-original signatures. All 16 qualify existing FAR/phone; 44 true original boundary vertical faces retained, internal cell-split side planes deliberately excluded. Original deck, roof, silhouette, open central urban portal, stock LOD/near path, source collisions unchanged. Native per-cell corner bytes exact against stock mesh. Source group is a real two-leg housing portal joined by the upper tier, not a new building.

All three exact phase-home original owner centers recovered from active source object, not cell-fragment centers. 12 original worker fronts matched, 391 raw and clipped bays, 318 holes incl 314 existing closed window/balcony addresses, 224 hung fixtures, and 11 walk bays. Exact nominal+actual worker source guard rectangle union; cuts, walk, phase seed, housing identity, lamps and fixture bounds protected. 109,514 masked texture sample RGB values bit exact.

## Five actual models, five distinct geometries

| Original stable owner | Physical design | Mapped source faces | Retained relief faces | Pockets | Area |
|---|---|---:|---:|---:|---:|
| 18824, broader east leg | Twin-fluted recessed masonry apron; bifurcated inset negative ridge | 12 | 8 | 19 | 41.69 m² |
| 18822, narrower west leg | Gabled, asymmetric inset angular masonry cassette | 12 | 2 | 9 | 14.98 m² |
| 18825, actual bridging cap | Three-step asymmetric transverse coping/lip | 8 | 3 | 8 | 11.54 m² |
| 18821, actual west concrete transfer base | Tapered key-web shoulder and deep gable rim | 6 | 6 | 6 | 35.27 m² |
| 18823, actual east concrete transfer base | Multi-stage inclined reed web with zig-zag center | 6 | 6 | 10 | 41.63 m² |
| **Total** | **5 distinct representative GLBs** | **44** | **25** | **52** | **145.105 m²** |

`fit-receipt.json` gives precise per-profile totals. 585.481 m² opaque material treatment (overlaps candidate relief, do not sum). 1,600 constrained outward triangles versus stock 88 (+1,512). Original four stock cell corners and entire outer boundary unchanged, every recess restricted inward and beyond every nominal/actual window, aperture, fixture and walking guard. Independent 4,451 pocket-vs-rectangle checks, 1,214 inward triangles, 352 exact world/local corner comparisons. 5 distinct normalized geometry hashes and 5 binary GLB hashes; normals, indices, textures and source positions validated. Initial guard screen failure for face18, globally removed from geometric candidate, stock plane retained and opaque material still masked. No speculative new windows.

## Actual native source camera comparisons

CPU projection of current native geometry FrontSide, stock texture/window lighting proxy; no live GPU claims. The two archived camera poses use actual historical recorded eye, target, and quaternion roll. Exact same camera and stock source context A/B. Isolated visual uses that real dive eye but explicitly reaims/zooms to inspect the actual existing group and removes unrelated context.

| Lens | Stock target visible pixels | RGB changes ≥8/255 | Geometry hit changes | Protected screen samples exactly held |
|---|---:|---:|---:|---:|
| archived dive 8982.6 ms, FOV52 | 5,866 | 778 | 105 | 4,977 |
| archived wide 3993.5 ms, FOV52 | 7,811 | 1,131 | 213 | 6,507 |
| isolated actual entire source bank, dive eye FOV14 | 141,799 | 23,492 | 6,373 | 115,108 |

All five physical design profiles produce actual geometry changes in the isolated source bank comparison. Only three of the five visible on dive context due occlusion; two at wide context. No changed RGB outside the candidate source owner union in either stock context. This narrow result is material/edge architectural relief; actual broader gray/green terrain and missing dressed source geometry in CPU proxy are untouched. No claim that the entire city has improved or that live performance is certified.

**Critical admission:** per lens current stock FAR+phone admission, exact CellStream near, conservative potential open card cover at 130 m, skyline, stock cut/inside/hull/since/near. If ANY fragment of a stable source piece is near or possible-covered, entire stable owner candidate withheld for that view. Candidate chunks only appended for actually admitted face IDs. Both archived far views eligible all five owners. At existing authored West Market eye using current source admission, 4/5 entire owners held (18823, 18824, 18825, 18822; 18824 and 18822 possible kitchen-line cover). 18821 only candidate eligible; no near-streamed native geometry touched. Receipt includes reasons; older authored camera pose was reused from previous source register, so this is current source admission on prior authored pose, not present live navigation.

## Reproduce

Run from scratch directory with this `publish` directory and empty `work`. Source checkout exactly at pinned SHA, original city.gz, Node 24 transform-types, Three current installed dependency, NumPy/SciPy/Pillow, C++17.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/group1966-source-queue.json.gz publish/archive-trace-lenses.json faces
node --experimental-transform-types publish/worker-guards.mjs MAIN_PIN CITY.GZ publish publish/group1966-source-queue.json.gz
python publish/build.py publish work UNUSED
python publish/retriangulate.py publish work
c++ -O3 -std=c++17 publish/raster-in-place.cpp -o work/raster
echo '[18]' > work/global-holds.json
# Repeat for archive/dive-9000ms and archive/wide-4000ms:
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/group1966-source-queue.json.gz publish/archive-trace-lenses.json camera archive/dive-9000ms
python publish/append-candidate.py publish work
python publish/render-native.py
python publish/shade.py publish work
# Repeat isolated inspection with publish/isolated-inspection-lens.json and mode isolated:
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/group1966-source-queue.json.gz publish/isolated-inspection-lens.json isolated inspection/group1966-dive-eye
python publish/append-candidate.py publish work
python publish/render-native.py
python publish/shade.py publish work
python publish/finalize.py publish work work/global-holds.json
python publish/validate.py publish work
node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/group1966-source-queue.json.gz publish/authored-source-route-lenses.json admission zone/west-market
```

Source fit data is compile-on-demand candidate with exact owner identity and continuous original-plane material coordinates. Do not round source byte coords into new vertices. Reconstruct along/floor/gap/window lighting on stock original plane; new relief normal for physical light only. Existing near, roof, worker fronts, collision and mission systems remain stock. Current live renderer, capacity and actual screen verification required before promotion.
