# City 2 V3.1 housing and window remaster register, current main

The user asked to remodel all ~8,800 housing blocks and ~187k window views instead of individual tiny props. This is the **actual current address inventory**, not a count of new art designs or independent apartments. It lets a builder choose a complete existing group, build scalable aperture/shell families at the true positions, and preserve the same households, doors, silhouette and identity at each LOD.

Current public main: [1ff66fe307719e5b73676a0d892389c37bbbfe28](https://github.com/Raynos/nine-dragon-clean-room/tree/1ff66fe307719e5b73676a0d892389c37bbbfe28). The Dec 30 update changed only seven documentation/media paths vs 04354e3, not source assets. Actual original release 878defec, SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Executed native CityFronts/Passages/household against 602 current exact Git blob dependencies, 289 physical cuts and all 181 district cards (334 authored sills). No GPU, no inferred game visibility.

| Reconciled scope | Current |
|---|---:|
| Original packed city pieces / groups | 59,506 / 6,860 |
| Original housing blocks / containing source groups | 8,857 / 2,346 |
| Nominal paint bands (storey/trim/unknown) | 19,075 / 6,874 / 264 |
| Worker cells / facade faces | 259 / 44,493 |
| Raw bays / clipped fragments | 289,200 / 289,902 |
| Closed private window/balcony views | **186,708**, down from 187,096 in the older V3.1 155-cut census |
| Wide / shuttered / barred windows | 103,052 / 26,997 / 30,895 |
| Wall / barred balcony views | 14,467 / 11,297 |
| Complete native paired seed clusters / singleton halves / custom | 49,769 / 85,672 / 1,498 |
| Unique original face-owner matches / no match | 42,742 / 1,751 |
| Housing source groups with no uniquely matched front | 82 |
| Original blocks wholly within any authored cover or gone region | 1,807 (requires live/story-state inspection) |

No duplicate face or address keys; all measured local aperture dimensions positive. The 186,708 views include 81,034 linked to an actual original "homes" piece, 97,127 linked to an original "box" piece, and 8,547 on an unmatched face. A renderer calls all of them private window/balcony views; neither face count nor paired seed equals number of rooms/apartments. In all, 496,403 m² of nominal hole area and 2.485 million m² of summed facade plane area are measured, **not** an exposed surface, walkable-floor or deployed art claim. A midpoint location cue outside any admitted card is not an unowned source piece or proven visible defect. In fact 114,497 closed views have this unassigned midpoint cue. Source group identity is separate.

## Download / regenerate
- **register-summary.json** current counts, family fit ranges, location cues and attachment breakdown.
- **housing-blocks.json.gz** all 8,857 original records [piece ID, source group, center, size, yaw, paint, current card center cue, candidate cover/gone owner IDs].
- **groups.json.gz**, **top-housing-groups.csv** group-level view and area counts, sorted by plane area. The 82 groups without matching fronts are explicitly retained in unmatched-housing-groups.csv.
- **view-addresses-00..21.json.gz** exact compact per-cell painter face record including existing world transform, original group/piece match, cut IDs, and native row/column/seed + local bay/hole dimensions, room/checkered light/curtain/household treatment (not fabricated apartments). Manifest names all 259 cells and file hashes. No private files, only source game data.
- **sills.json** exact existing native authored card approach envelopes. Use as an exclusion/clearance check, not as proof of route validity.
- **register-verification.json** independent check of all 22 shard checksums and key uniqueness plus source shape counts.
- **vista-group-ranking.json** coarse owner mapping of the earlier 5,690 far-wall rows / nine source camera grids, joined with current register. 132 source groups got positive ranked historical samples. Live residency/occlusion, actual projected pixels and current lens not verified; not a replacement for actual game frame. All 5,690 source rows matched to native original row indices.
- Full flat face-register CSV also regenerates locally (not duplicated in this package; native address shards already contain every face).

Each file is reproducible with source and release above. Use Node 24, Three 0.187, an existing pinned clean source checkout at 049726043ac62e634b1e81867733ae8253763554, current sparse checkout, and a verified current recursive public Git tree JSON. The script checks every source blob SHA, loads native worker logic and does not edit either checkout:
```sh
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types front-register.mjs \
  /path/to/pinned-game /path/to/current-tree.json /tmp/cache /tmp/register \
  /path/to/current-sparse-game /path/to/878defec-city.gz
python verify-register.py /tmp/register
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types rank-vista-groups.mjs \
  /path/to/pinned-game /path/to/878defec-city.gz \
  /path/to/city-2-far-wall-catalogue/walls.json.gz /path/to/city-2-far-wall-catalogue/screen.json \
  /tmp/register/groups.json.gz /tmp/register/vista-group-ranking.json
```
## Where to scale first

Five largest housing-containing source groups ranked by measured facade area contain **75,177 private views (40.26% of the city inventory) and 1,897 original housing blocks**. This does not mean the views are all on those homes or seen from one camera; matched drawn boxes in the same group also count. Their midpoint cue may be outside dressed district cards.

| Group / source location cue | Original housing blocks | Mapped private views | Mapped face plane area | Next art scope |
|---|---:|---:|---:|---|
| 627 / Drowned Market plus unassigned heights | 370 | 21,483 | 284,870 m² | Identify actual large groups visible from high and low cameras; build coherent face strip, windows and roof crowns. |
| 4931 / White Wards and ring parts | 418 | 18,101 | 222,106 m² | Extend the first structural casing prototype to actual occupied faces; preserve private panes and 33 held module fits. |
| 445 / The Well, Tower Lift and Low Bridge | 312 | 15,897 | 216,591 m² | Multiple levels and shared tower bridges; retain walkable cutouts and connected shaft. |
| 4972 / Round Tower and Scrap Yard | 221 | 8,067 | 121,402 m² | Distinctive tier bands, correct massing and weatherproofed turns; no fake apertures. |
| 2700 / New Tower and Hanging Galleries | 576 | 11,629 | 112,076 m² | Native ring exterior grouping and roof pilot are separate candidates; integrate only after live owner/mask proof. |

These are area-ranked targets, not "top 5 worst". Historical camera triage instead ranks 4931 highest (185 weighted sample score over 107 broad rows), 2700 second (179.25 over 88), then 1963 (67 over 4) including the specific Night Market slab — begin at those real vistas. Group 0 is a source catch-all, not one house. Inspect source group 627 and 445 from several other real camera routes before committing mass changes. Preserve existing upstream household treatment and current working openings. Extend native far low-cost forms with per-owner assembly (coherent bands, return/recess, visible sky gaps and silhouettes), then no excessive per-window geometry at city distance.

The current Dec 30 plan update includes a real [West Market lost-detail review and cable car boarding cost](https://github.com/Raynos/nine-dragon-clean-room/blob/1ff66fe307719e5b73676a0d892389c37bbbfe28/docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/evidence/dec30.md). Its independent actual downstream measurements saw 8.32–8.33M triangles in cabin vs 2.65M target at 1440×900. New art therefore remains a reversible candidate. For distant models, compare silhouettes at 160px full-frame and keep draw/triangle/residency budgets; do not globally enable near geometry or add opaque masks that block sight lines. The latest open West Market kitchen regression is a separate high-value scene repair, not the previous rail-stall kit: restore canopy valance, lettering, shelving/stock and worktop light while preserving 1.56m path/cook/stools, compare staged exact lens and motion.
