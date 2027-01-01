# Dragon Gate: cast-enamel lantern sewing machine

Native refit of the existing “Sew the last seam” interaction. The second pass moves the two new mechanical cues into the stock playable close-up: a low face-mounted spool and a spoked hand crank in front of the column. The room, camera, input, needle and cloth are untouched. The `?lanternSewing=cast` flag is off by default and applies to the 12 authored uses of the existing shared setup. Start visual review at Dragon Gate before considering adoption in other rooms.

[Earlier refit vs. revised, using the same settled game lens](framing.webp) is rendered from native model geometry in isolation. It is **not** an in-game image. The old [studio comparison](https://github.com/Raynos/nine-dragon-clean-room/blob/097f22d321d57941d8b1d84a7b6f16f9750623ee/nine-dragon-catalogue/city-2-lantern-sewing/compare.webp) shows the rejected cue placement with a wider angle.

| Settled viewport | Earlier spool / wheel minimum margin | Revised spool / crank minimum margin |
| --- | ---: | ---: |
| 1440×900 desktop | −64 / −66 px | 99 / 154 px |
| 874×402 phone landscape | −54 / −55 px | 27 / 54 px |
| 402×874 phone portrait | 60 / −24 px | 106 / 11 px |

These are conservative corner projections of feature bounds from the real `fits()` lens, not rendered-pixel visibility. The receipt also checks four timestamps through the actual camera easing. It does not assess obstructions from room furniture, real lighting, or HUD. The matched isolated desktop frame verifies the spool and crank can both be seen in context with the cloth. In-game validation remains pending.

The machine is 1,770 triangles (stock 260; first refit 1,684), retaining the 0.400 × 0.190 m footprint. Default and invalid flags match stock bytes. All 31 other mesh slots are identical, as are transforms, visible states, counts and sounds across all 858 ticks of the scripted round. At Dragon Gate the original mount is (23.2, 254.2, 105.1), yaw −π/2. Other authored contexts (notably Foundry Rolls / Thicker skin) need their own light/contrast check.

## Reproduce

On runtime pin `049726043ac62e634b1e81867733ae8253763554`, Node 24, `CITY2_THREE_DIR` pointing to Three 0.187:

    node --experimental-transform-types fit.mjs /path/to/game /path/to/fit.json
    node --experimental-transform-types check.mjs /path/to/game /path/to/output stock
    git -C /path/to/game apply /path/to/lantern-sewing-cast.patch
    PREVIEW=/path/to/preview node --experimental-transform-types check.mjs /path/to/game /path/to/output
    git -C /path/to/game apply -R /path/to/lantern-sewing-cast.patch

Create output directories first. The isolated desktop preview helper uses a preview directory containing `cast.json`, with `publish/fit.json` beside that directory. Blender is only a preview renderer; the actual model is game-native Shape code.
