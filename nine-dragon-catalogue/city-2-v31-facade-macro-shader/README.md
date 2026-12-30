# V3.1 opaque macro-facade material trial — existing groups 104 / 124 / 2648 / 2670

Native source **b0ec1b3684f5fe68a23bcb1af2be871777c82794**, packed release SHA-256 **7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c**, 330 existing cells, 289 actual source cuts. This is one **material/renderer candidate**, not a model design, added building, new window, GLB count, or integrated game result. The patch changes no triangles, boxes, cuts, doors, silhouettes, collision, gameplay logic, near worker mesh, palette index, existing stock lamp identity, or geometry buffer capacities.

## Why this candidate

The previous per-window scale and narrow roof/rail details did not change enough of the city from a cross-district lens. Four coherent source-owned exterior palettes use broader 12–12.8 m floor-group rhythm, 2.6 m dark course, and approximately 30%-wide tall bands. Group104 is ochre concrete with dark umber, 124 jade/verdigris, 2648 burnt clay with dark blue-green, 2670 cool turquoise and muted straw. Colors are linear; not global screen-space color grading.

Exact current stable source pieces 382, 383 (group104), 486, 487 (124), 21891 (2648), 22427 (2670); six source row identities and 32 vertical far fragment faces. Full source row, cell, active ID, native face, paint byte, own, corners, extent, normal, and original native mesh hash are serialized in faces.json.gz. This trial operates only on the existing shared plain-facade stage. It is intentionally reversible and pin-specific.

### Gate and protection

- The opt-in query is ?v31FacadeBands=yes (not enabled in source default). Any absent or invalid flag builds exactly stock WGSL. This is a proposed patch in this package, not applied in main. 
- The packed shader attribute has no stable owner ID. The trial uses a conservative surrogate per existing fragment: exact plane and projected oriented bounds (22 mm plane tolerance; 15 mm edge inset), facing normal, plus exact stock as/tint/own. The 32 native face gates passed 1,152 accepted positive samples, zero incorrect far source-fragment matches; 172 neighboring far faces sharing seed/paint tested with 6,192 negative samples, no leakage, and 688 conservative candidate face pair interval checks, zero overlap. The full-current-cell receipt checks all 339,794 emitted stock boxes, including near-only, cut, hull, sloping, and outer squeezed geometry. All 32 source faces reconstructed; 1,152 target samples passed; 366 native faces match paint/seed tuples, 1,432 conservative external pairs, zero different-owner overlaps. 21 conservative alternate-overlaps are all near-only representations of the **same** source stable owner 22427 and row 261126 (false for both desktop and phone far predicates), hence exact owner proof but not exclusivity to one fragment. At >90 m a retained near cell may still use the same stock opaque owner treatment; protected layer values remain unmodified. No claim is made about unknown dynamic district geometry.
- Four cheap group bounds and paint checks short-circuit the pattern trial on unrelated fragments; per-face arithmetic executes only inside that group's branch. No derivatives or texture reads inside new branches.
- Up to 90 m there is no change. The style fades smoothly from 90–125 m (worker fronts have already handed off at closer ranges). Source near/replacement worker meshes and real household openings remain stock and unchanged.
- Only opaque material is tinted. Any nonzero nominal stock derivative coverage in a window opening, rim, wing, rail/parapet, balcony slab, hanging washing, balcony recess, cooler, cooler drip, hood, pipe, rain trail, or house gap is protected. Exact lamp hash, shape, and emissive path remain stock (including the far clustered lamp branch). This conservative zero-coverage guard is stricter than physical compositing; it also inherently limits painted area. Current CPU preview does **not** independently certify GPU derivatives or every worker cut at a different phase.
- Offline Three 187 codegen verified absent and invalid query byte-identical to stock. Vertex hash unchanged. 79 texture sites and 66 derivative calls unchanged. Candidate fragment is 321,776 versus 271,279 bytes (50,497 additional codegen bytes); measured GPU cost and pipeline compile behavior are **unknown**. Leave off until same native lens checked on actual GPU, both desktop and phone; test transitions through the 90–125 m fade and unchanged near geometry in daylight/night.

## Real source-lens review, not gameplay

The source lenses are unmodified actual authored camera/source SpringCamera results taken from the current parent scout: Station Road, Hanging Houses, Bridges. The software rasterizer projects the **existing native stock Cells geometry** with per-cell emitted vertices, painted byte data and depth. At 1280×800 the CPU material proxy estimates source procedural facade windows and nominal derivative masks on the actual stock faces, then renders only the candidate opaque treatment under matched approximate directional light and haze. It doesn't render game weather, lighting, shadows, live shaders, dynamic dressing, district replacement fronts, rock facade, characters, or postprocessing, and isn't an in-game image. Images have source-wide paired views, identical gate crop, full-scene 160 px thumbnails and visible affected mask.

| Authored lens | First visible target gate pixels | Protected stock pixels | Distinct RGB pixels changed | Full screen percentage |
|---|---:|---:|---:|---:|
| Station Road | 24,484 | 19,443 | 5,041 | 0.492% |
| Hanging Houses | 5,836 | 4,704 | 1,132 | 0.111% |
| Bridges | 33,951 | 22,251 | 11,700 | 1.143% |

All protected and all <=90 m pixel values are bit-identical within this CPU diagnostic; there are zero pixels altered outside the target gate. Window locations and native lamp contribution are unchanged. The rendered crop contrast is meaningful (Bridges max RGB channel delta 104), but comparison at 160 px confirms this narrowly scoped sample alone cannot yet make the whole city spectacular. This is useful *negative scope evidence*: the majority of the frame sits outside the selected rows, and even inside the gate conservative derivative protection excludes much of the painted area. The next scalable pass must target the large first-visible backing walls and structural fields by measured full-frame area and preserve source household layers via separately composed opaque substrate; small isolated window trims do not solve city-scale visual hierarchy.

## Reproduce (disposable working directory)

Requires Node24, Three 0.187, Rapier package as on the prior source scout, C++17 compiler, Pillow/NumPy and the exact public packed release. Set CITY2_THREE_DIR to the Three package directory; CITY2_NODE_MODULES to a dependency directory. Leave the pinned checked-out repo untouched.

    P=/path/to/this/package
    MAIN=/path/to/b0ec1b3-checkout
    CITY=/path/to/878defec-city.gz
    WORK=/path/to/writable-scratch
    mkdir -p "$WORK"
    git -C "$MAIN" apply --check "$P/v31-facade-bands.patch"
    node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P"
    node --experimental-transform-types "$P/verify-gates.mjs" "$MAIN" "$CITY" "$P"
    python "$P/make-patch.py" "$MAIN" "$WORK"
    node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/baseline-shader.json"
    node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/candidate-shader.json" "$WORK"
    g++ -O3 -std=c++17 "$P/raster.cpp" -o "$WORK/raster"
    node --experimental-transform-types "$P/raster-scene.mjs" "$MAIN" "$CITY" "$P/route-lenses.json" "$WORK"
    OPENBLAS_NUM_THREADS=1 python "$P/shade.py" "$WORK"

The rasterizer intermediate buffers are intentionally omitted (129 MiB). Current source dependencies are pinned in gate-receipt.json, native-all-cell-gate-receipt.json, and the two shader receipts. source-lens-receipt.json contains per-camera source/geometry/pixel counts. GPU acceptance is not claimed anywhere.
