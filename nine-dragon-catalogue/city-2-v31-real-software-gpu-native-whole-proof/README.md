# Existing harbour west span — native WebGPU Whole proof

Pinned game source: `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f`. This is a source-only experiment on the existing city, not a screenshot from full gameplay. It uses the native Three.js WebGPU renderer, game `cityWalls` core shader, game `Whole` / `Joined` / indexed `BatchedMesh`, native `Cells.make` and the exact current metal pilot candidate, with the same simplified hemisphere and directional lighting in stock and candidate. Dynamic district dressing, actors, weather, postprocessing and full game integration are omitted. No hardware performance claim. No stock game files were modified.

## Results

| Actual native software-GPU proof | Four-cell subset | Full source frustum |
|---|---:|---:|
| Source cells included | 4 FAR | 42 (7 near stock, 35 FAR) |
| Rendered frames | 6 | 6 |
| Actual CPU geometry retired after first GPU frame | 1,924,240 B | 8,582,680 B |
| Initial real GPU bytes different from CPU packed geometry | 0 | 0 |
| Candidate actual GPU bytes changed | 652,035 | 641,618 |
| Actual GPU bytes changed outside exact two target slots | 0 | 0 |
| Actual GPU bytes disagreeing with independently packed expected candidate | 0 | 0 |
| Restored actual GPU hash matches initial | yes | yes |
| Stock vs repeat / candidate vs repeat / restored vs stock changed RGB pixels | 0 / 0 / 0 | 0 / 0 / 0 |
| Candidate changed RGB pixels (640x400) | 1,940 | 1,940 |
| Candidate RGB changes at least 8/255 | 1,205 | 1,197 |

The first actual native GPU render returned a successful `Whole.tick` retirement, reduced native CPU geometry arrays to zero length, then actual `Whole.add` re-uploaded only the two affected cells via the native write queue. An independent packing calculation accounted for indexed ranges, world coordinate translations, indices and reserved padding. Actual GPU buffer readback via `COPY_SRC` staging and `MAP_READ` compared all four index/position/normal/tone byte buffers to these CPU expectations. Repeating the candidate and restoring stock both preserved exact expected GPU hashes and pixels.

The broad inspection includes all nonempty exact stock source-cell bounds intersecting the narrow camera frustum, from 330 current source cells. Near cells use the actual stock native `SharedMeshes` route; FAR uses native `showsFar`. Conservative gates retain possible dressed district covers, skyline, near cells and ambiguous split ownership. In this view only two FAR cells (3,3,1 and 4,3,1) change; one accepted city-wide owner is off-frustum. Stock 230,346 and candidate 235,098 visible-source batch triangles. The archived harbour eye/hero comes from current `docs/night/harbour/controls.csv`; the exact eye/hero are retained, but camera target is deliberately re-aimed at the bridge and FOV narrowed to 18 degrees. It is not the original 52-degree gameplay camera. Source trace and hash verified in the frustum receipt.

The full city game was NOT verified to render in this software GPU environment; this evidence is precisely the native source frustum and core shader demonstration, not a gameplay screenshot or integration endorsement.

## Artifacts

- `frustum/matched-native-whole-gpu.jpg` is the strongest labeled visual comparison. It contains original native 640×400 captures and enlargement/detail crops, not higher-resolution native capture. 
- `subset/matched-native-whole-gpu.jpg` is the isolated diagnostic four-cell comparison.
- Each subfolder includes all five original actual PNG screenshots, pixel validation, full capture/GPU hash receipt, compressed exact input geometry with source hashes and capacity, and the exact source harness.

## Reproduce

Use an isolated full checkout of the pinned game commit with frozen pnpm dependencies, Node 24.24.0, Three 0.187.0, independently installed Chromium with actual WebGPU/SwiftShader available, and Python/Pillow/Numpy. Build the stock game's generated release city `878defec-7f242b7d.city.gz` (SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`). No browser binary or stock release archive bundled here.

To reproduce the exact native extracted cells, from this package root set the Node dependency module path and Three path to the pinned checkout dependencies and run:

```sh
export CITY2_NODE_MODULES="$STOCK/node_modules"
export CITY2_THREE_DIR="$(realpath "$STOCK/node_modules/three")"
node --experimental-strip-types extract-whole-preview.mjs "$STOCK" "$RELEASE" v31-far-art-pilot-data.json.gz subset
node --experimental-strip-types extract-frustum.mjs "$STOCK" "$RELEASE" v31-far-art-pilot-data.json.gz frustum pilot-cameras.json
```

The compressed exact source inputs are already included. For each subfolder `subset` and `frustum`, run in a private copy with symlinks to the pinned checkout and frozen dependencies:

```sh
ln -s "$STOCK" source
ln -s "$STOCK/node_modules" node_modules
node node_modules/vite/bin/vite.js build --config vite.config.mjs
cp whole-preview-data.json.gz dist/
CHROME="$CHROME" WIDTH=640 HEIGHT=400 PATIENCE=180000 ND2_QUERY="&readback=1" node capture-webgpu.mjs dist .
```

From the package root run `python compose-actual-gpu.py subset subset` and `python compose-actual-gpu.py frustum full-frustum` to independently derive pixel/GPU verification and contact sheet using the raw actual captures. GPU/driver-specific rasterization may vary; observed metrics report the actual software-GPU run captured here.
