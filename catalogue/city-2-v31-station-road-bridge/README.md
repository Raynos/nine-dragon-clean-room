# Station Road / New Tower east bridge — opaque structural relief

**Five existing-architecture far-view model families. Offline native geometry candidate; not game-integrated, not gameplay or performance certification.**

The 44.78 m source centreline runs from (166.05, 250.03, 136.25) through (194.2, 250.03, 136.25) to (210.83, 250.03, 132.69). This kit addresses only the first straight 28.225 m span. The actual far render has one 28.225 × 5 × 8 m opaque bridge body (packed row **237776** on current main (old pin 237789), owner `310`, original piece `2887`, fragmented across cells `6,3,6` and `7,3,6`). The native near data has a thin deck row **2568**, four long side chords, twelve pitched Warren braces and twelve uprights (`156207–156234`), and district `joins()` adds fourteen concrete ribs at a 4 m rhythm. At distance the full span is almost a featureless box.

## Delivered candidate

Five model families, 44 original-geometry-backed placements plus the existing core, not 44 distinct models:

| ID | Local model | Placements |
|---|---|---:|
| sr-01 | Original opaque core + colored underside bands and source-width deck fascia | two side strips, one core |
| sr-02 | Long chord relief, flanged profile | 4 |
| sr-03 | Diagonal bay relief at native Warren brace angles | 12 |
| sr-04 | Upright bay-joint relief | 12 |
| sr-05 | Source-authored concrete stiffener | 14 |

The opaque core volume is exactly preserved (1,129 m³). Its lower 80 mm is partitioned into continuous opaque, differently painted strips on the same source footprint; the bands line up with the original cast ribs. The long members take the real source x/y centres, sizes and native pitch rotations; their depth is reduced and placed against the exterior faces of the original solid. No added geometry reaches above y250.00 (deck y250.03). Maximum exterior relief is 0.344 m, from the original authored concrete ribs. The deck route, rails, lamps, benches, turned slab row **237773**, physics, navigation and world masks do not change. Native `joinMesh` output uses existing paint IDs and palette values; standalone GLBs are only PBR approximations of these materials.

A separate first-pass open truss reconstruction from the near members was considered but **held back** because the original five-metre deep packed solid is not in the source `unseen` list. Opening the silhouette while leaving its collider would imply a fly-through opening that may be blocked. This candidate preserves the opaque body instead.

## Files
- `station-road-bridge-models.zip`: **five** individually validated local GLBs, with names `*-far-backed.glb`; no open-truss GLBs.
- `native-models.json.gz`: native page `Mesh` arrays for each module, combined bridge and two cell meshes. Requires the native city's palette rendering to look as intended.
- `placements.json`: exact full transforms, packed targets, native near source rows, original core, preserved core partitions, bounds and per-cell allocation delta.
- `native-loader-receipt.json`: CPU-only validation against the actual release City pack/current 1ff66fe source, native `Cells`, `joinMesh`, `toGeometry` and `Whole.add` for the two cells, on both desktop and phone capacity rules.
- `context.json.gz`: native packed near/far context for the local review lens; not a complete city or gameplay scene.
- `extract.mjs`, `build-backed.mjs`, `validate.mjs`, `export_glb.py`, `render.py`: reproducible native offline tools.
- `bridge-kit.mjs` and `build.mjs`: open-truss diagnostic source only, not promoted or included in ZIP.

## Integration guardrails

1. The city's real far allocator is `src/zone/city/stream.ts` (`CityGround` constructor), not the general demo `page/engine.ts`. Apply the kit only in a **copy of the original source cell far-draw box list**, after the existing `phys.isGone`, `showsFar`, `bareIn`, painter filtering. Match current row 237776 / owner 310 / piece 2887 / paint kind 38 tint0 / source dimensions and both exact cell fragments. No match or ordinary original fragment hidden => keep all old geometry, no candidate. Never insert art boxes into `PlaceGeo`, `physics`, nav or unseen lists.
2. The kit **adds 864 triangles** across the two far cell allocations (new span 888 triangles, original split box was 24). Exact additional capacity is 1,536 vertices/2,304 indices for `6,3,6`; 192 vertices/288 indices for `7,3,6`. This adds 44,928 bytes to `Whole`'s preallocated slots and no separate draw object. `Whole.add` throws if old capacities are reused; enlarge `rooms` before `drawing.whole(rooms)`. Native CPU test succeeded for desktop and phone. It is not a live GPU performance benchmark.
3. Keep original source owner state and painter/room masks and `FarView` near/far cell visibility handoff. Native turned braces retain source cell ownership. The district `shapes.ts` concrete ribs already render with the active near district; gate their far counterpart correctly to avoid duplicates in the mixed district/cell transition. No live seam/mixed-cell acceptance has been done.
4. Reproduce the actual view from both sides in motion, with the district active/inactive and each cell entering/leaving range, then inspect the underside while flying. The 30 Dec V3.1 boarding review already records a large draw/triangle jump; this change is small in isolation but still requires route, occlusion, and performance checks, including a physical phone.

The comparison is a fixed native-geometry render with approximate studio lighting and palette-based PBR. It is not an in-game capture. No game code or branch was changed by this handoff.

Current main 1ff66fe was independently extracted from the same packed release. All 31 bridge geometry records are identical except renumbered source IDs, all 201 FAR context fragments are identical ignoring row IDs, and candidate/cell native arrays are byte-identical. Current row 237776 (old pin 237789), current deck 2568 and trusses 156207–156234. Source-receipt records this. The pictured initial native geometry matches the current extracted far geometry exactly.
