# Two architectural families (two GLBs)

- `models/complete-open-curved-cane-and-emissive-paper-canopy.glb`: an independently authored giant open canopy; two separate identity-transform mesh nodes, `Cane structure` and `Warm paper panels`. 20,660 triangles. All raw component geometry/accessor bytes and material/texture/image data preserved verbatim, including emissive strength extension. The paper and cane are still individually selectable. No gameplay/collision data.
- `../v2/models/full-timber-walkthrough-deck-and-cross-trestles.glb`: an independently authored complete board-and-support assembly, 728 triangles.

The release contains no extra component model files. Run `python combined/build_release.py` to regenerate original independent components in a temporary directory, merge exact binary chunks, validate semantic parity, and write only the two release GLBs. No external source content or original game data included. Origin and transforms are unchanged. Exact packing, component bytes, source-neutral build inputs, standalone welded component validation and independent Blender two-node import verified. Models are local metres, Y-up.
