# City 2 v3.1 — existing round-tower radial crown and long support banks

Five distinct source-constrained candidate GLB models; **66 existing whole native source owners** fitted, not new buildings, prop variants, alternate LODs, or newly created windows. The grey placeholders around the actual round tower's intermediate ring (group 2700) and the existing very tall supports (group 1675) are addressed directly.

Source main pinned to `3770d6fb25b4782e8dafec6c715f1bead824e91c`; production packed city SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Source row, cell, original piece, current piece ordinal, exact native mesh hash, OBB, paint and rotation all checked.

| Model | Actual existing owner family | Exact fits | Representative triangles |
| --- | --- | ---: | ---: |
| Radial crown coffer | 8.882 × 4.5 × 21 m broad upper ring sectors; broad multi-bay casting coffers and full rim | 20 | 600 |
| Shallow keyed spoke | 3.6 × 5 × 20.6 m lower radial spoke units; closed tall recessed panel walls and integral edge belts | 16 | 480 |
| Deep junction spoke | 4.2 × 5 × 20.6 m wider radial junctions; twin channels separated by casting ridge | 2 | 900 |
| 43 m coursed bridge pier | 3.2 × 43 × 4 m existing support piers; long inset webs and large course collars, readable at distance | 23 | 640 |
| Cast drip fascia deck | Five original 1.2 m slabs featuring cast fascia and recessed soffit coffers; exact continuous top | 5 | 850 |

The 5 GLBs use the real size of a representative selected source owner, and fitted world-coordinate geometry is exported separately for all 66 actual source placements. This package makes no new addressable windows, no light-emitting fake windows, and no holes in opaque source walls. The full original top and boundary silhouette remain at the original native box position. Model materials retain the original tint as the base, with only cast lip/edge/shadow shading alternatives. Every fitted surface is a single topologically closed welded 2-manifold; source top-plane area is **5,770.066 m²**, matched to within 0.00033 m² in aggregate and all tested original roof/deck corner positions exactly. The actual slab soffit recesses are geometry inside the original stock envelope, not collision edits.

- 74/74 earlier top-priority residual rows rejoin to exact current native hashes. All 137 source fragments of the selected 74 owners checked.
- 66 exact opaque FAR rows admitted. **8 entire owners held:** seven arch owners each have nine other source fragments outside the exact queue, and one slab has a nonzero actual cell boundary squeeze (~0.56 m). They remain wholly unchanged. Held receipt has 71 native rows.
- 56 earlier explicit placement ledgers checked; zero direct stable-owner overlap; zero overlap with conservative previous owner hold ledger.
- 22 current decoded worker-address shards checked exactly against current pin; zero worker-owned aperture or view matches on these 66 owners. **This is not a window-remaster progress count**.
- 198 independent native tier tests: all source, desktop FAR and phone FAR positions, normal bytes, paint bytes and complete owner fragments match stock exactly. These are source guard checks, not a deployed phone render.
- 40,450 fitted candidate triangles versus 792 stock proxy triangles. The cap fans and broad low-frequency relief were reduced from 78,170 triangles; performance/capacity remains untested in game. Do not install all replacements simultaneously without native mesh allocation and performance validation.
- Native exact source top area and rotations guarded; max envelope Float32 overrun <0.01 mm, closed opaque projections audited on all three orthogonal directions.
- Five representative GLBs validated by independent binary parser and actual Three 0.187 GLTFLoader.

## Visual evidence

Two exact source-authored camera poses and two explicitly re-aimed narrow-FOV inspection lenses retaining the exact same source camera eyes/hero. Every render is a diagnostic native CPU raster of actual current scene geometry and matched stock-palette directional light, not live game graphics or gameplay. Only exact existing source target fragments replace stock during the candidate render, with conservative near, district cover and skyline masks.

| Source camera | Target changed RGB pixels (>=8) | Changed outside target union |
| --- | ---: | ---: |
| Square From Above | 15,183 | 0 |
| Whole City | 1,406 | 0 |
| Square source eye, re-aimed at actual round tower ring | 74,600 | 0 |
| Whole City source eye, re-aimed at actual support piers | 11,637 | 0 |

The first two frames show actual authored geometry camera context. The second two inspection closeups isolate the building-scale intervention at the same distant source eye. Model boards use loaded exact GLBs and matched stock proxy size, not game screenshots.

## Integration

Candidate art deliverables only. Never replace stock gameplay solids, near scene, duplicated cover dress, collision, roof surfaces or original worker geometry. Match the exact stable owner, row/cell physical signature, paint and source-native SHA before any proposed native FAR draw replacement. Hold an entire owner whenever any part is near, source-held, cut, inside, skyline, district-covered, stale, or fails phone/native-squeeze admission. Preserve native material/tint ABI on integration rather than blindly replacing it with preview GLB colors. Revalidate on current HEAD; native capacity and whole-owner cell synchronization must be tested on a game-capable host before deployment.

## Reproduction

Use an exact current-main checkout plus the original release archive. Provide absolute `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` for matching Three 0.187, Rapier and meshoptimizer. Rebuild H12 current stock worker register first using the root audit script; set paths to prior exact queue H11, current register and workspace root. Run from this package, with paths resolved against your own location:
```sh
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H11_QUEUE source-native.json.gz guard-lenses.json
python build.py . WORK CURRENT_REGISTER
python verify-geometry.py .
node validate-loader.mjs .
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ placements.json.gz native-tier-corners.json
python prove-provenance.py . MAIN_PIN WORKSPACE_ROOT CURRENT_REGISTER H11_QUEUE
g++ -O3 -std=c++17 raster.cpp -o WORK/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ "$PWD" WORK current-source-routes.json
python compose.py . WORK
```

`prove-provenance.py` validates against the local H7–H11 published/source-ledger cache layout as a historical overlap check. The selected prior queue and exact source keys are included separately; materials / topology are not claimed as installed production changes.
