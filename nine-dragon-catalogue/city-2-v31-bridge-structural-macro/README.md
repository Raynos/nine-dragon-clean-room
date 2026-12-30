# Golden Bridges: two existing structural wall groups, five architectural systems
**Pinned main b0ec1b3684f5fe68a23bcb1af2be871777c82794.** Exact release 878defec, SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. No new buildings, no invented residences, no source/game changes.

The authored **golden/bridges** camera at (-55,150,60) looking at (-40,140,-120), vertical FOV54, sees group104 stable piece383, native row235245 (16 earlier coarse first-hit samples), and group124 pieces486/487 rows235357/235358 (10 additional samples). This is not the separately authored golden/train-bridge shot. Current native unpack, post-undress stable identities, stock cuts, and Cells confirm six exact owner pieces and eight native cell fragments. The two walls are structural paint.as=80 blind-back surfaces, not apartment buildings, even though their nominal paint and the front worker contain window-view addresses. The two existing roof caps belong to them; source footprint and height have not been changed.

| System | Existing source pieces | Fitted cell fragments | Candidate triangles | Safe relief pockets |
|---|---|---:|---:|---:|
| 01 Spandrel laminate | 382 | 1 | 512 | 10 |
| 02 Tapered shear channels | 383 | 1 | 1664 | 24 |
| 03 Stepped plinth plates | 486 | 2 | 740 | 12 |
| 04 Crown cassette rhythm | 487 | 2 | 992 | 20 |
| 05 Terraced bearing cap | 384,488 | 2 | 88 | 0 |
| **Total, five design systems** | **six pieces** | **eight fragments / eight GLBs** | **3996** | **66** |

Geometry is constrained to the actual native OBB. Direct wall models have materially different profile/aspect selection and depth functions (horizontal ledger, tall staggered shear channels, stepped plinth and tapered crown panels): the source opaque fields are chamfered inward only (max 0.42m), no projected new room or aperture. Roof-cap design replaces the existing stock 0.9m bearing shelf with terraced underside; the top bearing plane and its corner positions are unchanged. The tiny piece486 cell fragment 2,0,1 is preserved as 12 triangles rather than forcing a decorative pocket where none can fit. The compiled assets are model-interchange candidates, not live meshes, and wall faces have independent face seams (not certified watertight for collision). Source collisions, near meshes, open cuts, and address records remain untouched.

## Protection and actual view evidence
faces.mjs calls current native Cells.joinMesh to recover exact face coordinates and source-owner number, thrown/washOf for nominal source paint. The build unions conservative nominal aperture/rim/shutter/balcony/hood/cooler/pipe footprints with existing closed worker address extents. Every actual worker bay having named fixture entries (register field 22) and its 0.15m perimeter are fully guarded; this intentionally sacrifices most opaque surface coverage rather than guessing fixture bounds. All **624** closed source addresses on 16 original faces matched to the 24 native vertical face fragments; **1,326,201** protected CPU-proxy texels unchanged bit-for-bit, 176,547 unprotected texels switched to broad architecture fields. The painted bands are deliberately world-height coherent and metres wide (1.15m shadow courses, 2.6m wall groups, 12.8m tiers, broad vertical fields), not recolored individual windows. Geometry uses 66 fully guard-clear rectangles covering 148.81m²; each of 1988 nonplanar triangles is proven wholly inside one rectangle's UV bounding box. Source OBB check on every vertex and independent Blender 4.3.2 GLB import and embedded-texture checks pass. The eight GLBs contain compacted primitive vertices, referenced indices and unit normals. Guard/texture proof is a CPU proxy, **not** the game's actual derivative shader or runtime mask/handoff equivalence. No replacement is promoted.

project.py verifies exact authored camera against source tools/media/shots/golden.js at the pin. 27 outward-facing pockets on direct target pieces have projected minimum spans of 1.62–14.82px, median 3.26px at 1220×760; none below 1.5px. This is a lens projection bound without depth/foreground testing. Material mass fields are the large-distance priority, the relief a higher cost optional geometric trial.

## Cost and integration
3,900 added triangles across five touched cells, estimated +91,040 bytes of imported vertex/index count under the native 20B/vertex and 4B/index convention. Embedded texture and UV overhead additional. This is **not** measured Whole allocation, GPU, FRAMETIME or a performance claim. Keep candidate far-only and preserve stock near and production material. Source runtime should gate individual exact stable piece/row/cell keys, preserve near/far paint address phase and cut-room handoff; adopt the zero-geometry macro material path first if the true shader gives equivalent effect. Do not blindly fit the rest of the city without exact guards and capacity verification.

## Reproduce
Current exact pinned checkout and packed release plus current worker register (all 22 decompressed address shards independently byte-identical to previous register; see register-equivalence.json) needed. Use existing installed Three root and Rapier directory as env variables. The large regenerated context native-stock.json.gz lives in a local build directory, not duplicated in the art package.

    mkdir -p work
    CITY2_THREE_DIR=... CITY2_NODE_MODULES=... node --experimental-transform-types extract.mjs "$PIN" city.gz work/native-stock.json.gz source-receipt.json
    CITY2_THREE_DIR=... CITY2_NODE_MODULES=... node --experimental-transform-types faces.mjs "$PIN" city.gz native-faces.json.gz
    python build.py . "$REGISTER" work
    blender -b -t 2 --python validate.py -- .
    python project.py . "$PIN"
    blender -b -t 3 --python render.py -- . work wide
    blender -b -t 2 --python render.py -- . work detail
    python raster.py . work

All model photos are offline native geometry / source-paint approximation with fixed matched light, not gameplay. Wide camera is actual authored lens; detail view re-aimed closer and cropped to local native geometry for material inspection. Other district dressing/shader layers are not represented in the scene. Source receipt records source-dependency blob IDs; placements.json.gz binds all eight true native fragment keys and bounds and per-GLB SHA. fit-receipt.json, faces-proof.json.gz, loader-receipt.json, cell-cost-receipt.json, and project-receipt.json support validation.

## Photographic review

The authored wide CPU depth comparison uses 15,639 visible/candidate-admitted stock context boxes, 206,723 stock versus 210,623 candidate triangles; the re-aimed native model inspection uses 2,419 context boxes. Wide CPU raster contrast exceeds 8/255 in just 6,634 of 927,200 pixels (0.72%); re-aimed detail 19,799 (2.14%). So this is a narrowly scoped proof; larger existing wall groups and true far material/shader work are needed for city backdrop impact. The Cycles model inspection renders both arms at 1220x760, 32 samples, matched lighting/inspection lens (not gameplay). See render-receipt.json, raster-delta-receipt.json and compose.py.
