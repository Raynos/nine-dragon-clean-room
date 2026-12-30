# West Market and the cable car · 30 December 2026

[Build priorities](../BUILD.md) · [Building inventory](buildings.md) · [Campaign checks](../../v3/evidence/journey.md)

## West Market lost detail

| V2 · 8a68d5ad6 | V3 · 6c4e67fae |
| --- | --- |
| ![Striped awning, gold lettering, full shelves and fruit trays](dec30/market-v2.jpg) | ![Open kitchen, a cook, bare tile and sacks beside the entrance](dec30/market-v3.jpg) |

These two staged frames use the same 58° lens at (−228.60, 251.68, 141.64), looking at (−231.64, 251.62, 136.18) at 16:42. Follow the sacks towards the scaffold. The rice stove now has a cook and an open aisle. The striped valance, raised sign, bins of produce and tiers of small stock have disappeared. The left wall is so bright that the tile pattern nearly vanishes.

Keep the [working kitchen](../../../../../src/districts/west-market/kitchens.ts). Fit rice tins, ladles and condiment jars above the worktops, return the cloth and lettering over the opening and light the work surface. Check from this angle, the aisle and the cook’s side. Keep the 1.56 m centre path, the order position and the stools usable. This regression remains open.

## The cost of boarding

| Dragon Gate | Inside the car |
| --- | --- |
| ![Street at the start of the walk](dec30/start.jpg) | ![Inspection after boarding](dec30/inspection.jpg) |

Two recorded desktop runs on `04354e3fa` at 1440 × 900 used [Play, forward and interact](../../../../../tools/v3/firstwalk.mjs) from the title. Both boarded with 100 HP and no page exceptions. The second run enabled audio locally for the recording. The game normally silences automated playback. Its 9.24 s stereo sample measured −24.9 LUFS integrated. The rain and street wash compete with steps and nearby traders. The recording ends during speech.

| [Recorded samples](dec30/boarding.csv) | Total | Over 395 calls or 2.65M triangles | Last street frame | First cabin frame |
| --- | ---: | ---: | ---: | ---: |
| Gate | 236 | 67 | 212 calls, 1,683,376 triangles | 779 calls, 8,324,945 triangles |
| Listen | 228 | 63 | 207 calls, 1,691,551 triangles | 747 calls, 8,334,222 triangles |

All 30 observed cabin samples exceeded both targets. The median and 95th percentile callback intervals were 33.4 and 50.1 ms in both recordings. Capture adds overhead. Inspect visible city geometry, reflections and shadow passes separately across the cut before attributing cost. Presented frame timing and physical phones remain unverified.

## Three independent baseline reviews

The reviewers examined the same 24 V3 district views, edited trailer, recorded play and measurements. Each scored the build out of ten. The trailer uses the original mix. Sound judgments rely on the short live capture. These are initial observations, with no release sign-off.

| Category | Graphics | Motion | Direction | Evidence and next check |
| --- | ---: | ---: | ---: | --- |
| Photorealism | 3 | 3 | 3 | Ground the New Tower bench and Red Door cook with visible supports and contact shade. |
| Visual fidelity | 4 | 4 | 5 | A pedestrian loses a satchel and trouser folds between 6.03 and 6.07 s in the trailer. Check detail transitions on foot. |
| Lighting | 5 | 5 | 6 | The cabin helmet catches the light while the eyes and gloves disappear into shadow. |
| Materials and textures | 4 | 4 | 5 | Vary West Market sack seams, bulges and fabric response under load. |
| Environmental detail | 6 | 6 | 6 | The First Station supper tables have a clear use. Night Market’s empty bay needs evidence of work. |
| VFX | 4 | 4 | 5 | Check the apparent rain streaks inside the car against the roof and window masks. |
| Animation | 4 | 4 | 5 | At 8.9–9.7 s the body repeatedly straightens between hooks. Follow momentum into the landing. |
| Physics | 5 | 5 | 6 | Feet stayed grounded on the route. Check shoulder and carried-load clearance through the queue. |
| Sound design | 4 | 4 | 5 | Check whether crossing the cabin threshold changes the apparent distance of the street. |
| Immersion | 5 | 5 | 6 | Around 5 s into the walk, shoppers obscure the player. Try the same crossing from the other side. |
| Gameplay | 6 | 5 | 6 | An older M6 portrait run stalled at the sergeant. Reproduce on this build before attributing the failure. |
| Art direction | 7 | 7 | 7 | Keep the parade silhouettes and the specificity of Coffin Row’s stacked homes in side lanes. |
| Performance | 3 | 4 | 3 | Isolate the boarding jump shown above and repeat without recording. |
| Overall wow factor | 5 | 5 | 6 | The 19–20 s dive is a highlight. Verify a continuous player-controlled dive into a street encounter. |
