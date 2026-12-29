# Crossing 211: east hut shutter trial

A shallow two-leaf louvred service shutter and sill on the **existing solid west wall** of roof row 263 (90.3, 211, 0.7), looking east toward Red Door from the pavilion. It makes a dark piece of the wall read as a fitted object without opening a hole, adding a room, changing the roofline or admitting light. Existing coarse body, doorway, porch, roof, wiring, vents and west hut remain as they were. This is not a claim that the shutter seen in the staged shot has been identified; this is an attach-point trial on a verified built wall.

- Patch source base: 049726043ac62e634b1e81867733ae8253763554; original city 878defec. The later V3 docs commit does not change these source paths.
- Desktop off by default. Apply the patch locally and use ?crossingHut=shutter. The page includes an explicit flag only for its rooftop detail request; the worker does not read the URL. Invalid flags, phones, washing and the other stock huts are unchanged. Far geometry is untouched.
- Real worker request and response were exercised in Node with transferred native geometry buffers. The tested near cell includes three roof rows and grows from 3,122 to 3,422 triangles. The hut adds 300 triangles over its 2,434 stock details. Prefix arrays, stock behavior versus the unpatched worker, nearby hut, phone and washing were checked. Every new vertex stays within a 0.122 m thick exterior wall band.
- Isolated renders, if present, use native geometry and approximate colors. They are **not** new gameplay frames, a route clearance result, or evidence of improved distant towers.

![Matched stock wall and trial shutter model renders](comparison.webp)

## Reproduce

From Node 24 with dependencies, set CITY2_THREE_DIR if needed. For a baseline use BASELINE=1 on a clean pinned checkout and pass the checkout and baseline output paths. Then apply crossing-hut-shutter.patch to the pinned checkout and run:

    node --experimental-transform-types prove.mjs /path/to/game /tmp/proof.json ./baseline.json

Use RENDER=1 and write the proof inside a publish subdirectory of your render workspace to export models.json one directory up. Run Blender with render.py in background and pass that workspace after --. Compare the actual east/west and bend cameras in game before merging; check the west-face framing and cover priority under normal movement.
