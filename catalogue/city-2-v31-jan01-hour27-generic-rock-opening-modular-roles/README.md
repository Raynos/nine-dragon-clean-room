# Existing rock-home art: modular architectural role scenes

Five same-art optional GLB files with the original complete generic architecture in scene 0 and four independent architectural role scenes each (20 role scenes total). Source-neutral art components only; these are **not 20 new model families**. Use either the canonical original or these optional scene variants. They preserve all original geometry, normal/UV/material/image buffers and original component transforms.

| Role scenes | Purpose |
| --- | --- |
| Left/right mineral retaining bearings | Large opaque side relief and structural facing; can be tailored individually after actual source contact checks. |
| Lower full-width retaining course | Whole original low mineral buttress course, not a new footpath or supported landing. |
| Upper bearing and coping | Broad upper stone structure, coping and terrace-bearing rhythm. |
| Left/right existing service bearings | Complete original side support/ledge art sections; only use on independently verified existing supported access. |
| Left/right entry bearing/drain | Empty approach-safe stone flanks and side drain; actual doorway/lamps/leaf are deliberately absent and must be preserved in source integration. |
| Rain hood/gutter | The large original roof/gutter slab assembly, requiring independently verified source support/contact. |

With a GLTF loader inspect its `scenes` array. `scenes[0]` preserves the full assembly. Each optional scene consists of one identity group node and all original component children assigned to that role. All roles remain in **the original independent generic parent model local coordinates**. The manifest lists the scene index, original component/triangle counts, exact local bounds and an optional generic module pivot. To use a role individually, clone that scene and translate by minus the optional pivot. To reproduce the original generic assembly, restore exactly that pivot or use default scene 0. No source coordinates or source geometry in this package. The module is visual art, not an independent verified structural assembly or collision/nav proxy.

The independent actual binary verifier demonstrates that the original BIN buffer, mesh/material/image/accessor/UV definitions and all original node matrices remain identical. The actual original component partition is exhaustive and disjoint, preserving the original 78,056 triangles and all758 components. Every actual separate role scene was independently checked against the complete original generic local opening/fixture/route clearance guard bounds and 8,112 local rays; zero hits. Only after validating exact existing source physical opening/fixture/route/collision/near/emitter/contact and visibility constraints may an integrator select and adapt these opaque art modules. No whole generic assembly is claimed fitted, no game implementation or deployment.

For an independent integration smoke test, run `node verify-actual-Three-GLTFLoader-role-scenes.mjs /path/to/three/examples/jsm/loaders/GLTFLoader.js`. The CPU-only actual loader check validates all original loaded mesh position/normal/UV/index arrays, original world matrices, material names and clone membership across the default and all four role scenes. The Node image shim reads only PNG dimensions; actual embedded PNG bytes and image integrity were validated separately. This is not native WebGPU rendering. The actual loader test is particularly useful for ensuring scene cloning/reparenting does not remove original meshes from the full assembly.
