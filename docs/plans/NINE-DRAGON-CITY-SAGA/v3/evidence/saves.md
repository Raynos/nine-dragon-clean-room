# Returning to Nine Dragon City

[V3 work rows](../../2026-12-29-codex-v3-remake-PLAN.md#progress) · [Save contract](../LIFE.md#the-rules-underneath)

## V01 baseline · 29 December 2026

The existing campaign reader understands both old saves. The former title page erased them before that reader could open them. This distinction matters on a clean reload. The in-memory reader alone missed the problem.

I ran four isolated Chrome profiles against the production build of `049726043` (same game as the planning snapshot `8a68d5ad6`). Each profile loaded the supplied browser storage and pressed Play. I recorded the first running town through `one.visit` and `__city.dress.air.hours.clock` using the setup in [open-saves](../../../../../tools/open-saves.mjs). Drawing was disabled. These are boot checks, not measurements of appearance or performance.

| Fixture | Expected | At the first running town |
| --- | --- | --- |
| [New player](../../../../../tools/saves/new-player.json) | Level 1, 25 coins | Correct, Dragon Gate. City 18.50, light 18.64 |
| [Red Door](../../../../../tools/saves/red-door.json) | Level 6, 833 coins | Correct, at 170.1, 192.1, 57.6. City 19.26, light 18.64 |
| [Old market](../../../../../tests/v3/saves/old-room.json) | Level 1, 28 coins, six finds | **Lost**. Level 1, 25 coins, no finds, back at the Gate |
| [Old stair](../../../../../tests/v3/saves/old-stair.json) | Level 7, 995 coins, M6 complete, cart cut | **Lost**. Level 1, 25 coins, M6 incomplete, choice absent, back at the Gate |

The two historical fixtures are [old-market](https://github.com/Raynos/nine-dragon-clean-room/blob/d5e4762a71791a9bf99bdfe97c8deab98146571c/tools/saves/old-market.json) and [after-mission-6](https://github.com/Raynos/nine-dragon-clean-room/blob/d5e4762a71791a9bf99bdfe97c8deab98146571c/tools/saves/after-mission-6.json) with the current Play label. The old-market fixture contains a joined city position and a stale location from the former separate Night Market. Old-stair came from a different coordinate system. Do not use its local floor coordinates in today's world.

The [baseline tests](../../../../../tests/v3/save-baseline.test.ts) passed 11 checks. They compare nine loaded saves after two full returns, cover a fresh start and check the saved exit and collection of a room. Their scope ends at the save reader. Keep the title and actual landing checks separate.

```sh
node tools/test.mjs tests/v3/save-baseline.test.ts
TABS=1 node tools/open-saves.mjs <built-site> new-player red-door ../../tests/v3/saves/old-room ../../tests/v3/saves/old-stair
```

For the second check inspect the loaded level, coins, finds, M6 cart answer and city time in addition to the location. A successful load alone can hide the loss of an entire story.

## V06 · Returning to a lived-in street

[Conversion](https://github.com/Raynos/nine-dragon-clean-room/commit/af1ba7b5) now backs up the exact old strings under `test-one.before-city` before touching location labels. It writes the world marker last. Night Market keeps the safe position in the joined city. A local point on Stair Street resolves to `red-door/stair` in the correct version of the terrace. Only an explicit fresh start removes the archive. A restore is offered only with a verified backup and no playable hero and district pair. A later version is left untouched.

[Paired storage](https://github.com/Raynos/nine-dragon-clean-room/commit/92dde267) retains the last complete pair as its backup through repeated failures. A second write cut off after a single operation used to erase the only usable copy of the prior turn. The [interruption tests](../../../../../tests/v3/save-recovery.test.ts) exercise every cut from 0 to 5 operations after a torn write, both in the same tab and on a fresh visit. Four writes settle the hero and personal district history. The fifth advances the shared city. A stale tab cannot replace a newer complete pair.

A [damaged save](https://github.com/Raynos/nine-dragon-clean-room/commit/e77082e8) containing valid JSON with a missing parts map now falls back to the complete pair. This test originally returned a new player’s 25 coins in place of the saved 995. The check covers sequential writes and cannot guarantee a transaction between two browser processes writing at the same instant.

[Saved light](https://github.com/Raynos/nine-dragon-clean-room/commit/e32fe24c) starts from the hero's visit hour. The held hour takes precedence, and the shared clock continues. A fixed capture time overrides the picture only. Over 7,200 steps at 60 Hz spanning midnight the [clock tests](../../../../../tests/v3/save-hour.test.ts) require 151–240 updates of the sun and none while the time is stationary. These are update counts. Draw cost and phone performance still need separate measurements.

The [street record](https://github.com/Raynos/nine-dragon-clean-room/commit/2e67b6e5) lives with one hero. The [public runner](https://github.com/Raynos/nine-dragon-clean-room/commit/54ad5019) preserves the legacy `events.been` structure. A failed repair or event payout can resume on a later visit. Repairs retain the original outcome. The [state tests](../../../../../tests/v3/save-street.test.ts) show what this means after a second reload.

- The porter keeps three bowls at the handoff even while a different hero spends a day in the city.
- Each brake choice, `felt` and `bench`, survives two returns. A delayed claim adds exactly seven test coins. A second claim and a change of choice both fail.
- A missed alarm retains its original outcome after a repair. One repair job pays. A stale command from that alarm cannot change its successor.
- A scripted route for three workers ends the week with identical records after continuous play and daily reloads with the districts visited in reverse order. A week of real input with all residents still needs a separate check.

### Production returns

On the archived production build of `af1ba7b5` I ran four isolated Chrome profiles, pressing Play using the [title check](../../../../../tools/open-saves.mjs). I added an in-page read after the town opened, called `visit.keep()` and reloaded both historical profiles twice without reseeding storage. Drawing was disabled. Each of eight visits returned `kept` with matching hero and personal history turns. The largest difference between the visit hour and the district light was below 0.00334 hours.

| Character | Visits | Position in the running town | Matching turn numbers | What survived |
| --- | ---: | --- | --- | --- |
| Old market | 3 | −7.99, 237.12, 105.53 | 22, 27, 32 | Level 1, 28 coins and six finds. The original archive remained 2,176 characters. |
| Old stair | 3 | 180.48, 192.03, 65.71 | 110, 115, 120 | Level 7, 995 coins, M6 cart cut and stair blocked, M7 lift. The archive remained 3,806 characters. |
| Red Door | 1 | 170.10, 192.05, 57.58 | 57 | Level 6, 833 coins. Visit 19.2583 and light 19.2550. No conversion archive. |
| New player | 1 | −10.30, 250.03, 120.00 | 2 | Level 1, 25 coins. Visit 18.5033 and light 18.5000. No conversion archive. |

To repeat the reader check use the fixtures above in a fresh browser profile on the built site. Include the released `878defec-7f242b7d.city.gz` in `next/films/` for this build. With Play pressed and the town running, these are the fields to inspect. Keep the same profile between returns.

```js
const { visit, game } = window.one
const saved = visit.keep()
const turns = ['hero', 'mine'].map(name =>
  JSON.parse(localStorage.getItem('test-one.both-hands.' + name + '.1')).turn)
console.log(saved, turns, game.hero.pos, visit.earner.person, visit.won.finds,
  visit.quests.chose('m6', 'cart'), visit.quests.chose('m6', 'stair'),
  visit.quests.step('m7')?.id, visit.hour, window.__city.dress.air.hours.clock,
  localStorage.getItem('test-one.before-city')?.length)
```

The old-room backup and both recovery paths are checked independently in [save-world](../../../../../tests/v3/save-world.test.ts). The Chrome run covered ordinary title entry and reload. It did not force quota exhaustion, restore a broken archive through the menu, walk the routes or inspect pictures on a device.

### Public checkpoints

[The cart and tap](https://github.com/Raynos/nine-dragon-clean-room/commit/4113f40e) now use the same checkpoints as [the runner tests](../../../../../tests/v3/save-events.test.ts). The [cart fight](../../../../../tests/districts/on-the-cart.test.ts) reproduces a page close while the collector is throwing a load off. A second visit retains the previous complete landing, the remaining cargo and the collector. The [two queues](../../../../../tests/districts/one-tap.test.ts) resume at the last full can with the lock still in progress and the original amount of time to interrupt it. Both tests close in the first frame of the earned victory scene and verify one first payment after two returns.

A [quick return](https://github.com/Raynos/nine-dragon-clean-room/commit/ef64f3a8) keeps the remaining offer time without announcing another task. Originally, visiting the next street and immediately coming back set both absolute deadlines to 13 seconds of play. They should have been 261 for the cart and 241 for the tap. The 12-second grace period is now stored separately from the signal.

These are combat simulations on a plain test floor. They preserve living attackers by role and a pending grab or lock. They rebuild bodies at safe points and never save an in-flight projectile or physics handle. A long absence currently resolves on the next eligible visit to the street. Reporting it before the player returns still needs the city-level Wire and event work.

```sh
node tools/test.mjs tests/v3/save-baseline.test.ts tests/v3/save-world.test.ts tests/v3/save-recovery.test.ts
node tools/test.mjs tests/v3/save-street.test.ts tests/v3/save-hour.test.ts tests/v3/save-events.test.ts
node tools/test.mjs tests/districts/on-the-cart.test.ts tests/districts/one-tap.test.ts tests/zone/big-events.test.ts
```

The closing regression run covered 102 tests across 14 files. To rerun the complete set use the three commands above plus the following.

```sh
node tools/test.mjs tests/v3/neighbours.test.ts tests/zone/saves.test.ts tests/zone/sure.test.ts tests/page/one-pause.test.ts tests/zone/early.test.ts
```
