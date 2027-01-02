# Four complete neighborhood and workroom interior kits

Four independent, complete static old-city interior designs in metres, with embedded base-color, normal and occlusion/roughness/metallic maps.

- Training preparation and lockers: ventilated steel lockers, bottle storage rack, timber bench, rag rail, mirror, extractor, zinc pail, rug, tube lighting and actual open access.
- Neighborhood clinic: old iron cot with built mattress and pillow, standing physically folded privacy curtain, stone trough, enamel basin, waiting bench, storage cupboard, shelf-mounted jars and tube lighting.
- Period radio repair shop: supported timber drawer workbench, old radio receivers with modeled grilles and tuning knobs, electrical storage shelves, winding reel, mounted service panel and handset, overhead and bench lamps.
- Small lacquered shrine: inset red altar cupboard with raised bronze floralwork, cloth-covered table, glazed plant pot, stone waiting bench, carved decorative stone, static candle vessels, mounted picture, overhead lamps and woven rug.

Run `python create_models.py` to regenerate. Run `python verify_models.py`, `python verify_routes.py` and `python verify_supports.py` to validate final actual standard GLB buffer, finite attributes, nondegenerate geometry/UV, outward normals, geometric edge parity, embedded material maps, tested 0.78m clear portal entry, closed exterior walls/ceiling, continuous local floor and 74 actual selected floor and wall/ceiling support contacts. All rooms are deliberately windowless. Mechanical parts, candles and lights are static independent decorative objects; no interactive or dynamic replacement. Assembly solids can touch or overlap at fittings; edge parity is not proof of a globally nonintersecting manifold.

These source-neutral independently generated kits are standalone visual catalog models, not authored-game runtime replacements. Split meshes by visual role and preserve a game's original interaction, furniture collision, wall/portal logic and authored lighting before placement. Model geometry and local unit dimensions are not claims of actual source fit or installed gameplay. No original media, proprietary source, original IDs/world coordinates, or runtime code are included.
