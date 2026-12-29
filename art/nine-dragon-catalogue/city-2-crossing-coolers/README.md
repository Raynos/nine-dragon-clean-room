# 211 m crossing · cooler bank

A fitted art replacement for the **existing** utility rack at the Well/Red Door bend. One design with two detail levels: two refurbished outdoor units on the same steel rack, one with a spinning-fan-style guard and the other with stacked louvers. Copper feeds, cabinet seams and plates separate the two units without extra boxes in the lane. The fan is static; there is no simulation, added lighting or sound.

- Anchor: stock rooftop row **210**, pivot **(97.7, 211, −2.5)**, yaw **296°**, glTF +Y up and +Z front.
- Units remain at x −1.25 / 0 locally; native stock mounting and stock collision remain untouched. The bounding envelope is 3.79 × 1.023 × 0.896 m, inside the supplied rack envelope.
- Near: **2,399 triangles**, 136,468 bytes. Mid: **1,255 triangles**, 74,252 bytes, about **48% fewer** triangles. Mid removes fine rings and reduces louvers; it does not change the outline or install position.
- Both GLBs embed all mesh data, have six PBR material groups, zero external dependencies, and reproduce byte-for-byte. The generator checks referenced indices and nondegenerate triangles. Blender imports and independently draws both exports in the studio preview (near on the left).
- Delivered for integration review. Not wired into the map, collision, nav, interactions or existing city lighting. Preview is a model render, not gameplay.

From this directory, regenerate with Node 24+ and Three 0.187, providing the pinned game root (049726043ac62e634b1e81867733ae8253763554):

    CITY2_THREE_DIR=/path/to/three node --experimental-transform-types coolers.mjs /path/to/game /tmp/coolers

Run preview.py with Blender in background against the asset folder to regenerate the studio render.
