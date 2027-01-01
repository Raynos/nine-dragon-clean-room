# City 2: five covered-trade stall refits

**Five distinct structural models, 22 existing authored market placements, zero standalone GLBs claimed.** This patch targets 04354e3fa60338ec7eea738f8dc48cedbb977d62 main (Dec 29). Source is a native procedural Shape + Green geometry implementation. Copy into an isolated test build; the feature constant TRADE_STALL_ART is **false by default** (worker-safe). The explicit candidate only touches the named rail-side stalls. It does not replace the new playable West Market kitchens or create another skyline.

| Model family | Authored placements | New geometry |
|---|---:|---|
| Tea-counter stall | 4 | Framed lacquer cabinet doors, inset panels, brass stile/pulls, solid wood table top |
| Fruit-produce stall | 6 | Two-tier open loading rack with slatted bins and round fruit geometry; existing produce trays above |
| Grain counter | 5 | Sloped galvanized storage bins, framed rims and tags |
| Rope trader | 3 | Split-level timber racks, stacked visible rope hanks below the existing rope wares |
| Ceramics stall | 4 | Large glazed tile chest, recessed cobalt medallions, enamel trims |

All five also have distinct lower-canvas pigment bands on the **existing** awning surface. Existing geometry and physical canopy folds are not moved. Small trade-specific detail is part of a complete 2.3–2.7 m wide, 2 m covered booth, not counted as a new model. Source placements (world XYZ/yaw, current owner, width, trade) and model IDs are in catalogue.json and receipt.json. 17 West Market stalls + 5 Porters Row stalls; the new YARD_HOUSES kitchens are untouched. One code family with exactly five different body constructions, not recolours masquerading as new assets.

## Verified
- All 22 local native wall AABBs exactly match stock; all geometry outside the original counter region hashes identically. Existing tabletop y=.74, original depth .95, original width, origin and yaw remain.
- Native stock awning topology, positions, normal, UV, wind and alpha identical; only RGB pigment changes. Goods buffers exact, all stock lamps and panes unchanged. Native stock RNG consumption preserved before generating fruit tray/wares geometry.
- Whole West Market streetShapes native proof: all **78 solid records, 3,427 lens boxes**, native lamp list and native print records exactly hash match. Rejected an earlier physical overhead fascia because it changed auto-derived lens boxes; this version has no added overhead solid. Full current latest-main plan/dressing modules were used; kitchen interior geometry and packed city buffers not included in the CPU street review.
- Native wall triangles across 22 placements **85,548 → 165,356**. This is not a performance certification; validate frame-time and appearance at gameplay distance before promoting (especially rope and fruit detailed geometry).
- Source preview uses the current main market.ts, made.ts, fronts.ts, plan.ts, dressing.ts and awning.ts overlay against the existing 0497260 source dependency checkout. Verified current paths and unchanged street kit/stall/where source hashes; see receipt.json.
- Not integrated; no main edits, no changes to source collision or gameplay files.

## Reproduce without touching the game checkout

market-trade-stalls.patch is the intended handoff. In a disposable checkout of the target current main, apply patch and turn on TRADE_STALL_ART for A/B inspection (false by default). No external art toolkit or generated bitmap required.

The test harness also supports existing pinned dependency checkout (049726043ac62e634b1e81867733ae8253763554): prepare two small overlay path trees, one with current main raw files at src/look/things/market.ts, src/look/green/awning.ts, src/districts/west-market/made.ts, src/districts/west-market/plan.ts, src/districts/west-market/dressing.ts, src/look/doors/fronts.ts; second with the same six files and the patch applied. Set CITY2_THREE_DIR to installed Three 0.187 node package path. Use STALL_OVERLAY for each path tree, STALL_MODE=on for explicit candidate. Call validate.mjs <pinned checkout> <preview/stock|off|on>, then compare.py <preview> <output>. street.mjs produces geometry and true derived solid/lens receipt from native streetShapes + byHand, and render.py renders the crop from matched source-scale world coordinates.

Photographs here are **matched CPU model/scene renders**, not screenshots from the actual game renderer. Ground, rail and street geometry comes from native streetShapes and paving; native awning, produce, leaf and cloth textures are sampled, other wall materials are approximations. The city beyond the sampled geometry, game shader, packed city, actors, and gameplay are not rendered. Consider the render QA visual reference, not proof of integrated camera/lighting/PS5 quality.
