# One game at the site root

[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/) · [Remake progress](../../2026-12-29-codex-v3-remake-PLAN.md#progress) · [Campaign record](journey.md) · [Room survey](survey-rooms.md)

**29 December 2026.** The site serves the campaign and open city from a single HTML document. The [publisher](../../../../../tools/front-door.ts) checks for unexpected HTML, verifies the referenced assets, moves the document to the root and removes its staging copy. An explicit index address becomes the root without losing a query or fragment. The existing origin, save keys and hashed asset paths stay intact for returning players. The `next` directory carries assets and city data only.

After the deployment of `5561aec45`, the root returned 200 with its canonical link. The previous paths `next/one/`, `next/one/index.html`, `next/`, `one/`, `play/`, `dead-drop/` and `next/train/` all returned 404. The [site checks](../../../../../tests/site.test.ts) reject a second HTML entry and missing assets. Run `pnpm site` and `node tools/open-pages.mjs dist-site . --list 1` to check a fresh build. The list should contain only `.`.

## The station, on foot and by train

**The Last Stub.** On the local root build at `5561aec45` a portrait touch replay started at the Station Road job in an M7 diagnostic start. The [street probe](../../../../../tools/v3/street.mjs) used ordinary touch input after staging. Kai offered the two tickets. At the hatch the player could keep both tickets or free clinic seats. Keeping both paid 90 coins once, from 25 to 115, with a single first payment in the job record. The player had 208 HP across all 1,091 position samples. No page errors or warnings. This verifies the hatch choice on emulated touch. A full walk from the title, the clinic branch and physical phones need separate checks.

| [The two routes](one-game/hatch.jpg) | [Back on Station Road](one-game/supper.jpg) |
| --- | --- |
| ![Choice between the waiting hatch and a through fare](one-game/hatch.jpg) | ![Tao by the rail with the supper tin prompt and one reward](one-game/supper.jpg) |

**The 6:10.** In the local production build at `6c4e67fae`, [Continue from an earned M2 save](../../../../../tests/v3/coach/m2.json) reached the Rail King. The [coach probe](../../../../../tools/v3/coach.mjs) used a scratch copy accepting the local site root. The first attempt lacked the packed city file and failed the transfer check. With the same packed city format as the publisher, a fresh desktop run loaded one document and one city file. It recorded 163 frames over 6.08 seconds, 25.375 m of train travel, zero ungrounded frames and 18 damage, with no browser warnings or errors. This checks the encounter in motion. It does not establish a campaign clear.

![The Rail King encounter on the moving train](one-game/king.jpg)

## What the cleanup removed

The earlier game left the working tree in `16e66d85c`. The remake shares the city, actors, saves and story systems already in use. The two cleanup commits `fcc61707` and `6c4e67fae` removed 20 files from `src`, including the disconnected train game, its station set, its separate valley assets, obsolete lighting and unused styles. The [city mission](../../../../../src/one/stories/city/the-rent.ts) and [active train](../../../../../src/one/m2/aboard.ts) remain. Two camera marks survived the old backdrop.

The checkout at `6c4e67fae` contained 4,163 TypeScript files under `src`. A conservative walk of imports, quoted paths, workers, types and glob matches reached 3,945 from the entry and its browser fallback. The production source maps identified 3,785, all within that set. Tests or tools referenced 202 of the other 218. The remaining 16 were district inputs selected by name by the [district baker](../../../../../tools/zone/station-road.mjs). This check can miss unused exports inside a file and can count code that the bundler removes.

## Routes checked at handoff

* The post at Red Door and the telescope on Swallow Walk leave room for walkers. The telescope keeps its original map discovery centre.
* A [trip from Coffin Row to Sparrow Town](../../../../../tests/zone/trips.test.ts) used to stick below an unreachable noodle keeper. Once the gate is near enough, the arrow now discards a failed intermediate route. The replay arrived in 1,771 steps. All 37 trip checks passed.
* The final set of eight suites checked 81 cases including the M18 lock, room floors and return routes. The separate M6 loss, return and edge checks passed with the test crowd retiring at the end of each attempt.

**Release remains open.** The joined campaign stops before M20. The latest [door count](survey-rooms.md) leaves 553 rooms to reach 1,120. The remaining district walks, cold arrivals, reverse and flight views, physical phone checks and independent reviews still determine acceptance.
