# Dragon Gate: cast-enamel lantern sewing machine

An upgrade to the existing "Sew the last seam" model in Lantern Skins, not a new interaction or room. The model is authored in the game's own Shape builder. Apply the included patch to the pinned game source and use `?lanternSewing=cast` to see it. The switch is deliberately opt-in and reaches all 12 authored uses of the existing sewing setup; start visual review at Dragon Gate before considering wider adoption. This catalogue commit does not change the game.

The refit uses dark green cast enamel, a spoked bronze flywheel, a top-mounted spool with an actual thread path, nickel face and throat plates, and feed slots. It preserves the 0.400 × 0.190 m machine footprint and adds 5 mm in height. The new body is 1,684 triangles versus 260 stock. The machine node is static; no new moving object or gameplay rule.

**Comparison:** [stock vs. cast-enamel](compare.webp) shows both native meshes with the same studio camera, light and cloth state. This is an isolated model render, not a screenshot or proof of the live game's materials. The scan-based materials are approximated.

**Placement and tests:** `src/districts/dragon-gate/indoors.ts`, room `lantern-skins`, action `do`; existing world mount (23.2, 254.2, 105.1), facing −π/2. On runtime pin `049726043ac62e634b1e81867733ae8253763554`, default and invalid-option builds are byte-identical to stock. Mesh-array hashes match for the needle and all 30 cloth pieces, and the recorded transforms, visibility, counts and sounds match across 858 native CPU gameplay ticks. Drawing visuals were checked in isolation only. Still review in room under its real light, checking the 38° lens and portrait adjustment, needle/cloth clearance and the thread's readability.

## Reproduce

With Node 24 and `CITY2_THREE_DIR` set to the Three 0.187 directory:

    node --experimental-transform-types check.mjs /path/to/game /path/to/output stock
    git -C /path/to/game apply /path/to/lantern-sewing-cast.patch
    PREVIEW=/path/to/preview node --experimental-transform-types check.mjs /path/to/game /path/to/output
    blender -b -P preview.py -- /path/to/preview
    git -C /path/to/game apply -R /path/to/lantern-sewing-cast.patch

The two output directories must exist. Neither generation path requires running a game server. Blender is used only for the isolated comparison, not for the native model.
