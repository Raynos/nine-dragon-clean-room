# Round Tower · architecture remaster and authored crown distance tiers

This is a **source-grounded art candidate** for the existing Foundry, group **4972**, not new skyline architecture and not a live-game fix. The game source was pinned at `6918843a7f12cf77fc128d400de2a045e9885719` (actual source checkout and all 623 loaded/referenced source blobs verified by exact Git blob SHA); the published packed release SHA-256 is `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. The subsequent running main has not been assumed identical. These models are offline, not integrated, with no physics, collision, navigation, window identity or gameplay changes.

## Source footprint and art families

The group has 1,485 original source pieces, 1,657 actual post-undress, post-hollow, post-cut, post-cell-partition fragments, 1,558 native far-eligible rows. The hour-2 housing census independently counted 221 housing blocks; the current front archive here confirms **8,067 closed window or balcony views**, exactly matching that count. All 8,148 existing aperture footprints are in source-openings.json.gz: 7,617 windows, 450 balconies, 33 doors, 39 shutters, nine shops. All native pitch-bearing housing meshes and archive bays are retained, unchanged. All candidate row modules remodel **896** stock far fragments belonging to **888 distinct source pieces**, only unpitched, opaque, axis-upright non-hull fragments. Exact row/owner/cell/centre/dimensions/rotation and fit receipts are recorded in placements.json.gz.

| Model system | Actual stock rows | Candidate far triangles |
|---|---:|---:|
| 01 Outer ring cast cornice, layered lintel | 240 | 11,520 |
| 02 Radial outer knee, stepped taper | 90 | 3,240 |
| 03 Inner gallery suspension corbel | 360 | 17,280 |
| 04 Gallery deck, metal lip and concrete soffit | 142 | 5,112 |
| 05 Tall structural pier, capital and base | 64 | 5,376 |
| 06 Existing plumb crown three legs | 3 authored arms | 552 |
| 07 Existing circular crown hub | 1 authored hub | 120 |

**Seven distinct designs, fourteen representative GLBs** (far and close references, not 14 distinct designs), 896 actual adapted rows plus four existing authored landmark component mounts. Total trial far geometry 43,200 triangles versus 10,752 triangles of selected plain box stock; crown accounts for 672 of the candidate triangles. All source-row candidate points are contained in the original oriented convex stock box, including the full-footprint upper deck slab. Since every triangle lies in its source convex box, no new solid-space occupation is introduced, and no existing opening, room or walk approach can be newly occluded by an enlarged box. The physical source cells are untouched. 289 room cuts and 334 source sills were applied/referenced in native extraction. Close reference meshes are examples only; no replacement of existing close district decoration is requested.

The crown is already authored in `src/districts/round-tower/made.ts::crown`, and is drawn on the region's near worker. This trial reconstructs the same three feet at radially 32.4m, wall height 187.9m, hub height 203.2m, original bearings 30°, 150°, 270°, original curved centerline and diagonal brace ends. The far rail tubes use fewer sides and exact subsamples of source path; the ring receives a lower tessellation. The generated far crown AABBs fit source-equivalent detailed close model AABBs within 25mm (tube discretization), and preserve original authored design. The packed-far fallback contains no group-4972 crown geometry above 192m; that does **not** prove omission in every existing live camera or dressed scene. The moving plumb object is not replaced. A far-only crown must be made conditional on the actual native district visual state, never doubled when near loads.

The colors follow the five existing ring levels 82/100/120/142/164m (rust, green iron, brass, blue iron, cream), echoing native `tower-rail.ts::RINGS`, not random colors per dwelling. Distinct geometry is kept separate from color, tier and repeated instance counts.

## Validation and integration gates

Independent verifier checks 896 row envelopes, 85,056 far row vertices, every far triangle (43,200, zero invalid or degenerate triangles), exact current aperture counts, 14 unique binary GLB hashes and indexed mesh validity. Native Shape build validates all exact row/tier triangle winding, degeneracy and AABB fit, plus no lamps/panes/boards/bills generated. All 14 representative GLBs import using Three GLTFLoader; see loader receipt. No performance certification. Selected source rows also passed native phone far eligibility; the proposed full batch is **not** approved for phone. Far triangle delta is 32,448 over selected old triangles; do not enable every model at once. First consider the **672-triangle crown silhouette**, then localized visible ring bands and outer knees, run same-build and route/visibility tests, and retain old near card and collision. This is a candidate source art pack, not a change to main or runtime. Match by stable source owner/piece, source centre/quaternion/half dimensions, cell record and material predicate, not historical row integer alone. Reconcile any current main change. Do not relabel house windows as new models.

The latest nine-camera coarse trace indicated only limited Round Tower visibility in those archived views (four weighted hits at blind-back/Terrace); broad visual impact for fixed gameplay cameras is still unproven. The two comparisons use market-halls and Ring Street native anchor positions, with review lenses reoriented toward actual Round Tower rather than a claim of stock game camera headings. The Ring Street view is approximately 249m to tower center and 214m to its card edge. The city neighborhood is extracted locally, not full-city occlusion; the two source-point views are not current archived fixed gameplay shots. The upper crown is most legible in the Ring Street pair; original unpitched band and tall-pier profile changes are visible in both. Most windowed beige housing walls are deliberately unchanged; this first structural batch is not a final whole-facade polish. The same daylight, packed boxes and hulls, local real terrain, camera, and static archive window-face proxies are used in both images. Only selected original visual rows swap, and the old authored crown is recovered as a candidate far representation. Offline material shading approximates native scan means, not shipped shader, postprocessing, night light, actors, or moving systems. No PS5 or gameplay claims.

## Reproduction

Requires source checkout at exact pin, Node 24, repo-compatible Three and release payload. No writes to source checkout:
```sh
export CITY2_GIT_ROOT="$GAME" CITY2_THREE_DIR="$THREE" CITY2_RAPIER_FILE="$RAPIER/dist/rapier.mjs"
node --experimental-transform-types extract.mjs "$GAME" "$CITY_GZ" "$OUT/full.json.gz" "$SILLS_JSON"
node --experimental-transform-types build.mjs "$GAME" "$OUT/full.json.gz" "$OUT"
python export_glb.py "$OUT"
node validate-loader.mjs "$OUT"
blender -b -t 3 --python render.py -- "$OUT"
python compose.py "$OUT" "$PUBLISH"
blender -b -t 3 --python render.py -- "$OUT" far
python compose.py "$OUT" "$PUBLISH" far
```
SILLS_JSON comes from the exact prior housing-register extraction on unchanged room cut/card data. Current native extraction verifies every loaded tracked source blob. To independently verify the delivered native far arrays, source opening plan, and representative GLB ZIP: python verify.py . in this package. Native mesh arrays for every target far placement and crown are included in native-render.json.gz; source-row contract and exact near/far size/triangle receipts in placements.json.gz. Close/far GLBs are interchange representatives using scan-mean PBR proxies; native runtime scan materials remain authoritative. Current source hash list includes the original crown source and district visual gate paths.
