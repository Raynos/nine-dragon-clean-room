# Major hillside circulation architecture art bank

Five independently authored standalone architectural visual-art families for dense, vertically layered streets. Dimensions and local coordinates are freely authored conventional metres (+Y up), not surveyed, derived from or fitted to any source scene. The assemblies are static decorative environment geometry, not civil engineering, collision meshes, navigation or installed city changes.

| Model | Major visual role |
|---|---|
| `offset-dual-scissor-stair-spine.glb` | Two independent counter-running stair lanes on four stacked levels, common turning landings, exposed steel bearing frame and diagonal braces. |
| `hybrid-plank-iron-stone-cliff-route.glb` | Independent timber plank bridge → painted iron stair → broad mineral landing → masonry public steps and upper stone terrace. |
| `curved-grade-separated-road-stair-transfer.glb` | Broad elevated curved road deck, true visible open underside, stone piers, internal paired staircase rising through the open inner radius and a flat upper connection. |
| `double-descent-split-level-terrace-gateway.glb` | Three large stepped street terraces, two opposed oblique stair descents and independent open lower street gateway. |
| `wraparound-corner-gallery-stair-bearing.glb` | Substantial masonry bearing core with three-side open gallery decks, iron brackets, external turned stair and lower public apron. |

Each model is indexed glTF 2.0 binary geometry with embedded deterministic periodic PBR base-color, tangent-normal and occlusion/roughness/metallic textures. Wood, painted iron and mineral palette are independent source-neutral procedural artwork, with broad continuous linear vertex-color mineral weathering and darker damp foundations. Actual binary QA validates finite accessors, positive normal/winding alignment, closed geometric edge incidence, and decoded periodic texture edge equality; components can overlap deliberately, and this is not a global nonintersecting manifold claim. Every discrete staircase tread centre is independently ray-tested from above, with a nominal 1.75-m upward centre-ray clearance after a 0.15-m offset. Selected major public landings and true open undercroft/cross-street routes are ray-tested separately. These sparse-width art geometry checks are not accessibility, engineering, or gameplay navigation certification.

Rebuild with `python create_models.py`, verify `python verify_models.py` and `python verify_art_roles.py`, render actual binary approximate CPU PBR studio views with `python proof/studio.py`. Python NumPy and Pillow required. A consuming scene must establish its actual source placement, existing geography/collision/walk paths, budgets and engine appearance independently. No integration or gameplay claim.
