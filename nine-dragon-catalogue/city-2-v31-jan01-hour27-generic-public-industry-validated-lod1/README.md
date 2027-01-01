# Five optional distance LOD1 variants (zero new designs)

These five GLBs are lower-detail variants of the adjoining canonical
`generic-architecture` standalone generic model package, not new assets or
new design-family counts. All canonical local node names, matrices,
mesh-instance order, mesh and material names, material JSON, embedded
PNG texture bytes, and full-model local AABB are identical. Only selected
original generic analytic rail profile rings, roof corrugation samples and
curved radial sector segments have fewer triangles. Solid floor, wall,
stair opening, roof envelope, main structural element and fixture identities
remain represented.

These simplified profiles have different individual mesh topology, and
are **not** exact collision meshes or source-game/native equivalence.
The canonical GLBs remain unchanged. Optional instancing/batching can be
applied to opaque nodes as with the originals after ordinary import.

Rebuild: keep the canonical source-independent generator in
`../generic-architecture/build-five-public-industry-systems.py` and run
`python build-lod1-variants.py`, then `python verify-actual-glbs.py`
with NumPy and Pillow. The manifest identifies the corresponding exact
canonical binary SHA-256. No source game geometry, source identifiers,
external files, placement, gameplay or GPU benchmark is claimed.
