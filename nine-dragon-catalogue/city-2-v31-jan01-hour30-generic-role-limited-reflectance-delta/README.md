# Role-limited signed reflectance deltas

A renderer-independent CPU reference for editing only admitted opaque, fully covered,
non-emissive texels in a linear reflectance atlas while preserving the original reference,
coverage, and emitter channels. Caller-provided masks are responsible for identifying
the target material and excluding mixed transparency, protected geometry, glass,
trim, fixtures, and other surfaces.

The utility builds a signed premultiplied RGB delta texture from an authored color transform.
Every independent mip is area-integrated from the base level, using the same UV and
trilinear selection as the original reference. Pixels that mix target and protected material
can change only through the target's filtered contribution. Original protected-only texels
have canonical zero delta; original emitter and coverage channels remain identical.
An edited mixed pixel is not claimed to be pixel-identical.

Requires Python 3 and NumPy. Run python test_role_delta.py for deterministic synthetic
checks, including odd mip sizes, signed positive and negative changes, zero strength,
preserved original channels, zero-role samples, and float16 quantization error. No asset,
world, runtime, native GPU, or installation assumptions. An integrator must separately
validate physical role masks, geometry, texture sampling, and the rendering pipeline.
