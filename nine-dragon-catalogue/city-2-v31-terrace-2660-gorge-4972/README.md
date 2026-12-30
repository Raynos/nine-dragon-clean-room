# City 2 v3.1 — existing high terrace and gorge backwall residual banks

New hour-13 candidate source refinements only. No new skyline buildings, detached props, newly created addresses, gameplay, collision or near modifications. Existing group 2660 at the high western terrace around y414–441m and group 4972 at the lower gorge around y73–176m. Original stable source pose, tint, actual worker apertures and upper/lower geometry held.

Source main `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f`, original city release `878defec`, archive SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior art HEAD `64cf397aadfd80c4f382b92cd271df6ab33eda30`; H12 core exact residual queue commit `5d3dfdac4bd357aeb488c5346558bc48ca65bff9`. Base selected only from published H12 exact residual 33-lens queue, not already remastered geometry/material or conservative prior owner holds.

## Source and admission
- 100 exact current source row/physical/mesh-hash rejoined, zero nth or ordinal drift. Independent complete-owner scan finds 154 actual native fragments associated with these 100 stable IDs. **Hold 13 complete source owners** (67 actual native fragments, including 54 never-ranked siblings), rather than replacing just one fragmented box. These remain entirely stock. Only the 87 whole exact owner rows are candidates: 47 group 2660 and 40 group 4972.
- 261 exact full-source/desktop FAR/phone FAR checks of current complete native local vertices, normals, original paint and relative indices. Stock upper/lower source faces unchanged throughout; **4,415.177677 m²** nominal original source upper plane area, not area union. No writes to stock collision/egress/near/roof/phone.
- 51 earlier physical placement ledgers scanned, zero exact prior matches, zero stable overlap with 6,245 conservative prior selected-or-held owners.
- Current worker archive: 58/58 expected worker-owning IDs exact, 162 native fronts, 1,889 raw and 1,893 clipped bays, 1,384 real hole bounds, 961 clipped hung fixtures and 38 walk records. 22 current exact worker register shards independently joined: **1,361 closed original addresses guarded, all novel versus H12 address set**, 23 actual non-closed apertures. Guarded does not mean new or remastered window geometry.
- Native top and near held; existing actual procedural address identity and native world source-plane coordinates preserved for future integration. Faces without known worker plane remain stock. All opaque relief and pigment restricted to source nominal-and-actual worker guard union, including pipe, shutter, balcony/walk, door/shop, hanging fixtures, washing, source room bands and light bleed.

## Candidate model families

| Candidate GLB | Actual source purpose |
| --- | --- |
| 01 terrace thin drip coping | Existing 0.5m terrace plate; continuous recessed drip channel, bevel and retaining heel |
| 02 terrace deep rolled edge | Existing 0.6m terrace plate; nested broad stepped fascia |
| 03 terrace bearing plinth | Existing concrete base; opaque folded bearing chamber and continuous corners |
| 04 high terrace housing web | Existing tall phase75 occupied terrace housing; diamond inset in known non-aperture fields |
| 05 terrace house reveal | Existing lower occupied terrace housing; chamfered guard-gap field |
| 06 gorge endwall flute | Existing narrow high phase80 backwalls; recessed tapered spine with asymmetric nodes |
| 07 gorge upper backwall ribs | Existing taller broad phase80 backwalls; coupled stepped return fields |
| 08 gorge lower backwall courses | Existing lower broad phase80 backwalls; tiered geometry courses and transverse step |
| 09 gorge occupied belt | Existing narrow shelf-side occupied housing; guarded horizontal bevel pocket |

These are complete representative existing source-owner shapes, not floating façade-only excerpts, recolors, alternate LOD variants, a count of source placements or newly created windows. Candidate fitted world/cell-relative arrays are separated from the representative GLBs. Original source dimensions and 4 exact outer face corners retained; inserted geometry only inward within the known opaque source plane and guarded pocket. Phase-correct original source texture/lamp proxy retained where protected. **87 unique whole source owners mapped, including 79 with actual inward relief and eight with material-only candidates.** 228 upright geometry faces and 768 physically recessed pockets spanning 2,171.754 m²; 21,354 final upright triangles vs 696 stock (+20,658), two camera-sensitive geometry faces reverted. 124 aligned planar bridge faces conformed with 551 triangles and no new positions, depth or UV. 1,194,223 protected union texels exactly stock. Nine complete independent watertight GLBs, Euler 2, 2,726 representative triangles; zero binary or normalized topology repeat across 119 earlier model hash records.

## Source camera evidence
The H13 root 33-lens source pose set is byte-equivalent to prior H12 for the inspected lenses; the source pose/file proof is included. Golden Carp is deliberately a **near negative control**: original hero places the group2660 source cell near, so all 188 upright terrace faces are held, zero expected FAR changes. Positive actual cross-district source cameras are Masks, Tea Hill and the archive recorded source routes. Two isolated native group QA inspection lenses re-aim at original banks from the exact same current authored source eye and hero, without unrelated city geometry (explicitly not original frames or real gameplay). All positive comparison images use native geometry and an approximate stock procedural texture/light CPU proxy. They are not current game shader pixels, actors, actual moving district dressing, weather, performance certification, or screenshots of installed production changes.

## Native handoff
This is optional render-only candidate art. Match exact stable source signature, physical/cell/ordinal/native hash and all source-owner sibling safety before promotion. Reconstruct continuous original source no/across and world source-plane position/normal for native household and light identity (new geometry normal is for physical shading only). Never replace collided game solids, roof top, near scene, cuts, historical source aperture locations or native worker faces. Keep current stream/cover gate exact, and hold entire source piece when original gate fails. GPU native packed ABI, preallocation, slot memory, camera transitions, actual material/shader identity and phone render performance need own integration tests; no claims of live renderer mount.

## Reproduction
Use source pin and original packed release; Node24, matching Three0.187.0, Rapier0.21.0, meshoptimizer1.1.1; PIL/NumPy/SciPy; optional isolated CPU Cycles only for model board. Set CITY2_THREE_DIR and CITY2_NODE_MODULES absolute dependency paths. Root H12 published prior residual excerpt and current H13 aperture register are provided separately in root audit. From this package:

```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue-all.json.gz current-rejoin-receipt.json
node --experimental-transform-types whole-owner-gate.mjs MAIN_PIN CITY.GZ PUBLISH
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types phone-corner-check.mjs MAIN_PIN CITY.GZ PUBLISH
python register-reconcile.py PUBLISH H13_REGISTER H12_CUMULATIVE_COVERAGE
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
ND2_CONTEXT_LENSES='golden/carp-on-cables golden/masks golden/tea-hill archive/wide-4000ms archive/dive-9000ms inspection/residual-2660 inspection/residual-4972' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
# Gather union of bad-context JSON IDs into final-hold-face-ids.json.
python finalize.py PUBLISH WORK PUBLISH/final-hold-face-ids.json
python stitch-collinear.py PUBLISH WORK
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
node --experimental-transform-types whole-owner-source.mjs MAIN_PIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
# Re-run final cameras after holds and conformity.
ND2_CONTEXT_LENSES='golden/carp-on-cables golden/masks golden/tea-hill archive/wide-4000ms archive/dive-9000ms inspection/residual-2660 inspection/residual-4972' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
```


## Final matched visual controls

Seven final source lens pairs, all off-target RGB and retained protected sample failures **zero**. Native source camera frusta include source-terrain/stream opacity only; isolated cameras retain exact source eye and are explicitly re-aimed for higher-resolution bank QA. All images are offline CPU diagnostic, not game captures.

| Source lens | Stock target samples | RGB ≥8 changed | Physical changed | Protected exact |
|---|---:|---:|---:|---:|
| golden/carp-on-cables | 0 | 0 | 0 | 0 |
| golden/masks | 6,677 | 1,373 | 499 | 4,493 |
| golden/tea-hill | 1,819 | 205 | 188 | 1,050 |
| archive/wide-4000ms | 1,622 | 268 | 241 | 870 |
| archive/dive-9000ms | 1,759 | 252 | 230 | 968 |
| inspection/residual-2660 | 43,527 | 6,043 | 9,768 | 22,603 |
| inspection/residual-4972 | 102,574 | 21,297 | 7,977 | 72,441 |

Golden Carp is an exact negative control: all targeted ownership stayed stream-near, with no candidate pixels or frame changes. Final review image names and hashes are in `visual-final-receipt.json`.
