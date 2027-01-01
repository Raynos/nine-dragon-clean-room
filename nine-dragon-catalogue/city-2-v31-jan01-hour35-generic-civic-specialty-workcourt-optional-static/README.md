# Two optional ordered static draw-mesh organization alternatives

Same independently authored source-neutral canonical art. The two strongest alternatives for potential mesh submission reductions relative to standalone GLB byte growth:

| Complete model | Canonical mesh occurrences | Ordered static mesh occurrences |
|---|---:|---:|
| Twin shadow-screen court | 376 | 98 |
| Ceramic tile imprint and repair workcourt | 980 | 538 |
| Total | 1,356 | 636 |

These are **same two designs** (full unchanged geometry), not lower-detail LOD, original game assets, source-fit assets or installed gameplay. Actual GPU draw calls and FPS have not been measured. Rendering each opaque indexed primitive independently in a single pass before culling would mean 720 fewer potential submissions (53.10%). The two standalone variants total 8,100,220 bytes, compared with original canonical 5,309,296 bytes.

Canonical models retain named editable component transforms. Ordered static variants bake transformed world position, normal and UV to float32; merge only consecutive opaque primitives with the same material into indexed mesh runs. Original global material and triangle-attribute submission order, material records, sampler and all original embedded texture PNG bytes are preserved. Independent protected local route and opening boxes tested separately. No guarantee about target runtime draw sorting, shadow passes, occlusion/culling, or lighting is claimed.

Rebuild from adjacent `generic-architecture` with `python build-full-static-variants.py`. Two inputs are explicit source-neutral names. Verify indexed triangle attributes and order via `python verify-full-static-variants.py`, local guard volumes via `python verify-actual-static-local-clearance.py`, and opaque indexed primitive occurrence counts via `python verify-actual-renderable-primitives.py`. Optional Three GLTFLoader CPU verifier accepts a path to the installed module. Visual checks compare actual independent GLB geometry at identical fixed analytical CPU camera angles; not native gameplay.

Repository integration: the canonical sibling bank is `../city-2-v31-jan01-hour35-generic-civic-specialty-workcourt-architecture/`. For generator reproduction, copy or symlink that immutable bank to the adjacent name `generic-architecture` as expected by its generic helper. Use a separate working checkout; do not replace the canonical files.
