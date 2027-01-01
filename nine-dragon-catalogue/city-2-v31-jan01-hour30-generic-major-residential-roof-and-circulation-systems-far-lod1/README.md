# Residential roof, courtyard and passage architecture — optional LOD1B model variants

Five optional reduced-detail glTF 2.0 models corresponding to the five canonical designs. **The same design families; no additional unique design count.** No source-world fit or installed city/gameplay claim.

| Variant | Triangles |
|---|---:|
| `01-communal-tiled-cistern-wash-courtyard.glb` | 6,192 |
| `02-elevated-asymmetric-roof-dwelling.glb` | 6,072 |
| `03-interlocking-deep-return-apartment-corner.glb` | 15,408 |
| `04-suspended-vertical-passage-fabric-shelters.glb` | 10,344 |
| `05-enclosed-split-level-rooftop-stair-house.glb` | 5,500 |

43,516 triangles (54.1647% reduction from 94,940); exact same local bounds and 97 local aperture/access/headroom guards, zero strict local triangle intersections and all per-material oriented triangle chains closed. Independent actual two-view silhouette IoU minimum 99.8543%, material class overlap agreement minimum 99.1096%, maximum p95 depth deviation 0.008084 m. 42 authored PBR maps 512 to256 verified minimum PSNR 34.35 dB, largest per-map p95 tangent normal angular difference 4.735 degrees.

`qa-binary.json`, `qa-topology.json`, `qa-silhouette.json`, and `qa-pbr-maps.json` contain source-neutral actual model-only verification. Geometric view comparison is not installed gameplay proof.
