# Five major industrial structural systems

Five independently authored generic, metre-scale modular 3D assets for industrial architecture and exterior infrastructure. These are actual standard glTF2 binary models, not concepts, newly invented city blocks or registered game geometry. No current source game placement, collision, animation, original material mapping or installation is asserted.

| Model | Purpose |
|---|---|
| Multi-tier rope-lashed timber cantilever basket | Two supported local walk platforms, five grounded rear legs, diagonal returns, closed hemp lashes |
| Three tapered masonry chimney stacks/shared plenum | Hollow tapered barrels, actual refractory rim openings, cast bands, external ladders |
| Curved industrial slag-rail viaduct | Continuous curved deck with physical backing below segmented seams, four bearing piers, rails and protective outer posts |
| Double-endless goods-loop service transfer frame | Static four-spoked-wheel industrial service tower, supported axles, cables and open shaft areas |
| Stepped industrial thermal service backwall | Three differentiated adjoining facade banks, deep intake louvers, roof returns, visible external ducts and glazed upper bays |

Each model uses local metre-scale coordinates and embedded original independently generated tileable PBR base-color, tangent-normal, and roughness/metalness textures. All five binary files are source-neutral and geometry was independently authored; no external source textures, model data, world transforms, addresses, or identifiable source asset metadata are included. Actual export checks verify finite positions/indices, positive closed authored components, texture validity, normal alignment, unique model binaries, local intentional open passages/work surfaces, hollow exhaust, shaft and ventilation geometry. The independent phase check validates every earlier source-free texture pixel under one common cyclic reindex per triple; the final repeat-neighbor seam check passes. The broad coplanar and neighboring-component AABB tests are limited diagnostics, not comprehensive self-intersection/collision certification.

Rebuild with Python/NumPy/Pillow: `python generate.py && python verify_glbs.py`. The current five files passed a separate clean local rebuild byte-for-byte. 51,200 indexed triangles across five distinctly different design families; 199 independent generic local SAT/first-hit checks passed. These models require exact game-engine role, route/collision, aperture, physical placement, dynamic clearance and performance verification from an integrator before use. No gameplay or integration claim.
