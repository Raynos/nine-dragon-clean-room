# Dragon Gate: three-parcel steelyard

Refit of the existing “Weigh three parcels” interaction in Dragon Gate / Second water. Replaces the plain stock tick marks with brass inlay on an inset scale face, adds a stepped iron sliding weight with brass trim, and gives the existing pan a rolled rim and three small sling fittings. The original mounting point is `(-21.2, 254.05, 112.05)` at yaw π/2. The room, stand, balance needle, parcels, swing and controls are unchanged.

The shared `weighs` setup has six authored uses. The refit is off by default; `?gateScale=brass` enables it for testing. This package supplies a native Shape patch, not a GLB or a change to the live game.

[Stock and refit comparison](compare.webp) uses the same cropped game lens, frame in the scripted round, and studio lighting. These are isolated geometry renders, not gameplay.

- Complete scale and parcels: 1,080 to 2,022 triangles. Stock and an invalid flag reproduce stock bytes. Exactly three geometry slots change; pan and poise keep exact local bounds, and the beam extends 0.6 mm forward.
- All 406 ticks of the scripted round match stock for transforms, counts, visibility and sounds. Across desktop, landscape phone and portrait phone, 7,308 point rays per version found no obstruction from the other scale parts. The smallest sampled viewport margin is 70.3 px. This checks six defined features over the scripted motion, not every pixel or every possible sway, HUD overlap, room obstructions or live lighting.

## Reproduce

Use runtime pin `049726043ac62e634b1e81867733ae8253763554`, Node 24, and `CITY2_THREE_DIR` pointing to Three 0.187. Run from this package directory; create output directories first.

    node --experimental-transform-types check.mjs "$GAME" "$OUT" stock
    git -C "$GAME" apply "$PWD/gate-scale-brass.patch"
    PREVIEW="$FRAMES" node --experimental-transform-types check.mjs "$GAME" "$OUT"
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit-stock.json" ''
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit.json"
    git -C "$GAME" apply -R "$PWD/gate-scale-brass.patch"

The optional Blender helper reads both frame exports and `publish/fit.json` beside the frame directory. No Blender output is needed for game integration.
