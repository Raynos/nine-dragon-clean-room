# H15 native GPU — source-fitted apartment-deck and support-bank proof

**No additional GLB count.** This is a selected current source native GPU check of 18 existing opaque owners across seven exact FAR source cells, groups 56/5044/2617/2681, from the frozen H15 art and CPU packs. Main pin `43c4aa16b63fff490a1ce5b805fa2e0a1005720e`. Seven source cells only; deliberately omitted city context explains floating fragments in the exact wide lens. Not a full game screenshot, world build, hardware FPS claim or a production integration.

All 37 tracked compiled source module Git blobs match the current source pin exactly. The renderer uses original actual `cityWalls` material graph and `Whole/Joined/Indexed` native Three BatchedMesh, no shader transformation. Simplified fixed lights, source palette and actual native stock and source-fitted geometry. Actual Chrome headless software-WebGPU.

| Matched lens | Any changed RGB pixels | ≥8 changed |
| --- | ---: | ---: |
| Exact authored golden/whole-city camera | 211 | 75 |
| Same source eye re-aimed/narrowed group 2617 inspection | 6,651 | 2,489 |

Both lenses at 960×600, same session. Stock/candidate repeats and restored-stock frames pixel-exact. Actual original-shader wide-distance effect is very subtle. Diagnostic crop shows new pier recessed courses and transfer deck edge detail. See `matched-inspection-detail-native-gpu.jpg`, labeled identical crop ×2 Lanczos. All 10 original PNGs preserved; crops are actual rendered image, not new synthesis. The RGB changes are whole-image comparisons, not independently attributed GPU target pixels.

Actual Whole.tick retired all four original CPU arrays (4,210,656 bytes). Actual GPU COPY_SRC/MAP_READ direct readbacks before retirement confirm original uploaded arrays; subsequent candidate slot writes changed 2,398,992 GPU bytes, none outside expected target slot ranges, zero bytes disagreeing with expected packed data. Repeated source slots, candidate re-add and restored stock verified; all restored bytes match original GPU data. No browser warning/error events or shader/runtime failures surfaced in the successful capture.

## Reproduce
Use sibling H15 opaque native packing proof `whole-preview-data.json.gz`, compiled source modules (exact current H15 byte match), and prior verified Three/Vite dependency set. Current source overlay replaces changed `src/draw/shared.ts` and includes current `src/draw/wall-tiles.ts`; no transformations. Vite build receipt and source module verification retained. With resource coordination, serve compiled source harness and use the recorded capture script with WIDTH=960 HEIGHT=600 ND2_QUERY='&readback=1', verified Chrome headless shell, then run compose-gpu.py and compose-detail.py. No changes installed in main/game.
