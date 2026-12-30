# Existing bridge banks and transfer girders — five source-bound structural systems
Pinned main: 1b237f686e71caf396917d14fcdac81e65257424. Packed city 878defec (SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c).
Art-only render candidates; **not installed or live-tested**. No new buildings, crossings, layout, collision, player traversal, or near replacement.

## Scope and distinctive geometry
The real packed city contains four additional box truss owners with mat:lattice, kind:truss, look.surface:22. The native solidsOf path supplies their paint38 opaque far proxy. As seen in current pages/city/look.ts, the metal material has procedural rust/rib surface but no lattice mask in the city far-wall pipeline. Preserve the original deck and crossing positions while making the FAR web visually permeable. Two additional original group10 paint19 steel spans stay opaque; a recessed solid-web profile adds readable flanges and vertical stiffeners without piercing through.

| GLB | Source group / stable owner | Structural system | Length |
|---|---|---|---:|
| 01 | 15 / 283 | Subdivided Baltimore-style web with intermediate short verticals and subordinate braces | 51m |
| 02 | 16 / 284 | Bowed lower chord with triangulated ties under the original continuous straight deck | 48.9m |
| 03 | 19 / 287 | Half-bay rhomboid web with through-station ties, not a full-bay X | 31.1m |
| 04 | 20 / 288 | Double-fan web around central kingposts with counter ties | 44.9m |
| 05 | 10 / 274,275 | Opaque inset plate girder, capped ends, continuous upper/lower flanges and solid stiffened web | 16.6m |

All are genuinely new topology and independent GLBs. No duplicate prior hour8 Warren, simple Pratt, rectangular portal, full-bay double-X, or K-frame profiles. One geometry family fits the two existing group10 spans (same length, different width/height); its representative GLB uses owner274 dimensions. No claim of engineering certification: these are plausible visual structural profiles, not structural engineering or gameplay geometry. Original lattice members are composed as overlapping closed convex prisms, not a boolean-unioned watertight collision mesh.

## Identity and admission
Six stable owners, 16 exact current native cell fragments, all FAR + phone eligible at source. Group10's remaining 8 native rows (pillars and base plates) are held, untouched. Each candidate is designed in the original owner coordinate frame, then clipped to the precise cell OBB; original top deck coverage and position retained, no geometry outside the original envelope.
Independent GLB decoding and Three GLTFLoader parse check all five models, finite positions, normal orientation, bounds, no zero/duplicate triangles. 480,000 top-plane projected source samples covered exactly. All 22 current worker view-address shards decoded byte-identical to prior; no selected stable owner intersects any registered closed view. Original stock top deck area 1,506.8 m², exact corner/area diagnostics in fit receipt. No alteration of collision/near paths.
Per-view whole-owner gate: if **any** fragment is near-streamed, non-FAR, covered by a potentially admitted district, or static skyline-covered, hold the entire original owner. No half-opaque/half-open crossing seams. Live runtime gating / transitions / GPU certification are not claimed here.

## Reproduction and evidence
The committed harbour controls trace supplies actual prior game poses, including quaternion and roll; Git blob verified in camera-source-receipt.json. New matched CPU raster uses current pinned native exact geometry and transparent comparison owner tags; stock palette and proxy lighting only. Current authored inspection eyes at Lantern Terrace and West Market were re-aimed towards the bridge bank and clearly labeled as such. No fabricated game capture or current GPU claim. First exploratory source lenses were largely occluded (including most trusses at Hanging Village); initial-occluded-source-lenses.json records failed/weak tests honestly. The published stronger comparisons show changes in real source owner fragments at source camera origins. No off-target pixels change at threshold 8/255.
Read raster-receipt.json for final per-view counts; route-proof.json for admitted and held fragment keys, current source hashes and available context triangles. source-lens-admission-screen.json contains projected OBB area estimates only, not an occlusion claim.

Best photos: 02-lantern-terrace-truss-bank.jpg (groups15 & 16 in matched enlarged source view) and 04-five-native-structural-models.jpg (isolated model board of actual GLBs).
01-recorded-flight-baltimore-span.jpg is actual recorded camera diagnostic, 03-west-market-truss-bank.jpg shows other source owners with exact camera-origin inspection.
 
Scripts: extract.mjs, build-trusses.py, verify-geometry.py, validate-loader.mjs, validate-fit.mjs, trace-sampling.py, screen.mjs, render-native.mjs, C++ raster, compose.py. Node24 with --experimental-transform-types, Three 0.187, Rapier/meshoptimizer paths (CITY2_THREE_DIR, CITY2_NODE_MODULES), Python numpy/Pillow, g++ C++17. Source pin, packed release and current worker register are required. Set P=package, W=empty scratch, GAME=pinned checkout, RELEASE=packed city, REGISTER=current 22-shard worker register.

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
