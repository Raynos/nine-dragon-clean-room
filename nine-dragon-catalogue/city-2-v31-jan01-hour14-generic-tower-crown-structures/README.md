# Large skyline architectural assemblies

Five distinct, freely authored architectural designs built as standalone standard GLB meshes. Independent dimensions, original geometry, metallic/roughness materials, normalized UV/color attributes, and shared standard glTF mesh-node repeats. Existing-city-style architecture, not new city placements or integrated gameplay.

| Design | Stored triangles | Expanded node triangles |
|---|---:|---:|
| Triple curved lattice tower crown | 12,288 | 12,288 |
| Deep dual truss service span | 7,472 | 89,664 |
| Masonry tower aperture envelope | 13,712 | 68,560 |
| Stacked corrugated timber terrace enclosure | 13,332 | 13,332 |
| Elevated house over open hall | 6,780 | 6,780 |
| **Total** | **53,584** | **190,624** |

Actual binary geometry validation passed independently. Each role contains closed positive-volume mesh shells with consistent normals; aperture openings and occupied levels are true geometry. The repeat counts represent ordinary node instancing, not unique design counts. The five GLBs total 3,470,140 bytes.

`generate.py` rebuilds these freely authored models; `models/inventory.json` and `independent-standard-glb-proof.json` describe the complete actual binaries. No external assets, world bindings, original location geometry, role contacts, fixture records, or source identifiers are included.
