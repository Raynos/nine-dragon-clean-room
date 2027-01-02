# Twin suspended-room towers and open industrial hall

Two original standalone architectural assemblies in local metre coordinates.

- **Twin unequal thin occupied slabs and three stacked enclosed suspension rooms:** two distinctly high occupied shafts, three separate enclosed crossover-room tiers, a central mineral spine and deep glazed facade bays. The warm window materials are fixed, opaque PBR glazing proxies, not live lamps or glass simulation. Independent roofs on both unequal shafts. 
- **Asymmetric open industrial longhall, perforated sheet roof and raised clear clerestory:** open-sided 25m-long trussed architectural shell around an unoccupied central aisle. Removable-looking sheet sections are authored as fixed panels with seven actual roof holes and full structural framing; no moving components or machinery.

Self-contained binary GLBs include independently generated local periodic base color, normal, roughness and metallic texture maps. Build with Python, NumPy and Pillow: `python generate.py`; QA: `python verify_glbs.py`, `python verify_all_orientation_coplanar.py`, `python verify_local_role_geometry.py`, and `python verify_embedded_pbr.py`.

These are complete local architecture art candidates, not a gameplay patch or a rendering of a particular installed host. No game collision, true body openings or source aperture mapping is asserted.
