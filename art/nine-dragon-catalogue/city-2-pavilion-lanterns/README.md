# Roof pavilion lanterns

Three standalone, rig-free GLBs for the existing pavilion at the 211 m crossing (roof row 256 at 82.1, 211, −1.6). The attach point in the stock detail is directly under its beam at world **(82.1, 213.82, −1.6)**. Each GLB has its origin at the hanger, +Y up, metres. All fit in a 0.60 m diameter × 0.97 m tall envelope based on that fixture. This pack doesn't change the city, collider, roof, lighting budget or phone recipe.

| Model | Triangles | Purpose |
|---|---:|---|
| Folded paper | 1,857 | Slightly round evening fixture with twelve thin cane ribs, a dark cap and warm paper. |
| Hex service | 957 | Six-sided utility shade with straight planes, dominant dark corners and fewer ribs. **Default recommendation** for the 211 m pavilion. |
| Ribbed bell | 2,345 | Flared lower paper shape and closer ribs for a hero close-up. |

These are distinct geometry profiles, not three palettes. Each has four glTF meshes with untextured PBR materials (paper, ribs, collar, cord), no external textures, and **no actual lights**. Paper emissive is material only. Original world lighting controls should remain separate; compare against the original lamp in the same game view before choosing. Don't spawn all three at one hanger.

![Matched model renders of the three lanterns](studio.webp)

## Validation

Built with the pinned game's Shape, tube and lathe primitives; exported as self-contained GLB 2.0. Model bounds, triangles, vertex attributes, importer reload and a common studio render are checked. The receipt reports geometry counts, not performance or production approval. Materials are standalone and do not approximate the original exposure in game. The preview is a studio model image, not gameplay.

Rebuild from a clean runtime pin 049726043ac62e634b1e81867733ae8253763554 with Node 24 and installed dependencies:

    node --experimental-transform-types lanterns.mjs /path/to/checkout /path/to/out
    blender -b -t 6 -P preview.py -- /path/to/out

If Three is installed separately, point CITY2_THREE_DIR to its package root. The check reads the pinned source; no edits to main or to the existing game prop.
