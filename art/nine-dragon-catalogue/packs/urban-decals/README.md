# Localized urban weathering decal atlas
16 original procedural RGBA overlays for physically plausible wear, material damage and dirt. The atlas is **not** a baked room or mockup; crop/select an individual cell and place on appropriate scene geometry. 
Rebuild: `python generate.py --out out --cell 256` (Python, Pillow, NumPy). Outputs 1024×1024 straight-alpha sRGB RGBA texture and JSON with each cell pixel rect, normalized top-left atlas UV rect, placement scale in metres, and suggested use. All cells have nonzero visible alpha and transparent pixels. 
- Treat alpha as straight, blend color in correct color space, place on a slight normal offset to avoid z-fighting. If using a depth-tested quad, prevent it from writing opaque depth and preserve opaque geometry occlusion. Clip to wall/floor and choose logical scale.
- Avoid repetitive noise: put rust under metal joins, water streaks below sills, splatter under drains, edge grime around high-touch rails only. Use sparse per-object variations and don't stack every decal.
- No normal or roughness claims: this is color/alpha overlay only; choose independent material response from actual base maps.
- Original texture recipe for Nine Dragon City, no upstream images. Swatch sheet composites the actual generated asset over a neutral background; it is not an in-game screenshot.
