# Group 1443 exposed structural arcade — five actual architectural casing systems + a separate masked material trial

**Current main:** f6f01b61ee46d57aac18016778f1f1360eb7de68 (City 2 release 878defec SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c). **No new building, invented housing, gameplay edits, physics edits, or production integration.** This is a source-grounded offline appearance candidate on the actual west cliff arcade.

## Exposure and identity
This group has 84 original housing blocks in the full register, but the prior nine-camera coarse source probe's **13 weighted samples / 9 hit rows** (Market 4, Terrace 4, Flight 5) were all **surface-80 blind-back structural rows**, not the homes. The current exact unpack, post-undress active source index, cuts and Cells extraction re-match all nine by original piece ID, row, cell, center and half bounds. Their row numbers happen to remain unchanged on the current pin; no general offset assumed. All nine have native closed-view addresses; none was replaced by new geometry. See exposure-receipt.json and current-fit-proof.json. The current worker register holds 586 closed views across 123 exact source owner pieces; all 123 excluded from geometry replacement.

Actual local stock architecture consists of repeated cast slab bands, deep existing arch-shaped structural cutaways, vertical shear walls, support columns, plinths and short bearing blocks. The candidate changes the structural rhythm of these existing pieces while retaining the stock bounding envelope/colliders and all address ownership. It is not an additional tower. The matched camera starts at the real v3/market source eye (5.6, 228.6, 87.4), re-aimed to group1443 center (-180,214,45) with a 30° horizontal model-only crop. Native local packed scene only; surrounding whole-city masks, gameplay state, renderer shader and live camera coverage not simulated.

## Five distinct native model designs

| Design | Exact row placements | Stock tris | Candidate far tris | Near tris | Structural form |
|---|---:|---:|---:|---:|---|
| back-01-folded-floor-course | 65 | 780 | 2,860 | 3,380 | Continuous layered slab fascia and cast drip step; stock top intact |
| back-02-fluted-shear-blade | 75 | 900 | 5,700 | 8,100 | Recessed opaque thin blade with sloped twin-channel web and unchanged perimeter |
| back-03-stepped-pilaster | 90 | 1,080 | 4,680 | 5,400 | Tapered shaft, base, collar and capital |
| back-04-terraced-footing | 28 | 336 | 1,232 | 1,456 | Broad load-bearing plinth with recessed waist, unchanged upper support plane |
| back-05-offset-cantilever | 30 | 360 | 1,080 | 1,320 | Diagonally offset lower toe and widening bearing bracket |
| **Total** | **288 / 261 original pieces** | **3,456** | **15,552** | **19,656** | 5 systems, 10 GLB representatives (far+near are two representations, not additional systems) |

Each closed opaque model is constrained inside the exact original individual local OBB. All candidate mesh vertices are finite, no degenerate triangle, welded manifold edges twice with opposite direction, positive enclosed volume, complete stock top plane with four original top corners. 576 generated far/near placement meshes pass; no row with pitch, hull, cut fragment, source view owner, or invalid native far/phone admission is selected. Independent current native reconstruction re-matches all 288 by row/cell/active index/stable piece/center/half and confirms zero corresponding original worker fronts, bays, openings, doors or shops. All 615 declared source hash dependencies checked against bytes. The nine direct-hit back faces, stock source collision geometry and all 586 closed-view records are preserved. All ten representative GLBs imported through current Three 0.187 GLTFLoader. Each is anchored to a particular current actual row; reconstruct true placements with build.py, not scaling indiscriminately.

## Separate opaque-only material candidate, zero new native triangles (not a sixth model)

Current original Cells.joinMesh position, normal, index, paint bytes are hashed on 204 actual vertical blind-back faces (51 native source rows), all 9 prior direct-hit rows included. Base stock owner number and integer horizontal paint coordinates copied from native paint attributes; CPU thrown() aperture/fixture proxy uses actual source seed and phase. The isolated diagnostic preserves the union of nominal aperture/rim/shutter/balcony/hood/cooler footprints and 325 matched actual archive window footprints. At 192×192 samples per source face, 3,458,398 protected texels remain exactly equal across both arms, 4,061,858 opaque texels undergo candidate toning. This is CPU mask equivalence, not production derivative-shader equivalence. Candidate uses exact source IDs and stable world-level bands; material must be gated to those specific original faces, with actual far/near identity and runtime mask tests before rollout. No invented windows; unmodified source arrays.

## Geometry / runtime caveat

These are review-only candidates. Current production Whole slots are allocated against source stock geometry. Do not replace arbitrary cells without calculating exact emitted vertex/index capacity, slot reservation, stay/hide/demolition masks, and verifying current source and live renderer. Far increases 12,096 triangles over 5 touched native cells, max +8,752 in cell 1,3,4. capacity-upper-bound.json reports conservative per-cell GLB deindexed vertices, indices and 20v/4i bytes against stock 24v/36i per selected box (940,032 additional bytes total); **not** a mounted-Whole proof, draw or FPS claim. Use strict actual fitted replacements only; do not pad or globally change far tiers.

## Reproduction

Set CITY2_THREE_DIR to current installed Three root, CITY2_NODE_MODULES to current dependency directory with rapier, and PIN to exact current read-only source checkout. Current stock worker address shards are required for aperture-owner holdout. Existing city package current 878defec release must match checksum.

    node --experimental-transform-types extract.mjs "$PIN" city.gz native-stock.json.gz source-receipt.json
    python build.py native-stock.json.gz . current-register
    node validate-loader.mjs .
    python capacity.py .
    node --experimental-transform-types mask-extract.mjs "$PIN" city.gz exposure-receipt.json casing-material-addresses.json.gz
    python casing-render.py . work
    node --experimental-transform-types verify-current.mjs "$PIN" city.gz .
    blender -b -t 3 --python render.py -- work . current-register 1200

All photos are **offline matched native-geometry/model and CPU material proxies, not gameplay screenshots**. Original local stock geometry and matched camera/light are preserved; no source game edits or claim of live visual quality or frame-rate.

### Photographic verification

- **01-group1443-architecture-comparison.jpg**: separately rendered 1200×1032 source-native stock and candidate frames, both 64 Cycles samples, identical re-aimed Market source eye and lighting, 873 native rows in local crop and 586 unchanged source-window geometry proxies shown wherever camera-visible. Five fitted systems shown. Stock native paint is approximated for model-review only.
- **02-group1443-blindback-material.jpg**: 930×1180 isolated source wall-face projections before/after CPU masked material, proving source-visible exact faces but explicitly excluding surrounding city. No new geometry. This visual is intentionally diagnostic rather than a new environment model.
- Optional combined atlas smoke test **successfully executed** at 760×654, 12 samples; all 204 exact native faces received matching UV assignment; 325 closed-window footprints held in texture proxy and remaining 261 represented by unchanged geometry proxies. Not published as a photographic update due low sample grain. Reproduce with the same blender command using `760 atlas` rather than `1200`, after casing-render.py work outputs. No live game shader, masking, streaming or performance claim.
- Composite photo script: `python compose.py /path/to/package-parent` expects work/ and publish/ sibling directories. See render-receipt.json for exact camera, dimensions and SHA-256 of review artifacts.
