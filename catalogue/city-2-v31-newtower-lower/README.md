# New Tower 2700 — existing lower housing ring

**Exact current source pin:** 977ced6e4e7b61dfa7da2e5b0990efd216524ace (main read only). Same packed city release 878defec SHA-256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c.

![Lower ring actual source native A/B](01-newtower-lower-inspection.jpg)

## What is this?

Five coherent architectural relief profiles for **210 real source housing blocks of the existing New Tower lower ring, center y<325**, the exact 210 full-row signatures from the independently re-extracted 576-owner native queue. One strongest radial exterior face (actual native face 4) per owner. No invented skyline buildings, no additions outside the original oriented building envelope, no gameplay/collision/room changes, no near replacement, no live installation. Other agents own upper ring blocks. This is an art geometry alternative/complement to the scalable shader carriers, not permission to blindly stack the effects.

Stock actual ring world geometry is preserved in both comparison arms. Native source window phase 64–79, coordinate, bay identity and owner were decoded before the proposed bounded macro material. Matching worker closed-view addresses guarded by angle/plane and real bay dimensions. Source worker register regenerated on current pin and all 30 source register files semantically identical; no older guessed household or emissive data. Stock CPU proxy reproduces original nominal Thrown and wakes decisions. It is not the final TSL/GPU shader.

## Five distinct geometric systems (not recolours or repeated placements)

| Design | Candidate faces | Retained true relief | Guarded pockets | Area of inward relief |
|---|---:|---:|---:|---:|
| 01-plinth-buttress-relief | 35 | 23 | 38 | 187.83 m² |
| 02-transfer-spandrel | 70 | 56 | 153 | 463.72 m² |
| 03-ashlar-coffer-field | 32 | 25 | 32 | 172.52 m² |
| 04-terracotta-bay-fold | 38 | 29 | 47 | 211.53 m² |
| 05-splay-transition-casing | 35 | 29 | 53 | 233.10 m² |
| **Total** | **210** | **162** | **323** | **1,268.71 m²** |

Total source face area **20,302.75 m²**, 4,811.81 m² bounded opaque material footprint (overlapping geometry footprint, not additive). 48 source faces hold native geometry, including eight faces held after the first matched CPU z-buffer detected changes at protected screen edges. 1,563,951 union-mask texels equal across stock/candidate, 2,014 exact matched outward closed window/balcony addresses; 4,053 closed addresses and 390 registered owner faces on all 210 source owners. Geometry strictly inward; every non-planar triangle bounded by a disjoint guard-clear rectangle. Five representative actual fitted GLBs, independent normalized shape hashes distinct, indexed normals unit/outward, no degenerate triangles; all five imported successfully in Blender 4.3.2. placements.json.gz includes all source-fitted geometry and exact identities; GLBs represent the five unique profiles, not 210 unique models.

Five profiles are separate geometry grammars: asymmetric vertical deep jamb; two-stage transverse structural course; recessed tapered coffer; alternating folded ceramic cassette; canted upper transition casing. Each fitted to actual owner geometry; stable macro hue by height and sector instead of per-window randomization. Original window and fixture guards, nominal masks and original light values unchanged in the CPU evidence.

## Fixed actual-context inspection (not authored gameplay lens)

The three priority wide lenses expose very little of this lower slice: 75 first-visible broad source pixels (three owners) from authored Hanging Village and zero from authored Golden Mills and Mill Roofs. We therefore show a **separate, fixed lower ring diagnostic inspection** to expose the real geometry, clearly labeled NOT GAMEPLAY. Exact world camera [280,307,280] → [120,300,140], FOV 40°, 960×600. Source native frustum: 221 cells, 1,048,340 stock triangles. Source stock first-visible tagged 62,928 pixels from 46 owner faces, all tags outside near-selected cells. This is a genuine software triangle depth raster of the existing city, no replacement skyline or fabricated background.

**14,994 / 576,000 pixels (2.603125%)** changed by ≥8 RGB levels, 3,732 actual same-owner geometry displacement pixels (four families visible), 90 inward boundary transitions. **All 47,932 guarded stock screen pixels byte-identical**; zero protected geometry/lamp mismatch and zero unrelated nonowner substantial changed pixels. The fifth terracotta family is not visible in this lens; use the actual fitted representative inspection for that geometry. This inspection does not contain dynamic game dressing, GPU lighting, atmosphere, near detail, actors, or postprocessing. Stock actual far game may differ, especially due live light and material derivatives.

![Five representative native face geometry studies](02-newtower-lower-profiles.jpg)

## Runtime handoff and limitations

Candidate adds **16,830** outward triangles over stock, estimated **399,200** extra unpadded native bytes (20 B per vertex, 4 B per index; not Whole/GPU capacity). This design uses subdivided relief vertices; 6,968 candidate vertices have noninteger original packed paint coordinates. Do not round them to uint8: native-coordinate-handoff.json gives original face origin/tangent/span/owner/phase and validates continuous coordinate reconstruction, invariant under inward displacement. Preserve current stock GPU facade mask, identity and lighting by reconstructing this float coordinate on new triangles. Real native runtime far-only gate/Whole capacity, current near handoff, phone performance, exact live shade and scene-state alignment all unverified; art only.

The very large adjacent grey wall in this actual source inspection remains unchanged. It is not included in this owner set. Investigate it separately rather than count this ring as an improvement to that adjacent wall.

## Reproduction

Use current pinned source, packed city, root current worker register and current newtower-source-queue.json.gz. Source SHA and 630 loaded dependency hashes are in source-receipt.json; all representative identities and source fit arrays are included. CPU proxy texture generated from exact current source Thrown plus worker register guards, not an authoritative material texture.

    node --experimental-transform-types extract.mjs GAME_PIN CITY.GZ PUBLISH WORK CURRENT_NEW_TOWER_QUEUE lower-inspection
    python build.py PUBLISH CURRENT_REGISTER WORK
    python append-candidate.py PUBLISH WORK
    c++ -O3 -std=c++17 raster.cpp -o WORK/raster
    WORK/raster WORK/scene.bin WORK/stock.bin 960 600 280 307 280 120 300 140 40
    ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 960 600 280 307 280 120 300 140 40
    OPENBLAS_NUM_THREADS=1 python shade.py PUBLISH WORK
    python validate.py PUBLISH
    blender -b -t 2 -P validate-blender.py -- PUBLISH
    python inspect-profiles.py PUBLISH WORK

Set compatible dependency paths as CITY2_THREE_DIR and CITY2_NODE_MODULES. Raw intermediate buffers omitted. Never promote proxy visuals as actual live game. Do not write main.
