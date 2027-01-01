# Optional content-addressed shared image bundle

For standard glTF 2.0 binaries with embedded PNG/JPEG images, pack canonical and far-detail models into external glTF geometry buffers and one content-addressed shared image library. Every original geometry buffer view/accessor, original image byte, material, mesh, node, sampler, texture, and scene description is checked against the original. No compression or re-encoding of images, no geometry approximation, no additional design count. No guarantee of GPU texture deduplication (a renderer must cache textures at its own material/color-space level) or runtime performance. The tool is deliberately fail-closed for unsupported extensions and sparse accessors.

`python bundle.py --output <empty-directory> <canonical-models/*.glb> <far-models/*.glb>`

The output contains standard `models/*.gltf`, geometry `models/*.bin`, shared `textures/*`, and `bundle-receipt.json`. Serve the whole output as a directory or package it intact, retaining relative URIs. Canonical embedded GLBs remain independently usable and authoritative. The included receipt validates these ten previously created art model files, not ten new designs. A game integrator still establishes actual source placement, collision, route, visibility and runtime budgets independently.
