# Existing Carp-on-Cables and Train Bridge corridor facades — City 2 / V3.1 hour 11

Exact current-native source-fit candidates, not new buildings or screenshots from gameplay. Main source pin `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`; stock native release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior art `d1aac27845bc2ae3e56907731877351ca0425def`: all 14 selected rows are exact residuals of its 21-source-lens review. No candidate overlaps the prior exact, physical-only or held rows. All 14 current native per-row mesh hashes, owner IDs, OBB/rotation/paint and row signatures rejoined exactly; no row drift on this pin.

## Five distinct source-fitted model systems

| System | Existing group | Source faces | Relief faces | Pockets | Relief footprint m² | Final triangles |
|---|---|---:|---:|---:|---:|---:|
| Buttressed pedestal reveal | 2148 |4|4|4|52.36|112|
| Double-lip deck fascia | 185 |4|4|4|31.93|120|
| Cruciform service web (central shallow knot, four-wing bevel) | 185 |40|13|20|32.64|596|
| Faceted terrace cassette (asymmetric diagonal folded kite) | 2148 |4|4|11|63.78|338|
| Deep loggia spandrel (three tapering rims, offset recessed ridge) | 2658 |4|3|11|36.39|382|
| **Total** | | **56** | **28** | **50** | **217.10** | **1,548** |

Five independently parsed GLBs represent the five distinct new geometrical profile systems: each is fitted to an actual source-face representative, with full exact native row/face and geometry placement ledger for all intended source fits. The actual model-bank source candidates map 14 existing native fragments across eight stable original pieces; 10 of those rows/eight stable pieces have inward geometry. The 56 true outward cell-local face corner sets matched current, actual combined native `Cells.make` corner, normal and paint arrays exactly. Original stock roof and underside geometry, collision, near mesh, route, layout and aperture coordinates are unchanged.

One face (2658 original source 21911 face0) had two protected screen samples differ in initial isolated render; explicitly held *stock geometry*, all five original pockets removed from that face. The other three faces retain the deep-loggia candidate. Ten additional face domains held stock because actual worker plane mismatch/missing guard; no speculative window geometry. All four cut bands, exact raw/clipped workers and guard bounds remain authoritative. No stock roof or collision work was authored.

* Current stock workers: six of six expected stable owners, 24 exact fronts, 485 actual aperture guard records, **481 closed-window/balcony address identities** (all 481 independently joined against the 22 current register shards), 611 hanging-fixture records, seven walk bays. Guarding is not remastering 481 individual windows.
* 1,229.04m² changed opaque proxy field (overlaps physical relief), 101,808 changed opaque proxy texels and 329,027 protected texels bit exact. 7,474 independent exact pocket / guard-rectangle separation checks; no overlap with nominal aperture/bounce/pipe/fixture union or actual worker guards.
* Final 1,548 outward candidate triangles versus 112 original upright source triangles (+1,436); full source envelope and exact outer-face corner bytes preserved. Independent GLB normal/winding, finite indices, UV and projected area validation passed. Native procedural source coordinates must remain continuous in integration; GLB texture is a simplified CPU diagnostic proxy, not native GPU shading.

## Fresh matched native model photos

Three original exact current source-camera CPU context pairs; actual source camera/matrices and conservative near/card/skyline gates preserved. No actual render-engine integration, weather, dynamic district dressing, actors, authored near worker meshes, train movement, physical lighting state or gameplay represented. At source distance the whole-frame effects remain modest:
* Golden Carp-on-Cables: 581 pixels significantly RGB changed ≥8/255 / 293 inward geometry samples / 3,763 protected screen samples exact.
* Golden Train Bridge: 150 changed / 15 inward geometry / 2,493 protected exact.
* Archived actual wide 4000ms: 26 changed / 9 inward geometry / 475 protected exact.

Isolated existing source group CPU model frames (actual ranked source eye re-aimed toward existing group to inspect; unrelated city omitted, original group geometry and other owners held, no new buildings). These more legible model comparisons are not full-scene gameplay:
* `03-existing-residual-185-matched.jpg`: 4,079 changed / 1,383 depth-shifted samples / 57,431 protected exact.
* `03-existing-residual-2148-matched.jpg`: 11,213 changed / 13,313 depth-shifted / 80,605 protected exact.
* `03-existing-residual-2658-matched.jpg`: 13,095 changed / 1,640 depth-shifted / 95,981 protected exact (after the conservative geometry hold).
* `02-five-model-systems-carp-train.jpg`: five representative source-plane explicit oblique matched detail inspections showing the exact validated source-fitted topology; same camera/lighting per pair, simplified CPU texture/light proxy, not live or installed. 

## Reproduction and integration

Use Node24, current Three/Rapier, Python/Numpy/SciPy/Pillow. Set `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` to the matching local package dependency directories. Use only exact commit and release bytes, current worker identities and per-face local position checks, never historical row numbers. To rebuild (all scripts included):
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python register-join.py PUBLISH CURRENT_WORKER_REGISTER
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
# initial isolated/context tests produce hold arrays; final known rejected face ID 52
printf '[52]\n' > WORK/final-holds.json
python finalize.py PUBLISH WORK WORK/final-holds.json
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES='golden/carp-on-cables golden/train-bridge archive/wide-4000ms' bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
python model-board.py PUBLISH WORK
```
Await integration gate: restore native fractional source-coordinate paint from original source face and plane basis, keep stock roof, cuts, openings, collision and near renderer, preserve actual camera/phone/FAR admission, no default installation; require current graphics host for real engine and performance.
