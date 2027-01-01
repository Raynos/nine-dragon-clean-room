# H19 current-source H18 housing worker native integration feasibility

Current exact source `76438c94347052e73e1384f053cf29a1f3a42646`, packed release `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Uses frozen H18 worker A+B geometry/datasets only: **zero new GLB designs or unique models**, no installed gameplay, no modified main, no new city objects. This is a practical opt-in native renderer feasibility pass for the previously made existing city architecture.

## Current exact geometry and apertures

- 80 prior exact worker rows (59+21) with 66 physical relief owners. Fresh actual native stock join admits 62 whole exact desktop+phone FAR housing/backwall owner boxes in 16 cells. Four candidate owners 20691, 20714, 20720, 20734 remain untouched due native original piece fragments (3–6). The source match is exact original piece + cell + face, invariant mesh SHA, position/half, paint and source flags; current native row/nth/piece index is rejoined, not copied from previous ordinal. Original native near, collision, nav, removed geometry and top/bottom remain unchanged.
- 153 actual inward-relief faces, 565 pockets, 50,754 total replacement vertices / 17,064 replacement triangles including retained stock native faces. 951,454 actual triangle/guard checks zero overlap. 946,176 phase barycentric samples, Float32 source phase max error 1.17e-7; rounded-byte phase would misaddress 154,993 samples.
- Re-derived current packed CityFronts + native Passages on all 62 exact source owners: 228 actual worker fronts, 2,084 raw and clipped bays, 1,220 holes, 1,037 fixtures and 70 walk slots. All 228 actual current guard records match previous full raw/clipped geometry, fixture, walk, cut-band collection exactly except row ordinal. Current dressed owner nameOf/keyOf match is **unique across all 59,239 current native source pieces** for every admitted owner.
- 1,174 exact original closed address identities match current full 22-shard register by face/cell, bay/seed/ordinal, window/balcony type and aperture coordinates. 1,034 also have exact raw-register owner association. The remaining 140 belong to original owner 22431, whose raw register owner association is absent (empty owner list in both H18 and H19, not a conflicting owner); the exact actual runtime unique current dressed owner name `214.25 272.11 72.25` at current source center [214.249,272.11,72.251], actual front key, face ID and exact actual clipped apertures were all independently rederived. Thus all 1,174 original identities retain current exact runtime owner protection. Explicit direct current association and missing raw-register owner list are documented separately in `direct-guard-rejoin-receipt.json`, `raw-register-owner-missing-analysis.json` and `current-worker-front-receipt.json`. Do not treat raw unowned register rows as unique without direct current validation. These are protected existing windows, not remodeled window models.
- Actual measured inward physical depth tag and exact original source parent normal on 38,790 generated kind16 vertices; max actual depth 0.2500004m, independent measured depth packing error <9.91e-9m. 1,088,039 strict actual source vertical-storey position samples have zero mismatch using the original kind64–79 housing 3m phase and kind80 backwall 3.2m phase. Wrong raw kind16 phase would misaddress 827,452 samples. Original stock window phase preserved; relief depth AO is bounded darkening proxy on only generated kind16 surfaces, not simulated or raytraced occlusion.

## Actual native CPU runtime proof

Actual current `Cells.make`, `toGeometry`, `Whole.add` and native Three geometry: 16 candidate cells allocated before insertion, 376 masked replacement row insertions, 47,974 unrelated stock box slices and 391,344 stock land vertices unchanged byte-for-byte across 144 mask checks. Exact native separate optional phase/relief/depth and parent normal slots, same-cell replace, removal/re-add, all other slots, repeated add/restore, near and stock path. Stale source, changed exact native vertex, bad phase and malformed depth fail closed. Current stock CPU Whole buffer 78,638,664 → 84,621,360 bytes (+5,982,696 B, +7.61%); 314 normal cells allocate no optional phase/depth/etc fields. This is CPU allocation correctness, not live gameplay or real hardware performance.

Additional actual source FarView controller CPU lifecycle proof: single original FarView (all:true, seen:null) with disjoint actual native Whole stock/candidate banks. All 330 source cells filled in 165 native ticks (2 per tick), shown/made330 missing0; every one of 16 candidate cells passed actual near handoff, immediate removal/refill, dirty keep then source refill, exact full native bank restoration, plus ordinary stock cell lifecycle. External gone/cover/painter input masks simulated; no full gameplay wiring, player physics or visibility streaming claim. See farview-lifecycle-receipt.json and runtime-integration-notes.md.

An integrator must preserve the existing full FAR predicate incl cover, near, painter takes and gone flags; never add the same admitted cell in two FAR banks, reserve max capacity before first add, fail closed on current source signature change, preserve collision/navigation and stock/near path. No gameplay install included.

## Reproduction

```sh
export CITY2_NODE_MODULES=/path/to/node_modules CITY2_THREE_DIR=/path/to/node_modules/three OPENBLAS_NUM_THREADS=1
python "$P/merge-source-packs.py" "$MERGED" "$H18_A" "$H18_B"
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$MERGED/placements.json.gz" "$P"
python "$P/pack-housing-phase.py" "$P" "$MERGED"
python "$P/check-vertical-phase.py" "$P"
node --experimental-transform-types "$P/rederive-current-worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/current-housing-source.json.gz"
python "$P/guard-join.py" "$P" "$MERGED" "$CURRENT_REGISTER"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/test-farview-lifecycle.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-gpu-data.py" "$P" "$MERGED"
node --experimental-transform-types "$P/derive-fresh-native-lenses.mjs" "$MAIN" "$CITY" "$P"
python "$P/rejoin-current-ranks.py" "$P" "$MERGED" "$H19_CURRENT_RANKS"
python "$P/select-cameras.py" "$P" "$MERGED" "$H19_CURRENT_RANKS" "$H18_B" "$H18_A/current-whole-city-camera.json"
node --experimental-transform-types "$P/extract-phase-preview.mjs" "$MAIN" "$CITY" "$P/housing-gpu-selected.json.gz" "$P" "$P/fresh-authored-cameras.json" "$P/camera-selection.json"
```

Actual selected GPU subset data is 43 physical owners in 10 original candidate cells chosen to cover exact current source highest-value own-window/train-bridge clear-FAR routes and all current existing group1059 inspection banks, plus six independently selected unchanged actual H19 context cells. Independently verified fresh current rank physical owner/center/half/paint rejoin without trusting the old source row ordinal, exact selected clear-FAR source wall observations: 4,001 of 4,001 admitted own-window, 1,241 of 1,280 train-bridge, and 1,677 of 1,898 Whole City. These are current root rank observations, not selected-subset live renderer visibility claims. Current native SpringCamera/local Physics re-solve for authored own-window matches prior camera exactly; train-bridge and Whole City current fixed authored poses likewise. Two same-eye tight reaims inspect existing area, not actual gameplay aim. Actual 37 compiled current stock shader/native source modules plus package manifest/lock and 2 fonts verified exactly (41/41 Git blobs). Private opt-in shader source patch uses original cityWalls, depth and phase adapter, stock material path retained; no uniformFlow alternative.

GPU capture optional, with private independent Vite workspace containing index.html, preview.mjs, vite.config.mjs, exact pinned source blobs+fonts under source, and matching node_modules. Build then copy whole-preview-data.json.gz into dist:
```sh
CHROME=/path/to/chrome-headless-shell WIDTH=960 HEIGHT=600 LENSES=4 ND2_QUERY='&readback=1&aa=1' node "$P/capture-webgpu.mjs" ./dist "$P"
python "$P/validate-gpu.py"
python "$P/check-depth-screen-mask.py" "$P"
python "$P/check-owner-screen-mask.py" "$P"
```

## Actual native WebGPU verification — 4 strict visual passes

28 actual matched 960×600 frames across four current authored/source-eye lenses. Actual current source native Whole/Joined/Indexed/BatchedMesh, original cityWalls and opt-in stock/phase/relief/depth source shader, real 4× MSAA software WebGPU pipeline. All 7,284,552 actual GPU bytes initially byte-exact and CPU arrays then retired. 3,267,548 expected bytes changed, zero actual disagreements and zero writes outside independently expected reserved target ranges. GPU restoration exactly byte-for-byte. All four stock and candidate repeat frames and restored stock frame are pixel-bit-exact. Original native shader vs optional stock baseline differs only 21/3/1/13 pixels, maximum channel delta 1/1/1/3; zero significant ≥8 deltas. All accepted strict evidence boards clearly labeled source FAR subset, simplified lighting, NOT gameplay. Current changes are modest, not a full-city visual transformation.

| Current native source eye / aim | Candidate vs stock ≥8/255 | Depth-only ≥8/255 | Repeat/restore |
|---|---:|---:|---|
| Own-window source eye reaim group2102+2103 | 577 | 30 | exact |
| Own-window authored source route | 278 | 107 | exact |
| Train Bridge authored fixed source lens | 396 | 197 | exact |
| Whole City authored eye reaim group1059 | 531 | 111 | exact |

Independent source projection containment on all four lenses: zero **any** changed pixels outside both (a) conservative 2px-dilated actual original+replacement physical owner screen union using current native stock and candidate world Float32 triangles; (b) depth-only tagged actual physical relief 2px-dilated potential screen support (depth > 0.015m). Hidden/occluded source geometry enlarges conservative mask; this is not a complete first-hit or full gameplay protected-window pixel guarantee. The separate exact 1,174 current source physical aperture and unique runtime owner protection is established in CPU guard/phase proof above.

Current exact source 41/41 compiled source modules/assets/manifest/lock; latest observed origin/main 854c5ef61bb0f3c9c8b8d782481c63d98c72c081: all 680 distinct actual loaded native CPU/FarView+worker guard+camera+GPU paths unchanged relative to pinned 76438 source. Lighting or gameplay paths not in subset not claimed unchanged. No new GLBs, no gameplay install. See gpu-validation.json, depth-screen-mask-receipt.json, owner-screen-mask-receipt.json, shader-capture-receipt.json.gz and 0–3 labeled actual native source WebGPU comparison JPGs.
