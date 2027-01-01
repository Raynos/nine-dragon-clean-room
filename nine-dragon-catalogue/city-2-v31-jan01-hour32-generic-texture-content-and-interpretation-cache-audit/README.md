# Exact embedded texture reuse audit for source-neutral architectural GLBs

This is a **method/reference**, not a new asset family, installed loader, runtime performance benchmark, or source-game modification. It concerns 55 independently authored generic canonical architectural GLBs, identified only by model name and actual binary SHA-256. The standalone GLBs remain self-contained and unchanged.

## Observed encoded-content reuse

| Measure | Value |
|---|---:|
| Verified generic canonical models | 55 |
| Embedded PNG image references across those models | 585 |
| Unique exact encoded PNG payloads | 75 |
| Sum of separately embedded PNG payload bytes | 32,926,268 |
| Sum of unique encoded PNG payload bytes | 3,866,209 |
| Theoretical duplicate encoded PNG payload elimination | 29,060,059 bytes (88.26%) |
| Material texture uses | 1,571 |
| Conservative compatible image-interpretation keys under the shown policy | 75 |
| Unique effective sampler keys under the shown policy | 1 |

These numbers concern the actual binary encoded image payloads and potential cache deduplication **only**. They are not measured GPU memory, texture upload bandwidth, decoder cache usage, network savings for self-contained GLBs, frame timing, device FPS, or a guarantee a particular engine shares texture resources. Do not alter GLB files, geometry, material coefficients or install a new cache as part of this audit.

## Method

`gltf-image-key.mjs` is a deliberately conservative, source-independent Node.js reference auditor. It reads ordinary standard GLB2 embedded PNG images, makes an exact SHA-256 of each encoded byte sequence, and makes a separate image-interpretation key from content, dimensions, sRGB/linear color space, explicit decode/format, vertical flip, premultiplication, mip policy and normal convention. The effective glTF sampler state has a separate key, under explicit trilinear / linear default assumptions. A runtime with different effective sampler defaults, anisotropy, texture usage flags, format/view capabilities, device or mip generation rules, or decode behavior must include all of its actual state in its own compatibility check. Image content hashes alone are not safe GPU resource keys.

Keep each material's factors, alpha handling, normal scale, occlusion strength, UV set, texture-coordinate transform and shader/render behavior independent; these are not interchangeable just because the encoded image is identical. Sampler compatibility and texture resource compatibility are separate. The utility rejects unsupported texture/material extensions instead of interpreting arbitrary extension semantics; ordinary KHR_texture_transform may change coordinates but must remain material-controlled by the loader.

`test.mjs` exercises deterministic synthetic key and state checks. `verified-55-canonical-generic-image-cache-opportunity.json` records the actual model hashes and embedded PNG byte references. `actual-generic-55-model-texture-interpretation-keys-receipt.json` records the actual conservative interpretation/sampler analysis under the stated policy. There are no source geometry, source coordinates, source identifiers, photographed game scenes, original game model files, or private location/path data in these artifacts.

Run `node test.mjs` to verify the source-free example checks. The reference helper is intentionally not a general malformed-file validator or production asset loader.
