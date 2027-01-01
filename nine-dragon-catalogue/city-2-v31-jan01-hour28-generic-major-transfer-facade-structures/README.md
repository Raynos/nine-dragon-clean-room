# Five original large architectural transfer and façade systems

Five **independent source-neutral local meter-scale GLBs**, authored as reusable architectural components, not complete city buildings or a scene replacement.

- **Split Y bridge pier head and bearing saddle** — wide cast main shaft, independent splayed tapered support arms, offset dual bridge bearing heads, weathered metal bearing beds.
- **Angular stepped apartment gable and return façade** — four stepped storeys of solid structural sill/lintel bands and individual window openings with separate framed opaque reflective PBR glazing.
- **Enclosed clerestory skybridge box and end bulkheads** — full local walk-through opening, enclosed framed side panes and structural diagonals, bronze/steel bridge end frames and shallow roof.
- **Monumental tapered tower-base portal and collar** — deep masonry-clad tapered structural load bearing support, wide uninterrupted local through passage, massive upper transfer beam and architectural collar.
- **High-level glazed transfer storey and open structural bays** — high transfer-floor ribbon of separate framed reflective glazing above two clear lower bays, weathered steel/stringers and structural capital knees.

All geometry, materials, texture content, and local dimensions independently authored. No third-party or source-specific digital assets, transforms, object IDs or private data. These are complete art modules with local component geometry, not installation of any actual source level, collision/nav mesh, structural engineering certification, transparent physically refracting glass, or gameplay.

Every GLB embeds source-free procedurally synthesized 256×256 RGB base-color, tangent normal and roughness/metalness maps. Material variations include broad mineral wear, dressed masonry courses, weathered concrete formwork, pigment/oxide steel, deep jade and sky-blue reflected glass and visibly distinct copper-metal/ceramic bands. The model coordinates are local y-up meters with conventional glTF indexed triangle primitives. Glass is opaque reflective game surface art; an engine-specific transparency setup is not asserted.

Build and verify with Python 3, NumPy and Pillow:
```
python generate.py
python verify_glbs.py
```
Binary verification reconstructs actual exported indexed triangles and checks exact SHA, bounds, finite buffers, texture payloads, orientation, and material structure. Supplemental model-local proof files report broad axial coplanar surface checks, true exported triangle-box SAT route clearances, actual ray first-hit window glazing, and conservative gross detached-component AABB proximity. These checks are **not** original-source collision/pathfinding, glass physics, placement, gameplay or performance assertions.
