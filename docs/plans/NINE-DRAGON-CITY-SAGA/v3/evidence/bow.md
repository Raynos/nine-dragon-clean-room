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

## V04 · Inactive equipment

Shipped in `17fee1ccf`. A local production build of `bb25a783e` plus the seven named repair files used the same city as the baseline. All three fresh runs of the same controller reached Dragon Gate Square and opened the real Bag and Gear. The key list now showed Strike and Heavy strike. It omitted F, 5, R and developer flight. F then 5 on the desktop still left the blade out, as intended before fitting. All three visits showed only Blade, Coat, Boots and Hat in Bag, and Sword, Coat, Boots and Charm in Gear. Worn cells measured 58 CSS px on desktop, 63 in portrait and 53 in landscape. Landscape wrapped to a second row. No page exceptions appeared.

The five [surface checks](../../../../../tests/v3/bow-surfaces.test.ts) failed before the change. They passed after it in a five-file run of 50 tests, including the real menus, shops and payouts. All three old positions of the string survived two returns, including its enhanced level, identity and space in a full bag. A hidden item in a bag holds its place until the smith fits the bow. No pre-existing gear was deleted or exchanged. Emulated touch is the limit of this check.
