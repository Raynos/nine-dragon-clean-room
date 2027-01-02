# Four independent architectural equipment systems

Four original local-coordinate, independently generated modular GLB models with physically textured PBR materials and coherent construction.

- Monumental riveted scenery freight portal and fixed overhead load beam. Closed freight doors for display, not a usable doorway or simulation rig.
- Wide coffered timber service ceiling bay with conduit and hanging lamp carriers. Closed upper boards and visible underside.
- Broad stepped radial weather crown with painted sheet sector panels and service antenna plinth. Weather crown only, not a tower or arbitrary skyline building.
- Twin louvred industrial vent house with open annular fan face and deep service shell. Fixed display geometry, not a simulated motor.

Each is one distinct model design; all texture maps are independently generated and embedded, with no external dependencies in the GLB. The source-authoring and independent QA programs require Python, NumPy and Pillow. Build with `python generate.py` and run `python verify_glbs.py`, `python verify_all_orientation_coplanar.py`, `python verify_local_role_geometry.py`, and `python verify_embedded_pbr.py`. Independent proof files document binary geometry, repeated deterministic export, conservative broad coplanar exterior overlap, local ray tests and material texture seams.

These are generic source-neutral art candidates. No gameplay placement, runtime performance, collision certification, level-of-detail tiers or integration is asserted.
