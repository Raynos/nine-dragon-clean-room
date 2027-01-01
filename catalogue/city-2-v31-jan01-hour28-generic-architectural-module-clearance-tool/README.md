# Portable generic module clearance preflight (geometry ONLY)

No original source data is shipped. This is a conservative optional helper for the integrator: read actual candidate GLB scene triangles, apply a caller-provided external affine transform, then compare every complete indexed candidate triangle against independently supplied protected oriented boxes. Potential conservative triangle-bound contact is HOLD (including touching and expanded epsilon). **A clear result is never permission to install**. The caller must prove its own original source authority and separately verify original near/fixture/household/door/window/emitter/collision/nav/route/contact/terrain and camera visibility requirements. No native game, performance or structural engineering proof.

CLI:

`python check-module-clearance.py --glb path/to/candidate.glb --spec caller-owned-protected-volumes.json --output candidate-preflight.json`

The caller spec contains:

- `expectedGenericGLBSHA256`: actual candidate file SHA256.
- `genericSceneIndex`: explicit GLTF scene index, 0 default whole art or the manifest's intended role scene.
- `callerProvidedRootTransformRowMajor`: positive-determinant 4x4 external transform in row-major nested matrix arrays.
- `callerAuthorityReceiptSHA256`: caller's independently obtained source authority receipt digest (the tool records it but **does not verify authority**).
- `requiredCallerSemanticRoles`: explicit roles the caller says are mandatory, e.g. original-physical-opening, original-fixture, original-door-lamp, original-navigation-route. The tool rejects missing required roles, but does not know what other roles exist or are missing in the real source. Caller must determine all.
- `callerProtectedVolumes`: every caller-owned actual protected oriented box with unique `id`, `semanticRole`, `callerProvidedVolumeFrameRowMajor` (local-to-world positive 4x4), local `min`/`max` xyz and optional nonnegative `clearanceLocalUnits` xyz to widen the guard. These dimensions/frames must originate from validated real source, not the generic module's visual opening, assumed building dimensions or inferred source geometry.

Return code 2 = HOLD possible triangle-bound contact; 0 = supplied conservative bounds clear only, all other source proofs required. No geometry mutation or file network write. The output records actual triangle count, candidate world bounds and the number of potential overlapping actual triangles and example generic art node names for each supplied volume. Example generic positive/negative tests use **synthetic caller transforms and generic template-local volumes only**, never actual protected source records. The selftest runs all28 role/default scenes each of ordinary modular and static modular actual GLBs (56 positive examples), plus five deliberately blocking entire-model synthetic volumes (five expected HOLD failures). All actual tests passed. Requires NumPy.
