# Tall exterior architecture

Five independent standalone exterior architectural studies, with complete closed model parts, weathered metallic-roughness PBR materials, actual sculpted profiles and normalized UV coordinates. These designs are made in arbitrary generic local dimensions; they are suitable as art-bank studies, not preplaced level replacements.

| Model | Design | Triangles |
|---|---|---:|
| tapered-four-leg-oxide-mast | Tapered steel lattice with four load-bearing chords, X-bracing and mineral footings | 11,232 |
| four-deck-suspension-bracket-bank | Four-height cantilever support bank, vertical suspension members and triangulated brackets | 3,776 |
| carved-elliptical-stone-arch | Elliptical stone arch with open passage, sculpted true voussoirs, jade bands and recessed stone piers | 4,368 |
| riveted-industrial-hall-frame | Industrial hall skeleton with I-section frame, high roof trusses and separate inset metal cladding | 22,624 |
| stone-ribbed-bridge-fascia-bank | Two broad existing-style masonry side banks with real open support spaces, articulated ribs and bronze edges | 6,944 |

Total 48,944 indexed triangles, approximately 3.02 MB across all five actual GLBs. All closed component shells have positive volume and outward normals; all textures/materials are embedded core GLB data without external dependencies.

To regenerate these standalone generic assets, run `python generate.py` with Python 3 and NumPy installed. The independent binary-level inspection is recorded in `independent-standard-glb-proof.json`.

The design bank is source-neutral art. Level integration requires preserving real authored openings, adjacent existing geometry and gameplay structures; the model bank alone is not a replacement instruction.
