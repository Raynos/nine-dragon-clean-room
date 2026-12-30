# Drowned Market / group 627 · lower-ring architectural relief trial

**5 distinct existing-building model designs. 5 validated representative GLBs. Native-source asset candidates only, no new skyline, no gameplay/collision/main modifications.**

The source register's group 627 contains 370 original housing blocks and 21,483 source closed window/balcony views, across numerous vertical bands. This trial intentionally addresses the lower southeast arc only (source centres y 94–138, z≥150, x≥88); it does not infer every group 627 placement is inside the Drowned Market current card. The exact current source pin is `6918843a7f12cf77fc128d400de2a045e9885719`. Released city payload SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`; original worker archive SHA-256 `a72768e4c3b355d6f0b3ab9c32fb3fa27f71c9a524c5b58b49ef90733e36a73f`. **Every source owner is an actual existing piece**, never a newly positioned building shell.

## 5 actual designs and source fit

| Distinct architectural kit family | Candidate placements |
|---|---:|
| 01: Long glazed ceramic stringcourse with drip lip (storey rhythm, alternating bands) | 116 |
| 02: Shallow tall masonry pier rib and capital (vertical rhythm) | 167 |
| 03: Closed blind-bay panel with recessed layered masonry face (no fake windows) | 79 |
| 04: Two-stage coping profile on original top bank (building crown rhythm) | 59 |
| 05: Flood-stained basal plinth and horizontal ceramic band | 140 |
| **Total** | **561** |

The native, unchanged base is a set of 93 source boxes / 93 native packed rows and 259 original fronts; 2,859 recorded source bays and 1,948 actual original opening-bearing bays. 74 original source blocks / 147 distinct source faces receive at least one candidate. There are 1,844 geometric proposals from the five reusable rules; 849 were rejected due neighboring actual packed OBBs, 434 because original aperture or hung-item keepouts, and 561 passed. Upright neighbors use exact yaw OBB SAT, tilted neighbors use all 15 axes of full quaternion OBB SAT. Horn/hull boxes are conservatively checked against their packed OBB. All 1,201 source-anchored relief parts were tested again against current native `Passages.projects`, all 289 current room cuts and 334 explicit current sills/approaches; zero approach rejections. All existing walk/street/rock/shop-board faces are excluded; all emitted candidate parts maintain the existing bay, exact native face extent and ≤80 mm external depth. The original stock base is not removed or changed. No individual window is reconstructed or counted as a new design.

Every selected native stock row is an unsplit original full box; source seed is checked using the actual current `joinMesh` paint byte. No seed mismatch in the selected set. Every candidate has persistent source piece, current row, cell, face transform and bay seed. `stockHashes` contains actual per-row native base geometry hash, original owner seed and phase bytes. Source placement evidence is deterministic at this pin, not a claim about current live shader/worker handoff; fail closed when stable piece ID, source row/cell, face orientation, bay identity or opening changes. Original stock boxes, cuts and collision solids remain immutable.

## Fitting and performance

Far export is a geometry candidate using the engine's native `Shape` in a source-local bay frame, with only the hidden mounting face omitted. The 1,201 parts imply +12,010 indexed triangles across the entire candidate set; stock full-box geometry in the targeted set is 1,116 triangles and remains unchanged. This is a bounded localized pilot, not an all-city or mobile recommendation. Merge by native cell visual batch, preserve untouched original packed mesh and stock facade shader. Do not make 561 separate draw calls or apply to every group 627 surface. Select only the visibly useful faces; current native far scheduling may keep the old mesh during replacement, so integration needs a coherent far/near transition with matching native worker treatments, source checks and no additional collision. A full live 173m capture, affected display pixels, physical runtime clearance and frame timing are not proven. Full exact headless native Shape reconstruction mounted all 561 records into four source-cell batches: 12,010 actual indexed triangles and 24,020 vertices, with 561 wrong-seed fail-closed tests and zero degenerate/index errors. See mount.mjs, verify-mounted.mjs, mounted-receipt.json. This is not a live FarView/Whole integration. Current main also changed Drowned Market pilot haptics; this package derives actual current base geometry, not a re-used positional row manifest. No gameplay changes are proposed.

## Evidence and reproduction

- `source-native.json.gz`: source-native current packed local rows and archive front/cut state (23,279 local packed rows including tilted OBB candidates; 93 exact target rows and original front transforms). 618 source dependency hashes in `source-receipt.json`, source release and archive hashes checked.
- `placements.json.gz` contains every exact fitted candidate as local Shape boxes, stock hashes, counts, and rejected approach list.
- `native-models.json` and 5 representative unique metre-scale far-tier GLBs in `models/`; these are **five representatives**, not 561 GLBs or 1,201 independent model designs. All file indices, finite positions, triangle geometry, glTF ranges and Three GLTFLoader import were validated. Runtime use should regenerate exact shape from the source-anchored procedure, not scale one representative to arbitrary face.
- The current nine fixed-camera broad-wall ray inspection found no qualifying first-hit wall of group 627; its source count alone does not prove distant visibility. The custom source-coordinate local inspection camera (eye 191,146,215; focus 128,114,166) is therefore not an actual game-camera claim. Keep deployment staged until gameplay visibility and performance are verified. The image(s) are matched offline source-model previews, **not gameplay or the full shipped renderer**. Actual matched stock source boxes and source-derived static window projection proxies remain unchanged in both frames. Camera/lighting/material approximation same stock/trial; native shader, actors, terrain, actual city occlusion and active district masks are not part of this isolated lower-arc reconstruction. Render geometry is shown to evaluate the candidate color rhythms and relief on actual native housing, not certified game quality.

Reproduce with Node 24+ and the repo-compatible Three/Rapier versions. Set CITY2_THREE_DIR and CITY2_RAPIER_FILE to installed dependency paths. The `GAME` checkout is read-only at exact current pin. `CITY_GZ` is the verified release in current `pages/city/now.json`; `PREVIOUS_SILLS_JSON` is the prior register's sills file (source consistency context only; extractor obtains actual 334 current approaches from current district cards).

```sh
node --experimental-transform-types extract.mjs "$GAME" "$CITY_GZ" "$PREVIOUS_SILLS_JSON" "$OUT/source-native.json.gz"
python fit.py "$OUT/source-native.json.gz" "$WORK"
node --experimental-transform-types validate.mjs "$GAME" "$OUT/source-native.json.gz" "$WORK/placements.json.gz" "$OUT"
python export_glb.py "$OUT"
node validate-loader.mjs "$OUT"
node --experimental-transform-types verify-mounted.mjs "$GAME" "$OUT"
blender -b -t 4 --python render.py -- "$OUT/source-native.json.gz" "$OUT/placements.json.gz" "$WORK"
```
