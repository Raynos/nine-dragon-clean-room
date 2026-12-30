# West Market — remaster the existing 54.9 m housing tower (group 2642)

**Five distinct architectural model families; five representative validated GLBs.** These are optional source-native architecture candidates for the actual source tower, not new buildings, not installed gameplay, not new apartments. The existing source wall, collision, apertures, roof and context remain unchanged. This source family is materially visible in the current coarse reference queue: 22 weighted base-ray hits for the original piece, including Market 15, Terrace 4 and Flight 3. All published coarse hit points land on the original z− face. They are not proven current live-screen coverage. The fit package revises only this source piece, not every block in West Market.

## Exact source address and preservation

Pinned current main `f6f01b61ee46d57aac18016778f1f1360eb7de68` (source worktree never edited), original release 878defec SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`, 618 Git source dependency blobs recorded. Actual stable piece `21879`, group `2642`; post-undress active piece array index **21733**, current source row **260582**, cell `0,4,5`, native center `[-224.882,277.45,115.494]`, half extents `[7.4,27.45,5.75]`, yaw −107.072°, paint as68 tint119 pitch2.9. The entire source box is far-eligible, not split, not a hull, and the native packed and worker seeds both 157. The independently reconstructed stock mesh hashes remain identical; stock box remains 12 triangles. Source center/half/rotation/paint/row/active index, stable piece ID, full archive face transform and bay seed must ALL match before mount. Array indices are deliberately checked **after undress**, because source array reassigns. The stock owner is in West Market's authored cover; respect all active near/district masks and never double-draw when covered.

- Four actual native fronts, 344 bays, **282 closed window/balcony views** and 290 total original aperture footprints. Current 289 cuts and 334 actual approach sills.
- Every accepted module passes worker archive and nominal packed CPU aperture masks, including shutters, balconies, hoods, coolers, pipes, hung objects, and whole walk/door/shop/shutter bays held. Exact native U/V phase and owner byte data is in `nominal-mask.json`; CPU nominal masks derive from `thrown` and the original `joinMesh` paint bytes. Exact native face corner correspondence holds within 0.023 mm across all four faces. They protect aperture/fixture footprints, not every stock shader color effect or derivative-softened decorative line. These ARE NOT GPU texture samples or exact live visibility; shader derivative, room state/streaming masks and city lighting still require GPU proof.
- Actual 4,246 nearby source-native rows (including non-far boxes) checked against turned OBBs, including tilted 15-axis SAT; stock source geometry of the tower itself excluded only by its exact piece/group identity. 2,242 candidate alternatives attempted, 1,974 declined (130 nominal masks, 179 prior relief conflicts, 1,254 actual aperture/hung/walk conflicts, 411 neighbor OBB conflicts). Count refers to attempted alternatives, not windows.
- 794 independently replayed native `Passages.projects` checks, zero rejections. Direct CPU independent checks 57,666 archive aperture comparisons and 143,214 nominal aperture/hung comparisons, zero positive overlap. No collision, game state, world placement or source geometry changed.

| Design family | Accepted mounts | Main treatment |
| --- | ---: | --- |
| Stepped crown course | 8 | Three-stage real topmost opaque bays, no invented roof |
| Stacked edge buttress | 97 | Long structural relief on bay edges; tapered face/cap/foot profile |
| Blind masonry cassette | 15 | Recessed/layered visual treatment on genuinely blank bays, no false windows |
| Horizontal floor-edge course | 107 | Native storey rhythm with projecting light edge and dark soffit |
| Lintel hood | 41 | Folded head relief above existing windows, never blocking glass or approach |

Total **268** genuine fit placements /794 native parts; per face x+ 70, x− 72, z+ 84, z− **42**. No extra object count for repeated placements. The 5 distinct source-native GLB normal/UV and tint carrier previews all read back successfully in Three GLTFLoader. They use native scan-mean PBR proxy, not baked game shader.

## Two cost options, same fittings, not extra designs

Actual full native Shape emitted geometry: 15,880 vertices, 7,940 nondegenerate triangles, 682,840 bytes of raw Shape vertex/index arrays; exact cell batch in `native-scene.json.gz`. This is **not a production far-tier recommendation for all housing blocks**. The existing packed bloc is only 12 triangles. Nonempty slots must be reserved before Whole's WebGPU buffer retirement; never assume spare capacity, and Shape attributes differ from packed-city mesh attributes. Separate compatible draw lifecycle/format/LOD integration must be proven. `mounted-receipt.json` retains actual native byte counts, hash and per-cell bounds; 804 wrong-seed/index/center attempts fail closed.

A second **planar ultra-far relief** option uses the exact same 268 strict placements, retained front planes only: 794 real quads / 3,176 vertices / 1,588 triangles / 136,568 raw Shape vertex/index bytes, exactly 80% fewer triangles. It loses the side silhouette of 3D details and is a candidate for distant readability only. `far-planes.json.gz` /`far-planes-receipt.json` are the separate tier; no new model designs or GLB exports claimed. Do not activate this atop the full-volume draw or when near architecture takes over; verify stock-off, mask, dirty transitions and actual runtime costs before integration.

## Matched offline review

Local native geometry source reconstruction, fixed actual Market eye **(5.6, 228.6, 87.4)** re-aimed at the existing tower and narrowed to an 18.5° review crop. This is **not the full authored FOV50 camera capture or actual gameplay**, since only the native local context is extracted. Surrounding existing far-eligible source boxes, lighting, nominal packed window footprints and stock wall are identical across arms; no new source scenes. Stock material/lighting and pane color are PBR proxy approximations. Primary matched photograph `01-west-market-tower.jpg` contains both full 1,100 × 1,420-pixel render crops; visible structural changes are restrained because of the exceptionally dense stock apertures. Candidate renders emit actual native Shape triangles from the validated cell batch. The optional three-arm `02-west-market-planar-tier.jpg` shows the same placements and camera; front-only planes preserve much of the dark belt/lintel rhythm while sacrificing side depth and edge silhouette, making this the modest candidate for a bounded far-only test, not proof of a scalable citywide solution. Inspect full-size and at 160 px thumbnail; no live GPU screenshot or production integration claim. Scene geometry does not represent native actor/sky effects, SSR, whole-city occlusion or weather. For each of Market, Terrace and Flight native eyes, 114/114 facing module-center sample points are clear of all 1,619 surrounding far hulls locally (`local-exposure.json`); this is neither whole-city occlusion nor a pixel-based field-of-view count. No claim that any of the five families already appears in gameplay.

## Reproduction (Node 24, Three 0.187, same main and original packed data)

    export CITY2_THREE_DIR=/path/to/three
    export CITY2_RAPIER_FILE=/path/to/rapier.mjs
    node --experimental-transform-types extract.mjs /path/to/current-main /path/to/city.gz /path/to/sills.json source-native.json.gz
    node --experimental-transform-types nominal.mjs /path/to/current-main .
    python fit.py source-native.json.gz .
    node --experimental-transform-types validate.mjs /path/to/current-main source-native.json.gz placements.json.gz .
    python export_glb.py .
    node validate-loader.mjs .
    node --experimental-transform-types verify-mounted.mjs /path/to/current-main .
    node --experimental-transform-types far-planes.mjs /path/to/current-main .
    python verify.py .
    python local-exposure.py .
    blender -b -t 3 --python render.py -- . /tmp/review
    blender -b -t 3 --python render.py -- . /tmp/review planes

Raw review PNGs are generated locally; matched JPG is retained here. Candidate package is art-only and deliberately not integrated into current runtime or physics.

