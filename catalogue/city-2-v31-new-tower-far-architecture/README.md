# New Tower — recovering the missing architectural shell

**Five distinct candidate model forms, ten valid GLBs (desktop detailed far and phone variants).** This is the existing 32-slice New Tower ring, source group 2700; not a new building, not roof clutter, not an integration or gameplay result. Current main `6918843a7f12cf77fc128d400de2a045e9885719`; actual packed public release 878defec SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.

![Matched native model render](01-new-tower-far-restoration.jpg)

## The real issue

The city defines a hollow stepped ring, 24–45 m from XZ (120,140), 250 m street, homes 259.5–465 m in `src/districts/new-tower/plan.ts`. In the current native `Cells` extraction, its full height has existing authored near-only structural ribs, horizontal floor courses, stepped crown caps, lower building ledges and light-strip casings. They were not gray-box replacements: they are actual existing source architecture. `src/page/drawn.ts` marks painted-solid rows `near:true` and `src/far/far.ts` explicitly excludes them in `showsFar`. Their entire visible structural rhythm is therefore absent when the packed-far city is substituted. Adding a generic housing overlay on top of the near scene duplicates that intended detail. Our initial diagnostic proved no full-height seams or full-width belts would fit safely; it found 377 smaller bay/plinth candidates in three design classes, but discarded that direction. Only the five native-restoration families below are counted here.

The prior source inventory has 576 original housing blocks and 11,629 closed private views in group 2700 (all faces, including inner and side faces), not 11,629 apartments. This exact current extraction audits **522 original outward-facing home faces and 5,556 existing closed native views**; 512 intact complete packed-far faces have actual worker aperture and stock seed/phase receipts, while ten cut/fractured faces are held from the overlay trial. All 522 actual worker faces participate in restoration aperture guards. 8,297 local actual source boxes extracted, 1,047 source group fragments. Native original cut and sill banks (289 physical room cuts, 334 approaches across 181 cards) are unchanged; no changed card/cut paths from the published sill extraction.

## Five specific native geometry families

| Family | Original near-only source rows retained | Accepted far candidate pieces | Desktop candidate tris | Phone candidate tris |
|---|---:|---:|---:|---:|
| Faceted tall radial casing rib | 31 | 626 aperture-checked fragments | 12,520 | 6,260 |
| Folded horizontal original floor course | 105 | 105 | 1,680 | 1,050 |
| Stepped upper crown coping | 32 | 32 | 512 | 320 |
| Sloped lower structural ledge | 32 | 32 | 512 | 320 |
| Recessed original light-strip solid casing (unlit proxy) | 23 | 23 | 230 | 230 |
| **Total** | **223** | **818** | **15,454** | **8,180** |

The 1,612 original candidate rows expand into 2,207 bounded candidate segments including split ribs (not 2,207 authored assets). The ribs are split only against measured archive aperture projections; geometry inside the short or obstructed intervals is withheld. 1,389 original complete floor courses are also held because their actual source projected envelope intersects existing worker openings. The source near geometry **remains unchanged** even where it crosses its painted wall. 178 accepted pieces also clear all modeled stock nominal paint masks; the further **640 are conditional** on worker/packed-far phase, derivative blend and current renderer verification. These crossings are explicit, not erased. The 178 strict nominal-mask-clear subset is filterable by `strictNominalPaintClear` in `restoration-mounts.json.gz`. The preview illustrates the entire bounded, actual-worker-aperture-clear candidate; do not accidentally promote that conditional set. No new window/hole, moved building mass, roof, pane, floor or gameplay state is introduced. No light or emission is synthesized for the actual time-dependent slit.

The independent verification of the native world buffers checks 36,930 moved vertices against their corresponding original oriented boxes, 15,454 indexed triangles, no invalid index, no degenerate triangle or inverted orientation, maximum source envelope excess 0.00001343 m (float rounding). 81,921 worker aperture projection comparisons and 183,456 stock nominal mask projection comparisons (the latter are CPU masks, **not live shader output**). Actual stock far rows for these near-only structures are zero triangles. The original 223 selected near boxes total 2,676 triangles (12 per source box); the candidate is a selectively split, styled model, not a simplification of the original near scene nor an FPS claim. The representative GLBs have exact metre scales and source references in representatives.json. Their sum is not the per-instance runtime budget. Three GLTFLoader read all ten, valid indices and distinct binary hashes independently checked. Native geometry uses source color palette proxy; the live shader and actual renderer budget remain untested.

## Existing city integration guard

Do not remove the original near rows, turn off their `near` flags, or change the solids/collision list. Use exact current `nth`, cell, original OBB, source native near flag, tint/shape and source identity; fail closed if a row changes. The row reference is from the packed source drawn file, not the group housing-piece ID and not an invented scene offset. A far-only visual batch of these five forms belongs inside the relevant original far-cell visibility lifecycle, with no duplicate when the near cell appears. The 178 strict candidate segments are the first trial; conditional rows stay out until same-build geometry/phase and aperture appearance checks pass. No new globally enabled near LOD, no global far gate override. Original district/mission covers and changing lights remain authoritative; time-dependent slit is unlit in the offline model and cannot supersede current game state. Validate same-build Terrace and Cube cameras, true shader masks, transitions into source-native nearby details and current phone/desktop draw/triangle/time budget. This package does not implement those changes.

## Reproduce and verify

Native extraction and fit use clean workbench checkout at the stated main pin, Node 24, native Three 0.187 and Rapier from repo-compatible packages; exact blob list is in source-receipt.json. `sills.json` is the prior native authored interior guard; unchanged card and cut dependencies are verified in extraction. All output in a separate directory; no writes to the shared source checkout.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_RAPIER_FILE=/path/to/rapier.mjs
mkdir -p /tmp/tower-models
node --experimental-transform-types extract.mjs /path/to/game /path/to/city.gz /tmp/tower-models sills.json
node --experimental-transform-types fit.mjs /path/to/game /tmp/tower-models/extraction.json.gz /tmp/tower-models sills.json
node --experimental-transform-types restore.mjs /path/to/game /tmp/tower-models/extraction.json.gz /tmp/tower-models/mounts.json.gz /tmp/tower-models
python export_glb.py /tmp/tower-models
node validate-loader.mjs /tmp/tower-models
python verify.py /tmp/tower-models
blender -b --factory-startup -t 3 -P render.py -- /tmp/tower-models
python compose.py /tmp/tower-models .
```

The stock and candidate render use the actual historical `v3/terrace` eye (240.4,425.1,-17.7), re-aimed 73-degree review crop at the same existing tower, actual packed stock rows/eligible roof context and identical source-dice CPU window projections in each arm, identical non-game studio lights. Near city context and game postprocessing/weather/dynamic light/actors are omitted. The image is a matched offline model comparison, **not an in-game screenshot** or proof of runtime far appearance. Detail crops are from the same matched photo rectangle, not fabricated extra views. Geometry output, export and render scripts included. The first rejected overlay `models.mjs` and `fit.mjs` are a reproducible diagnostic only, not additional authored deliverables.
