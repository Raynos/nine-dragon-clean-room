# City 2: authored street and building catalogue

Source: [main at 0497260](https://github.com/Raynos/nine-dragon-clean-room/tree/049726043ac62e634b1e81867733ae8253763554). Audit only: no game, layout, collision, asset or visual change.

All **133 desktop district shape modules** ran; 87 emitted measured parts. The trace found **11,408 top-level kit draws with geometry across 39 kit keys**. Those are calls, not unique models: a kit can be seeded, sized and drawn many times. Do not add these counts to the earlier packed-prop and interior inventories.

Logged separately: **332 façade requests** and **4,566 pane records** in those requests. A request can generate multiple house segments. This is neither a building count nor the city's total windows.

## Ranked work on existing architecture

| Priority | Existing target | What the trace found | Next comparison |
| --- | --- | --- | --- |
| 1 | Gold Street rears loaded by Hanging Village | 12 façade requests, 278 kit draws inside them | Match the real Hanging Village view. Start with the two walls already tested for horizontal bands (seeds 1780 and 1626). Only continue if the change reads from the player camera. |
| 2 | Hanging Village roof and balcony lines | 65 roofs and 47 balconies within 282 kit draws marked distant | Test two or three existing adjacent roofs or balcony sills as one silhouette. Don't lead with more railings, wires, or other subpixel detail. |
| 3 | Dragon Gate layered walls beyond the opening | 252 kit draws marked distant, 159 from the opening façades and 29 from the Drop wall | From the opposite terrace, test separation of floors and roofs against the existing geometry, not a new skyline. Preserve service openings and route. |
| 4 | Dragon Gate roof clutter | 23 cisterns, 23 aerials, 35 washing draws marked distant | Compare one silhouette family in place. Confirm what's visible before opting any change in. |
| 5 | Mill Roofs close-up fallback | 44 kit draws, including eight stalls and five shops | Refit one existing stall or trace the separate rooftop ROWS path. The 44 are not rooftop coverage. |
| 6 | West Market replacement kits | 439 kit draws, including 64 stalls, 42 awnings and 30 shops | Choose one repeatable canopy or stall base; keep interaction anchors, apertures and walkways. |

The most repeated kit keys are cooler (1,612), cage (1,489), roof (1,220), balcony (1,090) and washing (1,087). A good improvement here could reach far, but it would not be safe to change every occurrence at once. "Marked distant" means the source's Block.distant setting, not camera visibility. The software-rendering host failed its live capture preflight; no new gameplay imagery is claimed.

## Data and reproduction

- [by-module.csv](by-module.csv): per-module kit, façade and distant counts.
- [facades.csv](facades.csv): façade spans, heights, generator source, seed, emitted wall triangles and pane records.
- [coverage.json](coverage.json): all entrypoints, coverage, flags and digests.
- Eight numbered `placements-*.csv.gz` files: per-call inventory with kit options, dimensions, coordinates and source callers. Use source pin + module + ordinal as the draw identifier, not the coordinates. The coordinates include nested Block.at transforms but remain local for separately translated/merged sub-builders. A blank district caller means the bounded diagnostic stack did not resolve it.
- [trace.mjs](trace.mjs) and [summarize.py](summarize.py): observer, consistency checks and packaging.

In a clean checkout pinned to source, install its lockfile dependencies. From this audit directory:

```sh
node --experimental-transform-types trace.mjs /path/to/pinned/game /tmp/nd2-street-audit
python3 summarize.py /tmp/nd2-street-audit /tmp/nd2-street-package
```

This runs `shapes({phone:false, breaks:false})` with Three 0.187.0, Rapier 0.21.0 and meshoptimizer 1.1.1. Asset imports become URLs; Vite glob tables are empty in Node. The trace does not cover direct Shape primitives, other storefront/skyline paths, packed banks, dynamic story/phone variants or the game streamer's visible frame. Adding the façade observer preserved every exported kit placement field and order except 14 Night Market diagnostic caller frames, which moved beyond the default stack window.

