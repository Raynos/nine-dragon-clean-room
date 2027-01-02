# Aged ceramic service-stall architecture

Four original, reusable, local-metre architectural and furniture models. +Y up, positive local Z is the glazed frontage, local X is the long horizontal dimension. The wall module includes a complete closed partition backing, ivory ceramic upper wall, tea-brown trim course, muted celadon dado, and steel skirting. Nonrepeating 384px ceramic frontage atlases use staggered kiln tone, subdued grout, broad steam discoloration and fine normal-map relief. The service counter and prep base are separate complete closed furniture bodies designed to accept an independent worktop, not to destroy or replace existing cooking equipment. The shelf bank includes three complete long ash boards, steel noses and twelve angled support assemblies. Existing supports can stay in place when receiving only the shelf boards (materials `brown_ash_work_shelf` and `darkened_brushed_steel`).

- `build.py` + `mesh_common.py`: deterministic source-independent procedural geometry and material construction. Python 3, NumPy, Pillow.
- `models/*.glb`: indexed meshes with embedded base-color and tangent-normal maps, local coordinates.
- `generic-model-manifest.json`: file SHA-256, exact local bounds, actual triangle count and descriptions.
- `verify.py`: independent GLB binary-reader checks geometry validity, closed oriented connected components, positive volume and embedded texture hashes.
- `independent-model-geometry-proof.json`: actual validation results.

These are assets, not gameplay integration. No original source files, scene positions, gameplay, collision, source lighting, or protected fixture data are packaged here. Fit and runtime checks belong to the receiving project.
