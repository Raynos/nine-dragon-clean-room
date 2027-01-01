# Major residential building-envelope architecture — optional LOD1B model variants

Five optional reduced-detail glTF 2.0 models corresponding to the five canonical designs. **The same design families; no additional unique design count.** No source-world fit or installed city/gameplay claim.

| Variant | Triangles |
|---|---:|
| `01-stepped-occupied-masonry-arcade-living-block.glb` | 17,644 |
| `02-deep-recessed-terrace-inn-arrival-envelope.glb` | 15,928 |
| `03-three-tier-u-courtyard-residential-gallery.glb` | 23,248 |
| `04-paired-multi-plane-projecting-window-room-bank.glb` | 19,756 |
| `05-rounded-radial-masonry-residential-corner.glb` | 20,932 |

97,508 triangles (59.2419% reduction from 239,236); exact same local bounds and 258 local aperture/access/headroom guards, zero strict local triangle intersections and all per-material oriented triangle chains closed. Independent actual two-view silhouette IoU minimum 99.9106%, material class overlap agreement minimum 99.3616%, maximum p95 depth deviation 0.005850 m. 54 authored PBR maps 512 to256 verified minimum PSNR 31.38 dB, largest per-map p95 tangent normal angular difference 5.424 degrees.

`qa-binary.json`, `qa-topology.json`, `qa-silhouette.json`, and `qa-pbr-maps.json` contain source-neutral actual model-only verification. Geometric view comparison is not installed gameplay proof.
