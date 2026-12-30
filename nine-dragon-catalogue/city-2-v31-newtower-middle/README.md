# New Tower 2700 — middle housing / six original courses

**Pinned source:** 977ced6e4e7b61dfa7da2e5b0990efd216524ace. Native packed release 878defec, SHA-256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. This is a source-fitted art experiment, not an installed remaster, live GPU game result, or console performance claim.

![Exact native source view, matched stock and candidate CPU comparison](01-newtower-middle-native-wide.jpg)

## Existing district ownership, rather than new buildings

All 210 middle-level New Tower housing pieces, group 2700, are addressed by exact active piece index, stable piece ID, original row, cell, oriented center/half, rotation, stock paint phase/tint/pitch and source signature. Current native extraction independently verifies every signature from the preceding queue and records 629 current source dependency blob hashes; all 210 are desktop and phone FAR eligible. Native joinMesh supplied every original face position, normal, paint coordinate and owner byte. Six actual original courses at centers 333.708, 345.125, 356.542, 367.958, 379.375 and 390.792 m have 35 housing blocks each. All 840 upright sides were enumerated and the 210 +Z outward source sides selected (no other side reached the three-pixel admission threshold in this lens). Original 20,302.75 m² outward surface; no new tower shell, silhouette or floor plan.

The art direction is a continuous architectural vertical sequence using robust coarse concrete girders, slate-recessed jambs, weathered ochre and muted celadon fields. Five distinct geometry/material systems fit the original course heights and column orientation, not five recolors. Every relief is inward, held within the original owner plane and never creates a new aperture. Broad colors supplement the actual window/fixture identity only where the protected mask permits.

| Course system | Exact native outward faces | Accepted geometric fits | Safe inward pockets | Pocket footprint (m²) |
| --- | ---: | ---: | ---: | ---: |
| 01 terraced concrete sill – deep horizontal slab apron | 35 | 22 | 38 | 100.15 |
| 02 paired cast coffers – twin cast relief with shallow crest | 35 | 22 | 36 | 182.77 |
| 03 folded celadon panel – asymmetric deep plane with fold | 70 | 35 | 52 | 257.00 |
| 04 grooved ochre pilaster – deep vertical stepped shadow channel | 35 | 20 | 31 | 168.11 |
| 05 recessed copper cap – canted recessed slope | 35 | 19 | 35 | 146.65 |
| **Total** | **210** | **118** | **192** | **854.69** |

The other 92 selected faces have a material candidate with their stock geometry (35 held after the two current camera tests found edge disagreements (27 at Hanging Village; eight additional at Golden Mills); the others did not meet the relief guard). All 630 opposite/flank side faces and original roof/floor/other pieces remain stock. Five actual fitted exemplar GLBs and all exact per-face replacement meshes, world vertices, UVs, normal and source identity are supplied. Every representative GLB is spatially different; five normalized geometry hashes and every indexed vertex/triangle normal verified, finite bounds and zero degenerate triangles. Blender 4.3.2 successfully loads all five. **10,138 additional triangles** and 240,236 B estimated incremental unpadded native geometry storage across the existing cells, not a measured Whole/GPU reservation.

## Keep source window and household identity

Current authoritative worker archive register revalidated by root at the exact pin: all 22 compressed address shards byte-identical, 30 register files equivalent modulo source pin/dependency count, 603 exact current register source dependencies. 4,169 stock closed addresses across 390 registered owner faces on these source pieces; 2,088 matched to the selected outward planes. The nominal native facade phase uses 3 m storeys and (paint.as-64)/12 from the existing code; no White Wards phase-80 assumption. Native source thrown/wakes and tower washOf determine identical source household pane identity and lamp data in both CPU model arms. Guard union protects nominal aperture, shutters, balcony, pipe, cooler, washing, hood and matched actual archive window/fixture/walk bays. Reserve full worker fixture/walk bays plus 0.15m.

**1,618,075 protected sampled texels immutably held**, 431,915 opaque texels modified on approximately 4,275.38 m² (material area overlaps geometry pocket area; do not add). An independently computed continuous-plane rectangle check proves zero intersections over 8,191 nominal, archive aperture and fixture/walk comparisons on 192 final accepted pockets. This is an analytic source-fit check, not a live shader derivative proof. Source shader now has additional glass, stains and reflected/emissive components that this proxy does not reproduce.

### Exact current authored source camera evidence

Matched stock/candidate native source depth raster at zone/hanging-village previously settled native SpringCamera. Same camera was independently re-settled and confirmed bit-identical on current pin. Eye [-177.402344798,360.469353490,-126.721157431], target [-167.499664111,357.685891470,-109.569211350], FOV 52°, 1280×800. 146 real stock source frustum cells, 795,366 original triangles; the selection covers 30,053 of 30,066 original first-visible middle housing side pixels. Correct actual FAR stream admission from source hero feet/CellStream, not merely camera distance.

Changed by at least 8/255: **6,268 of 1,024,000 frame pixels (0.612%; 20.9% of targeted original exposed pixels as a ratio)**. 698 same-owner first-hit geometry displacement pixels, all five shape families visible. 144 owner/edge transitions, all associated with selected geometry. A high-resolution crop exposes the middle courses and shows the stock/candidate changes. All 23,740 stock protected pixel RGB, lamp and geometry values preserved exactly; zero substantial unrelated-context RGB changes. Render is honest native-source CPU diagnostic, NOT gameplay. The category seam across the target course boundary is an approximation artefact (the selected faces use more specific exact mask textures than unrelated context). Existing GPU shader and dynamic scenery/district layers, game exposure, sky, actors and gameplay are not present and must be compared separately before installation. Do not infer PS5 aesthetic sign-off.

### Independently checked second authored route: Golden Mills

Same previously settled authored current source camera, eye [149.837617838,467.75,-159.879638815], target [149.837617838,467.75,-139.879638815], FOV 52°, 34 stock source cells, 116,835 original triangles, 1280×800. The first unchanged candidate geometry trial revealed 11 protected screen pixel mismatches on eight exact source IDs. Those eight were held at original stock geometry, in addition to 27 earlier Hanging Village holds. Both views rerun against the final combined candidate, and **both passed**. Golden Mills sees 18,563 selected native original owner pixels and 63 source owner faces, 4,115 RGB changes >=8/255 (0.402% of frame), 622 same-owner source geometry differences, all 14,440 protected pixel RGB/lamp/geometry unchanged, 58 owner transitions. Final 210 candidate faces and physical placements are the same across both cameras. Neither photo is a current gameplay screenshot.

![Golden Mills, second exact native source camera](03-newtower-middle-golden-mills.jpg)

![Five representative physical source geometry profile comparisons](02-newtower-middle-profile-inspection.jpg)

## Reproduction

From this package folder, set CITY2_THREE_DIR and CITY2_NODE_MODULES to compatible exact native dependencies. Script input paths: GAME_PIN, CITY.GZ, QUEUE.GZ (576 exact source queue), HANGING_LENS.json (prior native exact source rank file, camera reverified current), and CURRENT_REGISTER (current same-release address shards). Working directory must be separate WORK; create it first.

```sh
node --experimental-transform-types extract.mjs GAME_PIN CITY.GZ . WORK QUEUE.GZ HANGING_LENS.json
c++ -O3 -std=c++17 raster.cpp -o WORK/raster
WORK/raster WORK/scene.bin WORK/stock.bin 1280 800 -177.40234479813813 360.4693534895098 -126.72115743136382 -167.49966411072242 357.6858914703085 -109.56921134962872 52
python select-faces.py . WORK
python build.py . CURRENT_REGISTER WORK
python append-candidate.py . WORK
ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 1280 800 -177.40234479813813 360.4693534895098 -126.72115743136382 -167.49966411072242 357.6858914703085 -109.56921134962872 52
OPENBLAS_NUM_THREADS=1 python shade.py . WORK
python validate.py .
python validate-fit.py . CURRENT_REGISTER
blender -b -t 2 -P validate-blender.py -- .
python prepare-detail.py . WORK
blender -b -t 2 -P render-detail.py -- . WORK
python compose-detail.py . WORK
```

Only append once after fresh extraction. camera-hold.json is the final union of both source-lens hold lists. Raw scene and raster buffers not published.

### Runtime handoff constraints

The GLB texture represents the source-derived CPU review mask only; **do not mount it as replacement live shader color**. New vertices have continuous original phase and paint coordinate; native packed per-vertex coordinate is a byte, so rounding subdivided vertices would shift original windows. native-coordinate-handoff.json.gz records original face plane origin, tangent, width, original coordinate span, owner and phase. Reconstruct continuous prior paint coordinate in float from dot(P-originalPlaneOrigin,alongUnit) * (hi-lo)/sourceWidth + lo, invariant under inward normal movement. Preserve stock paint kind/phase and original mask, actual lighting and aperture records. Revision must stay strictly far-tier and owner-gated with unchanged near, collision/egress and source footprint, test current native worker and GPU capacity/derivatives in the real game. No main or runtime change made here.


Second-view reproduction: run extract.mjs with the exact Golden Mills lens file into a separate work dir (fresh scene.bin) and compare the 840 source faces with the first extraction, which must match exactly. Use the existing final selected source data and GLB/fitted arrays. Link the first fit face-*.npz files into the second work dir (they encode identical source plane color/mask) and run append-candidate.py, raster and shade.py with camera parameters from that work dir's camera.json and its geometry IDs. Both source camera render receipts record exact target counts. The native binary scene and raster buffers are disposable.
