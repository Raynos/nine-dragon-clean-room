# Three occupied architecture modules

Original independent local-coordinate (metre) occupied shell candidates:

- Narrow cliff housing: three separate stepped bodies, projecting sills and rain noses, different mineral skin and upper roof coping.
- Low shuttered textile house: fixed recessed shutter, exposed roof terrace, separate high rear return with closed glazed bays.
- Angled paired electronics houses: genuine open-front lower workroom with supported deep lintel, separate closed doorway on adjoining occupied tall house, enclosed upper return, two separate roofs.

These are static model design candidates, not source-fitted or installed scene edits. Closed glass and shutter surfaces are opaque PBR assets, not active lamps, actual glass simulation, or interactive doors. Each GLB is independently generated with embedded periodic base color, tangent-space normal and roughness-metallic material textures. Python/NumPy/Pillow generation: run generate.py. Independent geometry checks: verify_glbs.py, verify_all_orientation_coplanar.py, verify_local_role_geometry.py, verify_embedded_pbr.py. The receipts are local geometry and texture QA only; no native runtime, LOD, collision or integration assertion.
