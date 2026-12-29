# City 2: apartments seen from Night Market

Draft for the **existing** raised apartment mass, stock row 256499. This is not a new building, a gameplay change, or an approved visual improvement. The patch lives here for review; the live game is unchanged.

## What the actual renderer receives

- Runtime source: `049726043ac62e634b1e81867733ae8253763554`, packed release 878defec (SHA-256 in trace.json).
- Native coarse cell `1,3,4`, surface 68, tint 224, own byte 82. Exact native geometry: east x = −152.2, south z = 16.9, y = 192–249.3. The same source row also has a shorter lower fragment in cell `1,2,4` (y = 181–192). It is not the test subject.
- The world-position, normal and tone gates hit exactly two matching coarse box faces in the native mesh audit. Existing roofs, neighboring buildings, gameplay geometry, collisions, and apartment lights are untouched.
- From the stock `v3/market` lens at 1440×900 the 1.1 m courses project to about **6.6–6.8 px**. The 1.15 m vertical breaks project to **3.0–7.1 px**, depending on the angle. Flight is a useful secondary check: its south break projects to only 0.81 px and is attenuated by the shader.
- In the native geometry screen, 261/288 fixed rays across the proposed horizontal bands hit the target first; 27 east-face rays were blocked by existing row 235065. This is a base/land/standing-roof test: no live dressing, GPU, haze, post-processing or final occlusion proof.

## Review the exact existing facade

`market-housing-reveals.patch` affects color only, behind `marketHousing=reveals`. It adds two broad floor-group breaks, restrained darker vertical reveals and a pale parapet on the two stock walls. The material blends in between 135–170 m and does not add texture reads, geometry, or lights. WebGPU offline code generation verified the default and invalid-flag output are identical to stock and that the candidate keeps the vertex shader and number of texture-sampling sites. This is not GPU validation or a frame-time measurement.

Use the original **Night Market** camera from `tools/media/shots/v3.js` (eye 5.6, 228.6, 87.4; heading −90°, pitch −4°, FOV 50°). Capture the same frame and light twice, with the option absent and with it on. Then check Flight and a close traversal. Accept only if the courses read through the actual haze without stripes or shimmer and the close look is unchanged; otherwise keep the flag off. No screenshots of this treatment have been captured.

## Reproduce

On the pinned worktree, with Node 24 and `CITY2_THREE_DIR` pointing to Three 0.187:

    node --experimental-transform-types trace.mjs /path/to/game /path/to/city.gz trace.json
    node --experimental-transform-types shader.mjs /path/to/game baseline.json unpatched
    git -C /path/to/game apply /path/to/market-housing-reveals.patch
    node --experimental-transform-types shader.mjs /path/to/game wgsl.json
    git -C /path/to/game apply -R /path/to/market-housing-reveals.patch

The check scripts use asset-module stubs only for CPU geometry and shader generation. The actual game is not modified by this catalogue commit.
