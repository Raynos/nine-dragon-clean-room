# Weathered open craft-hall and rock-stair entrances

Two independent original static structural design families in local metres (+Y up). No game source, original source texture, original scene positions, source screenshots, motion, collision, lamps or signage are included.

- **Lacquered open craft-hall gateway**: seven individually closed structural components, vermilion weathered timber jambs, granite footings, metal frieze band, and continuous mineral head. Clear through aperture; model has 1,824 indexed triangles.
- **Tall rock-stair mouth**: four individually closed components, hewn timber posts and lintel with bounded recessed iron bindings, warm rain-weathered mineral head and shallow course joints. Clear through aperture; model has 2,112 indexed triangles.

Combined 3,936 indexed triangles. All material textures, normal maps and geometry are independently authored procedural assets. All components have manifold oriented boundaries, finite normalized normals and positive volume. The independent verifier checks 1,196 actually clear opening rays and 318 solid contact/presence rays against serialized GLBs. Material textures are embedded; no external texture dependencies.

Rebuild with Python, NumPy, and Pillow: `python -B build.py`, then `python -B verify.py`. The models are complete static visual components, not installed gameplay or runtime integration claims. Their own generic metre dimensions are representative; selecting or adjusting a component for an existing place requires separate scene-space checks.
