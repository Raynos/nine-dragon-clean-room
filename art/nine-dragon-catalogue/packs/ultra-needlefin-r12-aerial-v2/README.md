# Needlefin R12 — Rooftop Co-op Aerial

Original remaster of `rooftop-town.tv-antenna`. An architectural game prop with eight swept paired rods on cast saddles, a forked two-rail reflector, an original enamel maker's plaque, four physical downlead clips and a basalt tripod shoe. Distinct sloped visual profile with clear air between rods. Functional dimensions, RF behaviour and construction are **not** represented.

- Keep the existing donor ground origin, rotation and scale. GLB is Y-up metres. Import one detail tier; source is adjustable Z-up metres. It has no gameplay, physics/colliders, electrical function or animation. Light, staging plane and environment are preview only.
- `python source/build.py` regenerates near/mid/far GLBs with Python 3, Pillow and DejaVu fonts. The compact procedural zinc/enamel/basalt and maker plaque are source-owned. `python source/rebuild.py` regenerates exact bytes in a clean temp directory.
- `blender -b -t 2 --python-exit-code 1 -P source/native.py` verifies geometry, actual clear blade bays, base placement, eight saddles, four cable clips and open-profile positive controls after native reimport. Include the original near asset as `DONOR_GLB` to verify exact fit against the pinned original. `source/outline.py` gives mesh-only silhouette downsample.
- Validate format with `GLTF_VALIDATOR=/path/to/gltf-validator node source/khronos.cjs`. Playwright/NumPy: `THREE_PACKAGE=/path/to/three CHROMIUM=/path/to/chromium python source/browser.py` loads Three.js WebGL2 and the final exports on loopback. Add `DONOR_GLB` for the matched comparison; `source/label_runtime.py` adds headers above the captured pixels.
- No donor assets ship in the ZIP. This package is standalone art, with no device, game or console performance certification.
