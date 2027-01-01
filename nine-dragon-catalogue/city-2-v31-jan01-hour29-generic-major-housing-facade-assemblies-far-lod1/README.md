# Residential architecture assemblies — LOD1B variants

Five optional reduced-detail GLBs corresponding to the five original generic residential architecture systems. They are **the same design families, not five additional original designs**, and not fitted or installed city replacements.

Independent exported binary comparison against the canonical high-detail bank preserves full modeled bounds, the same 57 local opening/circulation clearance prisms and the same 195 true ventilation holes; zero strict local clearance triangle intersections. Single-chamfer geometry with original cylinder facet extents preserves architectural silhouette, while embedded periodic texture maps use a physically downsampled 256-pixel resolution.

| Variant | Triangles |
|---|---:|
| Breeze masonry gallery | 22,664 |
| Terracotta breeze-screen | 25,036 |
| Deep weather loggia | 5,424 |
| Glazed spandrel service spine | 7,380 |
| Rooftop ventilation canopy | 8,880 |

**Totals:** 69,384 triangles (57.65% reduction from 163,848), 0 additional design families. Independent actual 10-view CPU GLB geometry comparison: minimum silhouette IoU 99.8012%, minimum overlapping material-class agreement 99.4492%, largest p95 overlapping depth error 0.01001 m. The source-neutral 42-map texture fidelity check has minimum PSNR 31.14dB, maximum 95th-percentile tangent-normal angular difference 3.41°.

`qa-binary.json`, `qa-topology.json`, `qa-silhouette.json` and `qa-pbr-maps.json` contain the generic independent actual-model evidence. Geometry-only silhouette proof is distinct from a gameplay-distance render; check actual integration in the target scene, including collision, openings, style, and LOD behavior.
