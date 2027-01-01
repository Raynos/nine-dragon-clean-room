# City 2 / V3.1 — the existing New Tower viewed from across the city

V3.1's first priority is not another standalone building: finish the existing building on all sides, and make its distant view recognizably the same place. In the archived **Beyond 4** frame the existing 215 m New Tower dominates the background with a nearly uniform orange checkerboard. Previous stock CPU traces attribute 270/270 region samples to the New Tower's packed outer ring (owner 2700), and the native shader takes the individual-window path for most of those samples at full desktop resolution. Neither result proves live GPU appearance.

This patch studies the current shared native wall shader in the **existing** 32-facet New Tower. The three opt-in arms separately test broad architectural grouping and restraining the light intensity, then their combination. No extra tower, geometry, material reads, window relocation, collision, lower entrance, roof or mission state changes. The renderer must still be tested at the real camera before accepting any arm.

- `?newTowerVista=stone`: 11.4167 m native floor-group courses, contrasting structural facet-edge reveals and varied stone value without altering window identity.
- `?newTowerVista=lamps`: existing lamp intensity, grouped by two adjacent native three-floor segments, calmed at facade edges.
- `?newTowerVista=both`: the combination.
- Default and unknown flag: byte-identical offline WGSL to stock. All arms have the same vertex hash and 79 fragment texture-sampling sites, but 2–4 additional derivative sites. No measured GPU cost claim. Smooth fade from 90–135 m and exact home palette, radius, height, vertical-face and outward-normal gates. The code runs within the existing wall material, not the separate blackout/reveal paths.

## Scope evidence
The current public main was freshly checked out at 04354e3fa60338ec7eea738f8dc48cedbb977d62. Its New Tower plan/look/card/foot, facade, wall shader, native box mesh builder, far filter, covers and cut code byte-match pinned 049726043ac62e634b1e81867733ae8253763554. Stream/district/roofs have changed, so the source-level mask needs a current in-engine owner and residency check; the following numbers are the pinned packed mesh, not a current live rendering receipt.

The native outer gate sampled 522 whole source face rows across 997 stock New Tower boxes, with 25,578 positive face samples, no other candidate owner rows in the same radius/paint/world gate, and no stock geometry edits. This is direct CPU packing and shader-generation evidence. The selected rows are in gate.json; one row may be visible more than once, not a count of physical apartments or unique assets.

## Preview
The optional offline preview extracts actual native stock faces and their original packed per-vertex tone attributes. The CPU approximation evaluates the individual-window hash/layout/light branch and maps the proposed macro-art arithmetic onto that geometry; it does not evaluate the full game shader, detailed streets, land, weather, bloom, occupancy, dynamic occlusion, far clustered branch, actual light or stage. The isolated native model images therefore cannot establish the impact on the real game, and are not in-game screenshots. Any paired crops must hold the actual game lens and render state for a proper trial.

Only promote after matching current private stock and candidate gameplay views. See the V3.1 plan and earlier Beyond 4 camera/footprint studies. The current production site serves the game at the root path, not /one. Test separately on the actual GPU, stable rendering ratio, daylight/dusk and blackout state. Include 160 px full-frame thumbnails and compare through approach; keep doors, rail and neighboring city intact.

## Reproduce
On a disposable pinned checkout, use Node 24 and Three 0.187. Set CITY2_THREE_DIR to the installed Three directory. Generate the baseline and candidate shaders in a scratch path using the patch or by applying patch before invoking shader.mjs (the isolated overlay argument allows proof without editing the pinned tree).
```sh
node --experimental-transform-types shader.mjs /path/to/pinned-game baseline-shader.json
cp /path/to/pinned-game/pages/city/look.ts /tmp/new-tower-vista.ts
patch /tmp/new-tower-vista.ts < new-tower-vista.patch
node --experimental-transform-types shader.mjs /path/to/pinned-game candidate-shader.json /tmp/new-tower-vista.ts
node --experimental-transform-types ring.mjs /path/to/pinned-game /path/to/878defec-city.gz ringmesh.json gate.json
python material-preview.py ringmesh.json atlas
blender -b --python render-ring.py -- ringmesh.json atlas renders
```
