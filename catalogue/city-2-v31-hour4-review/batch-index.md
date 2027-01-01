# Hour 4 independent review — existing City 2 architecture

Pinned game source: f6f01b61ee46d57aac18016778f1f1360eb7de68. Packed source SHA256: 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. No main edits or push from this reviewer.

**25 distinct new geometrical design families** across **30 valid GLB files**; five near-tier LOD alternates are not separately counted. Every exported GLB has a unique binary SHA256; normalized geometry confirms 25 unique far representatives, no duplicate normalized meshes, no repeated-index or zero-area triangles, finite unit normals correctly wound wherever exported. 1,246 triangles across the small representative files, not placement-weighted runtime counts. There were no ZIP archives in the frozen packages. Five architecture groups contain 970 candidate placement records, not 970 new asset models:

| Existing target | Designs | GLBs | Candidate mounts/rows | Geometry candidate triangles |
|---|---:|---:|---:|---:|
| Station Road North group 2634 | 5 | 5 | 165 (78 structural, 87 overlays) | 6,844 (936 replaced stock) |
| Kitchen Line bridge housing group 1966 | 5 | 5 | 132 | 3,550 added |
| West Market housing group 2642 | 5 | 5 | 268 | 7,940 full or 1,588 planar alternate (not summed) |
| West Cliff arcade blindback group 1443 | 5 | 10 | 288 | 15,552 far (3,456 replaced stock); 19,656 near alternate |
| Adjacent native housing groups 2639/2649 | 5 | 5 | 117 | 2,912 added |
| New Tower strict integration candidate | 0 | 0 | 178 pre-existing strict segments; 640 held | 2,970 desktop, or 1,780 phone |
| Blindback material-only trial | 0 | 0 | 204 face addresses on 51 source rows; 9 directly sampled | 0 added geometry |

**Independent verification**:
- 3,725/3,725 declared source dependencies match exact pinned Git blobs and 3,400/3,400 available sparse content hashes agree (source-independent receipt has per-team detail).
- Reconstructed stock City after source undress, hollows, native cuts and standing roof application: 59,236 active pieces from 59,506 pre-undress, 289 cuts; 1,443/1,443 declared stable piece / cell / row / center / half references match exactly across 644 unique native keys. All supplied active piece indices match current post-undress array. No ambiguity or mismatches. Repeat address references are not unique models.
- Rechecked fitted face geometry/seed receipts, 78 Station structural envelope checks, 87 Station overlay bounds, 355 Kitchen part bounds, 794 West part bounds, 117 adjacent face rectangles and 288 blindback exclusion rows (all 123 window-owner IDs excluded).
- Fully executed New Tower native CPU CityGround/Cells/FarView/Whole/Three BatchedMesh capacity harness independently. Output byte-for-byte identical to candidate team's 91,500-byte receipt. 178 strict-only segments on 136 distinct stock near-only row keys in 17 cells, all inside source envelopes, 640 conditional held. 330 OFF byte-identical cells for each tier; identical physical stock hashes; both tiers 31 native CPU draw spans. Desktop +7,000 verts/+8,910 indices/+175,640 reserved bytes; phone +3,560 verts/+5,340 indices/+92,560 bytes. Lifecycle/negative controls passed using mock queue, not live GPU. stream.patch checks cleanly against pinned main.
- Independently parsed current stock register: 8,857 unique housing IDs, 44,493 distinct faces, 186,708 distinct current closed window-view address keys in 22 shards; 12 source route lenses, 9,504 coarse rays, 238 ranked rows in 46 owner groups, no unmapped positive ranked rows. This is not a count of apartments or live visibility.
- Independent file integrity/SHA inventory includes all frozen package files and all 11 readable labeled JPEGs. New Tower's Hanging Village source camera exactly matches the current authored route without re-aim; 795,366 stock triangles rendered plus 2,970 candidate triangles, 38 positive source-only candidate segments; Mill Roofs 10, Golden Mills 22. All 178 segments partition into visible, occluded, out-of-frame or conservatively held categories.

**Visual review**: all 11 images inspected, not all are user-facing showcase quality. The current source-lens Hanging Village photograph is strongest evidence for the actual cross-district request; the crop shows only a subtle difference, so it is not proof of a major city visual improvement. Group 1443 existing arcade provides clearest façade shape change. Adjacent Terrace and West Market show readable but modest architectural relief; Station and Kitchen show small details that will largely disappear at normal distant scales. The material-only mask test and isolated diagnostic shots are supporting evidence rather than attractive city screenshots. None are real gameplay frames, rendered full production shaders, or a verified live GPU result. All assets remain opt-in prototypes / handoff candidates for integration; no city implementation is claimed.
