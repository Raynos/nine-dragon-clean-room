# Major land-facing architecture art bank

Five **independently authored** static environment-model families for large, existing steep land/retaining interfaces. Shapes and conventional dimensions are freely designed, in local metres, with +Y upward and principal front facing +Z. These are reusable art pieces, not surveyed construction designs and not a source placement, collision, navigation, or installation claim.

| Model | Generic visual purpose |
|---|---|
| `cyclopean-polygonal-gravity-masonry-wall.glb` | Irregular large polygonal weathered stone, rounded physical front relief, chipped joints and coping. |
| `columnar-basalt-fractured-cliff-cut.glb` | Two uneven tiers of interlocking fractured mineral columns, broken crowns and integrated toe talus. |
| `sparse-anchor-folded-shotcrete-stabilization-face.glb` | Broad folded mineral facing with embedded rock shoulders and sparse explicit anchor plate geometry. |
| `gravity-retaining-rain-collection-shelves.glb` | Three physically open sloped collector troughs and integrated continuous down-channel, weathered mineral and structural support. |
| `layered-calcareous-tufa-seep-face.glb` | Continuous irregular mineral seep strata, fused shallow mineral patches and sparse integrated natural ledge vegetation. |

All models are standard embedded glTF 2.0 binaries. Materials carry base-color, tangent-space normal, and shared occlusion/roughness/metallic maps. The deterministic periodic material fields have no external texture or geometry dependencies. `validation.json` independently checks binary structure, finite indexed attributes, winding/normal alignment, closed geometric edge pairing, nondegenerate UV triangles, decoded maps, and asset hashes. Edge pairing is not a claim of globally nonintersecting manifold geometry; intersecting closed assemblies are deliberate. The CPU studio proof reads the actual binary meshes and embedded textures with approximate PBR lighting and mesh-derived directional shadows; it is not an engine or gameplay screenshot.

Rebuild: `python create_models.py`; verify: `python verify_models.py`; view: `python proof/studio.py` (NumPy and Pillow). Lower-detail alternatives are a separate variant bank and never additional distinct design counts. In an actual scene, retain the existing terrain envelope, original apertures, routes, contact and geometry constraints; establish compatible placement independently rather than treating these generic shapes as fitted replacements.
