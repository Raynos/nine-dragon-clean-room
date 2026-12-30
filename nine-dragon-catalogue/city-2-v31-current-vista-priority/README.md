# Nine Dragon City 2 — V3.1 source priority and distant-facade recheck (hour 3)

Pinned main **6918843a7f12cf77fc128d400de2a045e9885719**, packed city 878defec (SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c). This is a fresh stock headless native source audit, not live gameplay, in-game screenshots, pixel coverage or completed building integration.

## Complete current closed-view recheck
The native worker ran against 603 verified exact source dependencies. All 32 comparable prior outputs are semantically identical after removing only source-pin and dependency-count metadata. All 22 address shards' decompressed bytes are identical to the earlier published register at ee678d2. Thus the inventory at this pin remains 8,857 original housing blocks, 2,346 housing-containing groups, **186,708 closed window/balcony address views**, 44,493 face records, 289 cuts, 334 sills and 181 cards. Not 186,708 unique apartments or modeled new assets. We do not duplicate the unchanged 22 shards. See register-revalidation.json, current-register-summary.json, current-register-verification.json and the [full prior register](https://github.com/Raynos/nine-dragon-clean-room/tree/ee678d26dbed4b86921eb146e4b2fb1756b0ca76/nine-dragon-catalogue/city-2-v31-housing-register).

## Current visibility queue
Re-executed native Cells/undress/hollows/289 cuts and land with 3,123 standing roof rows and current stock camera source. Nine authored fixed cameras each cast 48×30 coarse rays, 12,960 total. Of 5,690 broad wall source rows/5,747 fragments, 490 are hit provisionally, 461 after conservative district/Skyline exclusions. All current positive rows map directly to stable original source pieces/groups; 132 groups have positive weighted scores. All 132 scores happen to agree exactly with the older historic probe; actual packed row identifiers now differ (no universal row-index shift). The 3 permanently masked source rows are now 257292, 257294, 257218. Actual game renderer, transparency, moving story/time masks, lights, residency and replacement occlusion are not simulated.

| group | original housing blocks | registered closed views | weighted coarse hits | interpretation |
|---|---:|---:|---:|---|
| 4931 White Wards | 418 | 18,101 | 185 | **All** 107 hit pieces are blind-back structural faces; do not equate them with 418 housing blocks. New house kits need an appropriate different camera. |
| 2700 New Tower | 576 | 11,629 | 179.25 | All hits are homes, 170 Terrace and 37 Cube (Cube weighted .25). Preserve actual large native near-only ribs/floor courses in distant shell. |
| 1963 Night Market slab group | 4 | 801 | 67 | 4 pieces, 52 Market and 10 Canyon hits; stable piece 18786/archive 6080 pilot scoped to two fragments. |
| 627 Drowned Market region | 370 | 21,483 | 0 | Largest area-ranked group, not hit by these nine coarse probes. Fit useful source structures, scout real local angles before prioritizing as distant cure. |
| 445 Well/Tower Lift | 312 | 15,897 | 9 | Mainly blind-back; useful authored KNEE route and other source views, not full-city vista proof. |
| 4972 Round Tower | 221 | 8,067 | 4 | All sampled hits blind-back in Terrace. Exact exterior architecture/crown distinct fit task. |

Next exposure-ranked existing groups are 2634 / Station Road North (96 blocks, 867 closed views, 29 Canyon score); 1966 / Kitchen Line (3 blocks, 314 views, 22 weighted hits); 2642 / West Market (one block, 282 views, score22; piece 21879); 1443 (84 housing blocks, score13, blind-back sampled); 2649, 2639 (one block each, score10). Group 0 is a catch-all owner, not a building. current-vista-top100-groups.csv is the quantitative owner queue, distinct from the authored commission queue.

## Why the far read depends on architectural bands, not elaborate individual frames
Projected native aperture corners within screen bounds, facing the lens, restricted to source pieces with a qualifying broad-ray hit and one unique original owner. The 14,054 **address-camera pairs** over 126 groups are candidates that may be projected, **not confirmed visible windows**. Some are procedural private views on structural blind-back pieces; this does not turn them into apartments.

At a 1440×900 desktop lens, projected min-edge bins: 3,438 below 1.5px; 7,342 at 1.5–4px; 3,179 at 4–12px; only 95 at or above 12px. At 160px wide full-frame review scale, 14,004/14,054 (99.64%) smaller than 1.5px in their minimum edge, and just 50 at 1.5–4px. In Terrace New Tower sample, 452 of 502 projected addresses are below 1.5px in the thumbnail; in the Night Market group's four pieces, all 218 projected Market addresses below 1.5px at thumbnail scale. Projection limits only, not actual shader derivative data or phone cameras. Use cohesive thick slabs, visible vertical dark breaks, grouped illumination with retained identity, roof crowns and depth-bearing silhouettes. Fine bars stay close detail, not globally injected far mesh. Approximate far blend in projection data uses existing smoothstep(.07,.17,1/bay-width); actual fwidth can differ with resolution, derivatives and oblique perspective.

## Current-render controls before promotion
Main progressed after this pin. Upstream src/far/far.ts and src/zone/city/stream.ts now retain old whole-cell geometry until dirty replacements are ready (again(id,true)); demolition retains its immediate-remove path. Preserve that contract and never alter physics BoxCol.was for appearance. Current lighting also changes dress/moving-ride shadow schedule and desktop SSR. Actual comparison requires one same-revision build/payload for both arms, fixed view and actual buffer, same hour/weather/exposure/settling, story/aboard/route phase, shadow-update and reflections state, source owner/cover masks and return/approach checks.

[First-walk upstream measurements](https://github.com/Raynos/nine-dragon-clean-room/blob/6918843a7f12cf77fc128d400de2a045e9885719/docs/night/first-walk.md#measurement): matched median aboard triangles 3,985,438→882,331 and draws 461.5→204, but no recorded callback cadence improvement (41.30→41.45 ms, 30 Hz capture cap). Earlier 8.32M first cabin frame is a different measurement, not current performance. No global increase of detail. No runtime frame-rate, live GPU, phone, or PS5 visual-quality claim.

## Reproduction
front-register.mjs and revalidate-register.py re-execute/compare prior work with exact current tree. Native stock ray probe:

    CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps/node_modules node --experimental-transform-types walls-current.mjs /path/to/current-sparse-checkout /path/to/878defec-city.gz /tmp/probe
    python rank-current.py /tmp/register /tmp/probe/walls.json.gz .
    python window-projection.py /tmp/register /tmp/probe/walls.json.gz .

No game or physics files rewritten. The current index and projection data support choosing the most valuable source surfaces for upcoming art swarms. Native renderer candidates must be reviewed separately.

