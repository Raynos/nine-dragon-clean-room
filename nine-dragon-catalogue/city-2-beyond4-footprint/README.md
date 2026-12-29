# Beyond 4: the New Tower has a resolution-dependent façade

[Diagnostic overlay and counts](footprint.webp) — the background in both panels is the **same archived gameplay frame**, not a simulated before/after. This follows the [native row attribution](../city-2-beyond4-ring/README.md). No new skyline buildings, models, game edits or live GPU captures.

## Result

The stock CPU far base hits New Tower owner 2700 for all 270 tower-region rays (54 points × five plausible lenses, 60 native rows, 143.8–171.7m); no controls hit the tower. At the archive's full framebuffer resolution, most samples are still using *individual* window shading. At lower framebuffer resolution the shader switches progressively to *clustered* lights and different wall colours, even at the same camera and same far-streamed mesh. Oblique ring faces move into the transition first.

| Controlled framebuffer | Individual only | Mixed | Clustered only | Median far mix |
|---|---:|---:|---:|---:|
| 1440×900 | 161 | 109 | 0 | 0.0% |
| 1152×720 | 93 | 159 | 18 | 0.9% |
| 806×504 | 0 | 220 | 50 | 32.4% |
| 720×450 | 0 | 211 | 59 | 51.3% |
| 576×360 | 0 | 155 | 115 | 90.5% |

The first three use baseline 1.0, .8 and .56 scale: the last two values are actual steps listed in `src/render/frames.ts` at the pinned source. They are **not measured active governor steps**; the last two rows are additional hypothetical lower resolutions, not a measured iPhone viewport. `src/render/tier.ts` caps starting render scale by DPR and pixel budget. Record the real render-target size, not CSS or screenshot width. Pixel counts above count *rays*, not screen coverage.

## Why this matters

- `src/page/draw.ts:44–46` stores the original paint window coordinate in normalized `tone.z`; `pages/city/look.ts:44,57` multiplies by 255 and measures `max(fwidth(t.z),.004)`. At 1440×900 the median is .06048 window units/px (approx 16.5 px per window along the derivative footprint); at 806×504 .10805. The CPU script projects the hit primitive, perspective-correctly interpolates normalized tone × 255, and computes absolute x+y differences on its selected 2×2 derivative quad. Each interpolation is independently cross-checked against a world-space ray/triangle barycentric interpolation to 1e-6. It extrapolates the same primitive for helper lanes, not adjacent triangles. Actual GPU derivative implementation may differ at edges.
- `pages/city/facade.ts:63` uses `smoothstep(.07,.17,side)`. This changes both the house wash, gaps, rail/shutter details and the mix of `shine` and `shineAfar`; `pages/city/look.ts:95` applies overall `lit`. Distance alone is not the selector. The native pinned `day.look` supplies one material, not a separate far material, so switching streaming meshes alone does not force clustered lights.
- Do not assume that removing clustered lamps fixes the orange tower on desktop. At full resolution the majority of these samples never use the cluster branch, so the individual-window emission, color/wear and day/tonemap pathway must be tested separately.

## Reproduction and bounded next test

Use the same packed release and pinned worktree as the previous row audit. Node 24 + Three 0.187; the packed release SHA is verified by the script.

```sh
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types \
  /path/to/footprint.mjs "$PWD" /path/to/878defec-city.gz /tmp/footprint.json
```

[Raw sample output](footprint.json.gz) includes atmosphere-independent projected derivatives, face indices, row IDs, raw paint, and 5 lens estimates. `footprint.webp` uses the same [archived source image](https://github.com/Raynos/nine-dragon-clean-room/blob/e3247f04eaf35ae6a52e064511e696ecbb8e21d0/docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/field/gap-beyond4-d.jpg) as the preceding audit. The estimated lens is not a recovered camera. Dynamic far admission, replacement, blackout/reveal meshes, occlusion, actual render-target derivatives and composite postprocessing have not been captured; this is source/CPU attribution only.

Next on private GPU: use the preceding package's two-take capture procedure. Verify actual owner and material via one temporary row marker, then record render-target scale and native far mix as a diagnostic. At fixed lens/hour/dry weather, isolate New Tower individual emission first (one test reducing only that contribution); separately compare clustered emission and wall-color bands at full and governor-minimum scales. Keep the existing nearby façade, cabin, story blackout/reveal and other palette-115 owners unchanged. Compare matched A/B gameplay, monitor temporal stability in motion; do not promote any global threshold or palette change based on the CPU estimate. The original public game is untouched.
