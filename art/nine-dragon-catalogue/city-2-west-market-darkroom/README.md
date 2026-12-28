# West Market · Red Light · drying-line refit

One existing interior art replacement, not a standalone building. This is an opt-in patch for the integration agent, not a change to the live game or main branch. Source pinned to [0497260](https://github.com/Raynos/nine-dragon-clean-room/tree/049726043ac62e634b1e81867733ae8253763554). The live city's previous art is visible in [the archived darkroom capture](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/docs/media/features/room-darkroom-d.jpg).

| Actual room slot | Room-local X / Z | Base Y | Width | Original / refit triangles |
|---|---:|---:|---:|---:|
| west-market:darkroom:6 | 0 / −1.35 m | 1.72 m | 3.20 m | 1,076 / 7,600 |
| west-market:darkroom:7 | +0.10 / −0.35 m | 1.95 m | 2.80 m | 964 / 6,704 |

- Two runs, 30 prints, four procedural compositions: solitary portrait, two people under a lintel, empty transom, family at the door. Varied paper dimensions, curled bottom edges, reverse paper, separate wooden jaws, wire springs and line end fittings. One new generator; not 30 new assets.
- Opt-in [patch](west-market-darkroom.patch) changes only the two calls in West Market. Generates vertex tint and geometry using the game's existing Shape builder; no new texture, shader, light, draw object or interaction. Identical Look size, positions, yaw, static/collision flags and room card, including the developing tray. The native room validator reports zero faults in both variants.
- Exact [baseline](baseline.json) and [refit](refit.json) manifests include coordinates, runtime geometry counts and array hashes. Two runs byte-matched; the verifier checks bounds, finiteness, index range, actual transformed slots, unchanged room metadata, and a 15k-triangle ceiling across the two lines. This is a geometry ceiling, not a frame-time measurement.
- [Matched fixture](matched.jpg) shows the actual generated room-local geometry in two fixed cameras. Neutral inspection and a red light probe use standard WebGL/PBR to show silhouette and tint; this is not the live city shader, game lighting, camera, or a gameplay screenshot.
- Integration gate: capture the actual room doorway and developing-table camera at the same time/exposure before and after. At game distance verify the line and clip silhouette, paper contrast under the red lamps (the procedural image is noticeably softer in the close fixture), and no readability regression on the playable tray. Profile on a real phone before merging. Cross-district rendering is unchanged.

## Reproduce

Node 24+ with the city's Three.js dependency installed (or set CITY2_THREE_DIR to a matching Three.js 0.187.0 package):
    
    bash replay.sh /path/to/pinned-city-checkout /tmp/west-market-replay

The harness applies the room patch in a temporary source overlay, not to the checkout. The Vite-only asset imports are inert in the geometry check. The fixture page uses the exported Shape arrays; to recreate it, serve the replay directory over HTTP with preview.html placed at its root and the installed Three.js build directory accessible as ./three.
