# Five independent civic and industrial architecture prototypes

Five original, source-neutral, complete standalone GLB model designs for a broad
urban architecture catalogue. These meshes use newly authored generic local
dimensions and analytic geometry, along with original generated 128px repeat
PBR color and normal textures embedded in each GLB. No game source assets,
source IDs, external texture files, transformed original meshes, or actual game
placements are included in this generic package.

| Model | Visual purpose |
|---|---|
| Stepped thermal court | Six tiled water troughs, broad ascending steps, stone approach and supported elevated arcade |
| Dye wash sluice court | Asymmetric raised hanging galleries, stone sluice, independently visible fabric racks and working decks |
| Open radial civic terrace | Open semicircular tiered stair/seating banks, actual radial aisle treads, decorated rear support wall and arcade |
| Four-level printing veranda | Stepped masonry and timber four-storey workshop, switchback stair shaft, individual printing press beds and open sides |
| Circular updraft firing rotunda | Annular brick kiln, real openings and open smoke flue, elevated radial loading gallery and aligned steel shell trusses |

Meters, right-handed Y-up glTF 2.0. Each GLB imports independently; no
extensions, external URI, or authored topology dependency. Component meshes
are closed and instanced by ordinary scene nodes. Independent actual exported
binary decode verifies finite positions, normal/UV and index data, closed
oriented nondegenerate positive-volume meshes, embedded PNG, exact node
transforms, and full world geometry bounds. All full-model Local bounds and
actual triangle/byte counts are in the manifest.

The static batch helper is optional and groups identical opaque mesh/material
instances after ordinary GLB import. The independent CPU verification loads
actual positions/node matrices and confirms same instances; this does **not**
measure GPU performance, lighting, normal or transparent render parity. Do
not use these studio models as collision meshes without separately authoring
collision/navigation hulls. Open sides roofs and high-detail rooms are for
inspection; no source game integration, camera/performance benchmark, or
exact source placement is claimed. Original game route, camera, physics,
near actors and shaders are not touched by these models.

Reproduce: Python 3 with NumPy/Pillow, `python build-five-public-industry-systems.py`,
then `python verify-actual-glbs.py`, and optionally
`node verify-static-batching.mjs /path/to/three.module.js`.

## Revised generic route-geometry preflight (V5)

This revised set supersedes the matching prior visual-only prototype design
variants; there are still exactly five independent design families, not ten.
The upper thermal court connector, local wash stairs/landings, radial half
treads, publishing switchback clearance and firing-gallery stairwell openings
were corrected as true model geometry. The independent current-binary local
floor/overhead test observes 345 predeclared vertical rays across 13 intended
generic routes, zero missing/lower floor and zero overhead intersections within
1.8m above expected tread; minimum finite measured clearance is approximately
3.14m. This is a local vertical ray geometry check only. Human capsule/head
clearance in motion, slope/riser gameplay policy, horizontal obstacles,
collision hulls and source-game navmesh/integration remain unverified.
