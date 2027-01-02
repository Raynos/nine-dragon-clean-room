# Four static modular architectural designs

Four independently designed, source-neutral metre-scale, Y-up GLB models with local origins, complete closed positive-volume component meshes, hand-authored relief and procedural embedded base-colour, tangent-space normal and roughness/metalness maps.

- Three-storey dark mineral façade veil with closed recessed glazing, staggered lowered blinds and projecting sill courses. For a dark, unlit elevation treatment.
- Complete salt-worn jade-tile and rose-plaster utility house with closed barred windows and service door, a stationary fixed red wheel, and flat roof/cornice.
- Monumental three-part timber partition with sealed board seams, true double-door opening and distinct clear bearing slots. Moving doors, supporting piers and story actors remain separate.
- Long fixed riveted service runway with real open grating, support cross ties, rails, clear ends and stationary peripheral equipment foundations. Moving mechanisms are explicitly excluded.

These are independent generic architectural model candidates, not a site-specific bind, collision replacement, live game installation or engineering certification. No coordinates, proprietary source geometry, story logic or external bitmap assets are included.

Run python generate.py to reconstruct all four binary GLBs. The scripts verify_glbs.py, verify_embedded_pbr.py, verify_all_orientation_coplanar.py, and verify_local_geometry.py verify actual GLB contents, map wrap seams, coplanar surfaces, and local openings/closed surfaces independently. Python requirements: numpy and Pillow. All QA is local geometry/material QA only.
