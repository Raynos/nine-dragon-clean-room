# Existing early city transfer-pier banks, collared octagonal shaft
Pinned main 5d502e81f370f7e6b195d766661a28ebf1cf45f9. Original packed city 878defec, SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Art handoff only. No new buildings or crossings, layout changes or live integration.

**One new genuine model system**: an inward chamfered octagonal shaft with flared square end collars and recessed weathered horizontal joints. Fits the pre-existing progressively tapered square concrete pier segments in groups 2/3. Source structure dimensions and exact segment stacking are preserved; no facade or foundation invented. This is not a recolor, and the geometry differs from the prior fluted/panel-pier studies. Primary GLB model representative is actual original piece 168 (group2, 21.6m tall).

- 45 exact current source rows examined in both groups.
- 32 full concrete square column segments emitted through exact native stock OBB fits. 13 others held (5 registered closed-view foundation owners / concrete back walls, 8 steel/noneligible structural fragments). All 97 existing closed-view addresses on 16 registered source faces untouched.
- 32 exact matches verified against a fresh native loader after undress, cuts, roofs and bodies; 256 deliberately wrong identity probes rejected.
- Independent Float32 geometry checks: all 32 welded closed manifolds exactly, all native corners present, all 64 source upward triangles byte-identical, 0 degenerate triangles, max OBB overrun 0.0066mm. Original upper plane total 647.4213m² remains within Float32 tolerance. Candidate enclosed volume ≥83.2% of original stock box, no outward changes. Source physics and all near meshes unchanged.
- 6,016 candidate triangles replacing 384 original (+5,632), 18,048 candidate vertices before indexing/packing. Runtime allocation/FPS not verified. One unique GLB, not 32 unique models. Exact world candidate scene and per-fragment mapping included.

## Current native source evidence using recorded source camera samples

Source archived v08 flight trace from actual game, now evaluated against current native geometry. This is **not an exact time-matched archive video frame**, live gameplay, or actual material shader render. Both panels use the same fixed source-camera eye/target/FOV and a CPU FrontSide depth raster with desktop stock cell admission, conservative possible district/skyline covers held, approximate stock palette and lighting. Candidate only substitutes a complete exact FAR source owner if its fragments pass all filters.

- Dive (~9s recorded source flight): 21 groups2/3 admitted source segments in frustum, 35,534 first-hit stock target pixels, 8,616 changed ≥8/255 (0.841% of full frame), 0 changes outside target owner union.
- Wide (~4s recorded source flight): 16 exact source segments admitted in frustum, 10,194 stock target pixels, 2,510 changed (0.245%), 0 outside owner union.
- 25,710 prior independently ranked native owner pixel samples across the 32 selected pieces, not additional changed RGB pixels.
- 03-flight-dive-pier-detail.jpg is the clearest matched crop of the real existing source pier bank. 01 and 02 are the full matched view frames.

## Reproduction
Node24 transforms, Three 0.187 / CITY2_THREE_DIR, Rapier and meshoptimizer / CITY2_NODE_MODULES; Python numpy/Pillow and C++17. P this package, W empty writable scratch, REGISTER current 22 worker address shards, GAME pinned main, RELEASE original packed city. Recorded camera JSON and ranked native queue subset included.

~~~sh
node --experimental-transform-types "$P/extract.mjs" "$GAME" "$RELEASE" "$P/source-native-major.json.gz" "$P/source-receipt.json"
python "$P/build-columns.py" "$P" "$W" "$REGISTER" "$P/flight-source-queue-subset.json.gz"
python "$P/verify-geometry.py" "$P"
node "$P/validate-loader.mjs" "$P"
node --experimental-transform-types "$P/validate-fit.mjs" "$GAME" "$RELEASE" "$P"
g++ -O3 -std=c++17 "$P/raster.cpp" -o "$W/raster"
node --experimental-transform-types "$P/render-native.mjs" "$GAME" "$RELEASE" "$P" "$W" "$P/current-source-routes.json"
python "$P/compose.py" "$P" "$W"
~~~

No source game files altered. Integrator must use exact current-row key, far admission, stock near handover and appearance/memory tests on a real game-capable GPU before installation.
