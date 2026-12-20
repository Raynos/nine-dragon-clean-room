# Nine Dragon worker flat – original procedural asset set
Scale: 3.40 m W × 4.00 m D × 2.65 m H, floor origin at room centre. Blender Z-up; glTF automatically converts to Three +Y up, forward opening at +Z. This is an independently authored room study (not a capture from Nine Dragon gameplay).

## Scene composition
- Room shell: worn plaster/jade dado; narrow louvred window with actual nearby building, slats, wires. Painterly urban interior / compact affordable flat.
- Bed module: 1.1 × 2.19m; padded mattress, parametric cloth with draped hem and stitched channels, pillow, wooden headboard and under-bed storage. No external model.
- Desk module: 1.22 × 0.67m; working-height table, three-drawer block, stool, shelves, stacked books and open ruled notebook, mechanical fan (guard, hub, blades), shortwave radio with antenna, tea storage.
- Kitchen module: 0.59 × 1.62m; countertop, cabinets, ceramic splashback, sink (separate rim and recessed basin), tap, two burner rings, kettle, two cups.
- Service dressing: electrical conduit, iron riser/clamps, hanging cloth, pegrail, painted skirting.
- Exterior module: opposing built facade and actual cables, not an image behind glass.

## Native integration mapping (not implemented yet)
The pinned Nine Dragon `v2/src/look/kit.ts` defines `Kit.define(name, ModuleDef)` with true-scale `size=[width,height,depth]`, `full(tier,variant)`, optional `lod(tier,variant)`, `variants`, `lamps`. Candidate separate names:
- `interior.workerflat.shell`, `interior.bunk`, `interior.study`, `interior.kitchenette`, `interior.service`, `interior.window-near`.
- Use near-only interior content to elaborate the tin projection in `v2/src/look/modules.ts`'s `bay.room`; its existing 1.05–1.45m projecting front is not a 4m deep room. Align a new room behind it rather than stretching geometry into street collision.
- Populate authored room cell(s) and existing engine collision/nav volumes in `v2/src/look/city.ts:dressNow` only after an explicitly designated doorway/room and stair landing exist. Keep gameplay exits/quest ids authentic.
- Native authored materials use the kit's custom vertex/instance attributes; converting these models with ordinary PBR requires separate material records and verifying WebGPU + WebGL2; never assume dropping GLB in the kit works. Preserve source code as canonical; split asset by module, merge each repeated material, add simplified distance proxy (silhouette/soft emissive window and furniture blockout only). Far facade uses existing `bay.room` LOD.
- Keep small radio/book/cup/fan details in near cells, optionally use `Part.small` to omit tiny details from reflection. Separate navigational collider boxes for cabinet and bed; clear gap ~1.56m beside bed and kitchen; roughly 0.87m where bed and desk overlap, before navigation margin.
- Needed proof after integration: 1440×900 gameplay captures, 402×874 phone DPR2 + 874×402 landscape; walk room, reverse view, occlusion and queue settled, cut to adjacent cell; compare budgets and window parallax.

## Authoring
`blender -b -t 2 --python build.py -- --render` produces three actual camera views.
`--glb` optionally exports raw geometry. Blender procedural material noise is source-only; GLB material/UV/lighting reconstruction is required for visual parity.

## Version history / reproducibility
- V1: `build-v1.py`; `worker-flat.glb`; `01-doorway.jpg`, `02-desk.jpg`, `03-bed.jpg` initial independent proof. Open ceiling visible in doorway shot; not final style.
- V2: `build.py`: closes ceiling/front wall, adds doorway trim, wall calendar/postcard, woven mat, scuff detail, outlet and radio cable. Render 1440×900 with `--preview` (Cycles single 1440×900 view) or `--render` (Cycles). Run `--glb --modules` to export a joint scene and independently loadable material-batched subassemblies at the common origin. Reposition subassembly using its bounds if used in another room.
- Asset provenance: all geometry, shaders and prop details are original procedural content authored for Wildshard. No external textures, character meshes, game-ripped assets or external licenses. Source is provided for Wildshard to adopt under its own repository policy; no third-party licence acceptance or public release performed.

## Review findings / next real asset work
- V1 photos are visibly under-polished: simplistic clean plaster, similar book forms, broad cloth undulations, exposed open shell, and Cycles sampling noise. V2 closes the shell and adds a little life, but these are working prototypes, not AAA acceptance.
- Next highest-return work: atlas real author-created edge wear and numbered handwritten packaging/labels; add fabric crease hierarchy around mattress corners and rumpled pillow seams; place irregular personal possessions (tea, receipts, utility bill, brush, keys), garment hanging with garment-specific cut/sleeve geometry; add neighboring balcony depths, signs, AC cage and window interior light in true geometry. Bake procedural surfaces into small packed texture atlases for native lighting parity, or convert them to existing native material attributes.
- Portable V2 validation: 103,756 triangles, 59 primitives in full scene; seven module files total 4,233,748 bytes (see manifest exact per-file values). No native frame-rate, UV atlas, walkability, or gameplay certification claimed.
