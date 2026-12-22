# Mooncloister — Cloud Terrace Perforated Screen

Original remaster of `balance-cloud-terrace.tiled-wall-perforated-screen`. Its thick six-bay clay tracery is modeled on both faces, with six physical quatrefoil openings, 14 separately modeled fired-clay coping tiles, a rubbed stone footing and eight double-sided blue-green botanical porcelain panels. Nothing replaces a hole with an alpha texture or print. Fixture surfaces use compact original procedural finish maps.

Use one near/mid/far GLB at a time; the existing origin, facing, scale, bay centres and envelope are retained. GLB coordinates are metres, Y-up, garden front at +Z. For a straight multi-panel run, the independently tested spacing is 1.856 m center-to-center (6 mm seam). No scene integration or collider is provided. Separate grounding, backdrop and lighting belong only to proof scenes.

- `source/build.py` regenerates the three GLBs; Python 3 with Pillow. `source/rebuild.py` proves byte identity from a fresh editable source tree.
- `blender -b -t 2 --python-exit-code 1 -P source/native.py` traces native reimports from both faces, verifies glazed-ring seating, and checks a grid of all mixed-tier neighboring meshes for triangle overlap. `source/outline.py` measures shape silhouettes. Set `DONOR_GLB` to the original pinned file (see `placement.json`) to include the honest baseline.
- `GLTF_VALIDATOR=/path/to/gltf-validator node source/khronos.cjs` runs standard format validation.
- With Playwright/NumPy, `ADD_LINE=1 THREE_PACKAGE=/path/to/three CHROMIUM=/path/to/chromium python source/browser.py` imports all exported GLBs into a loopback-only Three.js WebGL2 fixture and captures the images. `source/label_runtime.py` adds a header outside the authored captured pixels. Donor comparison uses the same scene, angles and lighting.
- No donor model, source or texture accompanies this archive. This is a standalone art prototype, not a physical masonry specification, a gameplay obstruction decision or a console certification.
