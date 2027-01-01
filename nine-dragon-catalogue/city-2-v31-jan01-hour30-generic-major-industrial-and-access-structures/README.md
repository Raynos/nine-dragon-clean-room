# Independent industrial structural assemblies

Five large local metre-scale art models with separate industrial construction roles, not variants of one design. All use original generic procedural textures embedded in GLB (repeatable base color, tangent-space normal and roughness-metalness channels). No external bitmap dependencies.

- Tall overhead industrial crane runway and static crossbeam gantry: paired elevated girder runs, structural piers and maintenance gallery, open working aisle; no crane motion or hanging load.
- Open rolling-bed structural shelter: independent stationary machine bearing banks under a pitched shelter and actual open loading slot; no moving rollers.
- Curved two-tier pressure-chamber access bank: ten physical recessed vestibules with individual rear doors, radial masonry piers and ceramic bands. Architectural art only, not a pressure vessel.
- Shipwright open keel cradle: seven heavy shaped rib support stations and external timber work galleries, no vessel or marine dynamics.
- Paired splayed mast/stay wheel-bearing cradle: two structural side bearings with actual open axle bores, braced high mast stays and empty central swept volume. No axle spanning the opening or moving wheel.

Canonical export: 5 unique model binaries, 32,900 rendered triangles total, 8.24 MB decimal. Independent binary parser checks finite positions/normals/index bounds, positive closed authoring components, texture/material bindings and model hashes. 156 independent local triangle/ray/SAT checks verify generic designed openings, working volume, deck and fixed bearing first hits. Separate tests record no broad axis-aligned same-direction coplanar overlap above the predeclared detection area and no gross detached AABB lower-bound gaps above 0.20 m; neither substitutes for physics/collision validation. All five also have actual multi-angle CPU visual inspection. Geometry and optics are authored independently at generic local coordinates, not source geometry edits.

Reproduce with `python generate.py` and `python verify_glbs.py` (Python, NumPy and Pillow). These are modular art components only; placement, real source fit, game collision, rigging, motion and gameplay integration still need the integrator's checks. No claim of physics, engineering or accessibility compliance is made.
