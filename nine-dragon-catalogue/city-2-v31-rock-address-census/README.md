# City 2 / V3.1 native rock address audit

Read-only data / opportunity inventory; zero new models, no patch or gameplay change. Pin `1b237f686e71caf396917d14fcdac81e65257424`, city `878defec` (stock `pages/city/now.json`).

## What actually exists

The deployed stock packed rock file `src/zone/city/fronts/878defec.rock` (Git blob `27b725475a67f631e0db755985c6a029e7bae141`, SHA-256 `25f68e9aa02e50d39bbbd2bffceedc8d673206c4a8989f648266adfbed771347`) has 40,815 compressed bytes and 56,056 decompressed bytes: **2,548 actual packed records**. The unmodified game `unpackRock` decoded the binary, `packRock` round-tripped byte-exactly, and stock `rockFront` recovered a single closed aperture identity per row. All 2,548 world centers and rounded native front IDs are unique; only 1,351 unique dice, so do not key by die. Stable census address = current-city/pinned-file ordinal, not a permanent cross-release identifier.

- **2,424 windows:** 1,090 plain, 805 small, 529 broad. **124 doors** (closed visual leaves with a small pane, not functional door portals).
- 505 adjacent walking-floor flags, 1,561 clear-air flags, 93 tight-rock flags; way and air have no overlap. 1,507 air/non-tight. 1,769 lit, 1,026 window curtains, 58 door side lamps (stock leaf geometry, not stand/lighting entities). 628 pipe + 205 cage + 144 washing hanger descriptors.
- 1,534 native 8 m tiles, 164 spatial 64 m cells, 21 exact territory districts + 622 outside territory. New Tower, The Well and White Wards have none within their strict ground territory. Territory ownership is half-open native groundOf; spatial cell is the stock cellOf; the worker actually marks these `rock`, outside normal cell housing ownership.
- World-center Y extent 4.795–454.224 m. Highest populations: 100–150 m:410; 200–250 m:396; 150–200 m:355; 350–400 m:347. Highest exact district count is Coffin Row 206, followed by Station Road 141, West Market 140 and Hanging Village 126 (unassigned 622). Full histogram in census.json.

The actual stock Maker.digs / Maker.dug worker methods, with native filler/hanger registrations, processed all **1,534** distinct tiles sequentially. They generated **1,274,180 triangles total across all tiles**, **2,548 panes**, no registered stand, board or lamp objects. Total is not simultaneous frame geometry or a new model count. Door side lamps are part of door geometry.

## The important pipeline distinction

- Generator `tools/zone/rock-homes.ts` traverses native land triangles steep enough for procedural homes, derives centers using the same stock `rockDie` as the shader, and **rejects** obstructions, edges, pane intersections and seat fit failures. It derives the flags from floor proximity/space; the generator explicitly says nothing here is solid or a game way. This audit reads the already shipped packed file and does not rerun the generator, which means no claim about how many earlier procedural candidates were rejected.
- `pages/city/look.ts` lines 99–141 draws broad land layers, clefts, ledges, groups of mouth-shaped holes, emissive interior/door detail and materials; near shader adds view-dependent parallax relief ramp 40–26 m. The shader is a continuous positional function and can depict additional marks that did not qualify for packed relief. **Do not count each shader pixel, mark, grid site or repeating seed as an installed window.** The archive dive's 140,747 FAR rock terrain samples are screen/raster coverage, not housing addresses.
- `src/zone/city/painters/fronts.ts` lines 35–38, 106, 151–158 requests geometry only on desktop, in at 22m / out at 26m **distance to 8m tile bounds**, not aperture center; one tile is requested or installed at a time and pool admission can fail. Phone skips this separate geometry worker. Native near rock geometry sits over the shader rather than implying new walkways or rooms.
- `src/fronts/rock.ts` native hewn rings, moss, window fillers, closed plank leaves and stock accessories respond to per-aperture width, kind, turn, own, way/air/tight. Don't expand tight seats or walk-adjacent overhangs. Keep exact light/curtain/door seeds and center. No 2,548 count should be added to the housing worker address census under a shared identity scheme. Report both categories separately.

## Opportunity queue

Top 24 exact address-bearing cell groups are in `top-opportunity-queue.csv`, full 164 in census.json, with representative addresses and the complete address ledger. Rank is **native address concentration**, not screen-visibility. Prioritize high-impact shader treatment for far terrain coverage (separate workstream), then source-specific geometry seat/closed-pane handoffs for visible existing rock rows after matched-camera culling.

1. **2,3,2** – 54 apertures; 22 adjacent walk floors, 15 air, 5 tight. Highest concentration; compact frames preserving walkway clearance.
2. **5,3,2** – 44; 11 adjacent floor, 14 air, zero tight. Strong controlled native comparison.
3. **6,5,1** – 42; 29 air, zero tight. Good exposed high-height ledge depth/bay-seat comparison without fake openings.
4. **2,2,1** – 39; 17 walk adjacency. Preserve sill reach.
5. **7,1,7** – 39; 34 air, 4 doors. Strong low-height exposed grouping.
6. **1,2,4**, **3,1,7** – 38 each; latter has 36 air. Distinct near/air contrast.
7. **0,5,3**, **0,6,0** – 37 each. First 34 air and 6 tight; tight seats remain unchanged in any relief trial.
8. **1,5,1**, **4,1,7** – 36 each; second all air. Test whole rock surface context at source camera, not isolated unrelated prop.

Each candidate must keep exact aperture perimeter and closed-fill geometry, side-lamp position, frame height/width/turn, walk clearance, air/tight flags, and deterministic light. Near mesh edits cannot be called far-terrain improvements. Any far material pilot must preserve the procedural grouping and exact matched-camera protected pixels at the source mouth/doors and test desktop/phone transitions separately.

## Reproduce

From project workspace, with stock pinned main checkout and a compatible Three.js installation:
```sh
CITY2_THREE_DIR=/path/to/node_modules/three CITY2_NODE_MODULES=/path/to/node_modules \
 node --experimental-transform-types publish/audit.mjs /path/to/main-pinned /path/to/publish
```
Uses stock code via Node import hook for Vite conveniences; no dependency changes, no browser, no game initialization, no geometry file exported. Source paths and Git blob + SHA-256 listed in census. Exact native ledger and tile results are gzip JSON; CSV contains highest-concentration 24 cells. Audit is read-only.
