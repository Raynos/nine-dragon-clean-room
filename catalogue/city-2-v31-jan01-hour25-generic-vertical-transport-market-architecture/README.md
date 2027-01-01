# Transport and market architecture
Five independent modular exterior and interior architectural assets, designed with freely authored dimensions and geometry. The standard GLB binaries are self-contained and embed procedural base-color, tangent-space normal, metallic/roughness and ambient-occlusion maps. UVs repeat in physical metres; vertex colour contributes restrained age variation.

| Model | Architectural role |
|---|---|
| Rail maintenance arcade | Open masonry maintenance vault, service trench and upper rail deck |
| Goods tram transfer terminal | Open two-sided freight transfer platforms with weather canopy and approach ramps |
| Fish exchange sorting hall | Two-level trading hall, recessed drain strips, service stairs and upper clerestory |
| Receiving shaft chamber | Stacked octagonal open service bays, central shaft and access stairs |
| Suspended exterior stair court | Three staggered platforms, two stairs and independent structural support frames |

The assets are modular and intentionally open at selected interfaces. They are not installed scenery and do not certify site fit, collisions, navigation, load-bearing capacity or placement. The standard GLB proof reports metrics derived from the exported binaries. The independent Python generator uses NumPy and Pillow; run `python generate.py` from this directory to regenerate the models. No external textures or scene inputs are needed.
