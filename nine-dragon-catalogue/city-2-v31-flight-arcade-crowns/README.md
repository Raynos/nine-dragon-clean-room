# Nine Dragon City 2 / V3.1 — existing archive-visible arcade and crown banks

Current main pin `5d502e81f370f7e6b195d766661a28ebf1cf45f9`, actual packed city release 878defec. New candidate batch distinct from source groups 2640/2665. No main edits, installed assets, near geometry, collision, openings, roof geometry or live game claims.

The historical recorded camera trace re-analysis identified existing group **2287** with 14,800 clear source samples on 64 rows and group **2554** with 9,840 on 74 rows (two trace lenses combined). We fit **259 actual native source fragments** spanning all current admitted relevant upright fields, not merely the visible rows: 140 in 2287 and 119 in 2554. Entire native exact far + phone owner keys verified using cell, native row, active piece index, stable piece ID, center, half extents, rotation, paint, cut state and exact compiled source cell-local stock positions.

- Group 2287: 45 true concrete-box piers, 40 paint80 backwall infill panels, 55 slabs.
- Group 2554: 18 vertical paint27 shell faces, 20 vertical paint19 shell/crown fragments, 81 slabs.
- Left original: all hulls, arches, rotated bars, phone-excluded thin shapes, and other unselected source domains. Exact held owner metadata in `held-owners.json.gz`. This includes 770 earlier trace samples attributed to rotated bars; no attempt to replace these with opaque blocks. The earlier clear samples covered by selected owners total 23,870 (historical diagnostic pixels, not actual installed art count).

Five actual distinct architectural relief GLBs, each one source-fit exemplar with full fitted arrays:

| System | Existing face count | Retained inward geometry | Safe recessed fields | Fitted area |
|---|---:|---:|---:|---:|
| Three-stage broad cast channel on structural piers | 90 | 75 | 240 | 1,976.74 m² |
| Offset stepped arcade infill on original phase80 windowed walls | 80 | 31 | 84 | 334.55 m² |
| Double-rabbet horizontal terrace-edge groove | 272 | 272 | 272 | 883.63 m² |
| Folded service gallery cassette, original paint27 vertical wall rhythm | 36 | 36 | 76 | 3,744.81 m² |
| Faceted tin crown casing, original paint19 vertical wall only | 40 | 40 | 120 | 4,757.72 m² |
| **Total** | **518** | **454** | **792** | **11,697.45 m²** |

The initial triple-reed pier experiment was **rejected** visually: many subpixel strips made the existing arcade appear speckled in the recorded wide trace. Revised to a shallow, broad three-stage single longitudinal cast channel with two continuous bevel rings and a tapered ridge (0.20 m depth ceiling, smaller on thin axes), preserving the original pier silhouette. One original backwall face, ID247, had a protected first-hit sample displaced in the initial dive trace and is retained as its exact stock plane in final arrays. All 518 source surfaces retain original four stock cell-local corners, phase, paint, source placement and all top/bottom surfaces. Original roof silhouette and tin roof material domain remain stock.

**15,397.30 m²** approximate opaque material field, overlapping the fitted relief area, not additive. +19,868 triangles / +427,200 nominal unpadded geometry bytes across retained faces, +94,016 analytical float2 per vertex if used, not measured GPU cost. Actual representative GLB count = five; not 259 unique models or 518 installed faces.

Current native CityFronts + Passages matched all 40 selected paint80 owners on 145 existing worker faces (1,498 raw/clipped bay records, 793 holes, 770 closed address views, 662 fixtures, 41 walk bays). 75 selected surface matches: direct guard union covers 393 hole identities, 329 fixture identities and 17 walk bays. Original 3.2m backwall phase, stock nominal aperture bounce and window/pipe/fixture footprint protected; housing material only on unguarded field. Paint16/18/19/27 vertical native source domains remain opaque; no changes to structural openings/hull geometry. Independent validation: 4,144 exact stock world/local corner checks, 20,904 final triangles, 15,120 inward triangles, 6,895 physical pocket-vs-guard rectangle checks and 348,355 protected proxy texels bit-identical. No screen-dependent geometry mounted, no gameplay.

## Reproduce

Source pin and release are exact in source and worker receipts. Use the same Three and Rapier import roots. All source queue, camera frames and original trace quaternion/up supplied.

```sh
export CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY_JSON
python validate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
# For each archive lens, extract scene mode at 960x600. Preserve camera quaternion and roll up vector.
# Raster takes W H eye3 at3 fov up3, stock then candidate with ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt.
python append-candidate.py PUBLISH WORK
python shade.py PUBLISH WORK
# For isolated whole original groups (held far owners included), use bank mode and supplied isolated lenses.
python bank-review.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
```

The frozen candidate is not a production shader patch. Preserve analytic continuous original facade source coordinates and source normal/position for original lot and household identity; inserted physical normals affect lighting only. Leave default close geometry and all gameplay unchanged. No actual GPU timing or renderer runtime proof; model source diagnostic only.

## Final camera checks

Historical recorded wide and dive traces supply actual quaternion/up vectors, eye and focal length. Native current source geometry is CPU projected; these are **not exact archived screenshot comparisons**, not a running game, not a replacement for current performance/appearance tests. The first narrow reed profile was discarded, and face247 remains stock in all final payloads. Both final wide and dive trace comparisons use the same final shared geometry:

| Source trace / 960×600 | Stock target pixels | RGB changed ≥8/255 | Same-owner inward geometry | Protected screen samples bit-exact |
|---|---:|---:|---:|---:|
| archive/wide-4000ms | 16,115 | 13,035 (2.263%) | 8,888 | 2,228 |
| archive/dive-9000ms | 11,938 | 9,352 (1.624%) | 6,183 | 1,867 |

No protected geometry, protected lamp or protected RGB mismatches remain; no substantial pixel change outside the union of target owners. Original trace roll preserved. Candidate material and relief have not received subjective game-art signoff; the source proxy cannot establish TSL as-built aesthetic quality.

## Whole-existing-bank inspection

`03-existing-arcade-crown-isolated.jpg` compares full native existing desktop far groups from the original recorded wide eye, re-aimed for full silhouettes. Held stock owners retained intact; surrounding city intentionally omitted. Group 2287 includes 420 native boxes / 5,040 stock triangles; group 2554 includes 875 native boxes / 10,500 stock triangles. These are all actual native source surfaces, not standalone invented city buildings. These isolated CPU source group tests show 189,570 / 92,749 changed pixels and 122,008 / 78,158 same-owner inward geometry pixels. All 67,739 protected source backwall samples in group2287 are exactly unchanged. Group2554 tests only opaque target surfaces and had no protected aperture samples (0); no claim that new windows were remastered there. No new holds discovered in either isolated inspection.
