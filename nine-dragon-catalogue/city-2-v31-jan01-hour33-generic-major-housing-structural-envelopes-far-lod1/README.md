# Optional conservative far LOD — same five large housing design families

Five original source-neutral lower geometric detail and 256px PBR texture variants. Same design families, no new design count, no source placement or gameplay fit. Final conservative variant retains original visible trim/rail/pier material-boundary bevels and removes only opaque same-material repeated wall bevels. Prior more aggressive alternatives are not selected.

| Variant | Triangles |
|---|---:|
| `01-broad-deep-duplex-loggia-apartment-slab.glb` | 37,260 |
| `02-t-plan-branching-occupied-apartment-tower.glb` | 43,212 |
| `03-twin-inhabited-bridge-residential-towers.glb` | 38,824 |
| `04-tapering-setback-apartment-megablock.glb` | 30,260 |
| `05-cranked-angled-multi-plane-residential-slab.glb` | 43,628 |

193,184 triangles vs 248,992 original (22.41% fewer), all 783 exact local windows/access clearance guards and bounds independently unchanged, zero actual exported triangle intersections. Same actual two-view orthographic matched silhouette IoU ≥99.7067%, material overlap≥98.6289%, max p95 depth deviation 6.20 micrometers. All 54 original 512 to 256 PBR maps independently verified; min PSNR 30.18dB, p95 tangent normal angle ≤5.429°. Fourfold pixel storage reduction per decoded tile (512²→256²), not a new design or source fit.
