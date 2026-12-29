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
