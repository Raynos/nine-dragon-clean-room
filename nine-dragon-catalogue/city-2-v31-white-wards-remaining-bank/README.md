# White Wards 4931 — lower housing ring and concrete returns

**Current source pin:** 977ced6e4e7b61dfa7da2e5b0990efd216524ace. Packed city release 878defec SHA-256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Existing source city art candidates only, not installed or console-tested. No main, collision, map, layout, aperture, occupancy, or near-stream changes.

![Matched native source CPU comparison](01-white-wards-followup-wide.jpg)

## Remaining queue reconciliation, no previous-owner overlap

All **124/124** source row signatures in the previous uncovered queue matched the current active native source exactly, using cell, row, stable piece ID, center and half extents. Row ID alone is insufficient because fragments may share a source piece. The package selects 114 eligible source rows / 113 distinct stable pieces, all uncut, vertical camera-facing, far admitted on desktop and phone. 10 source rows (five paint18 slabs, five phased home paint64–79 shells) are held, not misprocessed by the wrong window/material rules. The latter 10 are only 1,019 of the prior broad source pixels.

Selection covers **17,245 of 18,264** prior unresolved broad owner pixels (94.42%) and **exactly all 17,133 selected first-visible vertical owner pixels** in a new native CPU 960×600 raster; 84 paint80 housing rows give 13,697 pixels; 30 paint16 concrete structure rows give 3,436. Zero selected near-stream pixels; zero candidate conservative card/skyline covers in the current rank. No overlap with the previous hour6 selected central ring source owners. Coverage is not installation or changed pixel count.

## Five broad architectural geometry systems

Each family features genuinely different relief topology with a specific material role; each is fitted to actual existing source face dimensions rather than a standalone silhouette or recolor. Two concrete structural systems handle the cast ring between housing blocks and three housing systems vary macro facade rhythm. Exported GLBs are actual one-for-one representative meshes in their source owner frame, with flattened exact triangle normals and proxy review textures. The additional placement archive contains every selected face and its fitted coordinates.

| Design | Applicable faces | Inward relief faces | Safe pockets | Geometry pocket area |
|---|---:|---:|---:|---:|
| 01 podium shear buttress — bifurcated vertical pilaster recess |34|31|41|438.66 m²|
| 02 lower gallery rebate — stepped horizontal cast transfer ledge |26|26|26|701.95 m²|
| 03 tiered plinth coffer — four-sloped ashlar coffer |102|68|109|436.99 m²|
| 04 inset zigzag faience — three-band folded glazed field |28|12|13|60.26 m²|
| 05 sloping spandrel return — canted return rebate with middle break |38|25|44|109.51 m²|
| **Total** |**228**|**162**|**233**|**1,747.36 m²**|

Housing relief: 105 faces and 606.75 m² inside opaque guards. Concrete structure relief: 57 faces and 1,140.61 m². 228 material candidates span 4,393.42 m² approximate opaque field (overlaps geometry; do not sum). The candidate geometry adds 13,338 triangles, 315,236 bytes estimated based on native vertex/index stride (not allocated Whole capacity proof). Fifteen edge-sensitive geometry faces were held after their first protected-camera comparison; remaining stock faces on those fifteen stay geometrically exact and material changes remain opaque-only. All 6,580 final nonplanar triangles inside proven safe rectangles and original source oriented box bounds.

## Source geometry and matched lens proof

Current native worker register source release is unchanged. 1,083 existing stock closed addresses across 173 registered faces were identified on selected owners, 543 selected-face addresses matched. For housing texture, union of nominal source Thrown holes, balconies, fixtures/pipes/shutters/washing plus actual registered worker window/hole and entire fixture or walk bay with guard. For concrete paint16, source shader applies opaque concrete, not facade holes; actual worker guard is still applied if matched. 917,823 protected stock proxy texels remain identical. Original household light/curtain identities unchanged. Native shader derivatives, material wear and live district dressing are **not** replicated by this comparison.

Exact authored golden/train-bridge source camera eye [70,290,60], target [0,270,-120], FOV54, 113 source frustum cells and 498,214 stock triangles. New source native software z-buffer comparison changes **7,545/576,000 pixels >=8/255 (1.31% full frame)**, of which 2,927 same-owner first-hit geometry pixels have displaced inward surfaces. All **9,422** protected nominal/worker pane/fixture first-hit pixels are RGB byte-identical; zero protected geometry, source lamp, or substantial RGB mismatches. Zero unrelated stock-pixel substantial changes. Geometry first-hit change is chiefly lower gallery rebates; the sloping return motif had zero actual geometry first-hit pixels in this specific source lens and is not evidence of a large distant visual difference on its own. The upper unmodified central ring and near scene remain stock. Full source scene still coarse; dynamic dressing, real lighting/world time, near high-detail worker meshes, fog and GPU postprocess absent. These are isolated candidate results, not game screenshots.

## Build / reproduction

The previous owner queue is included. Native source pin, packed city release, exact registered current views, and three.js/Rapier dependency locations needed. The source-receipt.json records exact native loaded git blob IDs. Generated native face archive has original source face coordinates, complete nominal pane identities, source ownership signatures and source mesh hash.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/input-owner-queue.json
# The exact first camera guard holds used in this final candidate are preserved.
cp PUBLISH/held-first-camera-geometry-ids.txt WORK/hold-ids.txt
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH REGISTER WORK
python validate.py PUBLISH
python coordinate-handoff.py PUBLISH
python append-candidate.py PUBLISH WORK
c++ -O3 -std=c++17 raster.cpp -o WORK/raster
WORK/raster WORK/scene.bin WORK/stock.bin 960 600 70 290 60 0 270 -120 54
ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 960 600 70 290 60 0 270 -120 54
OPENBLAS_NUM_THREADS=1 python shade.py PUBLISH WORK
python source-coverage.py PUBLISH WORK PREVIOUS_HOUR6_WARDS/native-faces.json.gz
blender -b -t 2 -P validate-blender.py -- PUBLISH
python prepare-detail.py PUBLISH WORK
blender -b -t 2 -P render-detail.py -- PUBLISH WORK
python compose-detail.py PUBLISH WORK
```

Native geometry arrays use integer bytes for stock paint coordinates but 5,579 candidate relief vertices need fractional coordinates. The native-coordinate-handoff.json gives original face plane, continuous tangent, span and source owner byte; preserve exact float interpolation via position projected onto original tangent, not nearest-byte rounding. The supplied representative display texture is only a proxy and not a replacement for authoritative native stock window shader and lighting arrays. Native far/near handoff, live shader masks, Whole capacity and actual GPU runtime must be independently tested before adoption.

The package preserves final geometry guard holds, original source queue, exact source coverage, structural checks, five GLBs and current match proof. No raw transient raster buffers are published.
