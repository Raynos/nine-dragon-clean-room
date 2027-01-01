# Regional retaining macro relief — standalone PBR material texture bank

Original procedural macro-scale retaining concrete and fractured stone. Four coherent construction material regions; world repeat 216 × 111.6 m; 1024 × 512 texels. Basecolor artwork matches the earlier standalone regional material, but the independently authored physical height, tangent normal and roughness channels are new. This is **one material-only asset bank, zero geometry models**.

## Textures and formats

- `retaining-basecolor-srgb.png`: RGB albedo, interpret as sRGB.
- `retaining-normal-linear.png`: RGB tangent normal, interpret as linear. Map normal RGB to [-1,+1], renormalize sampled values.
- `retaining-roughness-linear.png`: grayscale roughness, linear data, roughness ~0.55–0.937.
- `retaining-height-16bit.png`: 16-bit grayscale physical height, linear; metres = sample normalized to [0,1] × 1.1 − 0.25. Authored range about −0.215 to +0.617 m.
- `retaining-normal-roughness.png`: packed linear RGBA; RGB normal, A roughness (not opacity).
- `retaining-normal-roughness.rgba8`: same packed linear data in bottom-first GPU upload order, exact 2,097,152 bytes. PNGs are conventional top-first. Use trilinear mip filtering, repeat addressing and linear sampling (not sRGB) for data textures. Normal vectors should be renormalized after filtering.

The included deterministic NumPy/Pillow baker produces standard texture maps and a renderer-neutral Lambert QA swatch; it requires no game or source project. Nonmetal dielectric material; no baked emission. Independent CPU receipt verifies exact PNG/raw consistency, finite height, outward normals and all eleven CPU vector-average mips. Native scene qualification is **HOLD / compile-only**, not deployed or performance tested. No source placements, source owner identifiers, camera data, private renderer implementation, collision, gameplay or standalone model count are included.
