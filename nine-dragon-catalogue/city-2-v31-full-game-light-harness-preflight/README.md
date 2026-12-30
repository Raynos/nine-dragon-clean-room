# Nine Dragon full stock game — real-render Light harness preflight

Actual pinned stock build `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f` was exercised using the repository's existing `tools/draw.mjs` Light capture runner, its native software WebGPU flags and its normal game boot. The source was clean, build hashes in receipt. Official Chrome for Testing headless shell version and Playwright version recorded. No `NO_PICTURE`, fake frames, or custom game edits. The runner correctly normalizes the requested `/one/` route to the root of the playable static build.

Cold exact run: game unveiled after 155s, first-frame actor diagnostic counted 28/28 drawn (26 figures), zero waiting shaders, Google SwiftShader WebGPU device. Playwright target crashed during its immediately following 3 actual frames (171.7s). It never reached its requested screenshot. Warm-cache second run (browser logging only changed): target crashed in boot at 113.9s, before unveiling. Last resource sample had 1,327 MiB available RAM, no swap, ~3 GiB across two largest Chrome processes. This indicates pressure but is not confirmed as the precise crash cause. Both runs produced no actual screenshot. No full-game candidate comparison was attempted. This receipt does not claim a full city screenshot or performance certification.

Reproduce against a frozen full checkout at the stated pin, installed frozen dependencies and published playable game build, with an actual suitable WebGPU SwiftShader Chromium executable available and genuine Playwright:

```sh
export CHROME=/path/to/chrome-headless-shell
export PLAYWRIGHT_PATH=/path/to/playwright-core
export MADE_MOST=700
node tools/draw.mjs dist-site /path/to/stock-wish.json out
```

The untouched stock wish, cold and warmed logs, exact script/build hashes, actor readiness diagnostic and warm resource data are included. A full game screenshot remains a separate unresolved gate. 

Third, lower phone-tier attempt: same native Light runner with explicit `?tier=phone` and true 390×844 mobile pointer. Stock unveiled at 143.5s; first-frame 16/16 figures drawn, 4 shader waits, actual Google SwiftShader device. The next actual GPU queue wait for three small frames never completed by the 360s outer bound. The bound closed the browser; this was not a spontaneous third crash. GPU process remained CPU-active and late monitor showed ~4.5GB available RAM, so memory pressure alone does not explain this lower-tier timeout. No phone screenshot. The exact phone wish, actor diagnostic, runner and resource logs are included. 
