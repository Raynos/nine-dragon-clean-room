# City 2 · open shops and workshop fixtures

**741 additional source-addressable fixture placements**, across 53 additional room/counter records plus eight new fixtures in two rooms already indexed. This brings the combined interior index to **2,348 distinct slots**. These aren't 2,348 new meshes or 2,348 missing assets.

Pinned city source: [0497260](https://github.com/Raynos/nine-dragon-clean-room/tree/049726043ac62e634b1e81867733ae8253763554).

| Coverage | Rooms/counters | Fixture slots |
|---|---:|---:|
| Previous authored-card index | 134 | 1,607 |
| This pass, raw: The Well (51 ring rooms + Rope burn clinic) and Dragon Gate Square (two served counters + Black eyes clinic) | 55 | 765 |
| Authored room/prop overlap removed | 2 | 24 |
| Combined coverage | 187 | 2,348 |

## Pick an asset to build

[Ranked replacement queue](out/replacement-queue.csv): 12 distinct production briefs, not 12 completed assets. Each names the source generator and a real first slot with dimensions. Start with **the fish counter facing the ring at floor 0** (slot `the-well:well -174.379 0:1`, 2.18 × 0.80 × 0.95 m). Its current two-row fish stock and tiled base are already authored; improve the existing silhouette and trough, not an additional counter. One proven donor can reach five existing ring fish rooms. Next: the CRT rack and the main bench at `the-well:well -52.758 0`, then the tailor's primary cutting table.

- [Room locations](out/rooms.csv), [fixture slots](out/fixture-slots.csv), [reuse counts](out/fixture-families.csv), [use anchors](out/uses.csv), [lamps](out/lamps.csv), and [summary](out/summary.json).
- Fixture names are raw look keys/labels. This pass observed 79 such labels. Size, position/index hash and geometry-plus-paint hash describe observed output variation **within a label**, not distinct designs. Triangle counts are for the fixture's native Look generator at its actual seed, not summed draw calls or device performance.
- The actual Room/Floor layout, native seeds and native Shape geometry were evaluated from source. The two clinic card overlaps were matched by ID, name, dimensions and world position (within 12 µm after CSV rounding). All eight added clinic fixtures are produced by the open-room converter; don't count them against closed-room inventory.
- The Well normally paints over **generic ring** openings on phone (the clinic takes a separate path); do not call these screenshots, a device accessibility audit, or proof that all 55 can be entered. Dragon Gate's two served counters are not walkthrough interiors. The two baseline validator notes are existing clinic seat-count warnings, not regressions or asset tasks.
- Out of scope for this pass: furniture embedded in other district meshes or packed banks, animated hands, non-room geometry, crossing-district rendering and live screenshots.

## Replay

Use Node 24+ with Three.js as installed by the game and Python 3; the optional CITY2_THREE_DIR can point to a matching Three.js 0.187.0 package.

    node --experimental-transform-types inventory.mjs /path/to/pinned-main out
    python audit.py out ../city-2-interiors/out/room-prop-slots.csv

Dragon Gate's private room list is exposed **only inside the audit loader**, without changing or selecting another generator in the game. The geometry check uses the existing Shape, dice, fixture bank and open-room layout. Vite-only media imports are inert. Two clean runs reproduced every export byte-for-byte.
