# City 2 · placed packed props, not catalogue promises

A new audit of placed packed geometry on pinned main `049726043ac62e634b1e81867733ae8253763554`. It adds coordinates and source routes to the previous room-slot catalogue. **1,129 placement records across 8 districts, referencing 228 bank-qualified prop names.** These are not 1,129 new models; different banks can even contain the same mesh. The separate **12 art briefs** are proposed work, not built assets. No gameplay or geometry changed here.

| District | Placements found in sampled route |
|---|---:|
| Coffin Row | 716 |
| Temple Street | 94 |
| Sparrow Town | 81 |
| Kite Roofs | 79 |
| Hanging Village | 78 |
| Cloud Gardens | 40 |
| Station Road | 37 |
| Four Towers | 4 |

## What matters for the distant view

[19 listed placements](hanging-village-fixed-far.csv) on existing opposite roofs, including the washing, are authored to always use **form 0**, not just the player's automatic distance selection. Together their manifests quote 2,938 triangles in the selected form vs 17,022 in the highest-form slots. These are geometry counts on those placements only, not draw calls or total frame cost. For example, one 2,516-triangle cistern uses 216 there. That makes the roof equipment a good narrow experiment: preserve the footprint and world transform, improve the silhouette of one existing low form, and compare it from the real Hanging Village camera. This doesn't establish what looks wrong in the full view or imply that the apartments need higher poly counts. Don't flip all roofs to the higher form.

At close range, [the ranked briefs](ranked-briefs.csv) start with Coffin Row's bunk fronts and curtains, then cluster Sparrow Town's forge and bellows, Temple Street's paper stock and Station Road's freight. Every brief points to a confirmed existing origin and bank key. The main [location index](locations.csv) contains the exact stock transforms (column-major, rounded to 1 µm), extents and selected form requests.

## What was and wasn't measured

- This traces stock placement functions and the actual Green transform. It intercepts packed-asset opening so material pictures, GPU upload, and packed index decoding aren't required. It records bank facts and collects the placements from the actual returned object trees, including cloned prop meshes. It normalizes duplicate records with the same district/source route, bank, name, paint and transform; this collapses grouped near/far draws and may collapse truly coincident duplicates. Kite Roofs' animated props are sampled at time zero.
- It is a route sample, not the entire game. [Coverage](coverage.json) records eight successful routes, six attempts with no matching traced output, and one blocked by a missing physics dependency in this checkout. A no-match is not a claim that a district has no props. Calls using `geometry()`, walls and windows, non-catalogue draw paths, physical occlusion, and the earlier hand-laid fixture index are out of scope. Do not add the two catalogues to claim a deduplicated whole-city total.
- Reproduce with Node 24, installed Three.js 0.187, and the pinned checkout. Run `node --experimental-transform-types trace.mjs /path/to/checkout out` followed by `python3 prioritize.py out`. If the dependencies aren't under the checkout, set `CITY2_THREE_DIR`. The two same-environment runs matched byte for byte.
