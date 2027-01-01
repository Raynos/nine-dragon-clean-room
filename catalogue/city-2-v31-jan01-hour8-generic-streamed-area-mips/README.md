# Streamed independent area mips

Source-neutral TypeScript CPU helper for filtering finite linear premultiplied texture rows. It uses two integral scanlines and a vertical accumulator rather than a full integral image. Multiple independent mip outputs are derived from the original source rows, preserving the original full-integral operation order. It does not generate geometry, sample GPU textures, create mip gutters, allocate atlases, or mutate a renderer.

```ts
const filter = new StreamedAreaMips(width, height, channels, requests, (level, y, row) => {
  // Synchronous sink: write this independently filtered Float32 row.
});
for (const sourceRow of sourceRows) filter.push(sourceRow);
filter.finish();
```

Pass strictly finite Float32 row values in top-to-bottom order. Requests are positive dimensions not greater than the source dimensions; each level identifier must be distinct. The callback receives a distinct Float32 array for each emitted row. The caller owns row-to-half conversion, source metadata, edge gutters, GPU upload and any physical residency policy. Add those outside this helper; do not directly reraster geometry at a lower density and call it the original source's area-filtered mip.

## Tests

Run Node 24+: `node --experimental-transform-types test-generic-streamed-area-mips.mts`. All expected SHA-256 values are generated from synthetic xorshift32 signed values by the independent full double-precision NumPy integral implementation in `generate-generic-vectors.py`. To regenerate: `python generate-generic-vectors.py generic-test-vectors.json` (requires NumPy). The generic test vectors contain no real assets, source identities or proprietary data, and do not claim native GPU or in-engine integration.
