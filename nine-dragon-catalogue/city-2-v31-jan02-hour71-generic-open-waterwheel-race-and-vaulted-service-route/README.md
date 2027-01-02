# Independent waterworks architecture

Two original generic glTF 2.0 static scenic environment designs authored in freely chosen local metres. A paired open water-wheel race includes large independent axial support piers, decorative rims and spokes, and a raised serviced side walkway. A broad closed layered masonry race vault includes an open dry channel and two independent side routes.

These are visual environment model candidates only, not engineering plans, working mechanisms or physical safety certification. No copied game source, source placements, source dimensions, third-party reference files, game collision, animation, mechanism or installation is claimed.

Both GLBs embed original base-color, normal and roughness/metal/occlusion textures. Run `python create_models.py` with NumPy and Pillow to reproduce; `python verify_models.py` checks glTF binary layout, UVs, finite geometry, embedded PBR, normals and geometric edge pairing; `python verify_generic_routes.py` checks selected actual emitted triangle rays for local floors and unobstructed routes. The model QA is not a global solid-union calculation or live scene validation. Five independent CPU model views per design were rendered against the exact existing emitted GLB with embedded PBR maps. Numeric review receipt included; raw private renders and game source evidence excluded.
