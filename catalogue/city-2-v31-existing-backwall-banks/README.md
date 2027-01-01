# Existing city banks 5050 + 2641 — source fit V3.1

Current game source pin `1b237f686e71caf396917d14fcdac81e65257424`, packed release `878defec`, city SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. These are source-mapped offline architectural candidates; not installed, no new city buildings or gameplay/collision changes.

## Selection and exact admission

Current native Cells source reconciliation rebuilt the prior source view queue for groups5050 and2641. 735 complete raw current rows (713 + 22). Prior authored/recorded rank had 3,754 and 3,528 clear FAR first-hit samples for these groups; selected source owner rows account for all 7,282 of those samples. Used these two groups because earlier 1443 already has a structural casing art commission and 2581 is predominantly structural glass (not safe opaque wall work). Stable current source ID intersection with 38 prior local placement manifests is zero; receipt included. This does not imply all other external or prior incomplete formats have been audited.

194 actual unique source stable IDs (172 + 22), every selected current exact source row verified against stock current native full far-cell position/normal/paint arrays; all selected FAR on desktop and phone, no cuts/hull/near/sloped-box or conservative source camera cover conflicts in either recorded lens. 541 other rows of group5050 (bars, thin mobile-excluded and non-admitted domains, including structural open frames) explicitly retained original stock. Not a replacement of the whole source bank. Source owner and full hold metadata supplied. Group5050 isolated full native desktop FAR context comprises 611 current admitted stock boxes including held ones; group2641 comprises 22 actual stock boxes. Native top/bottom/deck and all stock openings remain untouched.

## Actual models and fitted surfaces

| Distinct geometry system | Actual mapped upright faces | Final relief faces | Safe pockets | Relief footprint m² |
|---|---:|---:|---:|---:|
| Splayed cast rebate (two asymmetric ledges and split back plane) | 352 | 36 | 72 | 1,000.82 |
| Bevel-notch transfer edge (two folded planar drainage ledges, stock deck preserved) | 224 | 200 | 200 | 529.93 |
| Blindback tapered pocket (long nested asymmetric shallow shadow return, paint80 guarded) | 56 | 24 | 101 | 297.40 |
| Low phase chevron jamb (broad diagonal fold with nested shared ridge, phase64–70) | 76 | 28 | 43 | 212.94 |
| Upper phase tiered ledge (offset chevron inner spine, phase71–79) | 68 | 9 | 15 | 30.15 |
| **Total** | **776** | **297** | **431** | **2,071.24** |

These are five distinct actual source-fit representative GLBs, not 776 models or 194 installations. 776 vertical source faces constrained to exactly four original cell-local outer corners; earcut original perimeter holes + shared physical inward relief rims. 12,096 candidate triangles vs 1,552 original vertical face triangles (+10,544). Current terrain, original source layout, roof, upward deck, gameplay, collision and stock close/near worker surfaces unmodified. No outward geometry extends beyond the exact original source OBB. 4,963.10 m² actual changed opaque texture proxy area (changed texels weighted by each original source face area, complete worker-unknown holds excluded). 783,451 changed opaque proxy texels; overlaps relief area, not additive. Actual vertex source UV remains original analytically reconstructed phase coordinate; do not integer-round new vertices and lose household identity. Preserve stock wall palette/seed/phase/normal for facade shader identity; separate physical normal for lighting.

## Worker safeguards and geometry holds

Current packed worker CityFronts + Passages matched all 50 selected phase/backwall source owners, 158 actual original worker fronts, 552 closed identities, 561 original aperture guards, 441 fixture identifiers and 14 walk bays. 42 side faces without safely matching exact worker plane or record retain stock geometry AND material. Explicit original phase-aware procedural nominal opening/fixture masks, actual raw and clipped worker hole/bay/fixture bounding rectangles protect household views and stock fixture locations. Not a claim that these windows were individually remastered. No geometry changes to unknown guard domains. 503,842 protected texture-proxy samples bit exact. Independent validation: 6,208 exact world/local stock corner comparisons, 8,787 conservative exact pocket/guard rectangle separations and 7,986 validated inward triangles. All five actual GLBs parsed independently and positions, UV, winding, normals, embedded texture, SHA256 confirmed.

The first archived dive/wide source diagnostic detected protected first-hit differences on two blindback faces. Whole-group isolated source test detected one phase-low face. Final guard union held all three original stock planes (IDs73,97,775) globally; material remains opaque guarded. Rerun every source comparison on the same final geometry. No default game shader altered. Actual runtime admission and current target identity must be checked again before opt-in live mounting. 

## Fresh photos and evidence

Exact current native source triangles with stock FrontSide culling; actual previous archive camera pose including recorded quaternion and roll. Model-only whole-bank inspection uses the same recorded archive dive eye re-aimed toward each exact existing bank separately, still actual source placement but not a gameplay screenshot. Original surrounding city deliberately omitted from isolated inspection; exact stock geometry including all held bars stays. Both arms use same native palette/window/light proxy and exposure. Real game's renderer, live post-processing, district dressing, runtime near/far transition and GPU timing not represented or certified. 

- `01-dive-9000ms-existing-banks.jpg` and `01-wide-4000ms-existing-banks.jpg`: matched source lens (960×600) comparison. Final dive 3,084 changed RGB≥8/255, 1,704 inward geometry, 4,086 protected original source samples bit exact; final wide 1,638 RGB, 790 geometry, 1,934 protected exact.
- `03-existing-5050-2641-banks-isolated.jpg`: full existing group-only geometry comparisons and exact same-scale crops stock/fit per group, all hold stock owners retained. Isolated first-hit counts in `isolated-5050-receipt.json` and `isolated-2641-receipt.json`. These are offline current-source model comparisons, not live screenshots. The full contextual apparent improvements are subtle at actual far scale. 

## Reproduction

Input exact game commit and city pack; use same Three/Rapier paths. Current queue generation uses `queue.mjs MAIN_PIN CITY.GZ PRIOR_HOUR8_ROOT PUBLISH`, preserving recorded previous rank provenance and joining actual current native source rows. Then:
```sh
export CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
# Global final hold array [73,97,775] identified explicitly by source comparison guard checks.
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY_JSON
python validate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
# Each lens: extract scene mode, project W H eye3 look3 fov up3; stock then candidate with ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt.
python append-candidate.py PUBLISH WORK
python shade.py PUBLISH WORK
# Isolated bank mode, exact actual group geometry; both final pairs:
python bank-review.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
```
Candidate only; preserve exact source and actual runtime far/cover admission. Art assets and receipts frozen, no push from this batch.
