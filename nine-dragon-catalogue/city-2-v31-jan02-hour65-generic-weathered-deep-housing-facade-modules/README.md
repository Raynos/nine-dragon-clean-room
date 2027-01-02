# Weathered residential facade modules

Five independent, original, repeatable architectural assemblies for dense hillside and courtyard housing. They are intentionally partial façade systems, not new standalone skyline buildings. They use freely authored dimensions; no existing property, window placement, game source or collision fit is implied.

Each GLB is standard glTF 2.0, local meters with Y-up, opaque actual triangles, true empty opening prisms, and embedded source-neutral 384×384 base-color, tangent-normal, and metallic-roughness/occlusion maps. Material design uses broad terracotta, jade, petrol blue, mineral plaster, basalt, iron and timber rather than pale uniform walls.

| Module | Triangles | True local opening guards |
|---|---:|---:|
| Rising mineral dado and offset window stratum | 1,704 | 20 |
| Deep canted splayed shadow bay assembly | 1,896 | 16 |
| Double-tier ceramic wet service spine | 1,592 | 12 |
| Staggered double-height split spandrel skin | 1,956 | 18 |
| Deep timber weatherhood terracotta return | 2,400 | 24 |

**Total:** 5 distinct designs, 9,548 triangles, 793 independently verified closed positive-volume components and 90 clear local aperture guards.

## Intended use

Use these as role ideas and repeatable envelope systems: preserve all real existing opening, route, structural, collision and lighting semantics when adapting. Do not overlay a module onto a real façade without checking the original aperture positions, dimensions and existing fixtures. Local aperture clearance does not establish fit to any game or building. Rear faces remain physically modelled, with no single-sided cards. No transparent, emissive or fake window pixels are used.

## Validation

Actual binary geometry, component edge incidence, positive volume, normals, finite UVs, decoded PBR map dimensions and triangle-to-opening clearance passed independent checks. Two actual imported-model CPU path-traced views per module were visually inspected, ten total. QA.json records exact SHA-256 and aggregate local verification.
