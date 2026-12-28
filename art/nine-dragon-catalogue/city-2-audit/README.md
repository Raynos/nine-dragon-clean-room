# Nine Dragon City 2 · Fresh asset catalogue audit

**Start with distant architecture, not more foreground props.** The street work already holds up in existing captures. Across the gorge, many towers collapse to box silhouettes and evenly sprinkled window lights. Make the city recognizable in grayscale before adding window detail, neon, or haze.

## Scope

Audit pins: [finished game code and shipped evidence, main 0497260](https://github.com/Raynos/nine-dragon-clean-room/tree/049726043ac62e634b1e81867733ae8253763554), [pre-audit art 4c27f0b](https://github.com/Raynos/nine-dragon-clean-room/tree/4c27f0b3c6e16399ff20ccaec902f33388fcc2fe), runtime city `878defec`. Read the runtime city/streaming, district, room, transport, procedural, and asset-bake paths; indexed tracked source and decoded the full shipped city data. This is not a claim to have walked every location or benchmarked every device.

| Ledger | What was verified |
|---|---:|
| Nominal city envelope, 500 × 500 × 500 m | 125,000,000 m³ |
| Root districts / streamed subparts / story overlays | 24 / 104 / 4 |
| Nonoverlapping editorial territory boxes | 71 covering 55,426,020 m³ |
| Engine streaming lattice | 512 padded 64 m cells |
| Cells with a structural bounding-box touch, paint center, or bar midpoint | 335 of 512 |
| Baked structural records / paint rows / bar rows | 59,506 / 187,719 / 96,382 |
| Active seamless cuts / separately indexed named-room definitions | 53 / 134; not additive |
| Main-city prop banks / bank-qualified names | 57 / 949 |
| Old art prototype targets / pack folders / directly tracked GLBs | 1,588 / 1,728 / 51 |
| Fresh production decision rows | **260**: 26 P0, 206 P1, 28 P2 |

A territory can include solid rock, water or air. Cell touches are a coarse geometry index, not solid volume coverage, reachability, or a claim about every cubic metre being modeled. Capsules, terrain, water, facades with openings, clamped boundary cases and dynamic content need their own indexes. Nor is one appearance, one baked LOD, one packed file, or one placement equivalent to one unique design. The 260 rows are potential pilot, reuse and remaster work, not 260 proven missing assets or models already made.

## Open the catalogue

- [Ranked asset and upgrade candidates](ranked-targets.csv): one row per decision across all 24 districts, four story overlays and shared systems. Before authoring, match against the current bank, scope a route and specify reuse, remaster or net-new.
- [All 132 cards](nd2-location-cards.tsv), [71 explicit district volumes](nd2-volume-territory.tsv), [512 streaming cells](volume-index.csv), [full decoded release summary](volume-summary.json).
- [53 seamless cuts](nd2-cut-rooms.tsv), [134 authored interior records](nd2-authored-interiors.tsv) and [main/side/auxiliary quest placements](nd2-mission-location.tsv). These are source definitions, not a promise that every location is furnished, accessible, or available on phone.
- [Location and network notes](LOCATIONS.md) and [art inventory and import tracing](INVENTORY.md) explain what is there now, with original commit links.
- [Skyline audit and shot plan](SKYLINE.md) separates the bulk facade, district, skyline and ride-scenic rendering paths.

## First asset sprint

1. **Two actual building profiles:** a stepped, buttressed slab with an exposed stair core and a cliff-infill stack with real gallery depth. Start with one two-block group seen across the gorge. Reuse the current near meshes and collision. At mid and far, use the authored roofline, deep balcony bands, and solid core breaks; do not flatten them to the same box.
2. **Two corresponding facade recipes:** deep caged galleries with recess shadows, and patchwork wet tile with vertical service bands. Use large groups of dark/active floors and carry the same occupancy seed through mid/far. Small unique windows should resolve into clusters, not fine noise.
3. **Preserve depth by layer:** hero architecture in the near opposite wall, a readable middle ridge with a few anchors, then broader lower-contrast far shapes. Landmarks need individual outlines and deliberate roof crowns. Leave close-up lighting intact; use distance haze after massing and value separation.
4. **Validate the correct pipeline before integration.** A/B from Hanging Village and Mill Roofs, then a normal train/cable route and a street-level control. Save exact camera, device, weather and time. No broader distance increases until you’ve checked transition pops and frame budget. Hand off the geometry, metrics, materials/pivot, bounds and before/after; the gameplay team integrates.

### Existing in-game evidence

- [Hanging Village across the gorge](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/docs/media/zone/hanging-village-d.jpg): foreground has recognizable planks, support and lamps; the far wall reads mainly as a field of same-scale lights.
- [Mill Roofs](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/docs/media/zone/mill-roofs-d.jpg): strong close lift geometry, weaker far roof hierarchy and largely flat upper edges.
- [Lantern Terrace](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/docs/media/zone/lantern-terrace-d.jpg): detailed near apartment windows and shadow, but the horizon breaks into low-contrast rectangles and sparse dots. Haze alone won’t differentiate them.
- [Low Bridge](https://github.com/Raynos/nine-dragon-clean-room/blob/049726043ac62e634b1e81867733ae8253763554/docs/media/zone/low-bridge-d.jpg) is the comparison control: keep its near material and silhouette richness while tuning cross-gorge depth.

## Reproduce the spatial ledger

Use `node scan-city.mjs /path/to/878defec-7f242b7d.city.gz volume-index.csv` with the [exact release](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/878defec-7f242b7d.city.gz). The three center lists reconcile to their published input rows; conservative yaw-aware bounding boxes add cell-overlap hints, not primitive collision or exact occlusion. Room and card crosswalks are separate. Commit only the audit datasets and relevant art deliverables; do not add raw release geometry or binaries to the catalogue.
