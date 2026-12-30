# V3.1 existing multi-district terrace and housing banks — Hour 14

**Candidate far-geometry art handoff only**, pinned main `e6e76aec36c285e6da5f8c984d63ebd2ba676f` (city packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`). Previous published art `c777584d63f8e92212804b5e46917b432ac9e795`. No modification to main, no mount or shader integration.

## Source contract

Exactly the **122 residual native rows** for existing groups 5054, 5061, 5055, 2673 and 1739 selected from Hour 13 committed 46-lens rank. All 122 exact physical signatures (piece/group/cell/center/extent/rotation/paint) and full native mesh SHA rejoined at the new source pin. 7 whole stable pieces held because 14 other native fragments cannot be admitted on the ranked evidence; preserves all 21 fragments. Admitted 115 native rows / 112 distinct stable pieces. 460 stock upright source faces independently matched actual combined FAR cells. Direct complete full, desktop-FAR and phone-FAR native source position/normal/paint and relative-index checks 345/345 exact. 7,037.34 m² nominal original upper faces unchanged; not combined net exposed area. No expanding building envelope, standalone skyline, roof changes, added windows, collisions or near edits. Exact current source camera gates retain the original near, phone, district cover and skyline admission.

74 of 75 expected worker stable owners match native packed CityFronts, 238 fronts, 2,619 raw/clipped bays, 1,663 exact original apertures, 1,214 hung fixtures and 105 walk guards. Native worker and nominal masks union, including raw and clipped holes, fixture extensions, balcony/walk and nominal phase-accurate windows. Current 22 independent register shards reconcile **1,601 original closed addresses**, novel versus H13 cumulative; 62 nonclosed holes. These are guard identities, not windows remastered. Unmatched worker face stays stock. No invented windows, emissive content or building outlines. Original lot/phase and aperture identity remains authoritative.

## Candidate families

- Harbour lower backwall stacked rib chambers; thin terrace edge drip channel; occupied inner terrace belt.
- Upper harbour narrower backwall tapered relief; heavy bearing relief.
- Station backwall deep web and occupied sidewall band.
- Hanging bank landing edge drip geometry and occupied housing diamond relief.
- South backwall course and transfer slab; heavy plinth material-only where fit is too narrow for safe physical geometry.

Three additional modeled inward profiles (offset paired folded chambers, slanted transfer ramp, six-point diagonal spine) integrate with conservative source guard clearance. Other families use distinct existing source dimensions and adapted depth-limited geometry. Per-family exemplar GLBs are complete watertight closed source-fitted owner solids (not a detached pane). Source-fit face ledger maps many exact existing physical addresses; GLB count is not placement or window count. Representatives chosen only from stable pieces with a single native row. Original lower and upper faces remain identical, no addition outside native envelope.

## Validation

- Prior 56 explicit fit manifests checked exact source duplicate overlap zero; prior selected held owner ledger overlap zero.
- Independent current register guard addresses retained exactly; native source corner/normal/paint/index byte tests current pin.
- Source face reconstruction uses original cell-local Float32 positions, not rounded world dimensions. Inward-only bounded profiles avoid all worker and nominal aperture masks, projected fixture bounds and walk/egress.
- Current source lens provenance is retained, with exact H13 authored/recorded source eye, hero and target (except explicitly re-aimed isolated bank proof). Relevant native camera source blobs match current pin.
- Full-source CPU z-buffer diagnostics and isolated bank model review use simplified source palette/window/lamp proxy only. No dynamic dressing, player, actual GPU shader, weather, postprocessing, moving train or gameplay. Real renderer validation and integration are separate tasks.

## Reproduction / integration

Use exact source checkout, same packed city release, Node transform-types and the project's Three/Rapier dependency paths (`CITY2_THREE_DIR`, `CITY2_NODE_MODULES`). Python numpy/scipy/PIL and c++17 CPU raster. See all scripts and receipts in this directory. Start from `prior-residual-queue.json.gz`, independently rejoin stable physical exact owner/native mesh SHA, apply whole-source gate, match source cells and worker guards, verify full/desktop/phone stock corners; build candidate pocket and opaque-only textures. Constrained triangulate and screen/float holds. Stitch aligned interior bridges without adding vertices. Export representative complete six-face GLBs and validate welded manifold, winding and exact top/bottom. Exact source face placement arrays are the primary integration data; GLBs are actual representative art models. Always use original continuous source coordinate reconstruction, never rounded newly inserted uint8 bay coordinates. Keep current source paint/phase, nominal aperture/lamp and lot identity on analytic stock plane; use relief normal only for geometry lighting. Do not replace geometry in near stream, district-covered or skyline-selected path. Preserve source original collision and all stock phone/near semantics. Performance and GPU material testing still required.


```sh
# P=package, W=temporary work, MAIN=current source-pinned checkout, CITY=packed stock release
node --experimental-transform-types "$P/rejoin.mjs" "$MAIN" "$CITY" "$P/prior-residual-queue.json.gz" "$P/source-owner-queue-all.json.gz" "$P/current-rejoin-receipt.json"
node --experimental-transform-types "$P/whole-owner-gate.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" faces
node --experimental-transform-types "$P/worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/source-owner-queue.json.gz"
node --experimental-transform-types "$P/phone-corner-check.mjs" "$MAIN" "$CITY" "$P"
python "$P/register-reconcile.py" "$P" CURRENT_H14_REGISTER H13_CUMULATIVE_COVERAGE
python "$P/build.py" "$P" "$W" "$P"
python "$P/retriangulate.py" "$P" "$W"
c++ -O3 -std=c++17 "$P/raster-in-place.cpp" -o "$W/raster"
# Initial preview reported screen-sensitive faces in bad-context-*.json.
# Four float32 world projection slivers are separately held in world-float-hold-ids.json.
python "$P/finalize.py" "$P" "$W" "$P/final-hold-face-ids.json"
python "$P/stitch-collinear.py" "$P" "$W"
python "$P/validate.py" "$P" "$W"
python "$P/coverage.py" "$P" "$W"
python "$P/world-float-check.py" "$P"
python "$P/write-holds.py" "$P" "$W"
node --experimental-transform-types "$P/whole-owner-source.mjs" "$MAIN" "$CITY" "$P"
python "$P/export-whole-owners.py" "$P" "$W"
python "$P/validate-whole-owners.py" "$P"
ND2_CONTEXT_LENSES='golden/train-bridge harbour/wide-1500ms harbour/wide-3000ms zone/station-road golden/whole-city inspection/residual-5054 inspection/residual-5055 inspection/residual-5061 inspection/residual-2673 inspection/residual-1739' bash "$P/preview.sh" "$P" "$W" "$MAIN" "$CITY"
python "$P/compose-bank-review.py" "$P" "$W"
```

## Final geometry, source-fit and model validation totals

- 11 complete unique representative GLBs, 2,968 triangles summed across exports. Exactly one complete source owner per GLB. Binary and normalized geometry independent audit against 159 previous H10–13 GLB rows shows no overlap. A twelfth material-only heavy plinth field is not counted as model.
- 115 exact native rows / 112 stable pieces admitted. Actual mapped 113 native rows / 110 stable pieces, including 94 physically fitted rows / 93 stable and 19 material-only rows / 17 stable. Two native rows completely stock. Seven other stable source owners held at whole-source gate, separate.
- 260 upright surfaces with genuine inward relief; 820 pockets covering 2,400.249107 m² nominal original source-plane union. 21,594 final upright triangles vs 920 stock, +20,674. No roof, stock top/bottom, near, phone, collision or walk change claimed.
- 1,570,281 source protected texture samples exactly retained, 855,395 changed opaque-only samples. 1,601 novel existing closed aperture identity guards (not modeled windows).
- Explicit holds: five exact protected source-camera pixel mismatch faces; four nonpositive world-float32 projected triangles/face cases; three sibling faces additionally retained stock as precaution on the source owner where one whole-city protected sample shifted after edge conformance. All 12 held geometry faces now original source plane with opaque material guard still applied where appropriate.
- First conformance pass repaired 129 aligned interior edge cases without new positions/UV/depth, +600 tris. Subsequent rollback revalidates all surviving candidate triangles positive after Float32 world conversion, all local mesh perimeter corners, whole-source manifold six-face GLB and unchanged upper/lower topology. Final conformance pass needed zero extra stitches.
- `asset-index.json` distinguishes actual whole-owner model count, exact stable placement counts, per-profile face/pocket counts, dimensions and source mesh SHA. `held-owners.json.gz` explicitly records all 9 held ranked rows (7 rejected whole-piece and 2 admitted but wholly unchanged), not silently excluded.

## Final exact source camera controls

Ten final paired stationary CPU source-lens proofs, all zero outside target union and zero protected geometry, original lamp or RGB differences. Complete current stock source frusta and explicitly isolated same source eye bank views are separate scopes, not game screenshots.

| Lens | Stock target pixels | RGB ≥8 changed | Inward geometry samples | Protected exact |
|---|---:|---:|---:|---:|
| golden/whole-city | 4,271 | 539 | 237 | 2,772 |
| golden/train-bridge | 0 | 0 | 0 | 0 |
| harbour/wide-1500ms | 2,250 | 323 | 213 | 1,672 |
| harbour/wide-3000ms | 1,547 | 251 | 224 | 1,041 |
| zone/station-road | 2,549 | 666 | 193 | 1,748 |
| inspection/residual-2673 | 89,703 | 7,323 | 14,143 | 53,646 |
| inspection/residual-1739 | 70,758 | 9,436 | 5,523 | 45,962 |
| inspection/residual-5054 | 22,391 | 4,410 | 1,857 | 15,266 |
| inspection/residual-5055 | 22,424 | 4,241 | 5,157 | 12,296 |
| inspection/residual-5061 | 4,982 | 1,010 | 495 | 3,361 |

Train Bridge is an exact near/card-mode negative control: zero visible source candidate pixels, zero frame changes. Whole City absolute changes remain modest at whole-city scale (539 changed frame pixels); no citywide visual-completion claim. Final source camera JPG names, dimensions and SHA256 are in `visual-final-receipt.json`.
