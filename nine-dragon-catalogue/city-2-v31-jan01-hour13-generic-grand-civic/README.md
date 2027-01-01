# Grand civic architecture

Five independently authored standalone major architectural assemblies for a reusable art library. All local dimensions and geometry are freely authored; none are level placements or original source model data.

| Generic model | Distinct architectural design | Stored indexed triangles | Node-expanded render triangles |
|---|---|---:|---:|
| monumental-circular-colonnade | Tall circular stone column ring with glazed ceramic plinths and bronze/steel collars | 5,568 | 66,816 |
| tall-timber-nave-screen | Large vertical timber screen, true open doorway, dressed stone jambs and horizontal structural tie beams | 15,492 | 15,492 |
| layered-jade-gold-eaves | Two complete independent bowed glazed-tile eave skirts with real sculpted ridges, gilded edges and red fascia | 16,448 | 16,448 |
| radial-stone-bronze-cornice | Open annular monumental stone and bronze façade trim ring | 1,424 | 34,176 |
| suspended-timber-deck-boom-bank | Broad timber platform with angled booms, backstays and actual hanging ropes | 10,200 | 10,200 |

Totals: 49,132 stored indexed triangles, 143,132 node-expanded render triangles, 3,334,684 bytes in five actual GLB 2.0 files. The column ring and radial cornice reuse standard shared mesh nodes; repeated scene instances are not extra model designs. All component shells have actual positive volume, outward normal/winding checks, embedded PBR materials, vertex color and normalized unsigned-short UVs. No external textures/resources or source-specific metadata.

Run `python generate.py` with Python 3 and NumPy to regenerate the independent generic assets. `independent-standard-glb-proof.json` records direct actual binary checks.

These are independent model assemblies, not complete buildings or activated source placements. The eaves are open skirts by design; the central roof of a real building is separate. Integration must preserve actual existing level openings, structures, gameplay/collision and fixtures.
