# City 2: repair the phone façade comparison

The upstream [phone-fronts change](https://github.com/Raynos/nine-dragon-clean-room/commit/16df2095bb34dc19b6dbc36107826332f230a881) already starts the detailed fronts painter on stock phones. Stock versus `fronts=phone` is no longer a useful A/B. Use **stock versus `fronts=flat` on the same phone tier** to compare detailed geometry against the flat walls; use `fronts=far` when isolating the nearest geometry tier. The flat option still uses the worker for its flat walls. Held-back districts are a separate policy. On desktop, explicit fronts options also skip the rock-window path, so do not use this phone A/B to attribute desktop rocks.

## What was tested

Eight CPU trials used the `fa780640` Fronts class with a simulated worker transport and the Maker from `0497260`. They walked toward and away from two synthetic houses. Phone stock and the old phone flag had identical request sequences and triangle counts; the new flat control had no detail requests. The far-only control requested far, never near. The test observes requested work and resident triangles, not visibility, frame time, full current-main worker behavior or a physical device.

| Phone trial | Highest detailed triangle count in fixture | Requests beyond flat |
| --- | ---: | --- |
| Stock | 34,243 | Far and near |
| Old `fronts=phone` | 34,243 | Far and near |
| `fronts=flat` | 0 | None |
| `fronts=far` | 5,096 | Far only |

`sources.json` pins the source comparison. Night Market's material file, packed city reference and authored capture camera still match the earlier source, but a new story-dependent street shift can change foreground occlusion. Keep the same build and save; recheck the target is actually visible. Do not use the short-range phone tier switch to diagnose a wall roughly 176 m from the market lens.

## Private render handoff

1. In a disposable checkout of `fa780640215bcf7d58a961e221a6572767f646ae`, apply the existing [Night Market material patch](https://github.com/Raynos/nine-dragon-clean-room/tree/8b560a12d41d628eec1ab39e37417e82a3898b67/nine-dragon-catalogue/city-2-market-apartments) before building. Serve **one** private local build. Confirm stock renders successfully before spending time on all nine jobs. Don't use public CI or publish captures.
2. Run `node prepare.mjs /path/to/game /new/private/output http://127.0.0.1:5211`. This writes a disposable runner and a manifest; it doesn't launch the game. Run the manifest commands with their specified working directory and environment. Each is sent directly to the media shooter, not through the wrapper that drops the query. The plan is two replicated baselines plus one intervention per view: ring street portrait/landscape (flat fronts), and Night Market desktop (wall color only).
3. Run `node verify.mjs /private/output/jobs.json`. It rejects mismatched views, invalid query/tier, unsettled streams and unproven WebGPU. If the street lens never shows detailed triangles, select a closer reference view instead of approving a no-op. This still requires actual image review: inspect the Night Market wall and foreground in full frames and the padded x195–350/y245–380 crop at 1440×900, and compare against A1/A2 variation. Check close traversal separately.

No actual render or live deployment was verified. The runner was generated and checked on the exact upstream shooter file; verification was tested with synthetic receipts, including a deliberate missing WebGPU control.

## Reproduce the CPU trials

In a clean copy of the previous source checkout at `049726043ac62e634b1e81867733ae8253763554`, replace only `src/zone/city/painters/fronts.ts` with its `fa780640` counterpart. With Node 24 and `CITY2_THREE_DIR` pointing at Three 0.187, run `node --experimental-transform-types tiers.mjs /path/to/game /tmp/tiers.json`. Restore the changed file after testing. This is a class-level CPU comparison, not a build of the combined sources.
