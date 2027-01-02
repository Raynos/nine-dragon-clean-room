# Static maritime, salvage and rail architecture models

Three independent metre-scale local coordinate visual assets with embedded procedural textures, no external texture references. The jade market vessel has a curved closed timber hull and woven canopy. The salvage hill/lookout is a static assembly with eleven flat climb surfaces, salvage details and a large six-spoke cast wheel. The green passenger railway coach has complete bogie geometry, recessed windows, a detailed flat maintenance roof and decorative iron fittings.

These are static visual assets only, without route, gameplay, collision, simulation, animation or runtime placement code. `models/` contains exactly one canonical GLB per design. No vendor asset files or external image textures are used. Generated texture maps and all geometry are constructed locally from seeded procedural code.

Build with Python 3, NumPy and Pillow: `python generate.py && python coach.py`. Then run `python verify_glbs.py`, `python verify_embedded_pbr.py`, `python verify_all_orientation_coplanar.py`, `python verify-closed-orientation.py`, and `python verify-local-support-and-envelope.py`. Build writes a local authoring summary; validation writes independent local JSON evidence. Build output must be independently verified without overwriting a deployed copy. This repository asset folder does not include these locally generated logs or any private source data.

GLB format is glTF 2.0 binary, embedded 128px PBR map sets (base color, normal, roughness/metallic), indexed triangles, metre-scale local XYZ and a Y-up convention. Each mesh uses opaque materials and optional decorative emissive factors; no light sources or reflecting/raytracing scene provided.
