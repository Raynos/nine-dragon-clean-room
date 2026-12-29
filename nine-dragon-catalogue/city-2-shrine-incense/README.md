# City 2 shrine interior — bronze incense set

Existing Dyers' Hall / **The first red** interaction, not a new shrine or scene. Refine the shared bowl and candle holder in native `Shape` geometry: a tarnished bronze body, rounded foot and lip, a raised petal pattern, low charcoal flakes and a turned brass candle cup with dripped red wax. The three incense sticks, glowing tips, candle wick position, flame mesh and animation remain stock. Use `?shrineIncense=bronze` to opt in; the default and unknown flags remain byte-identical.

Two reusable prop designs, nine existing authored shrine uses. Not nine new assets. The reference audit is [city-2-interactive-props](../city-2-interactive-props/). Dyers' Hall mount is local (0, .7, -.83), world (1.2, 215, 92.24), yaw 0. Other existing placements:

- Foundry / first-spark
- Goodnight Bridge East / door-money
- Hanging Village / it-held
- Letter Walk / floor-thirty-one
- Riverside / dry-feet
- Rope Street / fell-faster
- Temple Street / spare-names
- White Wards / called-once

## Verification

- Stock 1,008 → candidate 3,596 triangles summed over the nine named interaction parts. Only the bowl and candle mesh hashes differ. Both axis-aligned bounds are **exactly identical**, not just equivalent within a tolerance. Sticks, flame, game state and other seven slots are untouched.
- All 460 ticks of a deterministic successful three-stick interaction have identical sound, dialogue, progress, visibility, positions, rotations and scales. Deliberately moving away from flame for 200 ticks leaves zero sticks lit in both versions.
- 10,647 sampled rays per version, across desktop, phone landscape and portrait at the authored fitted camera, with the native motion replayed. Every per-ray occluded/not-occluded result matches stock (hash equality). Stock includes expected occlusions between the stick and its own tip shown as separate parts; the candidate does not eliminate or add them in these samples. Smallest screen-edge margin 80.6 CSS px, excludes HUD and room meshes. This is CPU geometry and interaction-state validation, not a live room playthrough.
- Files `src/zone/rooms/more-to-do.ts`, `hands.ts`, `src/districts/dyers-hall/indoors.ts`, and the native `make.ts` and `shape.ts` utilities were byte-compared with public main `04354e3fa60338ec7eea738f8dc48cedbb977d62` and matched the pinned checkout. The patch can be reviewed without rebasing the game.

[compare.webp](compare.webp) shows the same final interaction frame and desktop fitted camera with each variant, exported native normals, approximate studio materials and an added neutral studio floor. This is an **isolated asset render**, not the actual lighting or a gameplay screenshot. No game integration or change to near/distant city render was made.

## Reproduce

From pinned checkout `049726043ac62e634b1e81867733ae8253763554`, Node 24, Three .187. Point `CITY2_THREE_DIR` at Three and `pack` at this directory; use a disposable worktree.

```sh
git apply --check "$pack/shrine-incense-bronze.patch"
git apply "$pack/shrine-incense-bronze.patch"
node --experimental-transform-types "$pack/check.mjs" "$PWD" "$pack"
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/incense-stock.json ''
node --experimental-transform-types "$pack/fit.mjs" "$PWD" /tmp/incense-bronze.json
cmp /tmp/incense-stock.json /tmp/incense-bronze.json
git apply -R "$pack/shrine-incense-bronze.patch"
```

Use `PREVIEW` pointing to an existing sibling preview directory to export the model-only final frame; `preview.py` renders both with 128 Cycles samples; `compose.py` lays out the matched crops. Before promotion, inspect the actual nine room mounts and real shared material in an interactive game view, including initial stick, moving tip, rest and completion in the intended phone ratio. No main files changed on GitHub.
