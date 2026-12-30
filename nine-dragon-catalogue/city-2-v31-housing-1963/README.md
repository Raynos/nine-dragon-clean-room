# City 2 · Existing housing facade relief / 256491 (historical 256499)

**Six distinct, reusable housing-envelope designs.** Not six buildings, not 327 models, not integrated gameplay. This is one existing building with 327 eligible architectural fittings, 6 parameterized designs and 12 small GLB examples (one representative near form and one representative coarse form for each design). All work is opt-in handoff only; no changes to main, the live renderer, physics, navigation or district contents.

![Matched source-native model comparison](01-housing-source-native.jpg)

## Exact source address

Current main **1ff66fe307719e5b73676a0d892389c37bbbfe28**, using the packed fronts archive at Git blob `df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98` (same bytes at historical pin). The independent updated source-city audit identifies current native row **256491**, piece **18786**, group **1963**. The historical source row was 256499, so do not use that number as a contemporary mount ID. See `source-address.json` for the independent current extraction receipt (both exact fragments). Stable packed front row **6080** is the same full housing box, key `-162.60 215.15 10.60`, source centre (-162.600006,215.149994,10.600000)m, half extents (10.3999996,34.1500015,6.3000002)m. The building is 20.8 × 68.3 × 12.6m, spanning cells `1,2,4` and `1,3,4`. Actual authored paint 68, palette index 224, colour #a29987. No box centre, floor, opening, roofline, floorplan, pane state, rail or collision changed.

The historical physical far ray analysis found 43 coarse first-hit samples from `v3/market` and 3 from `v3/flight` on this slab. Its market eye is (5.6,228.6,87.4), with upper visible east/south faces around 173m away. Ray hits are a visibility hypothesis, not a screenshot. The photo above uses this eye and a tighter look-at crop of the isolated **native worker geometry** so the detail can be reviewed. It is not a rendered city backdrop or an actual gameplay image.

## Six designs and exact fit receipts

| Design | Construction | Existing placements fitting | Rejected candidate placements |
|---|---|---:|---:|
| 01 wide rain overhang | Precast deep drip cap along the existing free lintel band | 52 | 14 |
| 02 wide spandrel | Inset enamel apron and lower drip strip below existing sill | 33 | 39 |
| 03 barred jamb | Two relief jambs and inset flutes outside existing cage clearance | 83 | 0 |
| 04 shutter crown | Stepped crown only above existing open shutter leaves | 15 | 20 |
| 05 balcony fascia | Slim existing rail crown and slab-edge cladding, no closed rail infill | 10 | 17 |
| 06 parapet panel | Existing solid rail's front glazed cassette, no pot or handrail intervention | 134 | 0 |
| **Total** | Six unique designs; 12 tier interchange files | **327** | **90** |

Four native packed fronts describe **494 bays**. 422 have an actual hole; 417 of those are elevated residential openings matching these design families, 5 have walk/access/other uses and are excluded. 72 are blank, so 77 exclusions in total. Consequently 327 fitted + 90 blocked + 77 excluded = 494. The 327 are not new windows or new asset SKUs. Blockers are clearance failures beside the native hood/cooler/washing mounts, insufficient free lintel/sill area, and other nominal keepouts, not gaps to fill with invented openings.

Actual native `CityFronts.in(cell)` creates these bays. Its `Passages` clips against all 289 current room cuts and 334 district sills/aprons across 181 cards. No target bay changes after that pass; proposed projecting geometry is also explicitly tested with native `Passages.projects` in the extracted verifier. `fitBay` checks bay edge limits, true measured opening keepout, walk/seat flags, reach, every nearby bay's nominal native hung-object keepouts and existing balcony rail/slab common bounds. The near variant shifts one existing slim rail cap to the native near bar's actual position, rather than pretending the flat and near rail vertices are the same. A separate OBB check against all nearby packed house archive records (1 candidate neighbour) found no intersecting fit boxes.

`verification.json` verifies all 9,842 original native Middle triangles remain exactly present in the trial triangle multiset, native glass geometry and state unchanged, and detailed stock bars byte-identical. Both generated native Shape meshes have finite positions, valid indices and no zero-area triangles. This is conservative geometric fit, not a live collision/prop/avatar certification. Near mounted fixture collision has not been tested against every final mesh in the scene. 

## Cost and handoff semantics

Native worker Middle mesh on the source house: 9,842 → 19,712 total triangles (includes close/short-range small faces), 4,654 → 6,628 main coarse face triangles (+1,974), 660 stock bar triangles unchanged. Native Middle tags small sides/undersides separately, so the 1,974 main face triangles (6.04 averaged per valid placement) are the useful long-distance worker estimate. Candidate near/flat Shape native data and representative GLBs are separate evidence. These are not extra runtime draw calls or an actual frame-time benchmark. Don't globally apply 327-style meshes to all ~187k windows. Keep existing culling/batching; pilot graded budgets screen-space-first, then quantify WebGPU desktop / iPhone frame time, draw count and memory.

Portable files:
- `housing-relief.ts`: the exact parameterized fitting logic and 6 designs, local source Front metres, +z out. Call only with actual worker bays. `fitBay` supplies blocked reasons, near and coarse rectangle primitives.
- `placements.json.gz` (inspect with `gzip -dc placements.json.gz > placements.json`): source front IDs, bay col/row/offset, dimensions, complete native fill/behind/hung state, world min/max AABBs for each accepted box, and blocked/excluded addresses.
- `native-scene.json.gz`: actual stock and candidate Middle vertex/index attributes and both source-native material-tagged Shape meshes, plus native input bays. The offline compare is rendered directly from these geometry arrays.
- `models/*.glb`: six near and six coarse exemplar model files, local origin at each exact representative opening's lower centre, +z out, Y-up. No shell, stock window or stock railing duplicated. They are **not universal drop-in sizes**: `representatives.json` identifies the source slot, joint and dimensions. Use `fitBay` when changing aperture sizes. Color/roughness are plain PBR proxy values, not baked game shader textures. Actual Three GLTFLoader import passed all 12; `loader-receipt.json` and `glb-receipt.json` record triangles and sizes.
- `01-housing-source-native.jpg`: matched review crop, offline Blender geometry render. Native shader noise/light, live masks, city context, unrelated props, physics, LOD handover and player were not rendered. CPU proxy uses native pane/rail attributes to approximate glazing and masks consistently on both sides.

For near/flat experimental integration, use an OFF-by-default flag restricted to this exact stable house key and source revision. Give `fitBay` the current post-`Passages` bay and original front, revalidate exact source IDs and mount keepouts; leave stock filler, hangers and collisions untouched. In `src/fronts/middle.ts`, after stock bay drawing, emit calling its native box helper with the selected coarse rectangles as `big:true` so front faces share the existing Middle material and small sides go in the existing small-index range. In `src/fronts/make.ts`, at the same post-stock-bay stage, emit near/corresponding cheap forms with native `Shape`, not twelve detached model objects per bay. Follow existing tile handoff removal; no duplicate models. This is a mount specification, not a patch enabled in the city.

## Crucial actual FAR limitation discovered (the main task)

The 173m market view is **not** served by this worker mesh. `src/zone/city/painters/fronts.ts` draws a worker's flat/near fronts where cells are near. `src/metrics.ts` has 64m stream-near / 112m stream-keep. Unstreamed cells use the `src/far/far.ts` plain joint mesh and its shader. Running a native worker prototype at that source lens does not prove the far view changed.

The current-source `owner-repro.mjs` reproduces a real identity defect. `src/core/space.ts:boxesByCell` splits an upright housing box vertically into two cell fragments. `src/page/cells.ts:joinMesh` derives paint owner from `b.was ?? b`; the ordinary uncut fragments don't retain their complete building midpoint. The stable packed owner of the full 68.3m block is 123. Lower fragment y186.50 (cell 1,2,4) outputs owner **211**; upper fragment y220.65 (1,3,4) outputs owner **82**, independently observed in the old actual far ray geometry trace and current code audit. Supplying the original complete box solely to the render identity probe restores 123 on both fragments.

Using current native CPU `thrown(no,storey,owner,y)` with the same actual bay storey and index for the east/south upper faces: 147 of 203 bay/storey pairs change window kind when using high fragment owner 82 instead of canonical 123; 203/203 change kind or at least one aperture dimension. This is a controlled source-dice diagnostic, **not** a captured shader output, and not a claim that every city block has this defect.

**Required far implementation:** Carry an independent immutable facade render identity (original full house centre, original side dimensions, full-face bay phase) before partitioning. Keep physical `BoxCol.was` semantics intact because it also drives room/cover masking. Horizontal fragment borders may intersect a bay fractionally: current byte paint coordinate could need a separate continuous float for phase. Confirm canonical identity and phase against shader outputs, existing cuts, district cover, streamed-worker real holes, whole front and seam transitions. For actual unstreamed city use an opt-in batched face remaster or canonical paint/relief geometry gated by the exact existing far row visibility, without changing existing footprint or routes. Mount no candidate geometry to an unstreamed shader's incorrect window layout. Only after matched game screenshots and performance positive controls should this become a real full-range solution.

## Reproducibility

From repository workbench, provide absolute paths to a checkout of current main, the authenticated fronts binary matching the Git blob above, and Three.js 0.187 package. The `hooks.mjs` uses Node's TypeScript transform and resolves source modules with the checked source pin. 

```sh
export CITY2_THREE_DIR=/path/to/three
node --experimental-transform-types extract.mjs /path/to/main /path/to/878defec.fronts .
node --experimental-transform-types owner-repro.mjs /path/to/main native-scene.json.gz owner-repro.json
python verify.py . /path/to/878defec.fronts
node --experimental-transform-types representatives.mjs /path/to/main .
python export_glb.py .
node validate-loader.mjs .
mkdir -p captures
blender -b --factory-startup -t 6 -P render.py -- native-scene.json.gz captures
python compose.py captures .
```

Source visual reference: original historic `tools/media/shots/v3.js` market eye and exact packed far sample tested in `nd2-far-wall-catalogue` and `nd2-market-apartments` historical art research. The current full city row remap/census is separately documented in the current art handoff; all current placements here use source front key/coordinates, never the historical index.
