# Five independent rock-home exterior art systems

Standalone, freely authored local architecture for weathered mineral cliff dwellings. These are original generic art assets, not recreations of an existing building, not fitted or installed game geometry. The design bank intentionally contains empty through-opening / fixture clearance volumes. It is intended to be tailored only to verified existing physical opening and access roles by an integrator.

| Model | Art role |
|---|---|
| tiered-mineral-rock-opening-bank | Layered mineral relief, squared ashlar repair and stepped coping, around an entirely empty opening |
| side-anchored-rock-opening-service-ledge | Side-supported service returns and aged steelwork, with reserved central opening and route |
| cut-face-terrace-bearing-rock-relief | Thick, faceted rock/stone bearing banks, structural terrace relief and empty central aperture |
| tall-paired-rock-home-retaining-frame | Vertical mineral support frame and stepped masonry ledges around continuous empty opening band |
| rock-home-entry-rain-canopy-drain-frame | Rain hood, drainage posts and side mineral piers around an empty entry clearance, without new central landing |

All GLB v2 assets contain generated embedded repeatable base color and tangent-space normal PNGs, metallic/roughness factors, independent analytical closed component geometry, positive TRS scene transforms and explicit +Z front. Dimensions are generic local metres, freely designed for each independent assembly; they are not measured source geometry. No external textures, URI dependencies, source model meshes, source coordinates, source owner identifiers or game records. Mesh seams remain visible deliberately at masonry joints. Texture coordinates are projected at physical generic local metre scale instead of stretching one texture across differently sized components; each node can be grouped by an integrator after preserving its UV mapping. The models are visual art only, not collision proxies or verified structural engineering.

## Exact generic-local checks

The generic-model-manifest.json records each actual canonical binary hash, bytes, authored model description, geometry triangle/component counts and generic local bounds. Run python verify-actual-glbs.py, python verify-local-opening-clearance.py, and python verify-actual-mineral-textures.py alongside the GLBs. The checks independently decode binary buffers, transforms, mesh topology, embedded textures and generic local opening guard volumes. Each actual triangle is tested against conservative protected local opening/fixture/route bounds; probe rays independently check actual empty local volume. This is a generic design clearance test only, not a source collision, navmesh, actor, gameplay, full path or native runtime verification.

## Integrator constraints

Do not replace or invent doors, window panes, lamps, light emission, room identities, fixtures, access routes or unsupported landings. Determine actual existing physical openings and access/fixture/contact/emission guards first, and only then adapt individual opaque art modules outside those guards. Do not paste a whole generic model wholesale into a source role or treat the generic opening dimensions as source authority. Even the entry canopy and ledge variants need validation against the exact existing entry / support / clearance / collision / route; never add a floor or landing on unsupported terrain. Preserve all original near details and authoritative far silhouettes, collisions, source shadows and route clearances. Actual source fit tests must precede any deployment.
