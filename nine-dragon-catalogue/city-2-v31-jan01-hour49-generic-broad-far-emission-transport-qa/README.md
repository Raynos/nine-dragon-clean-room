# Broad existing-scene far atmosphere, direct midpoint profile

Original generic math reference for a reversible *material transport* alternative, never a new scene or geometry override. Use an independently established existing FAR material role, not RGB segmentation. The caller must exclude actual near materials and any unrelated or unsupported source roles.

A 16-midpoint path integral starts at a 45 m clear radius and compares the existing smooth altitude-falloff air profile to a drier alternate. Bound the ratio to [0.32, 1] and smoothly fade the effect at 170–240 m; preserve the original bright-end HDR burn weight. If a material role is ineligible or amount is zero, return the original completed stock color exactly. Do not derive new geometry, windows, fixtures or emitted light.

Preserve original additive emitter contribution E × original effective transmission. Only the reflected surface color and the atmospheric contribution are retransported; all actual source additive original emission, geometry, camera, depth and near materials remain separate. Require valid, nonnegative decomposition. The original atmosphere color at the alternate base transmission is supplied by the original material pipeline, not invented here.

Validate original stock A/B, exact native role mask, amount-zero, separate original emitted-term A/B and candidate emitter-audit A/B, candidate repeat and original restore, actual geometry and batch controls. For reduced source context, independently verify original full geometry center visibility before interpreting it, label the reduction, and never claim full gameplay or hardware performance.

Run node test.mjs for deterministic generic math QA (artificial inputs only). broad-far-profile.wgsl is a standalone reusable math include, not a complete game shader.
