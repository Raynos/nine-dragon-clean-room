# White Wards — the existing 113-metre exterior casing

V3.1 **BUILDINGS / HEIGHTS / MATERIALS / COST** candidate, not a new skyline tower. Source ownership **4931**, ring centre (0, −140 in XZ). The packed original structural pieces are real blind-back (surface 80) rows. The previous far-wall survey identified first hits on the north ring from Title, Canyon and Terrace at roughly 243–280 m. In the dressed White Wards, the matching ring pieces use the existing high wall paint, not a housing plan. The native coarse shader can still procedurally paint windows on surface 80: the artistic decision here is to preserve the ring's structural identity and test an architectural skin rather than invent apartments, accessible doors or lit rooms. The actual game shader is **not** reconstructed in these images.

The first pass covered four nine-metre bands; it left the upper casing too blank. This version extends the same reusable art across the full mapped casing: **299 existing upright source rows**, 7.915 m wide, 2.8 m thick, y=265.7255–378.042 m world range; total original outward face area ≈18,768 m². This is row-face area, **not walkable floor or 299 buildings**. Each row gets its exact azimuth, face origin and a Y-only scale fitted to its own height. Lower and upper nonidentical rows retain their real dimensions. There are 199 exact near counterpart locations among `src/districts/white-wards/tower.json` box rows; the remaining 100 require a separate near handoff check.

## Five actual architectural model designs

| Native design | Close triangles | Far triangles | Existing source placements passing bounded fit |
|---|---:|---:|---:|
| Reinforced vertical jamb pair | 588 | 40 | 293 |
| Stepped cast ring beam | 336 | 60 | 285 |
| White porcelain and jade spandrel cassette | 480 | 50 | 294 |
| Precast fluted infill field | 548 | 60 | 295 |
| Protected rainwater channel and service chase | 540 | 40 | 295 |

Each has real distinct geometry and scan-material assignments. The low tier preserves large shadow and color planes and omits near-only bevels. This is **5 unique models + 5 corresponding far LODs**, not ten unique models or 1,462 different models. The ten valid GLBs (native Y up, +Z outward) are in `ward-shell-models.zip`; the game-native generator `ward-skin.mjs` references actual atlas scan IDs. GLB PBR colors approximate scan means for interchange, with native atlas scan metadata. No third-party model or texture source.

### Bounded fit and evidence

- 1,495 possible mounted design/row pairs; **1,462 pass** conservative OBB-against-OBB tests at a 5 mm positive-overlap threshold versus the extracted original context boxes, with the source backing row excluded. 33 held pairs across 14 rows; 285 rows have all five, 295 have at least one (18,559.7 m² of original face area over those rows). `placements.json` contains source row IDs, cell, owner, original dimensions, world face centre, yaw, scaleY and near counterpart; `fit.json` contains exact accepted IDs and blocker row IDs. Do not emit failed pairs.
- Five local native close/far mesh pairs: finite positions, valid indices, no zero-area triangles, all width/height extents inside the original face, max relief 0.32 m. The assembled cut does **not** move any original solid, cut a room, add a collider or change traversal.
- Both representation tiers separately satisfy the conservative fit test. The actual native mounted Shape buffers for all 295 eligible rows were also built and checked: 730,124 close / 73,020 far triangles, 1,718,632 vertex checks across both tiers, zero envelope violations, relief ≤0.320006 m after world-coordinate rounding. See mount-receipt.json. `validate-loader.mjs` imported every GLB using Three's own GLTFLoader, checked finite position buffers and exact triangle counts. It is an offline import check; no GPU performance claim.
- Complete face budget 2,492 detailed or 250 simplified triangles; conservative fit-passing total across the *whole* ring 730,124 detailed or 73,020 far triangles. Never draw both levels; not all sections are visible at once. Mobile far budget still needs real profiling and might require a face-baked color/normal atlas instead of these extra low-tier meshes.
- Original model extraction pins the actual public release 878defec at game source `049726043ac62e634b1e81867733ae8253763554`, checksum in manifest. Fresh main `04354e3fa60338ec7eea738f8dc48cedbb977d62` reviewed: White Wards tower, paint, location and district cards, native cells, packed reader, roof land and covers are same tree entries. 236 added room cuts and 51 removed roofs all lie outside the expanded context; the new roof code adds a lower Well wash exclusion, outside this region; stream.ts promotes an existing cut to its full dress cover. `compatibility.json` distinguishes the changes. Current runtime mask, painter, frame cost, and camera are not tested.
- The context export is 1,532 existing upright/coarse visible-eligible box fragments inside an actual local source volume (1,509 unique original rows), not an entire playable city. Excludes hulls, nonupright geometry, land, some props, dynamic masks, dressed district meshes, shader-procedural windows and all gameplay. The included matched preview pair uses a subset about the actual ring, same source box geometry, palette and studio lighting for both variants. They are **native model renders, not current gameplay or game shader images**. V3.1 requires independent gameplay review before acceptance.

## Integration

The game's fixed coarse buffers cannot accept 73k extra triangles without updating capacities and layout, so these assets are deliberately not attached to the game. Keep the original stock defaults. Feed the passed mount IDs to `mountWardSkin(s, mount, acceptedIds, tier)` (native Shape). For a GLB asset path, position at `faceCenter`, rotation Y=`yawDeg`, scale (1,`scaleY`,1), select one tier; geometry is relative to original face, +Z looking outward. Atlas/native Shape is the better runtime path.

- Far: tie overlays to the exact **4931 source row** and only when the real cell predicate retains it (not gone, far-eligible for desktop/phone, not hidden by district, not taken by a painter, not replaced by near). Merge modules per cell into dedicated native Shape draw/atlas batches with exact residency and hide/rebuild lifecycle. Do not append blindly to `cityWalls`/Whole preallocated buffers or place an always-on Skyline overlay.
- Near: if a matching White Wards card replacement appears, the corresponding ordinary box may be masked. Rebuild the matched near attachment in tower local coordinates from its actual `nearTowerBox` center/turn and verify the existing row has no arch cuts. The stored near match is attribution, **not fit approval against the fully dressed tower**. Unmatched rows stay unpromoted until the underlying near structure is identified. Do not create doors to the sealed casing. Retain the existing architecture, light/room systems, and unmodified collision.
- Compare current main under ordinary player control from the actual Canyon and Terrace routes, same camera/light/film, then at the near/far transition and a missed landing below the bridge. State live cell/mask/tier and actual desktop+phone frame cost. Current game source and art branch are distinct. No approval as a V3.1 release asset without live proof.

## Reproduction and files

On a pinned **disposable** game checkout with Node 24, Three 0.187 and the public compressed release, set `CITY2_THREE_DIR`, then:
```sh
mkdir -p /tmp/ward-kit
node --experimental-transform-types ./extract.mjs /path/to/pinned/game /path/to/city.gz /tmp/ward-kit
node ./fit.mjs /tmp/ward-kit
node --experimental-transform-types ./check-mount.mjs /path/to/pinned/game /tmp/ward-kit
python ./export_glb.py /tmp/ward-kit
node ./validate-loader.mjs /tmp/ward-kit
blender -b -t 4 --python-exit-code 1 --python ./render.py -- /tmp/ward-kit
python ./compose.py /tmp/ward-kit .
python ./verify-current.py /path/to/pinned/game /path/to/fresh/main ./compatibility.json
```

The compressed context and native model exports can reproduce the matched preview without reconnecting to the main repo. `glb-receipt.json`, `loader-receipt.json`, and `fit.json` record the bounded technical validation. No new standalone city or reconstructed screenshot. The included 01-ring-comparison.jpg is the completed matched full-height geometry inspection; the script can produce two additional controlled views.
