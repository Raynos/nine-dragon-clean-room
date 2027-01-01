# Major transport and fixed civil architecture

Five independently authored generic model systems for use as source-neutral modular art in existing dense city architecture. These are standalone visual model designs, not source-game locations, new skyline placements, integrated source-fit replacements, or functioning vehicles/mechanisms. Units are metres; Y up. All five include multiple genuine geometry materials, procedurally authored textures (base color, tangent-space normal, metallic/roughness), closed component meshes, true architectural openings and meaningful mounting structure.

**Total:** 5 actual distinct GLBs · 64,488 indexed triangles · 7,743,408 bytes. All exact model SHA256 values unique. Prior model prototypes are not counted.

## fixed-aerial-transit-headframe-and-boarding-saddle.glb
Stationary cable-transit departure headframe: tapering I-section legs and diagonal bracing, genuine hollow sheave rims/spokes, bearing axles and open raised boarding saddle with sheltered rear waiting edge. No moving cabin or rope route.
8,104 triangles · 272 closed authored components · 8.48 × 12.13 × 11.05 m (X,Y,Z) · SHA256 `185d4cd668e9554828bd154d83cde8bdfbec4d8b8b6e4bbd0086c0348bee45af`.

## open-track-overcross-and-steel-stair-tower.glb
Open-track overcross: actual continuous clear-span structural deck, four masonry piers outside intended rail envelope, 34 individual stair treads with aligned open entry, refuge and guard rails. Explicit open track/stair/refuge generic local clearance.
10,496 triangles · 424 closed authored components · 21.72 × 9.49 × 16.48 m (X,Y,Z) · SHA256 `bdd3c95f77c3149131691ca51f7835f1fbc018c0f2f5f89a569ee667492dd292`.

## industrial-cast-wheel-bearing-portal-and-headrace.glb
Large industrial cast wheel within weathered massive masonry portal: genuine two annular iron rims, spokes, angled bucket vanes, shaft and bearing trestles. Independent radial stone-to-wheel envelope clearance; no claim of simulated operation.
10,324 triangles · 407 closed authored components · 15.7 × 14.76 × 7.18 m (X,Y,Z) · SHA256 `b4592c7116a6f1507051c2d2d0450949f92041b7af651f3ad085e4735490ae66`.

## covered-cargo-transfer-quay-cantilever-loading-bay.glb
Fixed covered cargo quay: heavy stone counterforts and diagonal cantilevers, open central transfer edge, raised mineral paving, real long roof ribs and large unobstructed freight-loading lane. No moving lift or source water/ferry.
8,448 triangles · 330 closed authored components · 22.35 × 9.2 × 9.18 m (X,Y,Z) · SHA256 `7e2e3400efb0f57d1717136f6bd81c6e896ecc77e736a39849b29613ba5c0d72`.

## cliff-fixed-heavy-utility-collector-and-bracket-spine.glb
Cliff-mountable heavy collector spine: dual-height rows of large conduits with genuine bent tubes, pipe coupling flanges and physically separate bolted saddles and deep compression brackets, open inspection strip. No source utility connections or civil route.
27,116 triangles · 413 closed authored components · 23.88 × 13.93 × 7.82 m (X,Y,Z) · SHA256 `09eab8b63d8c5ab2b240a4d543de9362d992671d691080d9150a6a67717a67c0`.

## Actual binary checks and design limitations
Independent standard GLB binary parser verified finite indexed positions/normals/UV/color, aligned face normals, texture triples, valid embedded 192×192 image data, actual bounds and SHA equality. Authoring verifies closed positive-volume components; the assembled meshes are deliberately independent contacting structural parts, not boolean unions. Broad grouped same-direction axis-aligned coplanar triangle overlap diagnostic found zero groups >0.035 m² at 0.005 m² individual cutoff and 0.015 m² minimum triangle area. Generic-local-clearance proof independently checks actual exported triangles against local transit/boarding/cargo/inspection envelopes (SAT), full sheave tower-member and wheel stone-portal radial clearances, and generic conduit flange separation. These are not source-game collision reenactment, navmesh, animation, installation, source fixture guards or mobile performance validation.

## Reproduction
Run `python generate.py` and `python verify_glbs.py` from this directory with NumPy and Pillow. No real source data, existing game model geometry, source coordinates, external textures or model files are used. Asset integration requires exact role fit, original physical/route/opening/fixture protection, and camera validation.
