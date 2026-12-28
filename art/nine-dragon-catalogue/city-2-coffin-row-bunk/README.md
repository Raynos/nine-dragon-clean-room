# Coffin Row / Upper-road bunk A/B

One existing home, not a new room: rack 45, middle row, right cell. This is the ordinary packed bunk beside the high-road stop, **not** a playable climb or Chow's doorway. Its own-paint bed stands at (−86.809107, 159.42, −105.593160), with its half-curtain unchanged in position at (−85.729272, 160.23, −105.574311).

![Model comparison with source geometry and atlas, not gameplay](matched.webp)

The trial rounds the existing pleats, adds a narrow hem and recesses the worn front sill by up to 4 mm. It uses the original cloth print, rods, room opening and exterior dimensions. Only two front sill faces of the bed are rebuilt. This is a subtle close-up refinement, **not a visual upgrade for the distant city or a default replacement**.

- Two existing close meshes: 378 → 982 triangles together. Their 10- and 28-triangle alternate forms, total 38, did not change. The room's near batch grows by 604 triangles; no additional draw batch.
- Executed the real rack placement, packed decoding and mesh-building code from main at 049726043ac62e634b1e81867733ae8253763554. The opt-in changes two draws; the other 699 rack draws and transforms match. All six expanded far buffers, including UV/tint/normals, hash the same as stock, and the disabled switch matches stock. Market render and materials are stubbed in the Node harness.
- Isolated contact check: the cloth still intersects the same sill region that it touched in stock; it does not add contacts on other original bunk faces. No claim about avatar collision, game-camera visibility, price of rendering or runtime lighting. The comparison uses the native WebP atlas in an isolated preview material, not in-game captures.

## Reproduce

Set CITY2_THREE_DIR to the installed Three.js directory used by the pinned game. Run these commands with Node 24 from a writable copy of this folder:

    node fetch-pinned.mjs
    cp -r pin overlay
    (cd overlay && git apply ../rack45-ab.patch)
    node decode.mjs
    node refit.mjs
    node threshold.mjs
    node --experimental-transform-types native-parity.mjs
    python clearance.py
    for arm in stock off on; do node --experimental-transform-types batch-proof.mjs "$arm"; done
    node verify-batches.mjs

To render the matched fixture, convert the pinned Coffin Row WebP atlas to atlas.png, then run Blender in background with render.py, followed by board.py. The images are isolated QA. For a real test, apply the patch in an isolated worktree at the pin; start the actual game near coffin-row/stop and aim specifically at the middle-right cell of rack 45. Compare loads with and without coffin-bunk-control=rack45, not a global toggle. Keep this opt-in unless the difference is worth the geometry in real corridor views.
