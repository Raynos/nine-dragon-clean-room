# Existing city bank 2634 — source-fit V3.1 artwork

Pinned current source: `1b237f686e71caf396917d14fcdac81e65257424`, packed city release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. This artwork is an offline source-mapped candidate, not installed in game. No new building, changes to layout, gameplay, source windows, native near geometry, roof, deck or collision.

## Exact owner and conservative admission

Previous hour's eight-lens source queue identified 150 actual existing stable source owners in group2634, with 10,447 clear FAR first-hit pixels and 6,102 conservatively possibly covered pixels. All 150 current native rows and exact source signature (cell, source row, stable ID, active piece index, box center/half, rotation, paint, cut state) reconcile with the new main pin. All 150 are raw desktop and phone FAR eligible, no cuts/hulls. This does **not** imply the actual current runtime has them admitted.

This batch explicitly holds **69 source owners** globally, because the current authored Train Bridge camera could have active station-road (63) or station-road plus station-road-north (6) covers. All 69 are original stock, even where the archived wide trace would permit them. Conservative whole-owner union across these two source lenses, not a per-sample permissive replacement. The exact held rows are in `held-owners.json.gz` and current admission signatures across all 150 rows in `native-owner-admission.json.gz`. The selected 81 have no possible cover, no native near-cell or skyline-cover flag in either source lens. In future production integration one must check native current admission **again**; leave default off. This deliberately gives up 4,598 previous clear archived-wide pixels to avoid a risky overlapping source group.

81 selected existing source IDs = 16 concrete (paint16), 48 slab (paint18), 17 phase housing (paint64/68/69/72). All four exact cell-local corners of all 324 upright selected faces rejoin to actual current native far Cells.make geometry and stock paint bytes. All roof/deck/top/bottom faces and original unselected owners remain stock.

## Five genuine geometry designs

| Distinct treatment | Native upright source faces | Relief faces | Inward pockets | Recess footprint m² (approx.) |
|---|---:|---:|---:|---:|
| Battered concrete collar, paint16 | 64 | 64 | 64 | 860.06 |
| Double-sill drainage fascia, paint18 | 192 | 192 | 192 | 623.40 |
| Nested low-phase coffer with flat inner insert, paint64 | 24 | 14 | 20 | 105.61 |
| Bifurcated middle-phase diagonal spandrel, paint68/69 | 20 | 11 | 25 | 86.78 |
| Three-layer horizontally banded shoulder, paint72 | 24 | 18 | 42 | 106.92 |
| **Total** | **324** | **299** | **343** | **1,782.78** |

Five source-fit representative exported GLBs, all have actual inward nonplanar geometry, not five color swaps. The fitting arrays preserve exact outer four local corners and original source plane UV (earcut on outer original perimeter plus exact contained relief voids; no edge subdivisions). Every candidate is inward and constrained to its actual existing source volume. The physical depth profiles are distinct: two-depth asymmetric battered collar, folded horizontal fascia lips, nested square insert, asymmetric diagonal paired cheek, and triple ring with sloping inner plane. Walls retain existing paint phase and household keys; material design uses a restrained stock palette tint plus weathered opaque fields, only outside guarded regions. The approximate opaque area 3,346.53 m² overlaps the relief area and is not additive.

9,614 final outward candidate triangles against 648 original triangles (+8,966). Source geometry estimate +192,902 nominal lower-bound unpadded bytes plus +45,488 analytical UV float2 bytes if stored per added vertex. Not measured GPU costs. Existing compact integer paint coordinates cannot correctly encode inserted fractional coordinates; production must reconstruct continuous original plane phase/UV sufficiently to keep source identity, old normal used for original household lot logic, physical relief normal for lighting only.

## Source worker safeguards and independent QA

Current original CityFronts and Passages decode all 72 phase-housing owners in group, 288 source fronts, 867 closed window/balcony addresses, 691 hung fixture records. Of these, 17 selected phase owners / 68 exact worker fronts / 213 original closed addresses matched. No claim that 867 windows have been remodeled. The original apertures, balcony rail/hung/fill, walk bays and any cut bands remain unchanged. Exact worker raw and clipped bounds + original phase-aware shader nominal window/bounce/fixture union (sill margin) protects every affected guard. 214 selected worker guarded hole IDs (including other aperture types), 161 fixture identifiers, 2 walk bays. All 209,337 guard-texel values bit exact, shader-proxy lamp textures unchanged; 3,376 independently projected pocket/rectangle separation checks, 2,592 exact world/local original corner comparisons, 6,922 inward triangles checked against exact protected pocket bounds. All five GLBs independently parsed and normals/index/position checks passed; 5 independent SHA256s. No screen geometry holds additionally needed.

## Actual source-camera comparisons

Current native source base meshes software-projected with stock FrontSide culling, historical actual archived camera quaternion incl roll for wide trace, unmodified exact authored fixed Train Bridge camera, and a re-aim from the recorded wide eye toward the full group for isolated native geometry review. No new game screenshots; no GPU, dynamic dressing, real renderer/post-processing or gameplay. Both stock and candidate use the same CPU stock palette/window/light proxy, and actual source owner depth and protection are checked.

| Lens | Target stock pixels | RGB changes ≥8/255 | Same-owner inward geometry pixels | Protected stock screen pixels exact |
|---|---:|---:|---:|---:|
| archive/wide-2000ms (960×600) | 3,756 | 1,310 | 1,039 | 1,582 |
| golden/train-bridge (960×600) | 4,828 | 2,406 | 1,638 | 1,539 |
| Isolated whole existing bank (720×900) | 77,025 | 29,794 | 29,070 | 26,553 |

Counts are actual native CPU source projections and not full game captures. Stock-target pixel counts differ from earlier rank census because screen sample masks include near-range pixels and narrow fascia that previous ranking excluded. Nothing outside the source owner union changes using the same CPU proxy. Both screen guard and lamp mismatch counts are zero. `03-whole-existing-bank-2634-isolated.jpg` is the clearest visual: exact original 150 native boxes, source positions, unchanged held stock geometry (69 owners), source eye re-aimed; not a standalone building or new skyline. Surrounding city intentionally omitted for model QA. Both full lens photos demonstrate how comparatively subtle the permitted changes are at real source camera distance; no claim of PS5 quality or visual signoff.

## Reproduce

Use the exact pin, release SHA, current source arrays and environment-specific Three/Rapier import roots. All source, stock/current camera, gate and worker identity evidence, face fitting, GLBs and independent receipts included.

```sh
export CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
# Exact fitted candidates: final hold list is [] after all three protected sample tests.
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY_JSON
python validate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
# Each lens: extract scene mode at 960x600 projected exact current native camera.
# Isolated lens: extract bank mode at 720x900, preserves actual whole group.
# Raster CLI args W H eye3 look3 fov up3; stock then candidate with ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt.
python append-candidate.py PUBLISH WORK
python shade.py PUBLISH WORK
# For bank-only current source model:
python bank-review.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
```

Revalidate admission on latest main, remaining current district covers and actual GPU appearance; never promote the entire enclosure blindly. No push by this batch agent.
