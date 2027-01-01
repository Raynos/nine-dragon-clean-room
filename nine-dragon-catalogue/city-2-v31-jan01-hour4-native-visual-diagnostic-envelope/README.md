# Existing source renderer: strict versus visual diagnostic

The original city renderer can exhibit isolated native per-sample differences between unmodified repeated frames, even when geometry, camera, source texture and original glyph mip data are identical. This prevents a bit-exact strict qualification. It should not force perpetual reruns or obscure whether an artistic candidate is visually worthwhile.

Keep two clearly separate results:

1. **Strict qualification** — original repeat/no-op/restore, independent source eligibility and original source geometry, identity and guarded semantic outputs must all pass the predeclared exact gate. Any original stock drift leaves strict HOLD.
2. **Visual diagnostic only** — collect multiple true original unmodified stock frames *before* candidate trials at the same original camera, resolution, time and source tier. Freeze the union of individually unstable stock sample indices with observed exact half-float tuples and per-channel ranges. Use independent original candidate eligibility. Report changed raw samples on eligible surfaces, stable off-mask changes, known unstable off-mask exact stock tuple, known unstable but new tuple within original ranges and unexplained off-mask changes separately. Never retroactively widen the envelope using candidate data. Require exact original source geometry and semantic identity, separately from the visual comparison.

Do not treat the visual envelope as a strict pass, installation decision, game screenshot, or excuse for unexplained off-target changes. Show the same-source original full output as the optical reference, and distinguish temporal postprocessing differences from pre-postprocess eligibility proof. Future work should use the actual original artistic pipeline rather than a substitute grade.

This is a validation protocol design only; no private code, camera, original unstable pixel indices or implementation details included.
