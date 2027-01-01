# Engine Row — recover all five existing wind-engine silhouettes at distance

**Status:** downloadable art candidates + native geometry/motion/cell-mesher validation. No live integration, gameplay screenshot, new terrain, physics or story changes. 

## Why this is high impact

On current main `1ff66fe307719e5b73676a0d892389c37bbbfe28`, the authored Engine Row is on the western cliff at y=450.01. It is already beautiful when its own district loads: four iron legs, mast lattice, power enclosure, red tail/head and ochre engine number, and a broad ten-bladed windwheel. But `src/zone/city/skyline.ts` does not carry Engine Row. The full district look can leave beyond 130 m (`src/zone/city/district.ts`). The far-cell pipeline draws only the packed eligible boxes (`src/far/far.ts`, `src/zone/city/stream.ts`).

Native unpack + undress + builtCity of the actual published city payload on this main pin gives **45 existing rows** (owners 2556–2560), nine per engine: four concrete footings, four iron leg bars, and a small upper head box. All 45 pass both current desktop and phone far filters. A direct native kind classification gives 20 girders (no painter) and 25 walls (current surface painter only registers step/rail/rail-post); the declaration audit is in `painter-check.json`. There are **zero wheel silhouettes** in the fallback here. The original five anchor locations, numbered 1, 10, 3, 5, 6, are used without alteration.

| Design | Meaning | Local triangles | Placements |
|---|---|---:|---:|
| wind-rotor | Double hoop, ten curved vanes, ten spokes | 776 | 5 |
| wind-coupling | Central red metal coupling and ochre cap | 64 | 5 |
| mast-lattice | Existing tapered mast's cross-members and X braces | 512 | 5 |
| head-tail | Existing head, tail, numeral and red top beacon | 196 (No. 1; native numbered variants 260–324) | 5 |
| drive-cabinet | Existing green base transmission, vertical shaft | 200 | 5 |

**Five discrete model designs / five local GLBs / 25 native module placements / 9,124 triangles across all five current engines.** No extra standalone tower or duplicate counting of LODs, tail numerals or placements. The full native near assemblies currently contain 25,964 triangles including the work deck and fine details. This is not a GPU throughput benchmark. Existing stock legs and footings stay as-is. Proposed new lattice tubes are 0.11m radius vs native near 0.075m diagonal radius (transitional far silhouette only). The rotor's 10.4m ring radius, 0.2m outside tube, ten blades, precise pivot, orientation and phase remain sourced from original engine definitions.

## Exact asset placement and visual-only cell masking

- Stationary parts have origin at each engine's `[x, ROAD, z]`, rotate around +Y by original `turn` degrees. The rotor and coupling use the rotor's native mover transform at `[by(e,0,BEFORE,HUB)]`, same original `moving.movers[i].at` function; **no autonomous new clock or altered wheel mechanics**. The external GLB head shows number 1; `buildKit(...,e.n)` emits the exact other four source numerals.
- Only the five upper head **visuals** may be hidden when the native replacement is ready. Never remove a solid, physics body, nav marker, story state, leg, footing, work deck or a neighbor.
- The old pin `0497260` stored head rows numbered 259619, 259628, 259637, 259646, 259655. Native current execution yielded 259611, 259620, 259629, 259638, 259647 (all shifted –8). Geometry, source owner pieces, anchors, cover boxes and original engine geometry remain the same. `replacesHead` therefore checks exact owner / centre / extents / yaw / palette, **not unstable nth**.
- Three cells (0,7,0; 0,7,1; 0,7,2) were actually generated via native `Cells.make` on the exact 45 owner rows. The visual mask removed 24/12/24 triangles respectively; no collision/solid array changed, hashes recorded in receipt. Phone and desktop each matched. The existing district cover masks the first three heads but not their legs, and all five above-road rows at engines 5 and 6. Thus merely applying blanket covers across this district is unsafe; visual substitution must be owner-specific and coordinated with actual district visibility.
- The integrator must atomically coordinate the existing far-cell mesh visual swap with `Dress`'s district visibility commit. `shouldShow` deliberately fails closed if the real far cell is not shown, the full district is drawn, ownership no longer stands, or authoritative mover state does not exist. Current `moving()` lifecycle starts wheels on district load; a persistent authority across unload/reload is **an integration prerequisite**, not silently introduced by this asset package. Keep existing `Wheel` and `SIX.pace` behavior (stopped 1/10, mission-late3, engine five brake/gust/lift). The head-mask predicate belongs ONLY in the visual far mesher, never `Phys.absent` or navigation. If any prerequisite misses, use stock. Keep the native near assembly untouched.
- `skyline.ts` is a possible integration entry only after a shared `Wheel` state and district/far-cell lifecycle hook are connected; no global skyline cover or always-visible duplicate is proposed here.

## Validation and evidence

`receipt.json` carries current SHA, original owner pieces, all native coordinates, 5 distinct mesh hashes, 25 placements, original source near triangles/bounds, current head mask, three cell hashes, desktop & phone cell mask and real source mover transform/tick receipt. Native source wheel phase equals replacement matrix at initial and one-second test phases; engines 1 and 10 stay stopped and engine 3's late state stays stopped. Additional `motion-check.json` tests source engine five brake at 1s (pace 0.8), stopped after 7s, brake release (0.142857 after 1s), and the story-owned engine-six pace override 0.35; source mover matrices match on every test. All candidate indices are in range, coordinates finite, local mesh candidates have no zero-area triangles. The brace-centre fit check on all 120 original packed-leg joints is within 73 mm of the 800 mm-wide stock leg axes; this is recorded in `fit.json`. No independent simulation or production rendering benchmark.

`comparison.jpg` is a matched offline CPU inspection of the real packed source **local far geometry extract** and source-native procedural candidate. Both frames use identical source 3955 far-eligible context rows and sampled native RockLand cliff. Same camera pose, lighting, and scan/palette mean approximation. Foreground and surrounding geometry deliberately unchanged; source window/lighting shaders not replicated. Not a screenshot captured in the game; shown as source-native model evidence only.

## Reproduce

Get the pinned repo and city payload in receipt. With Node 24, Three.js and original project dependencies available, use:

```sh
export CITY2_THREE_DIR=/path/node_modules/three
export CITY2_NODE_MODULES=/path/node_modules
mkdir -p /tmp/engine-audit
node --disable-warning=ExperimentalWarning --experimental-transform-types source-audit.mjs /path/game /path/city.gz /tmp/engine-audit/stock-source.json
node --disable-warning=ExperimentalWarning --experimental-transform-types build.mjs /path/game /tmp/engine-audit/stock-source.json /tmp/engine-audit
python export_glb.py /tmp/engine-audit models
blender -b --threads 2 --python render.py -- /tmp/engine-audit final
python compose.py /tmp/engine-audit comparison.jpg
```

The archived gzipped native scene and stock geometry extract can instead be decompressed into a render work directory. The GLBs are glTF 2.0 source-local meshes with approximate scan mean vertex colours and PBR parameters. Use `far-engine.mjs` with the native Shape material path in production.
