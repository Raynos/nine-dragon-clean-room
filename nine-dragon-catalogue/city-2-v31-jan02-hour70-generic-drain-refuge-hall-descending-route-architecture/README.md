# Three independent civil interior structures

Complete independently authored static local environment models in ordinary metres (+Y up). Each uses embedded repeat-safe PBR color, normal and ORM maps; major weathered brick and wet stone maps use 256px, others 128px.

* **Long recessed flood-refuge overflow gallery:** complete 22.8m masonry route with three true alternating raised side refuge niches, exposed separate stair treads, sloped access steps, supported overhead service pipes and full roof. Open ends for future integration, no water motion or gameplay.
* **Broad immobile pressure hall:** whole 18.4m-wide interior with four separate raised dry islands, operating wall and fixed decorative wheel, four static pump assemblies and supported overhead structural/service details, distinct entrance and side opening. No operational pressure, flood, machinery, door or collision behavior.
* **Enclosed mineral stair:** 27 separate descending tread levels, long solid sloping roof, continuously pitched mineral wall courses and static continuous rails, true open upper and lower portals. No fitted navigation or physics.

All geometry and materials are generated independently in freely chosen local space; no source bytes, source placement, source coordinates, dynamic actor, engineering certification or game integration. Use Python 3, NumPy and Pillow; run `python create_models.py`, `python verify_models.py`, and `python verify_routes.py` to rebuild and test. Actual exported binaries passed finite indexed geometry, embedded texture and unit-normal/triangle orientation checks, exact even geometric edge pairing, 239 local floor rays, 239 overhead clearance rays and 15 true opening rays. These checks are not global nonintersection or collision tests. Six actual complete-geometry CPU perspective renders were independently inspected (approximate studio lighting; not native gameplay); private imagery is excluded. Earlier held iterations are not additional design families.

Canonical 3 distinct families / 27,700 triangles / 6,132,048 GLB bytes.
