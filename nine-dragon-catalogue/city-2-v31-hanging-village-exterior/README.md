# Hanging Village · 27 exact house fallback candidates
## Rank 8 / 49: the suspension under the houses and their private frontage

**Art-only native Shape geometry prototypes. Not integrated, no game captures, no PS5 or phone performance claim.** This is five architecture-surface model families applied to existing City 2 addresses, not new skyline/buildings. Each family has one representative middle GLB plus equivalent reduced far GLB (10 files, 5 designs). The native module sizes and colours them deterministically for all actual positions from the current house lists. No standalone fictional houses and no props or interiors are added.

The rank-8 / rank-49 V3.1 catalogue asks for a convincing structural load path under hanging homes and visual depth across the gorge. The native district currently has excellent detailed house recipes when fetched, but its unloaded district fallback consists of coarse packed floors, body blocks, anchor blocks and struts. Both real street groups are addressed: 12 houses in HOUSES (source `where.ts`), 15 houses in SECOND (`second.ts`). All 27 floor centres semantically matched by millimetre-scale tolerance to real packed floors, then to their owner IDs. The same packed release in current main and pinned extraction is 878defec-7f242b7d.city.gz. The complete matched rows, owner IDs and cell IDs appear in `catalogue.json`.

| Format | Actual scope | Count |
|---|---|---:|
| Designs | distinct native parametric modules | 5 |
| GLBs | representative middle and far variants | 10 |
| Existing addresses | verified, not new buildings | 27 |
| Existing fallback box rows | unique IDs, 205 desktop / 143 phone-eligible | 205 |
| Parametric family instances | 4 modules per address | 108 |
| Front apertures | actual deterministic front door + window shapes; not independent models | 63 |
| Native desktop stock fallback | 205 x 12 triangles | 2,460 |
| Proposed reduced far tier | candidate geometry | 9,892 |
| Proposed middle tier | candidate geometry | 60,278 |
| Native existing house(h, true) comparator | full close-detail same addresses; not exact shipping whole district draw | 120,408 |
| Maximum individual candidate overhang vs. matching native full house envelope | mid / far | 0 m / 0 m |

Five authored surfaces:
* **Timber aperture shell**: measured front/rear/side envelope, native door side, exact deterministic window apertures, wood panel rhythm, recess and no public interior admission. Closed opaque recesses are very deliberately not glass/aperture into private apartments. No fictive interior glow or lamp hooks.
* **Split tin roof crown**: actual roof ridge, slope, eave span and gable closure; folded roof panels cast geometry shadows. Both tiers stay within original near house silhouette and preserve veil.
* **Gallery edge / joists**: wide horizontal deck ribbon and narrower cross-beams/joists. Existing platform and cliff junction known and preserved; sparse silhouette rail only, no change to traversal.
* **Long suspension cradle**: four actual 5.4m lower-row support pairs. Extra diagonal load-path cross members and wider splice shadow within native close envelope; never new traversable rails.
* **Short suspension bracket**: 23 existing short 1.55m support pairs with readable anchor plates and actual load to the deck.

## Current-source guarantees and caveats
Source extraction pin 049726043ac62e634b1e81867733ae8253763554, current main 1ff66fe307719e5b73676a0d892389c37bbbfe28. The `pages/city/now.json` release pointer is unchanged; the current 289-room cut table includes all 53 previous rows plus 236 new cuts. Rerunning real `Cells` and `joinMesh` against the current cut table reproduced the same 205 rows using old native undress. A FULL current checkout extraction was then run with current cards, cuts, roof admission and undress: owner and all spatial/paint/coverage fields are equal, but current native nth row IDs are each eight lower after updated undress. All geometry arrays are exactly equal; only the row-index arrays differ. Catalogue identifies current IDs for integration, not stale source rows. Current native extraction used 3123 admitted roof rows instead of 3277 at source pin. Current relevant source blob hashes and differences are recorded. In particular the lower-terrace rail gap correction in `second.ts` is not touched (SECOND itself unchanged); `stream.ts` now handles room-cut to full-cover promotion in an atomic update. Preserve this.

All 205 matched boxes are fully contained by the native district's real covers. The original renderer already masks them when the proper district has its native look (not a blanket remove). **Do not simply draw these GLBs over the packed rows.** The integrator should tie the candidate row-level render-only mask to actual cell/district transition and guard against missing neighbor/cut/portal admission:
1. Verify exact row key with current packed release and original owner/centre/half/rotation. If ownership or room records differ, keep original alone (fail open to original render).
2. Only make the candidate render-only substitution for a matching fallback cell that is being drawn. Source `bareIn` and `phys.isGone` remain authoritative; if the existing district is admitted or the underlying owner physically changed, remove candidate and preserve the native stock transition. Preserve current `changing()` settled() logic, `painted.takes`, exact cuts/room ownership and the active cell. No `card.covers`, solid, game hook, roof veil, floor mesh, nav, door, lantern, private room changes.
3. No broad mask over a building or cell. It must filter only the exact matching 205 row keys while the corresponding candidate render is present; existing context rows—including rails, terrace approach, stair, rock, props—untouched. Never use coordinates alone for masking. The `far` candidate is 4.02x the eligible original geometry in this district subset, **not** a claimed budget or performance pass. If GPU budget fails, reduce per-device geometries or fall back to stock. Dynamic renderer/CPU/GPU performance, clipping, Z-fighting against actual native rock and surfaces, visual transitions, load state, open cuts, and matched camera on phone remain unverified.
4. Draw merged family meshes per cell (not 108 extra objects) and source-derived transform. Prefer fewer solid geometry faces and baked/analytic material rhythm at greater distance. Test actual camera pixel density around 90/130m load/unload and 112m far-cell boundary; there is no proposal to alter those original thresholds. Phone's 143 fallback rows vs desktop's 205 are original eligibility counts, not a phone candidate benchmark. Never expose a private room in an unloaded district: use closed opaque panels.

## Preview
Matched offline geometry-only pair with the exact original native far row boxes and the proposed reduced-far module group. The cliff is the same shared surface, reconstructed from actual `cliff.json`. Source material colors, approximate lighting and procedural cliff grain only; the original procedural far window shader, adjacent city, actual game atmosphere/fog/reconstruction and runtime layers are NOT represented. Views are inspection cameras, not live in-game screenshots. Therefore compare geometry silhouette/structural continuity, not final relative visual quality. 

## Rebuild locally

Use a clean checkout of the pinned original source, a separate checkout at current source and the exact compressed public release (SHA-256 in catalogue), the project's installed Three.js, Node with TypeScript strip support, Python + NumPy, and Blender for inspection only. The asset generator itself uses the project's native procedural `Shape`.

```sh
export CITY2_THREE_DIR=/path/to/game/node_modules/three
git -C "$CURRENT_GAME" show HEAD:src/zone/city/cuts/878defec.json > /tmp/current-hanging-cuts.json
mkdir -p /tmp/hanging-meshes
node --experimental-transform-types --disable-warning=ExperimentalWarning extract.mjs "$CURRENT_GAME" "$PACKED_RELEASE" /tmp/hanging-meshes/extract.json
node --experimental-transform-types --disable-warning=ExperimentalWarning build.mjs "$PINNED_GAME" /tmp/hanging-meshes/extract.json /tmp/hanging-meshes "$CURRENT_GAME"
python3 export_glb.py /tmp/hanging-meshes .
HANGING_SAMPLES=48 HANGING_VIEWS=overview HANGING_VERSIONS=stock,far blender -b -t 2 --python render.py -- /tmp/hanging-meshes .
```

The packed file is not republished here. Art source, receipt and representative geometry are the deliverables; the runtime integrator shall re-run and validate.

Analytic illustrative projected footprints (60° horizontal FOV, 1080px / 720px widths) are in `projected-footprints.json`. At 112m, a 1.05m ridge is ~8.8px desktop or ~5.8px phone, while a 0.298m strut is ~2.5px or ~1.7px and a 0.10m recess is <1px. Preserve the macro roof/crown, larger spans, privately closed window contrast, and load path first; fine rails and recessed trim should simplify or be painted at far. This is a projected-size estimate, not runtime evidence.

Four representative houses (v63, v59, v33, b0h0) evaluated against the actual current native house recipe through the front, a diagonal gorge direction, and below-cradle orthographic mask. Far silhouette union IoU **94.57–98.12%** and middle IoU **94.34–97.99%**; coverage retains the close silhouette with sparse support members. These are geometry-only union tests (`silhouette-checks.json`), no depth occlusion or game performance. All 10 representative GLBs were imported by Blender, index count and local bounds independently verified. The QA removed two zero-area duplicate gable triangle indices per house per tier; the visible rendered geometry is unchanged. All final representative and combined candidate geometry in both tiers has zero degenerate triangles (threshold: double area > 1e-8 m², see `mesh-quality.json`).

Re-ran native envelope check for every house against the **exact current shipped static recipe flags** (not just native house(true) comparator). All 27 hold 0 m overhang for both tiers; those actual native house calls contain 93,156 triangles in aggregate, distinct from the 120,408 all-true envelope comparator. Other district geometry, moving overlays and props are excluded. See `native-envelope.json`.
