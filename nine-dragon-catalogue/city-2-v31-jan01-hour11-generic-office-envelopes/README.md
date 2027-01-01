# Five architectural envelope modules

Five independently authored, complete, closed office-envelope studies for use as a modifiable 3D art bank. The design vocabulary is recessed curtain-wall panels, rhythmic steel mullions, copper or bronze spandrels, and mineral/stone bands with restrained blue, jade and warm reflections.

| Model | Complete design | Triangles |
|---|---|---:|
| ribbed-tall-slab-envelope | Slender, vertically ribbed office mass | 31,920 |
| recessed-arcade-office-podium | Broad recessed podium with stone and bronze floor bands | 21,228 |
| staggered-office-tier-envelope | Mid-height tier with varied pane grouping and deep copper bands | 15,180 |
| four-tier-setback-office-tower | Four complete successively recessed office masses | 56,640 |
| deep-band-office-crown | Wide upper-envelope section with strongly articulated floor bands | 8,640 |

The five standalone GLB 2.0 files contain indexed triangle surfaces, outward normals, normalized unsigned-short UVs, vertex RGB variation and embedded standard metallic-roughness PBR material definitions. They do not depend on external textures or project-specific scene bindings. The five files total 133,608 triangles and about 3.1 MB.

To reproduce, run `python generate.py` in this directory with Python 3 and NumPy installed. The independent standard GLB inspection results are in `independent-standard-glb-proof.json`.

These are generic authored assets, not replacements already placed in a scene. Integrators should retain existing game-specific windows, physical structure, apertures, collisions and navigation where required; a full envelope model is not automatically appropriate as a whole-object replacement.
