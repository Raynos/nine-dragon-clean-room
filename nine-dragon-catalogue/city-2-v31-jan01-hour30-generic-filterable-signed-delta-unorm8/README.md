# Filterable signed reflectance delta packing — generic CPU reference

A compact optional storage alternative for already-admitted wall-only signed RGB
reflectance delta textures. Uses **linear RGBA8 UNORM**, not sRGB. The original
reference, coverage and emission must remain separate immutable textures. This
module does not select physical roles, alter a renderer or claim native GPU proof.

- Code 128 is exact zero; 1 through 255 represent signed values. Use one
  channel-wise step across all mips and atlas regions that can filter together.
- Filter UNORM first using the same UV/LOD as the original signed delta, then
  decode (sample.rgb * 255.0 - 128.0) * deltaStep.
- Protected-only source texels reject nonzero deltas; neutral-only samples
  decode exactly to zero in the CPU test. Mixed texels change only via admitted
  filtered delta, not a claim of unchanged mixed display RGB.
- RGBA8 delta payload is 4 bytes/texel vs RGBA16F 8 bytes/texel (50% uncompressed
  storage reduction for the DELTA TEXTURE ONLY, not total scene memory or FPS).
- Quantization error is bounded by half a step plus float rounding; more lossy
  than signed half-float. Choose RGBA16F if native fidelity does not pass.
- No per-mip normalization or arbitrary sRGB transform. Independently validate
  actual source masks, native shader, original alpha/emitter contribution and
  sampling, zero/noop, replay and original restoration before integration.

Python 3 + NumPy. Run python test_signed_unorm8.py. All arrays are deterministic
synthetic tests, not game or native GPU evidence.
