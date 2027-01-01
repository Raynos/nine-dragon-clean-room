# Elevated planted arcade garden – continuous spandrel refinement
This is one independently authored generic environment-art GLB variant of the existing planted arcade family. Not a new design count, not a placement, structural-engineering specification, or source-game integration.

The prior generic arcade kept individual radial masonry spandrel solids and upper pier faces. This refinement uses a continuous closed wall with true polygonal open arch voids; the shallow individually modelled voussoir ribbons are separate surface detail, with no overlapping coplanar pier/spandrel facings. Trees, hedge meshes, lawns and deck remain untouched. Standard embedded periodic PBR maps are byte-identical to the prior generic family.

## Reproduction
Use Python 3 with numpy and Pillow. `python create_models.py` writes one canonical model and local manifest. `python verify_models.py` decodes actual exported attributes, geometry edge parity and PNGs. `python verify_art_roles.py` independently tests both front and rear outside-arch first-face solid rays, real open arches and clear deck/lawn surface samples. `python verify_preserved_geometry.py PRIOR_GENERIC_MODEL.glb models/elevated-white-arcade-planted-lawn-deck.glb` compares actual prior/final canonical float32 triangle attributes outside the changed spandrel volume (only signed zero canonicalized), exact bounds and embedded image bytes.

The art model uses generic metres, independently authored local geometry and PBR. No measurements, metadata, geometry, placement or other data from a game/source project are included. This variant has zero new design families. All image review evidence is intentionally excluded.
