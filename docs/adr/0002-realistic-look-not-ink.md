# The look is AAA realistic, not an ink painting

The first build's look was a Song-dynasty ink painting at a fixed blue hour:
ink edges, blue-grey washes, banded light, all in hand-written shaders. Jake
changed it on 2026-12-18 to AAA realism at the rendering bar of Cyberpunk
2077, with a real day and night in the Heights and permanent neon night below
the cloud lid. Wet neon, Chinese signs, cinnabar and gold, and Ghost in the
Shell's Hong Kong carry over; the ink edges, washes and painted look do not.
The room's [graphics bible notes](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v1/REMASTER.md) were written for the ink
look and must be reread against this before any look work.

## Consequences

- The ink composite in `src/render/` and its hand-written ink materials stop
  being the look to protect; much of the old remaster plan (keep the ink
  edges, tame neon bloom inside a wash) no longer applies.
- Realism raises the cost of every surface: materials, lighting and the phone
  budget need a fresh plan before mockups are taken as targets.
