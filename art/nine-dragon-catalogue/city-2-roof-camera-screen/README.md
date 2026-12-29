# Existing rooftop props: which fixed views are worth testing?

Nine Dragon City 2, pinned game source `049726043ac62e634b1e81867733ae8253763554`. This is a **CPU screening pass**, not screenshots or a visual change. It is a focused supplement to the rooftop catalogue and does not diagnose the entire city's distant façades.

| What was counted | Count |
|---|---:|
| Fixed V3 camera setups from the game | 9 |
| In-frame candidate/shot pairs across aerials, tanks, and awnings | 2,735 |
| Dropped from the far comparison because at least one target cell is in the hero's stationary near set | 63 |
| Remaining tests: blocked by stock coarse geometry | 2,220 |
| Remaining tests: no coarse hit on any sample | 295 |
| Remaining tests: partial / hit at the target or a nearby object | 24 / 133 |

These are **candidate/shot pairs**, not assets or unique placements. The 295 are worth checking, not proven visible pixels.

## Best next comparison

Use **`v3/canyon`** for the next actual in-game before/after. Prioritize the existing awning at row **3317** (x=64.2, y=192, z=−99.7 m, cell 5,3,2) and row **2788** (x=−145.9, y=332.1, z=−90.9 m, cell 1,5,2), each about 12–13 nominal screen pixels across. At identical camera/light, compare a coherent sloped canopy profile and simple supports against the stock panels. The two awnings in `v3/flight` provide a second camera and repeat. Protect the original in-world footprints, default and close meshes, collision and lighting; don't raise the citywide distance threshold or add buildings.

Use row **3348** in `v3/canyon` as a smaller control for missing aerial silhouette only. Its 26 cm trial width projects to ~1.5 px; the neighbor 3863 is below one pixel even at that width. Do not make aerials the centerpiece of the distance pass. The previous `v3/street` shots for rows 2489 and 2490 fail this coarse screen: foreground about 12.4–12.6 m from camera blocks all sampled rays. The masts and crossbars also belong to two different native cells, so any future trial needs two corresponding batch reservations.

## What the script proves

The script uses the exact released city payload, baked land, source card exclusions, room cuts and native cell mesh builder. Each camera uses the authored eye, aim, field of view and staged hero, at 1440 × 900. It uses the production stationary `CellStream.wanted` rule; near stock cells use all native boxes, far stock cells use the desktop thickness predicate. It intersects the resulting stock city and land with rays at each candidate (four samples for aerials, one for each broad form). Samples stop 35 cm before the target. A hit within the broad form's nominal footprint is ambiguous, not called a confirmed occlusion. Nominal widths are projections of test dimensions, not measured pixel bounds.

This deliberately excludes streamed district dressing, cover and painted mesh replacement, time-dependent actor/ride occlusion, transit ahead-of-motion streaming, lights, and any live visibility override. The release data did not contain a baked visibility set. Thus a clear result still needs real play capture; a stock block can also disappear behind a district replacement. No assets, game code, or Site were changed by this report.

## Reproduce

`coverage.csv` is the full camera-level accounting. `shortlist.csv` gives exact rows and screen locations. `receipts.json.gz` contains every tested pair including negative rays. Run against the pin with Node 24 and project dependencies (set `CITY2_THREE_DIR` if Three is installed separately):

```sh
curl -fL https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/878defec-7f242b7d.city.gz -o /tmp/878defec.city.gz
node --disable-warning=ExperimentalWarning --experimental-transform-types screen.mjs /path/to/game /tmp/878defec.city.gz /tmp/roof-screen.json
```

Release SHA-256: `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
