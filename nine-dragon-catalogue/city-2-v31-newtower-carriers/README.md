# New Tower: group 2700, scalable far-only architectural wall pilot

Reviewed in isolation against **977ced6e4e7b61dfa7da2e5b0990efd216524ace**. Packed public release SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. One reversible renderer/material system, not new GLBs, physical buildings, or installed improvements. No GPU or production signoff. This complements true geometry prototypes, not a substitute for their depth or silhouette.

## Target and source guard

Current native build (including `undress`, room carving and roof extraction) reproduced the **same 576 distinct native New Tower group 2700 housing rows** from the previous queue. All 339,794 source stock boxes scanned; none uses aliases 96–111. Desktop far stream admits 99,892 stock boxes. Target selection is by full stock row signature (cell, native row, active owner, group, center/half, original rotation, paint and cut provenance), not camera distance alone. Every one of the 576 selected rows is admitted on desktop and phone, across 15 cells. Actual reserve codes used: 96, 97, 98, 100, 101, 102, 103, 105, 107; source paint 64–79 is retained exactly by decoding alias minus 32 before any stock window, floor-phase, material or household-light evaluation. Only four vertical faces are tagged. Roofs, floors, silhouettes, collision, window/balcony geometry and all physical state are unchanged. No newly authored address, apartment or model should be counted.

## Two deliberately separate opt-in modes

- `?v31NewTowerArt=strict`: exact source-mask-protected color-only comparison. All nominal opening, rim, balcony, fixture, rain, pipe, lime repairs and exterior light-spill fractions are guarded. Fully opaque background only; stock window-adjacent RGB matches exactly in the CPU proxy. This is the conservative control but visually too narrow from across the city.
- `?v31NewTowerArt=yes`: recommended **substrate composition** trial. Replace part of the original opaque wall substrate before stock fixture compositing, not its openings, fixture shapes, colors, glass/reveal layers or emission. The whole established aperture and lighting logic remains intact. The existing stock lime repairs and bounce attenuate the change; original below-sill tint, joint leak, slab grit and aging still multiply the substrate. Fractional pixels (mixed fixture/wall coverage) naturally change color because the wall substrate changes; there is no claim they remain byte-identical in this mode. Fully occluded pixels and all affected near/protected stock geometry remain intact.
- Missing or invalid mode, wrong archive URL, or alias collision disables these modes. Neither is the default.

Both use a coherent 12 m four-storey register aligned to the original decoded phase, 36 m thermal/mechanical course, lot-aligned service spine, desaturated warm limestone / slate palette, copper-aged coping edge. The real stock lot hash determines coherent variation rather than individually randomized fragments. Fade is zero through 90 m, full from 140 m. Geometry remains native, fake recesses are **painted** structural shadows, not actual inset walls. No new lamp emission. Actual current `throughGlass` and `shine` calculations are unchanged. Their original paint-dependent reveal/rim/hood/rail colors and existing source masks remain stock. No blanket material rewrite; only exactly tagged source faces on far stream and authored material field are eligible.

## Verified native behavior

Current source native `Cells.make` tested all 330 cells in desktop and phone modes. Each modifies 9,216 kind bytes (16 per selected row), precisely the low seven bits on the four vertical faces; high end, xyz, positions, normals (xyz), original paint/tint/coordinates/own, index and all other native bytes are exact. 0 added bytes or geometry. Wrong owner/row/group/position/paint/half tests: 3,456 rejected per tier. Dirty removal eliminates markers across all 15 cells; near has zero reserved markers. Current native CityGround/FarView/Whole/Three 0.187 CPU lifecycle: same reserved buffer capacity (78,636,792 B desktop, 58,223,880 B phone); same draw spans at authored lens, no physical mutation; dirty removal clears marks and native far slot hides during near, then reappears once. This base-city path calls Drawing.whole, which copies directly to Whole; changed district tile worker ordering/transfer in current main is a different path and not patched. Mock GPU queue shows expected buffer restoration; no actual GPU uploads/timing validation.

Current native TSL/Three 0.187 offline shader code generation including current `tenement.ts` dependency: default vertex/fragment hashes exactly equal stock. Fragment: baseline 280,594 bytes; strict 283,585 (+2,991); substrate 282,808 (+2,214). All three have 79 texture sample sites and 74 derivative call sites. Opt-in vertex length remains 2,491 bytes (marker-decoding hash differs). Actual WebGPU compilation/timing remains untested. No production performance guarantee.

## Matched authored source views

The current root independently regenerated authored lens inputs; the route-lens file is byte-identical. These panels use current stock geometry, exact actual stream admission and native source carriers, not standalone skyline models. Offline CPU triangle rasterization, same stock and candidate camera/geometry/lighting proxy. Approximate procedural masks with current phase, lime repair envelope, bounce, below-sill and leakage, analytic glass geometry and reflection; synthetic noise, derivative footprint estimates and simplified daytime lamp/lighting proxy. No original dynamic district dressing, worker fronts, atmosphere/shadows/postprocessing, actors or gameplay. No claim that these are the actual native GPU's pixel colors.

| Authored source lens | Visible tagged vertical pixels | Strict changed RGB | Substrate changed RGB | Substrate frame |
|---|---:|---:|---:|---:|
| Hanging Village | 37,893 | 3,097 | 32,050 | 5.56% |
| Mill Roofs | 13,427 | 1,106 | 11,760 | 2.04% |
| Golden Mills | 29,030 | 3,322 | 24,507 | 4.25% |
| Total | 80,350 | 7,525 | 68,317 | — |

Strict protection and <=90 m stock RGB equal in the proxy, substrate untagged pixels and <=90 m stock RGB equal. 1,891 fully occluded source candidate pixels exactly equal. Of 68,317 substrate-changed pixels, 60,792 lie in the union of partial nominal fixture/repair/spill/etc protection areas; their source layer identity is unchanged but their mixed RGB differs. The registered area preceding this experiment included 74 additional nonvertical pixels in Golden Mills; those were intentionally not tagged. Source proof and current exact SHA receipts are included. The images demonstrate broad horizontal registers clearly rather than just scattered background patches; haze and lighting remain approximate. Evaluate actual game camera close/far transitions, shimmering, day/night and measured frame cost before any merge. Do not claim a production-ready look.

## Reproduce

Node 24, Three 0.187, Rapier and meshoptimizer; C++17; Pillow/NumPy. Set CITY2_THREE_DIR and CITY2_NODE_MODULES pointing at compatible dependencies and use disposable scratch WORK. These scripts read the pinned source checkout without altering it. No raw raster bins retained.

```sh
node --experimental-transform-types "$P/extract-carriers.mjs" "$MAIN" "$CITY" "$P"
python "$P/make-patch.py" "$MAIN" "$WORK/overlay"
git -C "$MAIN" apply --check "$P/v31-far-art.patch"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/baseline-shader.json"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/candidate-shader.json" "$WORK/overlay"
export CITY2_ART_OVERLAY="$WORK/overlay"
node --experimental-transform-types "$P/verify-carriers.mjs" "$MAIN" "$CITY" "$P"
node --expose-gc --experimental-transform-types "$P/verify-whole.mjs" "$MAIN" "$CITY" "$P"
g++ -O3 -std=c++17 "$P/raster-owners.cpp" -o "$WORK/raster-owners"
node --experimental-transform-types "$P/raster-owners.mjs" "$MAIN" "$CITY" "$P/route-lenses.json" "$WORK"
OPENBLAS_NUM_THREADS=1 python "$P/shade.py" "$WORK"
```

Current panel JPG hashes and declared source dependencies are included in receipts. Reproduce exactly this pinned source or re-extract and revalidate aliases and masks before adapting to a future version.
