# Existing-city open lattice spans and large structural banks — six model families

Pinned main **f34a16eb06df1f15f7fbcc147aa062fb73ea94d8**, packed city release 878defec (SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c). This is a source-fitted **art-only candidate package**, not a live install or current WebGPU capture. Source layout, roof/top, traversal and collision remain unchanged. The existing-city grey-box problem is the target, not invented skyline buildings.

## Six new geometry designs attached to actual existing source owners

| GLB | Group / stable IDs | Construction | Existing owner count |
|---|---|---|---:|
| 01 | 61 / 337 | 46.8m low offset-belt truss, double side webs, staggered central gussets, continuous deck | 1 |
| 02 | 14 / 282 | 33m tall double-intersection inclined lattice, long two-bay braces, end posts, continuous deck | 1 |
| 03 | 503 / 3441 | 34m sealed opaque masonry shaft with engaged corner pilasters, distinct blind cores, eleven cross-collars | 1 |
| 04 | 503 / 3470,3472 | 34.4m and 13.4m cast transfer plates, layered fascia, stepped inset underside with actual bearing ribs | 2 |
| 05 | 2617 / 14 exact IDs in representatives JSON | repeated existing square steel balcony trays, returned edges, two-way underside ribs and corner seats | 14 |
| 06 | 2617 / 21527,21514 | two existing 35.6m long decks, continuous underside girders, cross-members and splice caps | 2 |

There are six actual GLBs; the 21 fitted existing source stable owners and 29 cell fragments are independent placement counts, **not additional model designs**. Source trusses 61 and 14 had opaque paint38 FAR boxes despite the original lattice/material kind. The two open web designs replace these specific boxes only in a later opt-in FAR path. Isolated orthographic projection on 96,000 side pixels per model shows 54.0% and 47.8% through-web opening, and all six top-deck sample projections retain 100% coverage. The other four retain sealed opaque backing with stepped edge/underside relief; no decorative fake openings are introduced into a residential window owner. The compact tray and large carry-deck are separate construction systems rather than dimension-scaled copies.

The existing arch owner 3458 (including both jambs and eight native nonrectangular hulls) remains completely stock: opening shape must not be filled by an approximate box. The tiny residual column21498 remains stock too. No new crossing, player route, building shell, body collision or near geometry is installed. The current paint/dressing integration must still be reviewed on a graphics-capable game host. Individual closed convex structural members overlap inside physical joints and are not a boolean-unioned collision or watertight engineering model.

## Exact receipts and nonduplication

- 28 earlier ranked native references from the prior published 14-lens gap queue exactly rejoined the current native geometries by stable owner, cell and position/normal/index/paint SHA. Current row/index numbers moved; prior and current values are recorded. 26 of the 28 ranked refs are selected; remaining 2 are deliberate holds. The three additional selected cell subdivisions are exact currently emitted fragments of those same owners, needed to avoid partial-owner replacement.
- 43 available prior V3.1 placement ledgers checked for direct stable-owner overlap and all prior exact observed owner reconciliation target/hold records checked; zero overlap. No selected owner has any current closed apartment/window/balcony worker identity intersecting the current 22-register-shard owner lists. This includes the opaque shaft and all previously source-window-free slabs. Every chosen native row is stock FAR + phone eligible, no hull, cut, time, near flag, inside or static skyline; actual full native cell mesh position bytes vs per-box local positions show zero boundary squeeze on all chosen rows.
- Candidate whole-owner geometry is clipped into actual existing cell OBBs. 29/29 rows match the current exact native hashes. Maximum world OBB overrun from float serialization is 0.0123mm; true source upper plane area 2,730.6246m² and candidate 2,730.624306m² (floating error 0.000294m²). All actual top corners match. Stock replacement tris 348, candidate 8,460 (+8,112). Real upper planes are measured only once per full piece, not counted at interior Y cell cuts.
- All six GLBs independently decoded with index, finite data, normal orientation, exact bounds, nonzero/duplicate-triangle and projection validation, and loaded via Three 0.187 GLTFLoader. The source material tint is retained; the cast shaft/plate use high-roughness non-metal material, not the steel parameters used for the trusses/decks.
- A renderer must keep an **entire source owner stock whenever even one fragment approaches stream-near, any possible admitted district card, or non-FAR/skyline protection**. The actual test renderer re-derived these guards per camera; no partial owner joins. This is a handoff requirement, not a claim that a runtime transition patch has already been installed.

## Matched source evidence

The four existing camera poses from actual repository-recorded docs/night/{galleries,harbour}/controls.csv are compared on newly extracted current pinned native stock geometry. Their exact trace rows, eye, quaternion, roll and FOV were independently reverified against the current git blobs. Both sides of every comparison use the same location, field, perspective and source-palette directional lighting. These CPU raster plates intentionally do not claim current game shaders, performance or live gameplay. Actual game screenshots still require a graphics-capable host.

| Camera source | Changed pixels (RGB≥8/255) | Stock target pixels reveal context depth |
|---|---:|---:|
| harbour/dive-4500ms | 3,546 | 1,340 |
| harbour/wide-6000ms | 2,083 | 379 |
| archive/wide-4000ms | 1,887 | 297 |
| archive/wide-2000ms | 951 | 21 |

No significant changed pixel outside the before/after union of the targeted source owners. These are screen pixels at 1280×800, not installed assets or unique building areas. First three show the open-web structural change; archive-wide-2000 shows the subtler closed-shaft/balcony silhouette treatment in the real source scene, not a justification to claim major visible gains from the slab ribs alone. Model-board-01 and Model-board-02 isolate the six real GLBs with identical stock/candidate model cameras. Best progress images: **matched-harbour-dive-4500ms.jpg** and **model-board-01.jpg**. The large transfer plate underside is exposed on Model-board-02.

## Reproduce

Set P to this package, W to an empty scratch dir, GAME to f34a16e checkout, CITY to the packed release, ART to the prior art checkout's nine-dragon-catalogue root, REGISTER to the freshly generated current worker register. Requires Node24 --experimental-transform-types, Three 0.187, Rapier, meshoptimizer, Python with NumPy/Pillow, g++ C++17. Set CITY2_THREE_DIR and CITY2_NODE_MODULES to dependencies.

    node --experimental-transform-types "$P/extract.mjs" "$GAME" "$CITY" "$ART/city-2-v31-uncovered-14-lens-queue/ranked-remaining-source-owners.json.gz" "$P/source-native.json.gz" "$ART/city-2-v31-uncovered-14-lens-queue/source-receipt.json"
    python "$P/build.py" "$P" "$W" "$REGISTER" "$ART"
    python "$P/verify-geometry.py" "$P"
    node "$P/validate-loader.mjs" "$P"
    python "$P/check-provenance.py" "$P" "$GAME" "$ART" "$REGISTER"
    g++ -O3 -std=c++17 "$P/raster.cpp" -o "$W/raster"
    node --experimental-transform-types "$P/render-native.mjs" "$GAME" "$CITY" "$P" "$W" "$P/current-source-routes.json"
    python "$P/compose.py" "$P" "$W"

Authoritative receipts: source-native-receipt.json, source-native.json.gz, fit-receipt.json, placements.json.gz, held-native-rows.json.gz, provenance-validation.json, geometry-independent.json, loader-receipt.json, route-proof.json, raster-receipt.json. Candidate-scene.json.gz contains actual world geometry keyed by placement order, not new stock game files. The stock source code and user-authored main branch remain untouched.
