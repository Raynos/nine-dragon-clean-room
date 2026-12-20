# Street visibility | 20 December 2026

The camera, sunlight and wet paving each select a span of a static mesh's index buffer. Repeated props share a batch with the visible cells in front of the camera and those needed by the sun. No world geometry or sight distance was removed.

## Paired camera runs

Chrome 157 WebGPU on an Apple M5 Pro, fixed pixel ratio 1, muted, crowd simulation off (`?city=1&stack=1&go=1&town=0&ratio=1`). The phone row uses the game's phone tier in the same desktop browser. Physical mobile hardware remains unmeasured.

| Tier | Mean triangles, full → culled | Mean draws | Median render CPU ms | Median queue wait ms | p95 queue wait ms | FPS |
|---|---:|---:|---:|---:|---:|---:|
| Desktop 1320×780 | 2.48M → 1.49M | 225 → 220 | 3.66 → 3.91 | 5.15 → 5.04 | 9.72 → 9.16 | 60 → 60 |
| Phone 844×390 | 1.36M → 0.82M | 179 → 175 | 3.20 → 3.54 | 3.74 → 3.46 | 7.17 → 6.25 | 30 → 30 |

Each of 12 routes ran twice in one page, alternating which version ran first. The control restored full index ranges and prop batches. Routes covered the Square run and turn, stair, glide, Market, Goldfish Steps, both rail directions, clinic, Pipe Gate, kite roof and Gauge Yard. After 15 warm-up frames, the browser recorded 76 frames per desktop route and 52 per phone route. Values average the route statistics. Queue wait measures time from draw submission to WebGPU's completion callback and includes scheduling. CPU time increased slightly. Both tiers reached their frame caps.

## Camera checks

A separate browser probe checked excluded box bounds against the matrices actually used to draw the eye, reflection and sun. It found no missed cells inside active lots across 4,270 frames of the moving-car finale, 1,372 reversed-depth WebGPU flight and street frames, 527 WebGL frames and 364 reversed-depth phone-tier frames. The flight included the ascent, hook, dive and glide. Existing distance limits outside these lots still apply.

Run `pnpm v2:test stack-ranges` for face coverage, shadow-only props, instant camera cuts, transformed scenery and unchanged instance uploads.
