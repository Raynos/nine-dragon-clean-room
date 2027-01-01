# Generic urban surface material field

A small dependency-free TypeScript reference for coherent paving, roof and upright structural material tinting. It multiplies a caller-supplied **linear** base colour by a continuous, artist-controlled reflectance gain. Existing texture, paving joints, material weathering and shadows are not replaced. No geometry, object placement, light, texture, normal, alpha, roughness or emission is authored by this helper.

- **Field and perimeter:** supply a genuine existing edge distance from your own surface topology. An edge gain can create stone edging without invented markings or meshes. Use one stable coordinate frame for a connected surface, not independently seeded pieces.
- **Slope transition:** up-facing material colours blend into a separate upright gain; select only the surfaces your own application allows.
- **Scale-aware detail:** caller-provided normalized footprint fades small procedural variation before it becomes subpixel. Two coherent value fields provide broad wear and fine grain; no mutable random state or texture read.
- **Neutral operation:** zero amount is exact identity. `NEUTRAL_STYLE` is also exact identity at any amount.

```ts
import { createSurfaceTreatment, MATERIAL_STYLES } from './src/surface-material.ts';
const weatheredStone = createSurfaceTreatment(MATERIAL_STYLES.limestone);
const result = weatheredStone([.58, .54, .48], {
  uv: [.4, .2],           // stable coordinates shared across the connected physical surface
  edgeDistance: .075,    // physical boundary distance normalized in this material coordinate system
  normalY: .98,
  footprint: .004,
  seed: 302,
}, .8);
// result.colour is a linear RGB reflectance; preserve the renderer's other material channels.
```

Port the pure math to a shader/node material as appropriate for your renderer. Do not apply the result to already tone-mapped sRGB if a source material colour is available. Surface identity, topology, clipping, path/collision, shader evaluation and real-time renderer validation belong to the caller. The examples are original generic palette starting points, not a claim about a specific scene or game.

## Reproduce

Node.js 22+ with TypeScript type stripping enabled:

```sh
npm test
```

The deterministic CPU tests cover exact neutral identity, a stable coherent field, continuous lattice boundaries, edge/slope monotonicity, footprint filtering, palette/strength bounds and exact base reflectance modulation for 15,000 seeded samples, parameter snapshotting and invalid-input rejection. No GPU or image performance claim is made.
