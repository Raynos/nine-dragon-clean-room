# Five existing native lattice-tagged bridges, open-web far geometry
**Pinned current main:** 5d502e81f370f7e6b195d766661a28ebf1cf45f9. Packed existing city 878defec, SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Art handoff only. No new buildings, crossings, layout, physics or live integration.

## Actual source correction

Source pieces 734 (group201), 706 (187), 59475 (6833), 285 (17) and 286 (18) have `kind:'truss', shape:'box', mat:'lattice',look.surface:22`. The native `solidsOf` converts those to paint38 stock boxes (src/page/pieces.ts, floorOf/solidsOf). In the game's far pipeline, `CityGround.open` receives the cityWalls material (src/zone/city/open.ts:84); `FarView.make` consumes plain Cells solids (src/zone/city/stream.ts:142), and pages/city/look.ts treats is(22) as rusted ribbed steel without a maskNode. The cutout lattice in src/look/surface.ts makeMeshMaterial is a **separate** prop material, not the far plain city shader. The candidate therefore removes solid proxy webs and expresses the existing lattice designation as open macro structure. No authored closed apartment window is filled or deleted. Existing near or decorated structural dress remains stock.

| Source group / original geometry | Design | Unique owner | Source full span |
|---|---|---:|---:|
| 201 | Warren alternating truss | 734 | 61.785m |
| 187 | Pratt inward diagonal girder | 706 | 73.384m |
| 6833 | Vierendeel open portal frame with haunch knees | 59475 | 64.562m |
| 17 | Double cross lattice | 285 | 31.1m |
| 18 | K-braced transfer span | 286 | 34m |

Five genuine, independently loaded GLBs (not variants or recolors). The full original local model is created once and clipped to exact FarView cell fragments: 9 source-native fragments, 5 stable source owners. Original full top deck remains intact, with 1,538.4124m² area and original corners (max measured source corner error <1e-12m, area difference 0.00018m² at Float32). Candidate prisms sit inside source envelope (max measured OBB overrun ~0.008mm). Lower chords, continuous deck and crossing boundary remain within stock OBB; the interior visually opens. 6,988 candidate triangles replacing 108 stock (6,880 added, 20,964 candidate vertices; production runtime cost unproven). Individual closed convex welded beam prisms overlap at structural joints; no single-mesh watertight boolean claim. Staggered member faces avoid coplanar broad web/plate material fighting. No collision mesh changes. Meshes use stock upper deck tint and architecturally aged steel material variants.

## Independent validation and protection

- Latest 22 worker-address shards decoded byte-identical to prior; zero registered closed views/owners for the five trusses. All 20 neighboring group185 fragments held because its source members own 272 closed addresses on 16 registered faces; no blind back-wall edits.
- Re-extracted current source through native loader/undress/cuts/body/roof/land. Every admitted row independently verifies exact stable piece ID and active index, group, cell, row, center, half, rotation, paint, far/phone admission and original native geometry hash. 9 positive fits, 72 wrong identity cases rejected.
- Binary GLB geometry independently checked: finite vertices/index ranges, all geometric corner normals aligned, no degenerate or repeated oriented triangles, five unique normalized mesh hashes. Actual full model side projection is 55–69% open (96,000 samples per model); all 480,000 independent top-deck samples covered exactly.
- Candidate deployment must hold an **entire original piece** if any of its fragments is near, non-FAR, or in possible local overlay or static skyline cover. The exact route proof performs this guard before selecting any row. This prevents a half-box/half-open transition along native cell seams; transitions still need live validation and actual loaded dressing. Asset package is a candidate, not a source patch.

## Native source camera evidence

Current FrontSide CPU depth raster (1280×800) using current native geometry and three authored source poses, with approximate stock palette/directional lighting and haze. No live game GPU, shader, actual district decoration, sky or gameplay screenshots. The stock gray palette in these photos is the same CPU material proxy on both sides; changes are native geometry only.

- Train Bridge (actual source eye 70,290,60; 54° FOV): four FAR fragments of 3 eligible groups; whole piece286 held because split fragments near. 17,412 stock target pixels; 10,610 changed by ≥8/255, 4,344 former target pixels now reveal existing depth, zero changed pixels outside target-owner union. Group18's GLB is geometry-fit only in these views; not promoted as a demonstrated live or view-visible remaster.
- Golden Mills (authored pose): 3,671 stock target pixels, 1,902 changed; 1,411 reveal existing depth.
- Hanging Village (authored pose): 1,309 stock target pixels, 753 changed; 576 reveal existing depth.
- Model-profile board shows actual five GLBs in isolated matched cameras. Not gameplay.

Use 01-source-train-bridge-open-trusses.jpg and 03-five-native-truss-models.jpg as the clearest evidence. 02-source-mill-roofs-service-frame.jpg is secondary (small in the full scene).

## Reproduction
Node24 type-transform hooks; Three 0.187 via CITY2_THREE_DIR, Rapier + meshoptimizer via CITY2_NODE_MODULES; Python numpy/Pillow and C++17. Set P to package, W empty writable scratch, GAME pinned main, RELEASE packed city, REGISTER current worker 22-shard register. Current source camera JSON and prior ranked subset are included.

~~~sh
node --experimental-transform-types "$P/extract.mjs" "$GAME" "$RELEASE" "$P/source-native-major.json.gz" "$P/source-receipt.json"
python "$P/build-trusses.py" "$P" "$W" "$REGISTER" "$P/prior-source-queue-subset.json.gz"
python "$P/verify-geometry.py" "$P"
node "$P/validate-loader.mjs" "$P"
node --experimental-transform-types "$P/validate-fit.mjs" "$GAME" "$RELEASE" "$P"
g++ -O3 -std=c++17 "$P/raster.cpp" -o "$W/raster"
node --experimental-transform-types "$P/render-native.mjs" "$GAME" "$RELEASE" "$P" "$W" "$P/current-source-routes.json"
python "$P/compose.py" "$P" "$W"
~~~
