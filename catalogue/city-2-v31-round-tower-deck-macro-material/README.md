# City 2 — material-only macro paving on existing round-tower deck

**Separate material experiment, no new GLB/model count and no new geometry**. Existing group 627 deck (32 stable whole owners, all source slabs) at world y=250 m. All original plane positions, paint and normal bytes, native indices, collision, near layout, and actual worker-owned windows are untouched. The ring is visible between existing structural supports. Treat this as one narrowly scoped material-layer proof, not a citywide distant-view remaster.

Source main `3770d6fb25b4782e8dafec6c715f1bead824e91c`, packed city SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Direct native source extraction found 256 eligible broad upright, opaque, whole-owner top surfaces over eight ring tiers in groups 627 and 2700. Current 33-lens rank has the largest horizontal coverage from Square From Above. That rank also counts undersides, so exact current upward-facing triangles were separately rastered: positive source eye, negative below-deck eye tested. The source y250 deck is chosen, all 32 existing source rectangles 9.119×22.2m. Their nominal summed top area is **6,478.1376 m²**; rectangles overlap, this is *not* the unique union area or visible floor area. Upper ring top y259.5 is mostly occluded and not changed. No new wall/window/roof geometry.

## Diagnosis from current source

- `src/page/pieces.ts`: measured-piece paint uses `16 + surface`; this actual slab is surface 2, native paint **as=18 / tint 3** (0x757575). It is not the house-roof paint path (64–80) or concrete 16.
- `pages/city/look.ts cityWalls()`: this upward oriented paint18 routes to `streetSlabs`; native FAR uses the same material through `Drawing.whole`. Shader already has palette lift and broad world-space stains, but grit/fine fades at distance.
- `pages/city/facade.ts streetSlabs/slabs`: tiles are 1.16×0.74m in offset rows. `seen = smoothstep(.55,.12,blur)` and `one = mix(.5, one, seen)`; actual surface tile seams and per-stone tonal contrast disappear before subpixel aliasing. This is appropriate for small stones, but leaves little structural-scale deck tonal rhythm. `roofTop` felt rolls applies to house/back paint only, not these slabs.
- `src/page/cells.ts joinMesh`: owner materials retain exact native corner position, normal/tone, and three paint bytes; `src/page/draw.ts toGeometry` packs tone into its own attribute. No group/owner ID is available directly in the vertex shader. World-position+palette heuristics alone are not safe identity checks.
- `src/zone/city/stream.ts`: FAR stock filtering handles absent owners, near/painted/district/roof-cover conditions. Any optional mask must be created *after* identical stock filters on the actual complete native mesh.
- `src/draw/whole.ts`: all FAR slots have identical vertex layouts, and GPU updates write byte-aligned ranges. A Float32 scalar marker keeps 4-byte alignment and avoids repurposing stock paint or normal bytes, which would risk breaking window phase/material identity. Extra memory is significant, so default OFF and desktop opt-in first only.

## Treatment

A continuous world-space polar pigment field centered on the original ring (x120, z140); radial casting joints 5.5 m apart, 32 angular sectors, subdued broad repair and drainage bands, warm gray cast/paving base preserved as source multiplier. Coarse saturation kept low. Integer angular cycles avoid a wrap seam. A derivative-aware fade removes narrow joints at coarse footprints. No new window, emission, gloss/roughness claims, invented drainage geometry, bump/normal/height changes, silhouette changes or new draw. This is material pigment only, designed to multiply the original lit surface albedo; the real shader's existing weathering remains. Wet-looking darker areas are pigment texture, not simulation of standing water.

## Evidence

32 source whole owners in 4 actual cells. Exact native row/piece index/physical OBB/paint/native positions+nrm+indices+paint bytes. 96 source/full desktop/phone tier exact native local-corner checks. All current 22 decoded worker shards scanned: zero closed worker owner matches. CPU `markRoofMacro` verifies every native source corner and index before writing marker only at the four exact deck-top vertices; never writes native mesh. Real Three `Whole.add` exercised in CPU-only mode with unchanged capacities, both desktop and phone. 128 marked vertices / 64 existing triangles, no new triangle. Disabled/near/stale pin/stale row test masks all zero. This is not a deployed renderer.

| View | Exact upward top visible first-hit pixels | >=8 RGB changes | Any off-target RGB change |
| --- | ---: | ---: | ---: |
| Actual authored Square From Above | 4,118 | 2,498 | 0 |
| Actual authored Whole City | 138 | 60 | 0 |
| Golden Masks source below deck (negative control) | 0 | 0 | 0 |
| Square same actual eye / hero, explicitly re-aimed inspection | 27,096 | 15,871 | 0 |

Both stages use one depth image of exact stock native geometry. Original mask and raster geometry are byte/identity unchanged; only first-hit top pixels receive pigment. Near/cover exclusion, exact owner signatures and face direction retained. CPU baseline is simplified native palette/directional lighting, **not** an emulated actual game shader; candidate visual is diagnostic material response only. `roof-macro-proposal.ts` has matching material design math and constructs a Three 0.187 TSL JavaScript node graph headlessly; actual shader compilation, GPU output and runtime visual result not tested. Most targeted top plane area is occluded by existing ring/crown/structures; whole-city visual impact is small (138 exact pixels), so building wall/detail upgrades remain the larger payoff.

## Integration review proposal (not applied)

1. Keep stock main untouched; use desktop opt-in flag only, pinned build/source release. Verify the host preload contains exact source candidate list, all full owners, no current cover/absence/painted-worker changes, and no variant that would reorder actual native rows. Fail closed on any stale pin/owner signature.
2. In FAR source's existing `make(id)`, evaluate existing stock omission predicate once and pass exact accepted native boxes (same order as `Cells.make`) and mesh to `markRoofMacro`. Always leave near stock. For experimental FAR only, attach a `Float32Array` scalar attribute named `roofMacro` to *all* FAR `toGeometry` results; zero on unrelated geometry and all non-top corners. Marking is exact per current native source owner, including source paint and index bytes. Do not infer markers from world location alone.
3. Keep source `Look.material` unchanged; construct or clone independent far-only material `Look.far` (as used by `Drawing.whole`) whose final colour node passes through `roofMacroColour(original)`. No changes to emissive, normal, roughness, opacity or physics. Since original material includes near callback and day lighting, reuse its exact original output before material pigment; no lighting or hue substitution elsewhere. Do not share the augmented graph with near material lacking attribute.
4. `Whole` room vertex/index capacity unchanged; all FAR vertex layouts consistent, update reported GPU bytes accounting for optional vertex marker. Actual reserved desktop 3,076,749 vertices → **12,306,996 extra bytes**; phone 2,291,637 → 9,166,548 bytes (CPU proof only; phone default excluded). This is relatively high for one ring; if extending across hundreds of surface banks, the fixed attribute cost is far more efficient than per-material repacking/new geometry, but the gain must justify memory. Further optimization can evaluate an exact reserved paint-bit lane separately only if every existing shader branch, worker phase and attribute ABI proves it safe. Do not silently overwrite stock paint.
5. Test actual GPU WebGPU and WebGL2 shader compilation, warmed/cold startup, actual camera near/far transitions, no shader shimmer from 100–750m, fragment cost and memory, and changed stock render vs macro on same source shot. If GPU look gain does not justify extra memory, keep this experimental package only. Default OFF.

## Reproduction

Use exact current main, packed release, Three 0.187 dependencies, and root's current exact 33-lens source and worker registers. Run `extract-roof.mjs MAIN_PIN CITY_GZ CANDIDATES_JSON_GZ` under Node 24 `--experimental-transform-types`; select exact group627 topY250 as documented. The selected source rows, native top triangles, workers and tier hashes are frozen in `roof-source-owners.json.gz`. Then:

```sh
g++ -std=c++17 -O3 raster-roof.cpp -o WORK/raster-roof
node --experimental-transform-types render-roof.mjs MAIN_PIN CITY_GZ "$PWD" WORK
node --experimental-transform-types check-marker.mjs MAIN_PIN CITY_GZ "$PWD"
node --experimental-transform-types check-recipe.mjs MAIN_PIN CITY_GZ tsl-node-receipt.json
python compose.py . WORK
```

Source hook uses absolute `CITY2_THREE_DIR`, `CITY2_NODE_MODULES`. All current source hashes used by native extraction are in the render receipt. Any later source change must revalidate the exact owner/worker list and current native source geometry separately.
