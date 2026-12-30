# H16 Tea Hill phase80 native source proof

Source pin `7b8b3eaf09dc262ff3538e605e7c3244a37980ab`; packed source release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. H15 groups 1443 / 1444 supplied the exact fitted models. **No new GLB designs, addresses, nor newly remodeled housing blocks counted in this package.** This is an opt-in native proof of the previously held phase80 backwalls, not a game integration.

## What changed

- Source floor semantics: `src/fronts/plain.ts` defines bare backwalls as 3.2m storeys with zero offset; `pages/city/look.ts` uses the same 3.2m `back` path. H15's experimental housing relief shader admitted only 64–79. Phase80 required its own original material semantic, not treating relief as a 3m house or generic concrete.
- The proposed private Vite material carries `facadePhase` Float32 and `facadeReliefKind=80` only on generated opaque relief triangles (raw kind 16), derives effective parent kind and 3.2m floor selection through `wallBack`, then uses the source weathered solid-wall color and zero relief emission. Coplanar unchanged surfaces use original source phase80/native procedural fronts; stock/near geometry and material class remain unchanged. This is an optional separate candidate FAR bank, not a global shader change.
- All 44 exact previously held source owners with valid physical relief admitted (of 56 phase80 total; 12 have no physical relief and remain stock), 83 relief faces, 188 existing geometry pockets, 306 already-counted closed original addresses rejoined to current source register. 176 actual current worker fronts, 316 apertures, 243 fixtures, 20 walk bays. 126,494 actual relief triangle/guard checks with no overlap. Original roofs/undersides retain exact source bytes.
- 331,264 Float32 barycentric phase comparisons max 5.675e-8; rounded byte approximation max .348 and 58,118 incorrect bay samples. Independent parent-plane world-height check: 1,308,160 deterministic native samples, zero floor-identity mismatch outside 178 precisely-near-floor-boundary samples conservatively excluded. Old wrong 3m/offset formula mismatches 976,739 relief floor samples; correct 3.2m formula matches all those. Max world Y difference 9.88 micrometers from native Float32 translation, not material identity claim for arbitrary screen pixels.
- Native `Cells.make`, `toGeometry`, `Whole.add` and actual Three arrays test all four exact affected cells; held split/missing/stale/malformed rows fail closed. Phase80-only split reserves 79,579,600 B vs native stock 78,636,792 B (+942,808 B, +1.19894%); dedicated candidate bank four native rooms, 326 untouched plain rooms. Each extra Float32 attribute 291,760 B. 288 candidate-row insertions tested under desktop/phone/pseudogone masks; 13,099 unrelated stock box slices and 52,656 land vertices stayed exact. Near, other slots, stock bank all stay exact; restored slots are byte-identical.
- Production prerequisites: preserve actual FAR absence/coverage/painter predicates, reserve capacity before first insertion, no duplicate stock/candidate cell, adopt separately only after current renderer staging and hardware performance verification. No gameplay, collision, navigation, or main branch modifications. Parent normals and improved anti-aliasing are separate H15 experiments not automatically enabled here.

## Reproduce
```sh
export CITY2_THREE_DIR=/path/to/node_modules/three
export CITY2_NODE_MODULES=/path/to/node_modules
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$H15_FITS/placements.json.gz" "$P"
python "$P/pack-housing-phase.py" "$P" "$H15_FITS"
python "$P/guard-join.py" "$P" "$H15_FITS" "$CURRENT_REGISTER"
python "$P/backwall-semantic-check.py" "$P" "$H15_FITS" "$MAIN"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/extract-phase-preview.mjs" "$MAIN" "$CITY" "$P/housing-phase-data.json.gz" "$P"
```
Use exact current source mirror and dependencies with the Vite proposal; see source module receipt. The same source-authored Tea Hill eye is used unmodified and re-aimed toward the existing group 1443 to examine the actual fitted backwalls. Native stock adjacency is selected as context. This test is not the complete live city.

## Actual native WebGPU proof and visual-stability hold

37/37 original compiled source files and dependency manifest/lock are byte-identical to pinned main. The private Vite build modifies only its material graph. 12 real 960×600 SwiftShader WebGPU frames using the original source `Whole/Joined/Indexed` and patched `cityWalls` material, four affected source cells plus six stock context cells, simplified lighting. This is not full gameplay. True Tea Hill view: 377 changed pixels (64 ≥8/255); same source eye re-aimed: 6,125 changed pixels (1,136 ≥8/255). Original unmodified shader versus opt-in stock differs by zero pixels at true source lens and only four at ±1/255 in inspection. Stock repeats and both restorations are pixel-exact.

The candidate **fails strict image repeatability**; do not promote. Candidate repeated image differs by 29px (12 ≥8/255, max22) at true lens and 201px (79 ≥8/255, max43) in re-aimed inspection. These differences are all within the union of the two measured candidate-vs-stock masks and within 1px dilation of the initial change mask. All native GPU data is nevertheless exact: 2,436,136 actual GPU bytes read, 1,200,741 expected candidate bytes changed, zero mismatch and off-target bytes, candidate-repeat GPU hashes identical and restored stock GPU hashes exact; CPU buffers actually retired. Both before/after images are labeled **visual stability HOLD**, not success claims. 

Independent CPU pixel-center rays against exact native selected source triangles provide a useful diagnostic, not a GPU attribution: 227/230 unstable pixels hit tag80 relief first, all 230 hit affected cells, closest second forward-face intersection >24cm for both lenses, none within 5cm. Conventional coincident-face depth fighting is not supported by those samples. Fragment derivatives/helper invocation behavior on new small oblique triangles is a plausible hypothesis, not established. Test a targeted parent-normal blend, correct source-plane derivatives, and MSAA on same locked images before promoting any branch. No global antialiasing or material rollout is proposed. All original source remains unmodified and reversible.
