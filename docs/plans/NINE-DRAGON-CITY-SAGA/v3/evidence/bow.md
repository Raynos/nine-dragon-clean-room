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

## V10 · Working fitting

The live path shipped in `2bb23a8a6` after `52ed60ac2`, `d27c10e77`, `e63f9ca36`, `1091b58a4` and `884971b32`.

A real M3 Continue has the smith beside the Red Door theatre until the district changes. The ordinary city smiths also offer the lesson. A demonstration lends a four-bolt bow. Credit requires the player's own charged hit on one of the two wet plates. A miss, an ordinary bolt, the smith's first hit and a late hit after leaving all leave the sale locked. The smith collects 72 coins once. Guard and Runner cost 60 each. Gear → Smith fittings restores the standard harness or another owned fitting for free. Bow trim can change without changing that response.

Draw and stow with F or the Bow and Blade disc. Press and release the primary attack for a bolt, or hold until the windings rise and the sight closes. Right click or Sights toggles the narrower view. R or holding Sights reloads. A dodge, taking a passenger seat or a conversation brings the previous view back. The Wall's waxed string retains up to 55% charge through a dodge and needs 0.84 seconds for a full draw, up from 0.6. No fifth weapon cycle is offered.

The [production controller](../../../../../tools/v3/bow-play.mjs) starts from all of [the recorded M3 save](../../../../../tools/chain/kept/m3.json), installed once before boot. From there, it walks to the marked counter, uses the shop, draws, aims and shoots by ordinary input. A second route can take the entire paid save from that visit back through Continue. It cannot grant or equip an item itself.

| Actual Play | Observed result |
| --- | --- |
| Desktop WebGPU, 1440 × 900, production `abcdd7463` plus Arc work in progress, city `878defec` | Level 4, 942 coins. Walked to (166.60, 192.04, 52.17). The right plate lit both. The borrowed rack fell to three with the saved rack still at four. Paid 72 and came away with 870 coins. Sight toggle, fire, R and stowing a full draw left the blade out, four bolts, no charge or sight. No page exception. Chrome warned about concurrent KTX2 loaders. |
| WebGPU with emulated touch, 402 × 874, production `2b8ae926c` plus Arc and replay work in progress, same city | Level 4. Approached the smith by stick. Touched Bow, dragged to aim, held Fire and released on the right plate. Both lit and a course crossed the trough. Bought for 72, toggled Sights, fired and held Sights to reload. Rotated to 874 × 402 while charged. The blade returned with four bolts, zero charge and the 52° travel view. |
| Same touch run, turned upright again | Practise → 6:10 · Rail King. The hero moved west from x 167.99 to 165.75 as the King moved from x 161.66 to 162.54. A guarded bolt took the King from 1,052 to 1,049 HP and the practice rack from four to three. Pause → Back to smith returned to (166.71, 192.04, 52.35), matching the save. The train left. Health stayed at 159, coins at 870, campaign rounds at four. The controller compared equipment, fitting, level, XP, mission, story, counter and award records before the drill, on the roof and after leaving. They matched. |

No page exception on touch. Chrome warned about the KTX2 loaders and four groups of phone scenery using the game's simpler boxes. The portrait visit includes the roof route in the same session. It did not need a manufactured post-unlock save.

A cold cut to the dummy showed its pins before the faces appeared. The change in `2bb23a8a6` asks the city's shader preparation to finish before that cut and keeps the two moving targets clear of stale occlusion during it. A separate [visible-model check](../../../../../tests/v3/bow-view.test.ts) initially caught the windings or stock in the central sight rays at all three sizes. After moving the windings and grip and adjusting the kick, all four checks passed. The first roof picture had the reticle before the bow came into view. A story marker also crossed a target in the lesson. `d61c67d24` prepares the equipped weapon before draw, keeps old depth from hiding it, suppresses the shop and goal markers while drawn and restores foe warnings during rehearsal. The model, boss mark and thumb checks then passed 19 tests. These last presentation changes still need a fresh production capture.

### Other checks

- [Paid builds and loss](../../../../../tests/v3/bow-fights.test.ts) put Guard, Runner and Arc against the same equal-level opponent. The M8 case pays the actual Wall reward into a full bag, returns twice, equips the preserved string and tests charge through a dodge. No completed side-story playthrough is claimed.
- [Wet ground](../../../../../tests/v3/bow-water.test.ts) independently intersects the visible triangles and tests a seam and dry break. [Combat](../../../../../tests/v3/bow-combat.test.ts) checks both directions, insulation, friends, thin cover, the two-extra-target limit, sight and cancellation.
- [Train](../../../../../tests/v3/bow-rail.test.ts) uses the earned fitting on the moving CityTrain against CityKing and a thief inside car nine. It checks a wall shot and a charged draw under an overhead arm. [Lesson](../../../../../tests/v3/bow-lesson.test.ts) also starts on the original pre-M2 save with no access to the fitting.
- The combined targeted run passed 308 tests in 31 files before the final sight adjustment. The three focused lesson, view and rail files passed 13 tests. The earlier focused input run passed 154 including legacy mouse, pad and both thumb layouts. Counts overlap.

To repeat one route per browser session, use a local production server with the matching city at port 54109 and put agent-browser on PATH. Run each check under the shared GPU or CPU slot when the team is sharing the machine. The earned save is written only after paying at the counter.

```sh
node tools/v3/bow-play.mjs http://127.0.0.1:54109/one/ /tmp/bow-earned desktop smith
node tools/v3/bow-play.mjs http://127.0.0.1:54109/one/ /tmp/bow-phone portrait smith
node tools/v3/bow-play.mjs http://127.0.0.1:54109/one/ /tmp/bow-king desktop king m3 /tmp/bow-earned/earned.json
node tools/test.mjs tests/v3/bow-lesson.test.ts tests/v3/bow-view.test.ts tests/v3/bow-rail.test.ts
```

Independent review, physical devices, a full fitted landscape visit, a new browser run of the original M2, car nine and a loss remain open. Only the desktop and portrait smith routes above were run in the active game. The other controller routes are available for follow-up.
