# Black Streets structural art: native gorge envelope

V3.1 reference: docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/DISTRICTS.md, Black Streets; audit priority #46 (inhabited vaults / exposed upper storeys). Source SHA: **1ff66fe307719e5b73676a0d892389c37bbbfe28**. This is a replacement candidate for the **existing** built gorge, not a new district, skyline building or catalogue of standalone props.

| Distinct native model | Existing placements |
| --- | ---: |
| Board-formed/recessed pier structure | 21 |
| Gallery slab with recessed girder and joisted soffit | 133 |
| Inhabited paired-door bay with shopfront-like layered material construction | 96 |
| Stone vault arch with broader structural ring | 9 |
| Folded plate/steel I-girder end dam | 2 assemblies, 316 panel segments and ten crossbeams |

### Source and integration
black-streets-gorge.patch changes only src/districts/black-streets/gorge.ts. It does not turn the candidate on in shapes.ts. Existing calls banks(far, phone) and wells(far) remain byte-for-byte stock. For a dedicated desktop inspection build, apply patch and change those calls to banks(far, phone, !phone) and wells(far, !phone) respectively. Keep mobile and default stock until GPU timing / actual screenshots / walkability checks pass.

Real source frames, turns, existing floor elevations, 21 fixed pier footprints, four exact corners for 133 gallery slabs, actual existing rear bay widths, original arch opening curves and two dam panel formulas remain grounded in gorge.json. Scope downstream beyond east bay 14 and west bay 15, arch index 16 onward; no replacement at the first playable street, its upper street, Sinker House, Sinker return, or drain-stair opening. Original doors and aperture centres are maintained. Rear bay wall relief is behind the old canopy projection; it does not turn the nonplayable shells into navigable rooms.

### Proof
verification.json: actual native Three.js Shape, stock/patched-default/opt-in. Default geometry digest matches stock exactly. All 585 per-placement vertex checks within their own stock envelope, zero indexed triangle winding/normal mismatches on all candidate groups, full merged gorge AABB unchanged, and all 1,076 existing light/solid rows unchanged; lamp/pane/board records unchanged. 79,554→125,604 triangles across the whole far gorge batch, **+46,050** (+57.9%); desktop prototype only. Unchanged original gameplay source and light/solid data are not proof of runtime collision, renderer performance or PS5 quality. No new art assets fetched externally. placements.json records 585 source-anchored design applications/segments (not 585 unique models).

### Reproduce
Set CITY2_THREE_DIR to installed Three.js directory. Use Node 24 (--experimental-transform-types). Prepare isolated checkout at SHA, apply patch into an isolated copy of gorge.ts; do **not** change main or the original full game:

    node --experimental-transform-types inspect.mjs /path/to/exact-source stock /tmp/bs/stock
    BLACK_GORGE_PATCH=/tmp/bs/gorge-candidate.ts node --experimental-transform-types inspect.mjs /path/to/exact-source stock /tmp/bs/patched-default
    BLACK_GORGE_PATCH=/tmp/bs/gorge-candidate.ts node --experimental-transform-types inspect.mjs /path/to/exact-source candidate /tmp/bs/candidate
    git -C /path/to/exact-source show HEAD:src/districts/black-streets/gorge.json >/tmp/bs/gorge.json
    python verify.py /tmp/bs . /tmp/bs/gorge.json
    blender -b -t 2 -P render.py -- /tmp/bs stock gorge final
    blender -b -t 2 -P render.py -- /tmp/bs candidate gorge final

    python compose.py /tmp/bs 01-black-streets.jpg

Source-native far-gorge geometry is cropped to triangles touching 163–253 m in world z only for inspection framing. The identical chosen inspection eye is [-89.5, 26.3, 182.0], looking toward [-109.4, 36.8, 221.0] with a 77° horizontal FOV. This is a deliberate gorge inspection camera, not the V3.1 player-camera screenshot. Offline Cycles rendering uses identical camera, lighting, atlas-mean scan colours and procedural proxy wear; it does not use the real game materials / lighting or engine. It is not an in-game capture.
