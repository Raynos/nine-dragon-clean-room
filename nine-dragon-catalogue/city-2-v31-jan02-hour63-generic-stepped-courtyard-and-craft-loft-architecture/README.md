# Three complete occupied exterior architectural design systems

Source-neutral local-space static geometry; independently authored procedural textures and actual physical opening frames with recessed opaque glass. No original world geometry, owner, placement, transform, source code or source data. These model families may inform a separate integration process; not fitted, installed, performance tested, or represented as gameplay screenshots.

- Mineral ceramic stepped courtyard home/trade wings: varied occupied mass height, side/rear articulation, original procedural local-meter mineral/ceramic weathering and deep glazing.
- Shadowed mixed-height occupied courtyard perimeter: non-collinear setback masses, aged coherent building-color identity, shaded front and rear balcony relief and authentic low-center/high-end roofline.
- Deep craft loft/clerestory and merchant home bodies: distinct central tall workshop windows with genuinely modeled glazing divisions, flanking lower occupied buildings, service crown, side/rear clerestory and ground commerce.

Each opening has a physical geometry frame around opaque glass set approximately .29 m inside the outer wall plane. All components are independently closed positive-volume shells; intentional material layering and physical attachment are not Boolean union volumes. The three exports use one mesh with per-material batches and embedded procedurally authored weathered albedo textures.

Local QA: actual GLB byte decoding, indices, normals and UV validation, exact local component closure/positive-volume check, actual ray recess validation, broad axis-aligned coplanar-face audit, conservative AABB neighbor check, independently decoded roof triangle plane overlap audit (all explicit roof/cap/eave components, including sloped planes, against neighboring actual mesh triangles), exact roof footprint top/underside projection and exact triangle vertical bearing witnesses, independent Blender import and exact deterministic regeneration. The roof audit does not certify structural engineering or installation. Actual binary CPU front/rear/side views were inspected privately; these are not game shots.

Usage: run `python generate.py`, then `python verify_binary.py`, `python verify_coplanar.py`, `python verify_component_neighbour.py` and `python verify_roof_planes.py` with NumPy and Pillow. Public package contains geometry, procedural generator and local QA only.
