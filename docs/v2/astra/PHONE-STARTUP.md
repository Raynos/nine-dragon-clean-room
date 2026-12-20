# Phone startup and opening memory

Baseline `b9a0cfb7` and the phone streaming build at `6dcf8827` were measured as production builds on the same Mac with Chrome 157. The portrait viewport was 402 × 874 at DPR 3, with the phone renderer drawing at 804 × 1748. The throttled landscape viewport was 874 × 402 at DPR 3, with 4× CPU slowdown and an 80 ms, 10 Mb/s download, 3 Mb/s upload link. The localhost server served uncompressed files. These browser profiles do not reproduce an iPhone or Android memory limit.

Each cold run opened a new page in a fresh browser, tapped New game, played Arrival through all nine shots, and moved at least 0.7 m using the touch stick. The harness saved, reloaded the same tab, tapped Continue, and measured movement again. The initial menu is timed as soon as the game is ready, before automation taps. Cold first movement includes the roughly 30-second film.

## Local portrait

| Chrome WebGPU | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 5.54 s | 3.54 s |
| Cold first touch movement | 36.65 s | 34.68 s |
| Cold resource transfers before menu, main page | 12.11 MiB | 9.99 MiB |
| Cold peak JavaScript heap used | 727 MiB | 328 MiB |
| Cold peak JavaScript backing storage | 436 MiB | 266 MiB |
| Cold peak renderer RSS | 2,226 MiB | 1,449 MiB |
| Cold peak GPU-process RSS | 671 MiB | 476 MiB |
| CPU scene geometry at first movement | 279 MiB | 119 MiB |
| Three GPU allocation estimate at first movement | 684 MiB | 309 MiB |
| Longest frame gap during the film | 41 ms | 47 ms |

The streaming build's WebGPU refresh reached the menu in 3.40 s and first movement in 4.45 s. Renderer RSS briefly reached 1,874 MiB. This sample did not include a baseline WebGPU refresh.

| Chrome WebGL2 | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 6.26 s | 3.86 s |
| Refresh menu ready | 5.78 s | 3.59 s |
| Cold first touch movement | 37.31 s | 35.24 s |
| Refresh first touch movement | 6.80 s | 4.59 s |
| Cold peak renderer RSS | 2,323 MiB | 1,581 MiB |
| Refresh peak renderer RSS | 3,644 MiB | 1,746 MiB |
| Cold peak GPU-process RSS | 665 MiB | 372 MiB |
| Refresh peak GPU-process RSS | 677 MiB | 380 MiB |

The local WebGL2 streaming run confirmed that the audio engine played all four lines. A separate saved Station start delayed the matching combat model for 1.8 seconds and verified that the awake foe drew its fallback throughout the delay, then used its rig. Station, Eighteen Steps and Ward acquired their detailed scenery on approach. An unlocked Dragon Vein save booted with its detailed scenery already present.

## Throttled landscape

| Chrome WebGL2 | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 30.47 s | 19.04 s |
| Refresh menu ready | 17.55 s | 11.88 s |
| Cold first touch movement | 63.64 s | 51.95 s |
| Refresh first touch movement | 20.33 s | 15.50 s |
| Cold resource transfers before menu, main page | 12.58 MiB | 9.99 MiB |
| Cold peak renderer RSS | 2,145 MiB | 1,396 MiB |
| Refresh peak renderer RSS | 3,439 MiB | 1,701 MiB |
| Cold peak GPU-process RSS | 653 MiB | 378 MiB |
| Refresh peak GPU-process RSS | 670 MiB | 383 MiB |
| Longest frame gap during the film | 137 ms | 165 ms |

The throttled build played all four voice lines and completed both movement checks. The longer worst frame gap remains a regression in this sample. Playwright WebKit timed out at browser launch before loading a page with either the newly installed 27.2 build or the cached executable.

## Where memory went

- Peak JavaScript memory rose during scenery construction and again while preparing actors and the first draw. Native browser allocations and worker isolates are outside the JavaScript heap reading.
- The old startup drew hidden scenery and distant characters to compile shaders. At first movement Three counted about 285 MiB of geometry and 394 MiB of texture storage. The phone now rehearses representative actor materials and nearby street views, and keeps ordinary visibility when drawing them.
- The captured WebGPU texture descriptors put the largest individual allocations at about 64 MiB for four-sample colour and depth, 32 MiB for roof height and its depth, 21 MiB for the mipmapped sign atlas, 12 MiB for the two lamp-field textures, and 11 MiB for resolved HDR colour. The GPU-process peak and texture estimates are separate readings. They can overlap on unified memory.
- The static city keeps 32-bit vertex positions and indices. Its phone variant packs surface attributes into half floats and releases the source lists after upload-ready geometry is built. The Stack begins with detailed geometry around the start or save. Distant districts have low-detail outlines and acquire full geometry when the Courier approaches their floors.
- A reload could overlap the old and new graphics working sets even with cached assets. The renderer now releases its resources when leaving without a back-forward cache entry.

This sample did not meet the 10× faster or one-tenth peak-memory targets. The process peaks are sampled RSS, which includes browser overhead. They cannot establish that the game stays below 1 GiB or a physical phone's browser eviction threshold.

## Reproduce

From the repository root, build each revision into its own absolute directory. Serve its output with the same response encoding and cache headers as the comparison build.

```sh
pnpm exec vite build --config v2/vite.config.ts --bypass-lock --base ./ --outDir /tmp/nd-phone-preview
python3 -m http.server 47725 --bind 127.0.0.1 --directory /tmp/nd-phone-preview
```

Run each profile sequentially with a Playwright installation available through `PLAYWRIGHT_MODULE` or the current Node module resolution.

```sh
node v2/tools/bench-phone.mjs http://127.0.0.1:47725/ /tmp/phone-gl.json
node v2/tools/bench-phone.mjs http://127.0.0.1:47725/ /tmp/phone-gpu.json --gpu --graphics
node v2/tools/bench-phone.mjs http://127.0.0.1:47725/ /tmp/phone-landscape.json --landscape --throttle
node v2/tools/bench-phone.mjs http://127.0.0.1:47725/ /tmp/phone-webkit.json --webkit
```

The JSON contains absolute phase times, drawn-frame times, opening shots and audio playback, main-page resource timing, Chrome heap and process samples, and Three's end-of-run memory counters. `--graphics` records WebGPU texture descriptors. WebKit runs the same story checks, with keyboard movement for the final probe because the Chrome touch-injection protocol is unavailable. Use repeated fresh-browser runs to establish a stable time and memory range.
