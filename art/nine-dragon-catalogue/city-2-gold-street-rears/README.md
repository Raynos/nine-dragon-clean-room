# Gold Street rears / existing city façades

> **Use the [worker-aware patch](../city-2-gold-street-worker/) for any actual game comparison.** This original patch was validated only in the isolated geometry harness; the real worker does not inherit the page query. The material and geometry study below is unchanged.
Pinned city source: **049726043ac62e634b1e81867733ae8253763554**. This is an opt-in A/B for **two existing facades**, not new towers, scenery or a global distance change.

Across the gap from Hanging Village, directly behind the existing roofs, the Gold Street back walls already have staggered bays and projected rooms. The trial draws three shallow, stepped masonry drip courses on the upper floors, with old jade or ochre glazed edges. They give the façades readable horizontal division at distance, rather than putting small props around every window. Sub-house widths, parapets, roof height and pane positions stay the same.

![Matched test of the two present building façades, not gameplay](matched.webp)

| Pinned wall seed | Endpoints x/z (metres) | Stock → trial triangles | Original panes |
|---|---|---:|---:|
| 1780 | (−166.92, −108.74) → (−167.18, −95.94) | 3,424 → 3,604 | 60 |
| 1626 | (−167.58, −95.90) → (−167.83, −89.01) | 1,550 → 1,640 | 27 |

The other ten façade calls were identical. All 87 panes on the two changed walls retained positions, dimensions, room indices and lighting. Existing triangles and their attributes, returned lighting solid data, hang requests, scene pane/lamp records and geometry bounding boxes also match stock. The 270 triangles are emitted into the existing wall shape; there are no additional light sources, prop uploads, collision edits or intentional draw batches. This does not measure a live renderer or prove that the bands read from the actual player camera.

## Run the A/B

Apply gold-rear-ab.patch in an isolated worktree at the pinned main. The authored Hanging Village district is the only caller that passes the option. Capture the same zone/hanging-village recipe with and without gold-rear-control=courses. First verify a camera that actually exposes these façades; the move/occlusion camera and residence state matter. The stock build does not need the switch, and the patched build defaults to stock behavior. Keep this isolated until that in-game comparison is possible.

## Reproduce the local proof
Set CITY2_THREE_DIR to the game's installed Three.js folder, then use Node 24:

    node fetch-pinned.mjs
    mkdir -p overlay
    cp -r src overlay/
    (cd overlay && git apply ../gold-rear-ab.patch)
    for arm in stock off on; do node --experimental-transform-types prove.mjs "$arm"; done
    node verify.mjs
    blender -b -t 6 --python-exit-code 1 --python render.py
    python board.py

The harness runs the pinned across(), facade(), drawHouse(), wallWith() and Shape paths against the real window seeds, exporting native shape positions, indices, UV, tint and other attributes. It records the hang calls rather than rendering their meshes, and stubs unrelated roof/yard dress, loading and shader work. The preview uses a neutral approximation of scan mean colors and window materials with identical lights and lens in both arms. **No screenshots here were captured inside the live game.**
