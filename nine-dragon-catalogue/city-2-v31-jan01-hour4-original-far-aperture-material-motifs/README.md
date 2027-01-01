# Reusable distant-aperture PBR motif atlas

Five original generic visual motifs representing wide mullioned glazing, barred service windows, timber louvers, concrete balcony parapet and steel balcony railing. These are standard material textures for original registered apertures only, not additional models or windows. No source game, reference image, camera, owner, source placement or original household data is embedded; the deterministic NumPy/Pillow baker creates all assets from analytic shapes and seeded noise.

- sRGB basecolor, linear packed tangent normal/roughness, linear metallic scalar and four-channel semantic blend weights (substrate, trim, glass, cavity). The semantic texture alpha is a cavity weight, not transparency.
- 256×256 inner tile; 8-pixel edge padding; one shared 1360×272 strip, layout JSON. Clamp to each padded tile and use gradients; for deeper mip levels split into array layers so neighbors cannot bleed. Renormalize encoded normals after sampling.
- Match the original source aperture dimensions and per-address identity, light/fixture/household/near geometry. Mirror trim or switch partitions only from original source semantics. The original source mask controls where these textures can affect the far image; generic motifs do not authorize changing source address or emission identity.
- Material preview/preflight only, no native game acceptance or integration. Zero geometry models. A whole registration and original-source matched-render proof is necessary before use.
