# Nine Dragon V3.1 · hourly batch 2 independent review

**Pinned current main:** `1ff66fe307719e5b73676a0d892389c37bbbfe28`. Packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Historical extraction pin `049726043ac62e634b1e81867733ae8253763554` is not the contemporary row-address authority.

**31 distinct model/design systems; 42 representative GLB files, including LOD variants.** The 31 include five native Black Streets procedural system families whose source patch is an auditable deliverable rather than a separate GLB. Thus 26 other systems are represented by 42 GLBs; dual LODs account for the difference. All are existing-city assets or opt-in source-native model prototypes. None is certified live gameplay, production, frame timing, full-scene collision, navigation or renderer integration. Placement groups, windows, scenes, variants and triangles are not additional distinct model designs.

| Package | Distinct systems | GLB exports | Existing source fit and native evidence |
|---|---:|---:|---|
| Housing relief | 6 | 12 | One existing housing block. 494 native bays: 327 fitted, 90 blocked, 77 excluded (422 actual openings). All 9,842 stock Middle triangles, 842 glass triangles and 660 detailed bar triangles preserved; +1,974 main coarse-face triangles. Geometry receipt covers 289 room cuts, 334 approach sills and one nearby packed housing neighbor. |
| Black Streets | 5 | 0 | 585 source placement/segment records: 21 pier, 133 gallery, 96 inhabited bays, nine arches, 316 dam sheets and 10 beams. Two dam assemblies, not 316 models. 173,724 per-placement native indices checked; no envelope or inverted-normal failure. Stock→candidate 79,554→125,604 native triangles; all 1,076 collision/light solids unchanged. |
| Engine Row | 5 | 5 | 25 module placements on five current engines; 9,124 candidate triangles vs 25,964 native near reference. 45 stock fallback rows, 40 retained and five head boxes removed from visual mesh only (60 triangles). Three native cells, stock solid hashes unchanged. Source phase, brake and story pace matrix tests are headless; persistent mover authority is still required before integration. |
| Station Road bridge | 5 | 5 | Solid-backed relief kit for two real cell fragments of existing 28.225×5×8m opaque bridge body. Original volume/top/collider retained; +864 triangles and +44,928 capacity bytes; open-truss replacement is diagnostic/rejected, not included. Current exact native target row 237776 (historical 237789), current deck 2568, trusses 156207–156234; 201 far context arrays unchanged ignoring nth. |
| Riverside shells | 5 | 10 | 50 current source fragments (30 replacement, 20 overlays); 100 native per-row/tier outputs, only 10 representative GLBs. 367 accepted trim rectangles; 118 window conflicts and 169 neighbor overlaps excluded. 10,814 aperture and 33,734 OBB checks; accepted neighbor intersections 0; maximum render-only reach 75 mm. |
| Hanging Village | 5 | 10 | 27 existing houses, 108 fitted parts per tier; 205 original packed fallback rows desktop/143 phone. Far 9,892, middle 60,278, actual authored native near 93,156 triangles. Zero native-envelope overhang. Four representative silhouette masks: far 94.57–98.12%, mid 94.34–97.99% IoU; not live occlusion. |
| **Total** | **31** | **42** | Heterogeneous placements are intentionally not summed. |

## Independent binary and provenance checks

- All 42 GLBs (including ZIP members) parsed directly; GLB v2 magic/length and chunk layout correct; indexed triangle mode, bounds, finite positions, valid indices, no repeated-index or zero-area triangles (double-area threshold 1e-12 m²). There are 42 unique file SHA-256s in the package set; 8,800 triangle instances **across exported previews**, not an estimate for all native instances. Per-file receipts: `glb-independent.json`; executable verifier: `verify_glbs.py`.
- Verified the current main checkout head. Independently compared all 79 listed source hashes from Engine Row (26), Riverside (17), Crossing (15), Hanging Village (14), Black Streets (7) to the actual current main Git blobs/content; all match. See `source-independent.json`.
- Housing current source row 256491 (historic 256499), piece 18786, group 1963 and packed archive row 6080. Independent root current-city audit supplies exact row/address receipt; no stale historical ID in its current integration recommendation.
- Engine current visual head IDs 259611/259620/259629/259638/259647 (historic rows eight higher). Hanging Village current extraction also explicitly corrected every selected nth by −8; geometry/owner matching confirmed. Riverside claims current-source extraction, not copied historical IDs. Station Road current extraction proves row 237776 rather than 237789 (−13, not −8); 31 bridge records and 201 far context fragments unchanged ignoring row ID, candidate/cell arrays identical. Current target, deck, truss and turned-slab IDs have all been corrected. Do not infer a universal nth offset.
- The matched previews are source-context/headless model renders, **not gameplay screenshots**, and do not establish production quality or runtime benefit. No main changes or integration work is implied. Housing's source 173m market view uses the unstreamed-cell shader, not the worker under review; roof/bridge/engine/riverside/hanging proposals target existing geometry, not a new skyline. Cross-district rendering remains unverified.

## Review photos (model comparisons, not gameplay)

- Housing: `01-housing-source-native.jpg`
- Black Streets: `01-black-streets.jpg`
- Engine Row: `comparison.jpg`
- Crossing: `01-station-road-comparison.jpg`
- Riverside: `01-riverside-quay-comparison.jpg`
- Hanging Village: `01-overview.jpg`

The design/GLB/fit evidence is valid at the stated scope, but deployment must remain off by default until the current source-address predicate, coverage transitions and game-capable GPU capture are tested. In particular, do not enable changes across all housing/windows based on this single building.
