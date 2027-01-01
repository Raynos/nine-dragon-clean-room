# H14 Low Bridge — actual source native GPU structural proof

**No new GLB count.** Actual current-pinned software-WebGPU renderer proof for an exact selected subset of the H14 new opaque art models already validated in the sibling H14 native CPU package. 18 actual source owners across six changed native FAR cells (groups 212/136/1668/279) plus three adjacent source stock cells; not a new city, not a full game screenshot or district dressing integration.

All 36 tracked source module files compiled from the stock 31ef source checkout were independently byte-hashed against the current exact H14 e6e76 tree, and all match actual current Git blobs. No shader transform or material patch: original actual source cityWalls FAR material graph over current native opaque packed geometry, actual Whole/Joined/Indexed Three BatchedMesh, stock-palette and source world-space material functions. Source bundle dependencies and source-native input data hashes retained. Simplified fixed directional/hemisphere lighting, no full game lighting or district dressing, no player/avatar, no actual game walking or collision verification, no hardware FPS claim.

## Two actual native renderer camera comparisons

One actual in-source authored zone/low-bridge eye/target/FOV at 960×600, and a distinct inspection from exactly that source eye re-aimed/narrowed toward group 212. Both captures in the same actual software-WebGPU renderer session, original source shader, same scene geometry and native room capacities, unchanged projection within each stock/candidate pair. Selected FAR source subset only; gaps reflect intentionally omitted world cells, not an actual city rendering defect or an attempted complete gameplay screenshot.

| Actual capture | RGB changed pixels | ≥8/255 changed | Repeat and restore |
|---|---:|---:|---|
| Exact authored Low Bridge source camera | 7,909 | 4,700 | Both repeats and restored stock pixel-identical |
| Source-eye held inspection | 9,014 | 5,457 | Both repeats and restored stock pixel-identical |

All ten native PNG frames kept. See matched-source-native-gpu.jpg and matched-inspection-native-gpu.jpg, and matched-inspection-detail-native-gpu.jpg for a labeled exact matched crop (same pixels ×2 Lanczos, original crop 267×385 pixels). The close crop visibly illustrates existing column flutes and formed deck-edge geometry under original native concrete and tile shading, with no fake new window. Changes are targeted source structural refinements, not a complete city remaster. Source RGB changes are measured image differences, not independently attributed GPU first-hit target masks.

## Actual native GPU buffer proof

Actual Chrome SwiftShader software-WebGPU. Actual Whole.tick after completed native GPU upload retires all four CPU geometry arrays (4,714,440 original bytes of index/position/normal/tone data). GPU COPY_SRC→MAP_READ direct readback before retirement confirms native CPU/GPU initial arrays byte-identical. Candidate Whole.add performs actual GPU queue writes into six existing native room slots; direct GPU readback and independently reconstructed expected candidate data match. **2,176,642 changed GPU bytes, zero changed bytes outside expected native target slot ranges, zero mismatch vs expected packed candidate bytes.** The restored stock readback matches original GPU bytes exactly. All CPU arrays stayed retired throughout both lenses and all frame repeats, and all actual slot index counts matched the source authoring geometry. No runtime exceptions or logged warning/error events in captured proof.

No production native renderer capacity or hardware performance certification. The original full game was not loaded for this subset. Do not count new models, new windows or finished gameplay visuals from these diagnostics.

## Reproduce

Use the source-bound native data from the sibling H14 opaque native CPU proof (whole-preview-data.json.gz), existing verified Three 0.187/Vite dependencies and exact source modules. Vite build passed unmodified source module hash revalidation. Capture script builds no new city; one renderer session tests both lens states and readbacks.

After shared GPU/browser resource coordination, prepare work/dist from index.html, preview.mjs and vite.config.mjs, link exact source/dependencies, copy the native selected data to public and build. Run CHROME=/verified/path WIDTH=960 HEIGHT=600 ND2_QUERY='&readback=1' node capture-webgpu.mjs /absolute/work/dist /absolute/publish. Then run python compose-gpu.py /absolute/publish and python compose-detail.py /absolute/publish. Raw PNG hashes, current source module receipts, GPU validation and actual camera data included.
