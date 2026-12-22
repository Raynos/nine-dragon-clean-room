# Rainbank 19 — Open Eave Corner

Original standalone remaster of `rain-works.gutter-corner-kit` from Mist Reed Arcade. A curved, double-walled quarter-turn gutter segment with open ends, rolled metal lips, four seated hangers, two seam bands, and a small original exterior enamel maker mark. It is intentionally empty. No liquid surface, gravity forces, hidden channel lid, or flooding simulation.

Use the same canonical transform, endpoints and facing; source is Z-up metres and GLB is Y-up metres. Choose exactly one detail tier. Both real sockets remain open at all tested donor cross-section samples. The archive ships this static art only. Integration, collisions, hydraulics, engineering or console certification are excluded. Preview ground and illumination are not in GLBs.

- Python 3, Pillow, and DejaVu fonts: `python source/build.py`. `python source/rebuild.py` rebuilds all outputs byte-identically.
- Run native reimport metrology with `blender -b -t 2 --python-exit-code 1 -P source/native.py`. Set `DONOR_GLB` to the pinned old real file for exact checks. `source/outline.py` reports measured reimported silhouettes.
- Activate standard validation via `GLTF_VALIDATOR=/path/to/gltf-validator node source/khronos.cjs`.
- `THREE_PACKAGE=/path/to/three CHROMIUM=/path/to/chromium python source/browser.py` runs the delivered files through Three.js WebGL2 in a loopback-only stage. Provide pinned `DONOR_GLB` to render the old and new from the same camera. `source/label_runtime.py` adds proof labels outside the captured pixels.
