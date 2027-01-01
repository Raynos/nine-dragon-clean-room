# V3.1 existing rock dwelling bank LOD candidates

**Five actual fitted model banks, independently validated. No runtime patch, no physics changes, no game integration or GPU proof.** Source pinned at `f34a16eb06df1f15f7fbcc147aa062fb73ea94d8`. Addresses from the 2,548 native packed RockHome census, not invented windows or housing blocks. Every asset is an aggregate bank in its actual source coordinates: mean world origin is stored on the GLB node as translation.

## Scope and model geometry

| Native cell | Design / actual structural profile | Closed addresses | New fitted seats | Stock → candidate triangles |
|---|---|---:|---:|---:|
| 2,3,2 | 8-point compressed masonry rebates, 4 depth rings |54|49|24,430 →23,082|
| 5,3,2 | 8-point post/lintel rail profile, 3 depth rings |44|44|20,067 →17,825|
| 6,5,1 | 16-point faceted hewn collar, 4 depth rings |42|42|22,144 →22,726|
| 2,2,1 | 6-point walk-clearance drainage-sill profile, 4 depth rings |39|39|17,314 →15,468|
| 7,1,7 | 12-point tapered hood seat, 4 depth rings |39|39|20,590 →20,098|
| **Total** | **5 distinct bank meshes** | **218** | **213** | **104,545 →99,199** |

209 original windows and 9 original closed door leaves; 62 walk-adjacent. Five tight-rock sites entirely stock. Of admitted sites 58,176 original hewn/moss triangles preserved, 12,004 authored profile triangles; all 218 stock non-seat components including same closed pane identities, door leaf and lamp, filler, hanger remain copied from stock worker. None of these counts are installed gameplay assets, new apertures or new housing blocks.

## Validation

- Actual stock `unpackRock` and `packRock` roundtrip byte exact. `Maker.dug` evaluated individually for each original record; separately built native `seatOf` exactly matched the entire initial worker wall index/attribute sequence. Remaining worker geometry and pane unchanged. Exact source blob and SHA-256 in source-receipt.
- Actual current `unpackLand` terrain triangles near each address checked using native-generator-like local normal ray intersections. Aperture center/edge and outer ring are guarded; every authored triangle lies on one outside side of the actual open rectangle; all vertices within stock seat local AABB. Stock native rock and moss faces retained exactly by source scan IDs. New outer edge seats slightly below measured local source rock at each point. No additional stand, board, way, room or collision. Walk-adjacent projection never exceeds native bound; tight retains original geometry.
- Independent validator compares current records against earlier exact ordinal ledger, checks all 218 pane/worker identities, parses all five archives, tests GLB byte/hash integrity, position and index agreement with native render input, no out-of-bounds index, distinct GLB and topology hashes, and rechecks each new authored triangle against its actual aperture and stock seat envelope.
- CPU matched review uses exact native land and geometry with source scan means approximated, not the game's actual rock shader, global city context, HDR lighting or gameplay. 69 m review plus magnified inspection at the same matching cameras: candidate stock-near projected bank-area count is 97–98% of stock-near across wide reviews. Both-visible terrain pixels unchanged. The comparison is a counterfactual extending the stock near mesh, not a claim of an improvement over the actual shipped far shader. Separate terrain cropping exposes only the exact selected source bank.

## Integration gate: HOLD OFF by default

The shipped rock shader draws its own continuous marks beyond the real desktop rock worker's 22m/26m tile thresholds. These models are candidates for an opt-in mid-distance geometry trial, not a recommendation to globally install or suppress shader detail. The high-cliff hewn profile adds 582 triangles and is not approved for performance; other four are measured lower-cost vs full native near geometry. Never replace the current close art. Before promotion, use the real engine with a game-capable host and source camera from a district to these banks; verify no shader double-mark/overlay, source-exact per-address emission and identity, phone disabled, native worker transitions and LOD budget at same camera. No fallback global shader change. Should the actual far shader already outperform this, retain stock. No visual replacement advanced to main.

## Archive and handoff

Each model is a standard complete GLB in its own losslessly deflated ZIP, not a ZIP counted as another asset. GLB preview normals are normalized; zero/negative-orientation native packed normals use the exact geometric face normal per affected corner, with split preview vertices only. Degenerate stock triangles are dropped in the preview only (counts per file in validation.json); every other preview triangle position and winding remains exact. Source/native runtime arrays, manifests, CPU geometry renders and triangle counts above are unchanged. Unzip with `unzip 01-compressed-masonry-rebates.glb.zip`. Match exact binary SHA-256 in validation.json before import. GLB uses native scan-mean preview PBR colors, not stock TSL pane/scan program. Runtime data in each `NN-replacements.json.gz` stores newly authored seat geometry in the stock attribute schema, plus exact placement ordinal, scan IDs to retain, and instruction to keep all separate stock worker parts. Build actual replacement at each address by preserving stock seat triangles with native `rock-dark` / `plaster-mossy` scan IDs, then merge authored mesh. Non-seat geometry remains from original worker; no replacement for held rows.

Reproduce with current pinned source and a compatible local Three.js install:
```sh
mkdir -p recovery
CITY2_THREE_DIR=/path/to/node_modules/three CITY2_NODE_MODULES=/path/to/node_modules node --experimental-transform-types export.mjs /path/to/main-pinned recovery
python build.py recovery .
python preview.py .
g++ -O3 -std=c++17 raster.cpp -o recovery/raster
python render.py recovery .
```
Independent validator expects previous stock rock address-ledger.json.gz in recovery (from `city-2-v31-rock-address-census`) and the exact published model ZIPs. Native capture data regenerated by export.mjs; no raw terrain duplicated in repo; source hashes tracked.

