# Five original 3D city architectural volumes

Generic source-independent architectural models in metres, with complete 3D forms and separately closed component geometry. They follow an aged dense-city industrial/utility visual direction with warm minerals, faded brick, deep green and slate metal. The models do not include any existing game source files, identifiers, actual-world source positions, extracted triangles, textures, route/collision definitions or installed placements.

| Design | Generic use |
|---|---|
| Multi-tier rooftop water/service plant | Rooftop equipment cluster and pump-house volume, three integrated tank forms, grounded support feet, utility deck and enclosed walls. |
| Deep exterior corner-return arcade | Multi-storey building volume with real arched ground arcade, recessed upper apertures and masonry side returns. |
| Three-storey industrial ventilation block | Actual large recessed louvered banks, industrial walls and roof duct housing; full side and rear volumes. |
| Multispan covered market roof hall | Large open-sided hall volume with multiple corrugated roof sheets, real lattice beams, supports and open side mouths. |
| Stacked building service annex | Stepped set-back service-shell volumes with real recesses, utility pipe banks, layered material bands, side walls and rooftop housing. |

Run `python build-five-city-volume-systems.py` to generate the GLBs (NumPy and Pillow). Run `python verify-actual-glbs.py` to independently decode the emitted binary meshes, validate oriented manifold topology, UV/normal arrays, embedded maps and node transforms. `generic-model-manifest.json` and `independent-actual-GLB-QA.json` record the real model-family and instanced geometry counts.

Five standalone design families, not five installed city objects. No physics, engineering certification, game runtime, source fit, gameplay, navigation, texture residency or far-tier integration claim. For distant use preserve true silhouette, aperture rhythm, color/material groups and through-openings while reducing sub-pixel trim and roof corrugation density. Actual source-specific LOD and source placement are separate integration work.
