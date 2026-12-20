# Nine Dragon Foundry decisions

Use this log to choose the next replacement. The first test is the object in the street, at walking distance, in a phone layout as well as a close camera. A good portfolio render can still be the wrong object for a moving platform, a clue or a doorway.

[Game](https://raynos.github.io/nine-dragon-clean-room/play/) · [Runtime selections](../../../v2/tools/foundry/selection.json) · [Rendering goals](GRAPHICS-MAXX.md) · [Tokyo light and material studies](REALISM.md)

## First pass · 20 December 2026

The review started at [art 1c7fd26a](https://github.com/Raynos/nine-dragon-clean-room/tree/1c7fd26ab93c79f03983858b1f515899b5c8cc96/art/nine-dragon-catalogue). The catalogue listed 1,535 design targets across 333 packs. There were 271 packs with embedded GLBs and 62 with other deliverables. An archive walk found 1,966 GLB entries, including 1,935 byte-distinct files. Those counts include different distance levels, material samples and pieces of larger kits. They cannot establish an upgrade rate.

The first six districts each have twelve signature targets. At this pin, 64 of those 72 point to a pack that contains at least one GLB. A hit only establishes that there is something to inspect. Shared props can also earn a place. Avoid judging a whole kit on one successful piece.

## West Market · wet market weighing scale

| Before | Selected mid model |
| --- | --- |
| ![Plain brass pan and a blank dial on the old counter](photos/foundry/scale-before.jpg) | ![Enamel case with individual feet, printed metric dial and brushed steel pan](photos/foundry/scale-after.jpg) |
| [Phone view before](photos/foundry/scale-phone-before.jpg) | [Phone view after](photos/foundry/scale-phone-after.jpg) |

**Use** the mid model from `ultra-west-market-weighing-scale-v2` at the six fish counters. You can read the unit, capacity, Chinese and English place name, and individual ticks. The light separates the steel rim from the chipped green body. Match the established oversized hardware at 1.84 times the source size and face the service aisle on both banks. Keep the old scale as the distant and failed-download silhouette.

**Adjust** the empty pan to zero. The source pointer read 2.2 kg. Rotate its own node 66° around local Z. Omit the nearly invisible 4.5% clear cover, preserve the printed face, and bake contact shading into the counter. The pointer is decorative. The separate quest scales still own the weighing game.

**Pass over** the near version for now. The mid model already resolves the tick marks in both views. The older `WM04_fishmonger_counter_scale` bundles a second counter and unmarked dial. Replacing the entire row would duplicate furniture, lose the legible face and mismatch the sloped stalls. Keep the existing striped awnings, bilingual boards and animated aquarium.

**Cost and checks** · 1,440,988 source bytes became 38,514 bytes including a 512 × 396 WebP sheet. A single instanced draw submits 3,667 triangles per scale. The model is requested only near a stall. The desktop WebGPU and phone-layout WebGL2 captures use the same fixed in-game cameras. Deliberately failing the request preserved the original counter. The captures are browser evidence. Physical phone memory and frame times need separate reporting.

## Updating an accepted prop

1. Fetch `origin/art` and record its full commit. Compare the new asset, its variants, its placement contract and our previous reason for keeping or declining it.
2. In [selection.json](../../../v2/tools/foundry/selection.json) pin the exact target, member path and SHA-256 of the embedded GLB. The [baker](../../../v2/tools/foundry/bake.py) reads that member without executing pack code. It bakes the active node transforms, smooth normals, paint, roughness, metal response and lettering. The runtime uses the original surface normals and a shared material per prop. It omits tangent-space normal maps.
3. Run the documented bake command, then repeat with `--check`. Keep the source pin and the resulting small binary together. Pages needs neither Python nor an art checkout. Never add raw source archives to the game build.
4. Revisit the same camera and normal approach path. Check both backends, failure fallback, repeated entry, collision clearance, and whether a clue or interaction is obscured. Record the cost and the rejected alternative here.
