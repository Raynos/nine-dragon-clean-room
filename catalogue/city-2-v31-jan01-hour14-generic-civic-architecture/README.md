# Five independent original civic architectural silhouettes

Original standalone full 3D standard binary glTF models. Generic freely designed local dimensions; no source-game geometry, identifiers, cameras, exact placements, or source code. All geometry and embedded albedo/normal maps come from the included analytic generator, and all repeated closed components are separately instanced in the model hierarchy.

- Monumental three-flight stair plaza: massive stone terraces with actual stepped structure and connected broad landings, integrated gardens and elevated portal.
- Three-tier open arcaded public terrace: open colonnade decks, receding layered platforms, connected exterior flights and raised roof pavilion.
- Four-storey hanging garden court frame: actual open central void and independent asymmetrical planted terrace decks, alternating transverse footbridges, steel framing and rooftop trellis.
- Stacked balcony theater masonry volume: deep original masonry building with open/recessed entry portal, stacked projecting bowed balconies, guard and support geometry, decorative crown.
- Long ceremonial double-eave roof arcade: independent true swept roof volumes, repeated ceremonial pillars, structural brackets and open raised walkway.

Use Python 3, NumPy and Pillow to run `python build-five-civic-architecture.py`, then `python verify-actual-glbs.py`. The binary validator decodes actual positions, indices, normals, UVs, matrices and embedded PNGs, tests each reusable mesh's welded manifold closure and positive volume, and verifies original GLB node matrix TRS decomposability and no external paths. Multi-component architectural assemblies are not boolean-union watertight solids.

Optional CPU-tested generic Three.js static opaque batching: `batchOpaqueStaticInstances(root)` preserves all original matrix instances while reducing repeated mesh-node objects. Run `node verify-static-batching.mjs /absolute/path/to/three.module.js` to rebuild actual binary GLB position buffers and node/material relationships into Three.js CPU objects, execute the helper, and verify all original matrices and transparency. Initial final binary set: 5,752 mesh nodes to 92 actual CPU mesh objects, all 5,752 transforms remain represented, maximum float32 element error below 1e-6. This is not a measured GPU frame-time or rendered parity. Engine integration, physical collision/navigation, LOD and scene-scale performance remain untested.
