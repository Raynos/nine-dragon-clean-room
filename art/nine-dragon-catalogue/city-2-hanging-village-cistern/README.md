# Hanging Village: one existing roof cistern, three levels of detail

**Audit pin:** `049726043ac62e634b1e81867733ae8253763554` on main. A one-placement A/B control and a separate art trial, not a shipped visual change. No substitute skyline or layout changes.

The existing cistern at **(-165.6, 352.72, -107.6)** in `src/districts/hanging-village/tops.ts` is forced to its 216-triangle far form by `things.ts`. It reads like a box; the matching close form is a ribbed round tank. The other existing cistern is behind the nominal Hanging Village media mark, so it is not the control target. The roof batch is separate from distance-managed `Stood` geometry, so changing a global distance threshold does not flip it.

![Matched atlas and model comparison, not gameplay](matched.webp)

| Form | Triangles | Nominal silhouette overlap with stock close form at the mark |
|---|---:|---:|
| Stock far | 216 | 72.3% |
| Atlas-preserving collapse trial | 628 | 98.0% |
| Stock close | 2,516 | 100% |

Overlap is intersection over union of isolated masks, not a quality score. Trial agreement was 97.8–98.1% at the three sampled offsets, at about 25% of the close triangle count. The comparison uses the pinned asset's WebP atlas, decoded UVs and tint in a generic preview material, not the live game's weather, wear, shadows or material shader. The simpler form has visible surface breaks and loses most of the ribs; **hold it out**. Review a hand-authored round shell with deliberately placed horizontal bands and stable atlas islands only if the full-form switch is visible in the city shot.

## Reproduce the exact target control

1. Apply `one-cistern-control.patch` in an isolated worktree at the pin. Start the actual media build. Capture `zone/hanging-village` with identical stock capture options, then the same URL with `hv-roof-control=cistern`. This chooses the **existing 2,516-triangle form**, not the 628-triangle trial. Both arms reload. Reuse the vista guard and confirm same renderer, camera, residency, weather and resolved shot; reject fallback or broken tiles. Check whether the cistern survives occlusion and whether its outline actually helps the view. If it does not, revert and pick a more visible existing structure.
2. In this folder set `CITY2_THREE_DIR` to the installed Three.js directory from the pinned game's dependencies. Run each command with Node 24. Node's harness runs the authored Hanging Village placement function and intercepts the asset opener for placement tracing; it is not a gameplay test.

```sh
REPO=/path/to/pinned-main
REFIT=/path/to/patched-worktree
node --experimental-transform-types trace-control.mjs "$REPO" out/stock
CISTERN_OVERLAY="$REFIT" node --experimental-transform-types trace-control.mjs "$REPO" out/off
CISTERN_OVERLAY="$REFIT" CISTERN_TRIAL=1 node --experimental-transform-types trace-control.mjs "$REPO" out/on
python verify-control.py out
node --experimental-transform-types decode.mjs "$REPO" out
blender -b -t 2 --python-exit-code 1 --python simplify.py -- "$PWD/out"
python silhouette.py out
```

The stock and unflagged runs returned identical 78 placement rows. The flagged run changed only the one selected form and none of the transforms; the other 77 rows were unchanged. Default roof geometry remains 2,938 triangles; opt-in makes it 5,238, not a measured GPU or performance change. The nominal projection assumes the shot mark and 52° vertical FOV instead of a captured camera matrix; no neighboring meshes, roof occlusion, real distances at rendered camera, streaming or game screenshots have been verified.
