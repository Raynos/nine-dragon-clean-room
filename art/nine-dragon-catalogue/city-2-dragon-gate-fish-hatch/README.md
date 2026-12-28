# Dragon Gate Square · fish hatch refit

**One placement, one procedural refit.** This replaces the untouched serving-counter look at the fish hatch beside Black Eyes, not the shared counter, the adjacent herbs counter, or The Well fish-on-ice asset. These are the exact [comparison renders](matched.png) of the native source mesh under neutral WebGL lighting, not gameplay screenshots.

- **Design:** glazed teal tile and kicked base, steel ledge with two shallow ice trays, ten sculpted fish, and a drain board. The phone branch keeps both trays, six fish, and larger tile panels; tiny ice chips and slots are omitted. No external textures or runtime dependencies.
- **Placement:** `dragon-gate / black-eyes beside 1 / slot 1`, seed 682, 1.90 × 0.55 × 1.02 m. Same `serving counter` name, local transform, room records, shade, footprint, and “Buy a fish” socket. Tested here using the native room code, not with player input.
- **Geometry:** 82 → 2,584 triangles for the desktop counter; the full phone furniture layer goes from 373 to 1,043. The two fixed room layers are unchanged; 764 other fixture draws matched their stock hashes. Replayed output was byte-identical. This is not a hardware performance or framerate claim.

Apply [the patch](dragon-gate-fish-hatch.patch) to a test worktree rooted at main `049726043ac62e634b1e81867733ae8253763554`; do not add the overlays as separate runtime modules as well. The existing Black Eyes doorway, larder, and herb counter should all look and behave as before. On a graphics-capable host, approach at normal walking height to check tray visibility through the 1.28 m hatch and start a real buy interaction. Repeat on a phone: inspect the neighboring stalls and verify its room-art path is not clipped or held out before accepting the mesh budget.

Reproduce [the source checks](check.json) with Node and the checkout's installed Three.js 0.187 (or set `CITY2_THREE_DIR`):
```sh
node --experimental-transform-types validate.mjs /path/to/pinned/main baseline
REFIT=1 node --experimental-transform-types validate.mjs /path/to/pinned/main after
REFIT=1 node --experimental-transform-types validate.mjs /path/to/pinned/main replay
node compare.mjs baseline after replay
```
