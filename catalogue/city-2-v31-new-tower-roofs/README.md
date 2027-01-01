# New Tower / rooftop infrastructure model kit (City 2 v3.1 handoff)

Five **different** reusable model designs for the game's existing owner-2700
New Tower roof strip, at y=465 m, not new skyline buildings. The models use
existing RoofRow units, kind IDs, paint palettes, yaw, seed and coordinates.
Five local, self-contained GLBs with canonical actual roof-row seeds; repeat
placements are not counted as additional models. roof-models.mjs is the
native procedural source and can generate arbitrary original row seeds.

| Design | GLB | Triangles | Main row examples |
|---|---|---:|---|
| Elevated cylindrical water tower | tank.glb | 968 | 637,654 |
| Paired tanks on concrete base, manifold | tanks.glb | 1116 | 645,653 |
| Tin roof hut, door, awning and water drain | hut.glb | 538 | 652 |
| Two-storey rooftop hut, utility lean-to and ladder | two-huts.glb | 1098 | 664,676 |
| Hipped tiled pavilion, beam framework, turned columns | pavilion.glb | 2862 | 644,1742 |

These are mid-distance candidates designed to replace the selected coarse
draw-only roof shapes at meaningful pixel sizes. Native close-detail assets are
already present and should remain untouched, as should the original physical
solids, mission clearance, standing/covered filters and rooftop navigation.
catalogue.json records exact original/current rows, individual model AABBs
against native near + coarse envelopes, per-row input/output triangle counts,
and proof that all nine are on the existing source roof strip. One local GLB
per design; all GLBs opened with Blender and retained the expected indexed
triangle counts and local bounds after glTF-to-Blender axis conversion.
glb-validation.json records these imported-file checks.

The roofs are authored into the native city at startup (early.ts) and
coarse roof solids go to cell meshes (stream.ts). The native close overlay is
ordered separately (roof-near.ts, roof-shapes.ts). **Do not globally swap
all coarse roof parts with the new models.** The supplied local shapes and
recipes are an opt-in handoff, not a game patch. The far path needs a narrow
per-row render-only replacement plus an explicit mesh/draw reservation budget
and admission/cover checks. Until an actual game-capable host confirms
screen coverage and live frame cost, keep stock behavior. A render-only
replacement can be keyed by exact row tuple, not by globally reused palette
number or approximate building coordinates. A near-stream handoff should
suppress the custom mid tier whenever the original close details are live.

Review images compare native stock far-eligible roof solids against candidate
model geometry at the same nine actual coordinates, with the source packed
city support mesh (123 coarse parts from owner 2700 and adjacent owners)
unchanged. These are **offline scene renders**, not game captures, actual game
lighting, streamed district dress or visibility proof. Colors are a compact
approximation of native palette/Shape colors. The camera is an inspection
camera and is not claimed as a route/game camera. The new native mesh recipes
are smaller than original detailed shapes but larger than far coarse boxes;
see actual aggregate triangle budget in the receipt. Five distinct model
designs; nine candidate instances; no integration claim, no change to gameplay.

## Reproduction

Use disposable source checkout 049726043ac62e634b1e81867733ae8253763554,
the public packed city payload pinned by hash in catalogue.json, Node 24,
Three .187, current raw src/zone/city/roofs/878defec.json and (where
available) the verified current admission receipt. Set CITY2_THREE_DIR to the
actual installed Three package. current-admission.mjs can reconstruct the
current card gate from public Git tree and verified raw blobs. No git mutation
required.

    node --experimental-transform-types build.mjs /path/to/pinned/game /path/to/city.gz /tmp/roof-renders /path/to/current/878defec.json /path/to/current-admission.json
    python export_glb.py /tmp/roof-renders /tmp/roof-models
    blender -b --python render.py -- /tmp/roof-renders /tmp/roof-models
    python compose.py /tmp/roof-renders /tmp/roof-models

## Verified current v3.1 scope

The selected exact row tuples survive latest verified main
04354e3fa60338ec7eea738f8dc48cedbb977d62. Loading all 181 current card
definitions and native standing() through verified public Git blob hashes
(593 source dependencies) proves 3,123 currently admitted rows out of 4,283;
all nine targets and all 33 rows in the regional preview survive. Across
the current city, there are 581 admitted rows of these five native families:
317 single tanks, 56 paired tanks, 164 huts, 39 stacked huts, 5 pavilions.
This is **potential reuse**, not 581 new assets or tested replacements.

The original far-eligible roof subset in this region is 1,272 triangles,
the proposed test grouping is 13,250 (including unchanged rows). This is
not certified for global deployment or live frame time. Do not inflate it to
all 581 matching rows. Actual view-scale selection and renderer budgets are
required first. The five models remain separate art handoffs.

For these offline path-traced comparison previews only, exact coplanar
intersections of native coarse boxes get a stable draw epsilon below 8 mm
in Y to prevent Cycles self-occlusion triangles. This does not change the
model geometry, source row transforms, collision, or candidate GLB files.
The epsilon is deterministically the same for the same coarse box in both
arms. No game renderer output is asserted.

## v3.1 plan link

This kit addresses the V3.1 graphics-plan instruction to cover the whole
buildings, roofs and reverse views inside and outside dressed streets and
to preserve a readable middle-distance and distant bearing while above the
block. It is a narrow art candidate supporting the height/flight and
readable roof-pattern work, not the separate New Tower forty-floor service-core
or locked story-address work. See:
- docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3.1-graphics-PLAN.md
  (construction priorities, far-above-the-block criterion, V11–14).
- docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/BUILDINGS.md (preserve the forty-floor
  New Tower sequence and locks).
- docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/HEIGHTS.md and COST.md for actual
  traversal and measured transitions before accepting a mid-distance tier.

All nine candidate local AABBs are entirely inside the union of the native
close/coarse AABB (0 m exterior overhang in every tested row). The nine
candidate meshes have 12,626 triangles compared with 35,546 native detailed
triangles for those rows, a 64.5% reduction relative to the close-detail
geometry. This is an AABB fit and native mesh test, not mesh-vs-world
collision certification or rendered-pixel acceptance.

The checked inspection lenses are 46.9 m (overview), 43.8 m (opposite
approach) and 108.7 m (distance). Projected candidate AABB heights range
105–241 px at the first and 28–63 px at the furthest inspection. These
are geometric rectangles, not visible-pixel measurements and not the
cameras used by the live game. The native Shape path keeps the existing
interleaved surface/tint attributes; batching those in a single mid-tier
cell mesh is preferable to mounting hundreds of separate multi-primitive
GLBs. GLBs are self-contained interchange assets and source proof.

To batch a chosen set in native code, initialize makeRoofModels with Shape,
turned, KINDS and the roof palette constants BARREL/TIN/WALL/CLOTH/TILE/of
from their existing modules. Create one new Shape, call draw(shape, row)
for each accepted row tuple, and use whole(shape.build()) to produce native
interleaved buffers. draw returns false for other kinds. local(kind, seed)
returns the authored local Shape geometry used by the GLB exporter. The
visual integration agent should keep the old far solids as a safe fallback
outside the new layer's controlled residency and visibility bounds.
