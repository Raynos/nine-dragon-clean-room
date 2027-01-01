# Major terrain-connected civil infrastructure art bank

Five **independently authored** complete generic static environment-model families. Conventional dimensions and local coordinates are freely designed, in metres (+Y up), not extracted from or fitted to any source game. These models are visual art, not surveyed or functional hydraulic/structural engineering, vehicle collision, or navigable integration.

| Model | Large-scale visual role |
|---|---|
| `open-masonry-aqueduct-arcade.glb` | Three true open masonry arches, dressed radial stonework, heavy piers, elevated open channel, narrow side service walk. |
| `elevated-timber-gravity-flume-trestle.glb` | Tall framed timber bents, real cross-bracing, oriented wood fibre, weathered foundations, gravity-sloped open U-channel. No wheel. |
| `cliff-pressure-main-crossover-bridge.glb` | Two large continuously swept pressure-main pipes on an open steel truss carrier with heavy cliff bearing piers, pipe collars and catwalk. |
| `tiered-municipal-settling-cistern-complex.glb` | Two genuine open basins, internal weirs/openings, baffles, supported service stair, stone shell and walk. |
| `refractory-casting-channel-service-bridge.glb` | Elevated open empty refractory trough with substantial supporting masonry/steel frames and separate fixed service walk. Heat/flow animation intentionally absent. |

All models use standard embedded glTF 2.0 binary geometry, indexed finite position/normal/UV data and independent PBR base-color, tangent normal and occlusion/roughness/metallic maps. The textures use deterministic periodic fields and explicitly continuous tile-edge samples; wood fibre follows actual structural-beam axes. Water is static opaque generic art material, not a functional water surface or simulated effect. Binary validation independently checks accessor content, winding/normal alignment, geometric edge incidence and texture decode; intersecting closed components are deliberate and this is not a nonintersecting global-manifold guarantee. Two-angle CPU studio proof reads the actual exported binary mesh/material data and computes approximate PBR and mesh-derived shadow maps, not a game screenshot.

Rebuild `python create_models.py`, verify `python verify_models.py`, inspect `python proof/studio.py` (NumPy, Pillow). The actual consuming scene must independently establish placement, original existing geography, source geometry/route/contact, lighting and runtime budgets; do not treat generic art geometry as an installed level change.
