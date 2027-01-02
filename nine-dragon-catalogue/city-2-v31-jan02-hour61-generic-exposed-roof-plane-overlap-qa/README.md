# Read-only upward roof overlap audit

A deliberately narrow actual geometry QA diagnostic for static, source-neutral glTF binary models with a single identity mesh node. Python 3 + NumPy; no GPU. Material labels are read from the supplied GLB. Does not edit a mesh.

```sh
python roof_overlap_audit.py model.glb --out local-overlap-report.json
python roof_overlap_audit.py model.glb --roles roof-roles.json --out focused-report.json
python test_roof_overlap.py
```

For an explicit actual roof role scope, provide a SHA-bound JSON mapping: `{"glbSHA256":"...","roofTriangleRanges":[[0,12],[30,42]]}`. Ranges are zero-based half-open true stored triangle ordinals in GLB primitive order. At least one triangle in every admitted pair must belong to the selected role. The other can be an intersecting wall cap or support. Unselected geometry still participates in occlusion.

Only upward surface triangles with normal Y >= 0.5 are overlap candidates. Candidate planes must coincide to 50 micrometers at all six vertices after a small plane-bucket neighbor screen. Projection is local horizontal XZ, and positive pair overlap threshold is 1e-7 m². Exact shared edges, opposite-facing contacts and separated levels are not counted. A bounded independent vertical ray checks the clipped overlap centroid and inward vertex samples against every actual nonvertical scene face, distinguishing exposed top-down collisions from hidden joints. This is a sampled conservative roof-like surface diagnostic, not exhaustive visibility or raster equivalence; very narrow or unusual slopes/near-tolerance bucket boundaries can be missed. Reported area is pair-summed projected area, not unique union or screen pixels. Positive exposure is potential z-fighting (especially across materials), not proof of actual gameplay artifact. Explicit role input does not determine architectural intent or detect open holes. No sparse/normalized/interleaved accessors, transforms, instancing, multi-node, degenerate triangles, alpha/occlusion material semantics, or game/collision claims.

The synthetic actual-GLB test suite checks positive overlap, edge-only contact, hidden support, separated faces, pitched overlap, opposite-facing contact, exact scope exclusion/inclusion and same-material overlap.
