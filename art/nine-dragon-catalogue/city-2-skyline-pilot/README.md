# City 2 skyline pilot · two residential profiles

Two original scenic donor models, grounded in the [City 2 asset audit](../city-2-audit/README.md). These are new models, not a tweak to the current city's lights, and are **not integrated**. The companion [comparison](comparison.jpg) uses two fixed cameras in a neutral Three.js scene. The left column is a synthetic similarly sized blockout, not a screenshot of the game. The closest existing visual anchors are the Hanging Village and Mill Roofs playtest shots on main.

| Target | Asset | What should survive distance | Mid / far triangles |
|---|---|---|---:|
| ND2-SKYLINE-03 | Stair slab | Four step-backs, a projecting switchback fire core, teal service stripes, lift head and tank | 9,564 / 3,396 |
| ND2-SKYLINE-05 | Cliff infill | Offset terraces, deeply shaded galleries, side spine, tier caps and split rooftop equipment | 4,344 / 1,812 |

The four GLBs under `generated/` are directly inspectable and single-material, with static vertex colors, no textures, no extensions and one draw per building in the preview. Identical outer bounds between each asset's two detail levels; far trims about 65% and 58% of triangles respectively. See [manifest](generated/manifest.json) for checksums and measured bounds. The opaque gallery and window colors are not light emitters. Geometry is designed for mid/far viewing, not traversable interiors or near inspection.

## Build and preview
- `node export.mjs` regenerates the four GLBs and manifest. No npm packages needed for export. Run it twice into separate folders and compare for deterministic output. `geometry.mjs` bakes normals, linear RGB and winding; exporter checks geometry, accessor counts, bounds, and triangle budgets.
- For the local preview, expose the repository's installed Three.js 0.187.0 at `./three/` (e.g. symlink its package directory), run `python -m http.server 8039` in this directory, then open `http://localhost:8039/preview.html`. The preview uses `GLTFLoader` on the exported binaries. For the published comparison both cameras and lighting were matched, the browser recorded three draws per panel (context + two buildings), and the far pilot panel drew 8,232 triangles including context. This is not a runtime city benchmark.
- [Validator report](validation.json) records the external glTF check. Models are Y-up, meters, floor origin at Y=0, and primary gallery +Z. They include no collision, interiors, animation, transport links, gameplay scripts or lighting dependencies.

## Handoff and scope
- Pinned `main`: `049726043ac62e634b1e81867733ae8253763554`. Its far scenic tower path in `src/look/towers/{clothe,mesh,paint}.ts` already packs boxes and shades windows, while `src/zone/city/painters/fronts.ts` handles separate façade detail rings. This pilot targets shape and shadow rhythm not provided by simply repainting a regular tower. No claim of an exhaustively deduped skyline donor bank.
- Try just two landmark placements first, preserving footprints, existing near meshes, coordinates, collisions and routes. Use the exact existing Hanging Village and Mill Roofs screenshot cameras and a passing cable/train capture to check scale and switching. **Do not** use either GLB city-wide as a generic distant box replacement. Game renderer, crowd budget, live placements and mobile GPU remain untested; if promoting beyond selected landmarks, adapt the source pieces to the scenic packer, or bake a significantly cheaper third ultra-far tier. The preview's 124 m / 181 m are comparison cameras, not proposed in-game LOD thresholds.
