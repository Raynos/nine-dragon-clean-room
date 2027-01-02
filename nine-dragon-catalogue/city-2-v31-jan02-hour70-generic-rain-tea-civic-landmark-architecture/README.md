# Independent civic rain and tea garden architecture

Three complete standalone generic glTF 2.0 environment model designs, authored in freely chosen local metres. They include an open-column copper-vessel fountain pavilion with supported dry basin apron; a four-grade masonry runoff terrace with open central channel, side circulation, dry crosswalks, and a continuous stepped foundation; and a raised long tea-leaf drying loggia with closed pitched roof, suspended static cloth, and shelf braces.

These are visual environment model candidates, not functional engineering plans. No source geometry, gameplay code, placements, original reference images, or third-party materials are embedded. No game collision, source fit, or installed animation is claimed.

All GLBs embed independent PBR base-color, normal and roughness/metal/occlusion textures. The generator and generic mesh/PBR support module are included. Run `python create_models.py` with NumPy and Pillow to reproduce, `python verify_models.py` for standard GLB structure, finite geometry, UVs, normals, embedded PBR and geometric edge pairing, and `python verify_generic_routes.py` for selected actual local triangle clearance and floor contact checks. These checks are sufficient for the stated local roles and are not global nonintersection or safety certification.

Five fixed CPU model views per design were independently rendered against the actual emitted GLB; the numeric receipt is included, not the images. Model-only QA, not gameplay or native engine captures.
