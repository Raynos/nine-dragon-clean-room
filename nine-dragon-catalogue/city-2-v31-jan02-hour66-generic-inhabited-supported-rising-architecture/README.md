# Five major inhabited and supported architectural assemblies
Five independent original modular architectural meshes, modeled at freely chosen local metric dimensions. This set contains a six-bay occupied street and twin higher rear service wings; a three-tier open external colonnade around a deeply occupied house; seven rising curved steel room cassettes on individual posts; four stepped timber quay houses; and a long elevated steel hall with deep transverse floor bearings and taller occupied central house.

The meshes contain real separate wall openings and recessed opaque window closures, closed pitched or flat upper roof caps, actual structural supports and clear open gallery/underfloor spaces. Roof tiles, dark timber, iron, aged mineral, ceramic and glazing surfaces use independently generated periodic embedded PBR textures. These are reusable source-neutral model parts, not reconstructions of another geometry corpus or source-bound placements. No runtime load, structural-engineering, collision or gameplay integration claim is made.

## Files
- `models/*.glb`: five distinct canonical model assets.
- `generate.py` with deterministic geometry and textures.
- `authoring-receipt.json`, `independent-glb-proof.json`, `fresh-independent-exact-rebuild-proof.json`: actual exported file identities, binary structure and complete byte-for-byte independent re-generation.
- `generic-local-design-witnesses.json`, `generic-local-role-geometry-proof.json`: local unobstructed route/aperture ray witnesses.
- `broad-coplanar-face-proof.json`, `continuous-roof-footprint-proof.json`: all-orientation positive-area overlap and analytic full local roof projection evidence.
- `component-neighbour-contact-proof.json`: position-welded component AABB nearest separation diagnostic; not engineering or exact solid-to-solid contact proof.
- `embedded-pbr-seam-proof.json`: actual embedded normal/base color/roughness-metalness texture checks.
- `generic-local-placement-datums.json`: exact local asset bounds only.
- `generic-all-angle-full-frame-raster-proof.json`, `generic-distance-equivalent-raster-proof.json`: actual isolated CPU-raster first-hit coverage and sample counts, not gameplay or a performance benchmark.

Rebuild with Python 3, NumPy and Pillow, then run the three provided geometry validators and binary validator. Images and external role context are intentionally excluded.
