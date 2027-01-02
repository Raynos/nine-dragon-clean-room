# High-city roof and terrace architectural art bank

Four independent static glTF 2.0 binary model designs. All use local metre-space Y-up geometry, original embedded base colour, normal and packed ORM textures. They are authored art modules, not scene-ready placements or collision/physics modifications.

- Long industrial weather roof with three louvered monitor housings and fixed wind indicators. Backed aperture and roof access strip.
- Sixteen-sided open civic overlook, layered mineral floor bands, rail arrival gaps, five sweeping cast load ribs. Fit rib root shoes and buttress contacts to a real site independently.
- Long limewashed, jade-tile-coped garden wall, planted zones and clear wall-side promenade.
- Five staggered roofside timber terraces, mounted bracket shoes and two open approach gates. Individual mounting planes need a host wall; vertical spacing is authored as one reusable static bank.

Use python create_models.py, python verify_models.py, and python verify_local_roles.py with NumPy and Pillow. Standard glTF binary validation includes finite/valid attributes and indices, image seam/normal checks and geometric edge parity. Actual local role validation checks exposed walkable visual top surfaces, closed housings, clear service and gate routes, structural brace sections, no exact duplicate triangles and balanced oriented edges. These are local art checks, not source/gameplay fit or navigation/collision tests. Deliberate component joints can overlap at physically attached seams. No source identifiers, authored game poses or external texture references are embedded.
