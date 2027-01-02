# Modular industrial and transport render assets

Three standalone local-metre geometry models, y-up. Meshes are fully authored, not billboard imagery. PBR maps are embedded and generated procedurally; no external media required.

- Six-motor pump bank and stepped masonry service ledge (17.6 x 2.1 m).
- Rounded olive stationary freight lorry with wooden stake bed, open tailboard and vented crate load.
- Rock-cut boxing hall with three deep barred openings, ring, seating, lockers and suspended training bags.

The models are static visual geometry only. No collision, physics, animation, engineering strength, world-space placement, application integration or runtime performance guarantee.

Run with Python 3 plus NumPy and Pillow:

    python generate.py
    python verify_glbs.py
    python verify_embedded_pbr.py
    python verify_all_orientation_coplanar.py
    python verify-closed-orientation.py
    python verify-local-support-and-envelope.py

The generator writes local GLBs and an authoring receipt. Validators independently inspect the generated binary geometry, embedded maps, closed directed components, oriented geometry parity, broad coplanarity and local visual support contacts.

Byte-identical rebuild checked locally with Python 3.12.16, NumPy 2.3.5 and Pillow 13.0.0.
