# Eight original chromatic opaque architecture substrate materials

This original generic material bank is for making broad existing opaque architecture read as coherent families at distance, instead of pale gray boxes. It contains eight authored materials, each with four embedded-independent 768×768 PNG textures, not eight models or additions to a geometry inventory. No source-world data, authored building identity, actual source placement, collision change, installation, or native runtime test.

| Family | Primary use |
|---|---|
| Cinnabar lime render | Warm painted mineral plaster, broad repairs and restrained runoff |
| Jade salt-glazed tile | Green weathered ceramic masonry |
| Kiln-fired red brick | Warm running-bond brick with mortar recess and kiln variation |
| Ochre rolled enamel | Opaque warm ribbed sheet cladding |
| Indigo ribbed spandrel | Blue opaque rolled-metal spandrel, never a glass replacement |
| Peach cream repaired render | Warm cream/ochre aged render |
| Plum fine glazed ceramic | Muted burgundy/purple ceramic, fine joints |
| Olive aggregate cast stone | Mature green-gray mineral/aggregate opaque cladding |

Each material uses a 4.8m repeat with original authored periodic sampling. Base color is sRGB. Normal and ORM are linear, normal OpenGL +Y. ORM packs R ambient occlusion, G perceptual roughness, B metallic. Height is relative data for material design only; do not displace existing world geometry from it. All eight surfaces are opaque. A neutral CPU directional/GGX swatch was reviewed separately, not a real game screenshot. The exact decoded texture maps, hashes and seam/normal/roughness checks are in the manifest and independent-map-QA. Rebuild and independently verify: Python 3, NumPy, SciPy and Pillow, `python build-materials.py && python verify-materials.py`.

## Integration contract

Choose a material intentionally for each complete, verified original building/connected opaque surface family based on the actual source design; never randomly choose an independent color per individual wall fragment, triangle, tile or window. Keep connected visible walls coherent. Evaluate the same material identity across near/far tiers, with mip-filtered texture or controlled distance-based average on the far renderer. Preserve actual source glass, aperture, doors, roof/fixture roles, shadowing, original emission, original geometry and all collision/navigation. If testing far-only application, explicitly retain near source and avoid visible role switching.

The palette is designed to provide material and color separation; it does not itself correct the city's existing atmosphere, lighting, missing far source detail, or physical supports. Use actual before/after original-source camera comparisons in the game for adoption. This package is a standalone art reference, not a claim that any existing housing block have been remastered.
