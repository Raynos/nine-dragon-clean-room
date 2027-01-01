# Pedestrian and utility architecture

Five original generic complete architecture assemblies, model-local units in metres, glTF 2.0 binary. No external textures, existing game geometry, source identifiers or existing-world placement data. Materials and texture maps are original procedural assets, embedded in each GLB. Each complete assembly uses separately closed reusable indexed component meshes and positive transform matrices. No physics/navigation or runtime integration is claimed.

| Design | Intended generic use |
|---|---|
| Three-storey perforated switchback access tower | Open entry and two physically modeled flights per floor; stair landing modules, slatted outer enclosure and support columns. |
| Five-level external access utility wall | Tall existing-city style utility wall with recessed vent bays, real layered mass/jambs, alternating exterior landing modules and guards. Adjacent access stairs are separate. |
| Cliffside cantilever terrace platform | Wide pedestrian deck, paving, deep structural diagonal supports, plinth anchor plates and parapet railing. |
| Vented rail-service portal wall | Tall service corridor wall; open passage, layered tile and mineral masonry, recessed louvers, outer utility pipes. |
| Three-tier pedestrian undercroft gallery | Stackable open public gallery, structural decks and columns, rear perforated infill, guardrails and undercroft supports. Adjacent floor-to-floor access is separate. |

Generate with `python build-city-pedestrian-utility-assemblies.py` (NumPy and Pillow). Verify the actual exported binary files independently with `python verify-actual-glbs.py`. The manifest and independent binary QA record actual instanced triangles and component-node counts. Model family count is five, not 1,521 distinct meshes or installed placements. The art is prepared for further source-specific fitting, LOD/performance review, and runtime validation.
