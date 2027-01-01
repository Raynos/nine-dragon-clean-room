# Reproduce the current original source terrain-material trials

This is an opt-in existing-city art/renderer experiment. It changes no native positions, normals, paint, indices, collision, holes, props, or placement. It is not integrated on main. The actual native test is a simplified-lighting source-scene subset, not complete gameplay.

1. Extract the public GitHub source tree at exact commit 9354cb494088c0af2cf7a01f7832feefa5a6b6a3. Install locked pnpm dependencies in that disposable checkout. Download the exact public packed game source from pages/city/now.json; expected SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c.
2. Run current source cameras, extraction, independent source re-extraction:

    node --experimental-transform-types ./cameras-current.mjs SOURCE PACK OUT
    node --experimental-transform-types --expose-gc ./extract-current.mjs SOURCE PACK OUT golden/tea-hill golden/train-bridge
    node --experimental-transform-types --expose-gc ./verify-source-masks.mjs SOURCE PACK OUT golden-tea-hill golden-train-bridge
    node --experimental-transform-types ./rock-address-scope.mjs SOURCE PACK OUT golden-tea-hill golden-train-bridge

   Whole City source-only extraction is optional (1.42M triangles); no actual Whole City renderer pass is claimed. Exact original source camera, source cell arrays and target masks are derived from the public source pin; bulky intermediate data need not be committed.
3. In disposable render folder copy index.html, preview.mjs, vite.config.mjs, symlink the original source as source and its locked dependencies as node_modules. Reproduce candidate source with python build-look.py SOURCE PATH_TO_ART_VERSION/land-macro-block.txt render/look-candidate.ts. The root land-macro-block.txt is V1; v2 and v3 branches preserve separate candidate trials. Compile node node_modules/vite/bin/vite.js build --config vite.config.mjs. Copy/symlink the generated lens .json.gz to dist.
4. With an actual WebGPU-capable browser, run capture using original camera, fixed 2× native and source guard. Example V1 actual modes:

    CHROME=/path/to/chrome-headless-shell WIDTH=1280 HEIGHT=800 ND2_QUERY='&lens=golden-tea-hill&fixedScale=2' ND2_TAGS='[["stock","stock-a"],["stock","stock-b"],["retaining-noop","retaining-noop"],["guard","guard-a"],["retaining-a","retaining-a"],["retaining-a","retaining-a-repeat"],["retaining-b","retaining-b"],["retaining-b","retaining-b-repeat"],["guard","guard-b"],["stock","restored-a"],["stock","restored-b"]]' node capture-webgpu.mjs render/dist CAPTURE_OUT
    python validate-land-gpu.py CAPTURE_OUT

   Later single-style A trials omit retaining-b and retaining-b-repeat entries and are explicitly separate variants. The validator requires exact repeated/restored stock/raw/pre-tone/derived, GPU buffer bytes, actual original guard raster eligibility and no candidate pixels outside it. It never relaxes thresholds because a difference is tiny. Capture receipt contains per-frame SHA256. Compact publish stores selected actual images rather than duplicating every repeated or derived raw array; complete local evidence was tested before compression and can be regenerated using source/data extraction and renderer.

V4 source-context-bank experiment uses the same V3 optional source shader and the independent v4-split/preview.mjs. It keeps all non-target source cells in their unchanged stock material bank during stock, no-op and candidate modes; guard mode alone changes both banks to debug marker output. V4's actual stock frame must also be compared with V3's earlier one-bank original stock render. A change in source bank organization does not establish production parity.
