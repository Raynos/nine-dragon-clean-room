# Five complete architectural structural assemblies

Five independently authored glTF 2.0 binary models for large existing-city architectural roles. These are original, local-space, metre-scale designs. Each is an assembled coherent model, not an asset count inflated by individual plates, steps, trim, or material groups. No game-world placements, source coordinates, original building identifiers, collision geometry, interaction, or approved navigation are supplied.

| Model | Intended generic role |
| --- | --- |
| `stacked-cliff-dwelling-landing-and-switchback-stair.glb` | Weathered occupied residential facade and continuous three-storey exterior switchback stair, two physically separated flight lanes, real deck and railing geometry. Closed visual entrance panels are not interactive. |
| `three-tier-outward-riveted-ledgestreet-skeleton.glb` | Three long open ledge street levels backed by substantial stone anchors, steel braces, real roof-height upper frame and individually framed ventilation. |
| `elevated-open-service-hall-and-overhead-transfer-gantry.glb` | Open elevated masonry and iron service hall with real underpass, separate upper route and fixed overhead gantry; not animated. |
| `chamfered-tower-foot-maintenance-promenade-corner.glb` | One continuous polygonal chamfered turning promenade with open ends, independent rear structural support and underside cantilevers; no tower supplied. |
| `buttressed-stone-quarryside-elevated-ledge-gallery.glb` | Thick tapered quarry stone structural buttresses and visible large corbel deck supporting a continuous elevated public terrace, with individually modeled upper guardrails and dressed masonry. |

Every model uses original procedural embedded PBR base color, tangent-space normal and roughness-metal textures, finite indexed triangle vertices/normals/UVs/color attributes, and closed positive-volume authored components. All materials are single-sided opaque, no external files or required extensions. Rebuild with Python (`numpy`, `Pillow`), then run `verify_glbs.py`. The generic local SAT route tests do not approve any original scene's collision or navmesh.

Authoring source and JSON reports are included. Rendered review images are intentionally not part of this source-neutral GLB handoff. Model integration, source fit and dynamic movement remain separate engineering tasks.
