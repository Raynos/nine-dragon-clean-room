# Existing support-pier banks — native groups 10 and 198

Current main **f34a16eb06df1f15f7fbcc147aa062fb73ea94d8**, packed city release **878defec**, SHA256 **7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c**. Candidate handoff only. The existing city has not been edited, and no new skyline structures are invented.

## Scope and visual result

The H9 exact uncovered-owner queue identifies 7,942 clear FAR vertical source samples for group 10 and 5,050 clear FAR vertical for group 198. These are existing high structural support piers, not housing units/windows. Three concrete tiers on one existing group 10 shaft and the eight concrete shaft sections and two iron crown ties of group 198 are fitted. The other shaft and previous group-10 beam commissions are left stock in this new package so previous work is not counted twice. Native group 198 lower footings and middle cross-braces remain stock. This is a broad structural depth solution for large monolithic support faces, not microprop work.

| Candidate system | Exact stable pieces | Representative GLB |
|---|---|---|
| Three-course compression web and split recess | 271 | 01-spliced-plinth-pockets |
| Paired tapered intermediate pier rebates | 272 | 02-split-tapered-pier |
| Long fluted upper pier with double collar | 273 | 03-fluted-crown-pier |
| Four-course broad concrete twin support webs | 721, 726 | 04-heavy-twin-pier |
| Alternating stepped service recesses | 722, 727, 723, 728 | 05-stepped-middle-twin |
| Narrow central chamfered upper twin cassettes | 724, 729 | 06-narrow-upper-twin |
| Sealed stiffened iron crown ties | 730, 741 | 07-closed-crown-tie |

**7 distinct actual model GLBs**, 13 stable existing source pieces, 13 current native source rows, 48 vertical faces fitted, 248 substantial closed recesses, 1,488.446 m² pocket footprint within 3,271.506 m² native total surface area, 5,548 candidate triangles against 156 stock triangles (+5,392). Recess geometry stays within the exact stock piece envelope. These surfaces are not new windows: all four projected faces stay closed, original upper/lower planes preserve the exact native triangles, and no collision, walking or room geometry changes are proposed.

Two matched recorded source-camera CPU renders use the exact current source triangles, the old recording eye/target/roll and stock palette proxy. At 1600×1000, the recorded archive-wide frame had 10,002 stock target pixels and 2,770 changed RGB pixels (threshold 8), harbour-wide had 12,903 stock target pixels and 3,694 changed RGB pixels. Both had zero changed pixels beyond the stock/candidate first-hit union. Context excludes live renderer shaders and artist district dressing, so this proves geometry/readability only, not game screenshots. The isolated group 10/198 renders use actual native geometry and native positions, 128-sample CPU ray tracing and matched camera/light, no surrounding city or in-game claim.

## Current-main reconciliation (important)

New main moved transient native row IDs by -18 for each of these 13 pieces after the H9 queue checkpoint. Rejoined by **exact stable piece, cell, source native mesh hash, center, half dimensions, paint and source flags**, not old row index. Each prior hash matches current source byte-for-byte. Current row and prior row remain separately in placements. All 26 actual local desktop and phone Cells.make checks match raw joinMesh positions, normals and per-corner paint bytes exactly (including actual cell origin); no boundary squeeze differences. All 22 current worker-address register shards rechecked — zero worker front records or window addresses owned by any target. No cover/skyline holds found for the two selected render views; the 14-lens admission pass preserves whole-row stock at the 10 White Wards and one train-bridge near/covered holds. Real runtime near, cover, sky and phone admission are integration guards, not optional style flags.

## Integration contract

- Reconstruct exact current native source key and nativeMeshHash before fit. Preserve near renderer and actual collision/nav/gameplay; far candidate only, both desktop and phone source admission required. No change to any physical layout, top/bottom, roof, portal, skyline or near rendering.
- Per-face world positions and topology in candidate-scene.json.gz, source fit in placements.json.gz. Models are representative **world-axis centered** geometry, not a double-applied quaternion; use the row's exact native face frame and center. For families fitted to several stock sizes, use the generated exact per-row mesh rather than uniform scaling of an incompatible local half extent.
- Each closed recess is inset from its actual source face. Pocket depth capped at 0.30m for concrete, 0.19m for iron, and by native narrow dimension; no holes, no outward growth. Use original source colour identity and the existing near-surface material pipeline; candidate PBR colours are stock palette-based preview values, not substituted runtime shader.
- Integrated GPU validation, material/lighting consistency, performance and LOD transition remain open. No live installation is claimed. Do not count historical lens samples as unique modeled area or completed housing/windows.

## Evidence / reproduction

current-native-10-198.json.gz contains all 24 original native stock group rows and source signatures. fit-receipt.json, representatives.json, placements.json.gz, source-receipt.json, worker-receipt.json, boundary-receipt.json, geometry-independent.json, current-admission.json, route-proof.json, raster-receipt.json record current source and geometry checks. This package reuses the prior published H9 city-2-v31-uncovered-14-lens-queue/ranked-remaining-source-owners.json.gz as input (its SHA256 is in fit receipt), and fourteen-lens camera sources city-2-v31-hour9-review/all-review-lenses.json. The two selected recorded poses are copied to current-lenses.json.

    # Node24, compatible three and rapier3d
    node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PACKAGE/current-native-10-198.json.gz PACKAGE/source-receipt.json
    python build.py PACKAGE PRIOR_UNCOVERED_QUEUE
    node --experimental-transform-types admission.mjs MAIN_PIN CITY.GZ PACKAGE ALL_REVIEW_LENSES
    g++ -O3 -std=c++17 raster-stream.cpp -o SCRATCH/raster-stream
    node --experimental-transform-types render-native.mjs MAIN_PIN CITY.GZ PACKAGE SCRATCH PACKAGE/current-lenses.json
    python validate.py PACKAGE CURRENT_REGISTER PRIOR_UNCOVERED_QUEUE
    blender -b -t 4 --python render-isolated.py -- PACKAGE SCRATCH
    python compose.py PACKAGE SCRATCH

CITY2_THREE_DIR and CITY2_NODE_MODULES identify compatible source renderer dependencies. Actual current worker receipts generated from exact current register and all 22 shard digests. The render-native.mjs stream uses no large persisted full scene mesh. The generated GLB binary validation independently checks normals/index bounds, three opaque projections and exact original horizontal triangles versus current source, zero duplicate same-facing triangles. Native source-group comparisons are diagnostic candidates only.
