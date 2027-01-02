# Two complete traditional wet-room and household interior models

Two independently generated complete static local-metre designs, embedded standard PBR GLB (base color, normal, occlusion/roughness/metallic):

- Traditional coopered bath and laundry room: true hollow elliptical timber stave bath and round wash vat, metal hoop bands, stone trough/bench, raised laundry rail with physically modeled cloth, shelf-mounted glazed jars, zinc pail, mirror and lamp.
- Compact brass-bed household: supported brass bed frame, actual closed raised patchwork quilt, mirrored wardrobe, clay cooking hearth with wok, folding-table visual, kettle, furniture, period television on its own stand and a true rear window opening with timber framing and curtains. The exterior city is not included.

Run `python create_models.py` and independently run `python verify_models.py`, `python verify_routes.py` and `python verify_supports.py` for standard binary validation, edge parity, finite positions/normals/UV, material seam checks, actual local envelope/door/continuous floor and ceiling, and selected support witnesses. Window slots are actual open physical apertures; no transparent or fake background plane. Static independent visual geometry only, not any live game scene or original interactive collision replacement. Components can touch/overlap at joins; geometric edge parity is not global manifold proof. Preserve original runtime doors, collision, actor and interactive equipment. No proprietary source, original IDs/world coordinates, or original artwork included.
