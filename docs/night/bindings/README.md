# The far side of the post

**[Play](https://raynos.github.io/nine-dragon-clean-room/)** · [Return to the comparison gallery](../README.md)

From the plank walk the two turns of hemp looked intact. Look back from above the drop and a wedge of the timber shows right through both ropes.

| Before | Closed wraps |
|---|---|
| ![A V-shaped gap cuts through each turn on the far side](loop-before.jpg) | ![The lay of the fibers continues around the bend](loop-after.jpg) |
| ![The side facing the path](rail-before.jpg) | ![The two turns meet the timber below the handrail](rail-after.jpg) |
| ![Looking along the street at dusk](along-before.jpg) | ![The same street with the rebuilt lashings](along-after.jpg) |

The old mesh began and ended at the same point with two different tangents. We joined the turns with a common tangent and adjusted the pitch to make the fiber pattern meet after a full turn. At each post the rope disappears into the timber. Leaving off that buried strip saved 7,264 triangles across the village.

| Hanging Village | Before | After |
|---|---:|---:|
| Fixed triangles | 383,729 | 376,465 |
| Moving triangles | 5,244 | 5,244 |
| Total against a limit of 386,000 | 388,973 | 381,709 |
| Lamps | 48 | 48 |

The [district test](../../../tests/districts/hanging-village.test.ts) caught the overrun. [New geometry tests](../../../tests/districts/hanging-village-cord.test.ts) check the seams, the diameter, the fiber repeat and whether the open edges stay inside all four sizes of pole.

The captures use the same game build, `a5b60af3e`, with only the five source files from `bb31aacd9` changed on the right. We held the camera, field of view, time of day and rain steady within each pair. These include inspection angles beyond the rail. The street streams in surrounding buildings at different times, so the change in mesh cost does not establish an improvement in frame rate.
