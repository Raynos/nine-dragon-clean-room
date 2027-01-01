# Parametric architectural profiles

Five independently authored closed structural mesh designs for architectural environments: two materially sculpted compression piers, a blind concrete coffer header, a folded fabricated metal chord, and a returned terrace slab fascia. Their complete generic local shapes retain bounding corner rails and full protected caps/planes; relief is entirely inward, never an open hole or a protruding obstacle. Standard GLB with embedded PBR materials, UVs and normals; no external resources or world placement data.

`python generate.py --check` runs in-memory closed-surface and exact-envelope geometric tests. `python generate.py --export models` produces the independent generic models and model-only validation receipt. Source ownership, fit, original collision, walk surfaces, fixtures, actual world placement, lighting and runtime acceptance are outside this package and must be independently verified by an integrator.
