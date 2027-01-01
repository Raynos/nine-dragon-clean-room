# City 2 cricket cages — carved bamboo

An art-only opt-in replacement for the five native cages opened in the listening interaction. The shared design has a turned bamboo base, contrasting polished edges and concentric carved lid, upper binding hoops, 14 original thin bamboo slats with variation in tint, and the original brass handle and cricket. Five size and colour variants, reused by five existing rooms (25 cage instances, not 25 unique designs or GLBs). No new rooms, mechanics, or interaction anchors. The stock cricket geometry is unchanged.

| Existing room | World mount (m) |
|---|---|
| West Market / crickets | (-224.303, 254.350, 119.317) |
| Coffin River / blank-stone | (-75.800, 117.585, -129.730) |
| Kitchen Line / loser-washes | (-180.329, 254.155, -30.307) |
| Kite Roofs / next-gust | (177.780, 398.825, -145.700) |
| Letter Walk / first-answer | (86.954, 256.205, 113.589) |

Exact placements and native part keys in catalogue.json. Source: crickets in src/zone/rooms/things-to-do.ts; placement index ../city-2-interactive-props/. Flag: `?cricketCages=bamboo`; stock is the default.

## Checks
- **3,440 → 9,240 triangles** across five cages; all five per-part bounding boxes exactly match. Default and unknown flag produce stock geometry hashes and unchanged native motion.
- Same 174 successful ticks, including audio results, count, text, and all transforms; identical count, text and audio across 300 intentional no-input ticks. Tested the three successful seeds on three fitted pinhole camera aspects as well.
- 43,875 rays per version (14,625 for each of desktop, landscape-phone and portrait-phone fitted aspects) to five points per insect; every hit/not-hit classification matches. No new occlusion to sampled creature points. Closest sample 21.8 CSS pixels from camera border in portrait, excluding HUD and room objects. This is CPU geometry, not actual game image or performance.
- Pinned game commit 049726043ac62e634b1e81867733ae8253763554; all five room source files and four shared sources byte-match main 04354e3fa60338ec7eea738f8dc48cedbb977d62.
- Preview shots use the actual native meshes and selected-cage transforms, rendered using neutral studio lighting/approximate materials, not gameplay. First shot uses fitted desktop lens; next two are distinct inspection lenses. Do not promote by default until actual renderer/room verification.

## Reproduce
Use disposable checkout of the pinned game source, Node 24, Three .187. Set CITY2_THREE_DIR and pack (absolute path to this directory). Use a writable copy of the pack if rewriting receipts.
```sh
node --experimental-transform-types "$pack/check.mjs" "$PWD" "$pack" stock
git apply --check "$pack/cricket-cages-bamboo.patch"
git apply "$pack/cricket-cages-bamboo.patch"
node --experimental-transform-types "$pack/check.mjs" "$PWD" "$pack"
node --experimental-transform-types "$pack/fit.mjs" "$PWD" "$pack/fit.json"
git apply -R "$pack/cricket-cages-bamboo.patch"
```
Set PREVIEW to existing sibling preview directory when running the second check to save six native state exports. Render with preview.py and label with compose.py. Retain the opt-in flag, measure live GPU before promoting. Not a distant city render fix.
