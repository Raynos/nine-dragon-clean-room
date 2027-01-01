# Watch the man behind the bird

[Feed Nineteen](../nineteen/README.md) · [The review build](README.md)

Look to Tao’s left. As the man in green walked away, the touch renderer changed the detail of his body. His shoulder stayed raised while the pole, baskets and all the fruit disappeared together.

| [Before](https://github.com/Raynos/nine-dragon-clean-room/tree/415cd18c) | [After](https://github.com/Raynos/nine-dragon-clean-room/tree/05f06b142) |
| --- | --- |
| ![The porter has an empty raised arm](porter-visit10-before.jpg) | ![The pole and baskets stay on the moving shoulder](porter-visit10-after.jpg) |
| ![First person, no load behind the shopper](porter-first-before.jpg) | ![First person, oranges visible behind the shopper](porter-first-after.jpg) |

The [renderer](../../../src/crowd/view.ts) keeps the pole on this simpler body. The [regression test](../../../tests/crowd/phone-hands.test.ts) checks for a single pole and no duplicate figure.

## Checking the recording

From 9.49 to 11.47 seconds of both portrait recordings, we checked the 182 × 105 patch starting at (0, 626) for orange fruit. That patch fell below 100 orange pixels in **43 of 53** frames before the change and **0 of 51** afterwards. The lowest count after the fix was 445. The colour test used 8-bit RGB with R > 150, R − G > 68, G > 65, G − B > 48 and B < 50. We also checked the pictures for the pole and cords.

After the old disappearance, median scene counts were 168 draws and 899,913 triangles in the earlier run, 167 draws and 906,591 triangles in the new run. Those counts include other moving people. The geometry of one loaded pole contributes 8,869 triangles. Both runs reached the end of the visit with 100% health and no browser warnings or errors. These were Chrome touch sessions on a Mac.
