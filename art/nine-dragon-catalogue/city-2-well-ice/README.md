# The Well · Ice ledge refit

One procedural redesign for **five existing stock displays** in the ring of The Well, at widths 2.18, 2.595 and 2.62 metres. Faceted whole fish with distinct heads, fins and split tails, two sloped crushed-ice beds separated by a drain, dark glazed accents and paper price tabs. The fixture remains 0.80 m deep and 0.95 m high, with unchanged pivots and seeds. No new textures or draw groups.

- [Matched preview](matched.jpg): stock and replacement source meshes with the same exposure, scale and cameras. Standalone WebGL previews, not gameplay. The preview uses native vertex tints; it does not load the game's scanned surface atlas.
- [Opt-in integration patch](well-ice.patch): only changes piece 1 at room IDs `well -39.377`, `well 39.377`, `well 84.37`, `well -61.868 -33`, and `well -174.379 0`. Keeps the same Look name/size and the native draw path. Shared `goods.ice` and fish heaps are unchanged. Dragon Gate's walk-up counter is a separate fixture and is untouched.
- [Verification](verification.json): stock 430–526 triangles per fixture, refit 2,142–2,314. The representative room's fixed geometry is still 273 triangles; its near/detail pass grew from 5,590 to 7,302. Across the audited 55 rooms/counters and 765 fixture slots, only the five target geometry digests changed, with stable replay. Every room's cut, solids, shade hulls, lamps, positions, people, offers and validator results matched. This is a geometry check, not a performance benchmark.
- The default phone path paints over these generic Well ring openings; this is desktop art for the pinned code, not a mobile-visible pass. Do not flip the global flag for this asset.
- Integration gate: use an actual ring gameplay camera, matched from the 0 m floor and an approach to an opposite-side shop. Inspect stock legibility and the Buy a fish prompt. Nothing is changed in the shipped game or on main. No cross-district rendering result is claimed here.

## Replay

Node 24+ and the game's Three.js 0.187.0 (use CITY2_THREE_DIR if outside the checkout).

    bash replay.sh /path/to/pinned-main /tmp/well-ice-replay

The replay checks pinned main `049726043ac62e634b1e81867733ae8253763554`, builds stock/refit via the real RoomLine, seed, Look and Shape, and verifies room metadata, fixtures and deterministic replay. To reproduce the preview, serve the output directory with `preview.html` at the root and the matching Three.js build directory served as `./three`.
