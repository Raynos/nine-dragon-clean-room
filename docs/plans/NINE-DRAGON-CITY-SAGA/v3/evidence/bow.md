# Arc crossbow

[Repair B04](../REVIEW.md#the-thirteen-repairs) · [How the bow works](../PLAY.md#the-bow-and-three-ways-to-play) · [Controller check](../../../../../tools/v3/bow-surfaces.mjs)

## V02 · Before repairs

Reproduced on 29 December 2026 in the local production build of `8a68d5ad6`, city `878defec`. Each visit began with an empty Chrome session at the plain game address. The controller used mouse clicks or touch events for menu choices and read the game state without writing it. No special start, accelerated clock or change of progress.

| Chrome layout | Settings, Change the keys | Dragon Gate Square, level 1 | Bag and pause Gear |
| --- | --- | --- | --- |
| 1440 × 900 desktop | Blade or ranged F, cycle ranged weapons 5, reload R | F then 5 at (−10.30, 250.03, 120) both left the blade drawn and ranged input off | Empty Bow in both |
| 402 × 874 emulated touch | Same three bindings | Opened the bag by touching Tao’s portrait | Empty Bow in both |
| 874 × 402 emulated touch | Same three bindings | Opened the bag by touching Tao’s portrait | Empty Bow in both, five worn cells just 29 CSS px wide |

The controller reported the inactive controls on each run. No page exception was recorded. The fresh visit shows what the player is promised. Separate [reward checks](../../../../../tests/v3/bow-reward.test.ts) use the actual payment named in [The Wall](../../../../../story/quests/the-wall.json) on the combat test floor. The quest bypasses the random drop exclusion in Haul. Leaving before pickup equips a single grade 2, level 7 string. Two save returns preserve it. A full old bag with just the award record recovers its string in the claim box without consuming scrap or a second award. These checks do not constitute a playthrough of the side story.

To repeat, serve a production build with its matching city file, put agent-browser on PATH and use a new output folder each time. A failure writes the trace, frames and error and exits nonzero. Repeat separately for portrait and landscape.

```sh
node tools/v3/bow-surfaces.mjs http://127.0.0.1:54109/one/ "$(mktemp -d)/desktop" desktop
node tools/test.mjs tests/v3/bow-reward.test.ts
```

The builder recorded these results. Independent observation and real phone play remain open.
