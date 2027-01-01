# Bird Market: walnut tuning radio

Refit of the **existing** playable radio in “Sounds wrong.” The native cabinet has softer corners, a recessed ivory scale, an open brass tuning-eye bezel, and a modeled woven speaker grille. The live needle, knob and green tuning-eye are unchanged. The patch replaces only the static radio case under `?birdRadio=walnut`. There is no new object, room change, or change to play. The shared `tunes` setup has ten authored uses; check Bird Market first before enabling the refit for all ten.

[Stock / walnut comparison](compare.webp): isolated renders of the game's native Shape geometry using the same settled interaction lens and the same studio lighting. These are not gameplay captures or game-shader previews.

- Original cabinet bounds and mount are unchanged: 0.400 × 0.1645 m footprint, 0.250 m tall. Bird Market action local mount (0.7, 0.85, −0.55), world approximately (205.9234, 128.21, 232.5783).
- Static case: 452 → 1,500 triangles. Stock and invalid flags reproduce the stock geometry exactly. Three other mesh slots and all sound, count, visibility and transforms across 430 ticks of a complete scripted tuning round match stock.
- Compared stock and refit at 1440×900 desktop, 874×402 landscape and 402×874 portrait. At six sample points per tick, all 7,740 view rays per variant passed the case without obstruction. Lowest sampled viewport margin was 79.6 px. These checks do not include room occluders, HUD, active game lighting or other animated parts.
- Native geometry and CPU interaction checked; in-game appearance and performance still need a game-capable host.

## Reproduce

Use runtime pin `049726043ac62e634b1e81867733ae8253763554`, Node 24, and set `CITY2_THREE_DIR` to an installed Three 0.187 directory. Run below from this package directory, with absolute paths and existing output directories. Store baseline and receipt in a separate copy of this package if comparing published files.

    node --experimental-transform-types check.mjs "$GAME" "$OUT" stock
    git -C "$GAME" apply "$PWD/bird-radio-walnut.patch"
    PREVIEW="$FRAMES" node --experimental-transform-types check.mjs "$GAME" "$OUT"
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit-stock.json" ''
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit.json"
    git -C "$GAME" apply -R "$PWD/bird-radio-walnut.patch"

The isolated Blender preview reads `stock.json` and `walnut.json` from the frame directory and `publish/fit.json` beside that directory. Blender is only a preview renderer; no Blender export is needed to integrate this game-native prop.
