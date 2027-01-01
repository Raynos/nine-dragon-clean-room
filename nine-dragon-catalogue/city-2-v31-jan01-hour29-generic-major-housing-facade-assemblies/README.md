# Residential architecture assemblies — original generic model bank

Five repeatable building-scale façade, balcony, and rooftop systems, freely authored in metres with actual 3D depth. The GLBs are self-contained glTF 2.0 PBR files, with embedded weathered albedo, roughness/metallic and tangent normals. These assets **are not fitted or installed in an existing city**; a future integrator must preserve actual building openings, routes, collision, placement and performance separately.

| Model | Architectural role | Triangles | Local opening/route guard prisms |
|---|---|---:|---:|
| `01-breeze-masonry-gallery.glb` | Three floors of open gallery, pierced clay piers and railings | 55,368 | 27 |
| `02-terracotta-breeze-screen.glb` | Two-floor thick perforated ceramic elevation, two full openings | 56,588 | 2 |
| `03-deep-weather-loggia.glb` | Deep four-bay covered loggia, individual rear openings | 13,040 | 9 |
| `04-glazed-spandrel-service-spine.glb` | Four-floor jade/ivory façade, articulated service louvres | 17,428 | 16 |
| `05-rooftop-ventilation-canopy.glb` | Raised monitored roof, louvred enclosure, three circulation routes | 21,424 | 3 |

**Totals:** 5 distinct design families, 163,848 triangles, 57 strict local clearance prisms, 195 genuinely modeled ventilation openings, zero exported triangle intersections with the strict local guard interiors. All exported triangle chains are closed by exact per-material float32 welded oriented edges; the gallery has touching independent solids, not a single manifold-shell claim.

`model-catalogue.json` records the generic local dimensions, roles and independently verified binary hashes. `qa-binary.json` records exact final GLB numeric/texture/local guard checks. `qa-topology.json` records the independent edge closure checks.

Each model has geometry-authored relief, tiled/metal/concrete or clay material textures and physical openings rather than baked pictures of an apartment. No collision objects, animation, game-specific placements, source IDs or original-world data are included. The separate LOD1B companions are variants of these same five design families, not new assets/designs.
