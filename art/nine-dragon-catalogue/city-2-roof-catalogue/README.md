# City 2: roof dressing and distance catalogue

Scope: the shipped plain-city rooftop population, plus the separate authored Mill Roofs uses of the same kit. This is a read-only audit of main at `049726043ac62e634b1e81867733ae8253763554`, not a new building proposal or a live game change.

- **4,334** baked placement rows. The startup's exact `standing(rows, EVERY)` retains **3,277 placements in 18 families**. Mission/train clearance filters out 36 even with no district cards; all 132 district cards take out another 1,021. The exclusions matter: raw rows are not shipped placements.
- The 3,277 placements expand to **14,314 coarse parts**. Only **9,727 desktop / 7,714 phone** pass the real far thickness test before further visibility and culling. The detailed layer stocks 1,767 stream cells; across the entire map it emits 5,009,569 triangles if every cell is generated, **not** a simultaneous frame. The desktop inclusion budget is 80,000 triangles and 25 m entry / 32 m exit; the phone path scales those by 0.6.
- Mill Roofs has **15 separately authored instances** of this kit (listed at exact coordinates in the JSON), built with district shapes and not sent through plain-city rooftop cells. Do not sum this audit with prior street and interior figures as if they were unique models. New completed models: **0**.
- `roof-placements.csv.gz`: one row per baked record, zero-based source index, state, position/yaw/seed and raw geometry counts. `summary.json`: family counts, highest-cost near cells and authored Mill Roofs placements. `ranked-briefs.csv`: a concrete candidate in each existing family; samples are retained anchors, not claims they are on-screen from a specific viewpoint.

## What to change first, and what to leave alone

The strongest mechanical finding is that the street-level look is not what is sent to far cells. All **564 aerials** retain only their base in both distance thresholds; their upright and crossbars fail thickness. In contrast, **327 single tanks** retain all six box components, so their distance failure mode is the shape itself, not missing parts. The first two tests deliberately probe those different causes: thickness loss versus box construction.

Start with the aerial/tank/awning rooftop group in the same existing scene, **only if** a stock camera confirms the roofs actually contribute to the bad distant view. For that test, use an archived vista's real camera and same light; use one changed family at a time. Verify full-resolution silhouette and readable group shape at the actual pixel footprint; check a nearby camera at the same rooftop for regressions. Never widen the global culling rule or turn on all close meshes. Preserve existing solids, walkable roof, mission clearances, rail corridor and close recipe. Aim for a few dozen render-only triangles per candidate before expanding placement coverage; collision and game markers unchanged. The rooftop audit does not diagnose tower façades or prove any cross-district image improved.

Washing posts and bars contribute **zero** coarse far parts, but the separate wind-cloth geometry (12,093 triangles over 155 lines) is requested on its own route, not through these far thickness tests or the roof-cell near-layer budget. Do not treat zero coarse parts as proof the clothes are invisible. Also note `bare`, removal, painted-solid handoffs and visibility in the city streamer after the thickness test; eligible parts are not rendered-pixel counts.

## Reproduce

Run against a clean pinned checkout with its dependencies installed, using Node 24. If the Three package lives elsewhere, set `CITY2_THREE_DIR` to its package root.

```sh
node --disable-warning=ExperimentalWarning --experimental-transform-types trace.mjs /path/to/checkout /tmp/city2-rooftops
gzip -n -9 /tmp/city2-rooftops/roof-placements.csv
```

The harness expands Vite's eager card glob from the pinned Git tree and loads the native `standing`, `thing`, `thingsOf`, `showsFar`, `things`, `clothes`, `cellsOf`, and Mill Roofs `ROWS`. It checks row uniqueness, exact card count, retained cell partition, individual versus bulk coarse and cloth counts, and sampled cell detail geometry against the sum of its rows. Source entry points: `src/zone/city/early.ts`, `roofs.ts`, `roof-near.ts`, `roof-shapes.ts`, `stream.ts`, `src/far/far.ts`, and `src/districts/mill-roofs/shapes.ts`. No game renderer was used, so there are no new gameplay screenshots.
