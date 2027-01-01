# Major residential building-envelope architecture — original generic model bank

Five distinct, freely authored building-scale architecture systems in metres. Self-contained glTF 2.0 PBR models with original weathered material tiles; complete depth and actual empty openings. **No existing city placement, source-world fit or gameplay installation is claimed.** Future integration must preserve actual occupied volumes, source doors/windows, collision, routes and source scene quality independently.

| Model | Architectural role | Triangles | Exact local clearance prisms |
|---|---|---:|---:|
| `01-stepped-occupied-masonry-arcade-living-block.glb` | Stepped occupied masonry arcade block with true two-row barrel arches and rooftop setback terrace | 43,308 | 40 |
| `02-deep-recessed-terrace-inn-arrival-envelope.glb` | Deep recessed terrace inn arrival with actual broad service corridor and occupied upper tiers | 39,096 | 39 |
| `03-three-tier-u-courtyard-residential-gallery.glb` | True U-shaped three-level tenement with open courtyard and connected access galleries | 57,040 | 67 |
| `04-paired-multi-plane-projecting-window-room-bank.glb` | Paired deep polygonal projecting window rooms, actual three-plane rotated cuts and complete caps | 48,492 | 60 |
| `05-rounded-radial-masonry-residential-corner.glb` | Four-level actual rounded radial masonry corner with splayed window planes and complete return façades | 51,300 | 52 |

**Totals: 5 unique design families, 239,236 triangles, 258 actual local aperture, access and headroom guards.** Zero exported triangle intersections with strict local guard interiors; all per-material oriented triangle chains close exactly at float32 welded positions (separate touching components need not be one manifold solid). Original procedural PBR bank: 18 materials/54 authored 512px maps, all periodic texture and tangent-normal checks passed. Red/buff/slate masonry, weathered warm and sage mineral, deep jade/cobalt glazed spandrels, dark concrete, oxidized metals and old timber emphasize coherent genuine architectural relief. Rotated guard prisms explicitly transform all actual exported triangles to their exact authored window-local frame before the same strict clearance test; qa-rotated-prism-equivalence.json independently verifies 15,540 synthetic rotation-invariant SAT comparisons with zero mismatches.

`model-catalogue.json`, `qa-binary.json`, `qa-topology.json`, and `qa-pbr-maps.json` are selected independent actual generic model evidence. No original city data, original geometry, source IDs, camera metadata, collision objects, private photos or game-specific placements.

## High-detail compact transport encoding (same five original geometry designs)

Models 01–03 are **same high-detail geometry compact delivery alternatives**, not new designs or reduced geometric LOD. Exact original position, normal, UV, index and all non-image buffer view bytes, material parameters, samplers and scene data are unchanged. Every embedded map retains 512×512 resolution. Original ORM decoded pixels remain exact. Original normal PNGs are retained where possible; selected tangent normal maps use high-quality direct RGB 4:4:4 JPEG (Q98). A subset of albedo maps uses Q98 4:4:4 JPEG. Original canonical source-neutral GLBs remain preserved separately; models 04/05 are exactly the original canonical GLBs without any re-encoding.

Independent actual decoded normal angular difference maximum 1.620°, p95 ≤0.636°; nonidentical albedo minimum PSNR 47.44 dB and p95 max RGB channel error 3/255. All actual local aperture/access guards and topology are unchanged. Full evidence: qa-compact-512-encoding.json. The source-neutral original periodic material bank QA is qa-pbr-maps.json; compressed delivered images are additionally verified by the compact-encoding QA.
