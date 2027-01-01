# Hour 15 — actual native source-subset WebGPU structural proof
Only two existing owners are changed (rail X-chevron truss 485 in cell 3,1,1; kingpost transfer lattice 2778 in cell 3,5,2). Both were already built by H14; **no new GLBs/owners counted here**. Their native CPU-packed data is in the adjacent hour15-truss-native package. All 18 selected source FAR cells (including 16 unchanged context cells) were real current source geometry. Stock triangles 102,508; candidate triangles 106,744. Native original shader material applies source paint38, not custom authored GLB material. Original deck tops/profiles preserve original world addresses. Missing cells, simplified lights and omitted district/gameplay dressing mean these images are **not whole-game captures**.

Three matched 960×600 actual software-WebGPU lenses:
1. Exact authored `golden/bridges` camera from the game source, full authentic source camera composition but selected source cells only.
2. Same authored eye held, narrower diagnostic re-aim onto the rail X-chevron, coordinate exact.
3. Tea Hill source settled eye held, narrower diagnostic re-aim onto kingpost transfer, coordinate exact.

Stock and candidate use identical renderer, material, light, camera and selected native backing buffers. Actual native `cityWalls`, `Whole`, `Joined`, `Indexed`, and current `WallTiles` plus their production dependencies are bundled. All 37 bundled native source modules verified byte-for-byte against exact Git pin `43c4aa16b63fff490a1ce5b805fa2e0a1005720e`. No shader changes, no CPU image rendering, no full-game integration, no production FPS claims. GPU readback compares each position/normal/tone/index byte against independent expected native packing, rejects any changed off-target range, and exercises actual retirement/re-add. Pixel and raw GPU receipts are provided; repeats/restores are part of the test.

Reproduce in a separate workdir with Node 24 and the pinned source checkout.
- Copy `index.html`, `preview.mjs`, `capture-webgpu.mjs`, `vite.config.mjs`.
- Link exact source to `source`, install matching dependencies, adjust Vite module receipt path to the real pinned checkout, link `node_modules` as needed.
- Copy adjacent CPU package's `whole-preview-data.json.gz` into `public/`.
- `./node_modules/.bin/vite build`
- `CHROME=/path/to/chrome-headless-shell-144 WIDTH=960 HEIGHT=600 ND2_QUERY='&readback=1' PATIENCE=180000 node capture-webgpu.mjs dist /path/to/output`
- `python compose-gpu.py /path/to/output`

Actual browser setup here: headless shell 144, software SwiftShader WebGPU enabled, exact native Three renderer 0.187.0. Hardware and full-game acceptance remain open.

Verified actual result: all 15 captures rendered, no browser events/errors, each lens stock and candidate repeat is pixel-exact and restored stock equals initial pixel-exact. Changed RGB pixels: exact source 889 (588 ≥8), rail re-aim 13,797 (10,187 ≥8), kingpost re-aim 7,582 (6,002 ≥8). All three GPU candidate passes changed 679,365 bytes across target ranges, zero out-of-target changes or expected-data mismatches; every restored buffer exactly equals the initial GPU bytes. Actual subset Whole reserve 5,949,808 bytes. This is a narrow runtime-renderer experiment, not full scene acceptance; near/FAR visual transition for open lattice holes still requires full-world integration and testing.
