# Nine Dragon City 2 · existing interiors inventory

This audit expands the [City 2 catalogue](../city-2-audit/README.md) with addresses in the finished city's source rather than new scenes. Use it to find and replace real dressing, not as a claim that every placement needs a unique model.

- [Rooms](out/rooms.csv): all **134 room cards** from the **39** district `indoors.ts` modules, evaluated at the pinned source. Includes world door position, size, and existing closed/street flags; a declared card is not necessarily reachable on a given device or quest state.
- [Prop locations](out/room-prop-slots.csv): **1,607 actual authored prop slots**: **1,251** shared named-look uses and **356** inline-look uses. There are **112 distinct raw look labels**, not 1,607 assets. An inline label can cover different generator dimensions and a slot is not inherently a placeholder. The zero-based index passed to the game is one less than the slot suffix here.
- [Shared counts](out/room-prop-families.csv): counts per look spelling, to identify high-reuse families. Verify common appearance, size, variation and animation needs before applying any broad replacement.
- [Interaction anchors](out/hand-anchors.csv): **115** authored hand-object placements, separate from static dressing. Preserve them when replacing furniture, tools or lit fixtures.
- [First replacement targets](REPLACEMENT-LANES.md): the West Market darkroom, cricket seller, shadow cloth and weighing room; Hanging Village room-specific props; The Well's clinic and reusable food/repair fixtures. The Well open-ring rooms and district furniture banks are a separate renderer and not included in the 1,607.
- [Source coverage](out/source-coverage.csv): deterministic walk of 4,123 tracked JS/TS/shader/CSS/HTML blobs (253,397 lines) under `src/`, `tools/`, and `pages/`, with line counts and art-related search hits. Counts include comments/tests and search hits are navigation signals, not a semantic review of every line. The earlier compiled-scene and district indexes cover scene data separately.

## First proposed room-local replacements

**West Market darkroom `west-market:darkroom`:** slots 6–7 are the two actual drying lines (see the in-game Darkroom capture); work on the clips, paper sag and wet print materials first. Slots 8–9 are the bottle/glass and clock dressing. Do not replace the separate player tray or move the working plane. Start by capturing the same room and doorway before and after one swap.

**Cricket seller `west-market:crickets`:** slots 3–4 are two authored cage racks, with different dimensions and transforms. Test one woven cane family in both runs; keep the separate playable cricket box and the room layout unchanged.

**Hanging Village `hanging-village:fall-on-purpose`:** slots 1–2 are the two nest-box runs, with different locations/angles. Reuse an interior-specific box family and add sparse message-tube dressing only where it does not change the interaction or walk path. Do not duplicate the exterior pigeon-loft asset.

## Reproduce

From a clean checkout of main `049726043ac62e634b1e81867733ae8253763554` with its Three.js dependencies installed, use Node 24+ and Python 3:

```sh
node --experimental-transform-types evaluate-interiors.mjs /path/to/city-main out
python scan-code.py /path/to/city-main out
```

The evaluator uses the game's room cards, `placeIn`, `lookOf` and `sizeOf`. The narrow Node loader resolves Vite-style source imports and treats media URLs and Vite globs as inert because this exports metadata, not rendered scenes. `CITY2_THREE_DIR` can point at an already installed copy of the same Three.js 0.187.0 package. CSVs list numeric coordinates in metres, sizes in width/depth/height, and prop turns in degrees; door yaw is in radians. The two independent room exports were byte-identical, and the evaluator reported no unresolved modules. No runtime game, asset changes or appearance QA are claimed in this commit.
