# West Market: playable darkroom bath

Refits **Rock the tray** in the existing Red light darkroom (not the doorway, room furniture, or drying lines). The new model uses a folded dark enamel pan, rolled rim, shallow amber liquid surface, and lacquer tongs with brass fittings. The liquid surface follows the tray and is below the stock print; there is no new liquid simulation.

Opt in with `?westBath=enamel` after applying the native Shape patch. Off by default. The interaction has one authored use at local (0, 0.9, −0.72), world approximately (−232.0539, 254.5, 158.1598), yaw 1.43658 radians.

- Exactly two of eleven geometry slots change. All nine print stages, dimensions and mounting points are unchanged. Whole set: 1,230 → 1,374 triangles.
- The 710-tick scripted round matches stock for sounds, outcome text, animated transforms and visible print. Default and an invalid flag match unmodified source.
- Five points on the moving print stayed clear of the tray and tongs over 10,650 sample rays per variant. Projection matches stock; the outer sample does clip by 15.8 px at the end of the lift on landscape phone. This is a stock camera edge, not new occlusion. No camera change in this patch.

[Same-lens before/after](compare.webp) uses isolated geometry with matched illustrative red light. It is not a game screenshot or a test of the real room's lighting.

## Reproduce

Use Node 24, `CITY2_THREE_DIR` pointing at installed Three 0.187, and runtime pin `049726043ac62e634b1e81867733ae8253763554`. The unpatched interaction source was also byte-compared with `6e654786bd1c56e8c2ff25d373d95c127fcdfdea`.

    node --experimental-transform-types check.mjs "$GAME" "$OUT" stock
    git -C "$GAME" apply "$PWD/west-bath-enamel.patch"
    PREVIEW="$FRAMES" node --experimental-transform-types check.mjs "$GAME" "$OUT"
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit-stock.json" ''
    node --experimental-transform-types fit.mjs "$GAME" "$OUT/fit.json"
    cmp "$OUT/fit-stock.json" "$OUT/fit.json"
    git -C "$GAME" apply -R "$PWD/west-bath-enamel.patch"

The optional Blender helper reads both frame exports and `publish/fit.json` beside the frame directory. No Blender output is needed for integration.
