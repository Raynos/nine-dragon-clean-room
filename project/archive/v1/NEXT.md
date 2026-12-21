# What's next

> **Current V2 plans** · [City Megabuild](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) · [Levels 1–6](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) · [Graphics Maxx](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md)
>
> V1 tasks follow.

**This page is about the first game, V1. For V2 use the current plans above.**


Written 2026-11-30. The game is built and plays from level 1 to the final boss
in a phone-sized desktop browser. It has never been run on a real phone, so the
README's finish line ("play it on a phone ... AAA the whole way") is not met
yet. This list is in priority order.

## 1. Play it on the iPhone 17 Pro

Nothing below has been measured on a device. Start the server with `pnpm dev`
(port 47319) and open the Network URL it prints in iOS Safari.

Play the first ten minutes in portrait, then rotate to landscape, and note:

- Frame rate standing in Nine Dragon Square, in a fight, and in a downpour.
  Scenes run 0.85-1.7 M triangles per frame.
- The hitch when a new level streams in (stairs, lift, cable car, Dragon Line).
- Whether Safari reloads or kills the tab. Steady-state memory is about 560 MB
  CPU-side plus GPU with three levels loaded.
- Touch feel: move stick, camera drag, first-person aim with the crossbow,
  the jump / dodge / grapple cluster, and the umbrella (hold jump to open,
  tap jump to fold).
- Safe areas: nothing under the Dynamic Island or the home indicator, in both
  orientations.
- Audio: does it start on the first tap, and does anything sound wrong. It has
  never been listened to.
- Backgrounding: switch apps mid-fight and come back. The game should have
  saved, gone quiet, and resumed. This path has not been exercised at all.

## 2. One continuous hand-played run

The autopilot (`?bot`) finishes all 22 main quests, but it warps between
objectives and simulates the grapple, glide, freefall and rooftop steps. Those
moves and all eight stair flights were tested separately with real key input.
Nobody has walked the whole main quest in one sitting. Do that once, on the
phone, and write down every place the route to the next objective is unclear.

## 3. Known loose ends

- Side quests and bounties have not been rerun since the Coil Warden spawn
  share was doubled. Run `__bot.start({sides: true})` and expect zero
  fallbacks.
- The bounty board ignores taps while the ending card is still up. Harmless,
  but confirm it works after "Walk the Stack".
- Rat Alley has no grapple point in sight from inside the alley. Other places
  sampled had 11-22. Add one or two anchors on the alley's fire escapes.
- The near-camera fade leaves a few speckles at the bottom of the frame where
  an enemy's legs sit in the fade band.
- A stair climb is 54 m per level and takes about 22 seconds. Decide whether
  that is the right pace or whether stairs need a sprint boost.

## 4. If the phone is slow

In rough order of payoff:

- Check which quality tier Auto settles on (Settings > Graphics) and whether
  forcing Low is enough.
- Cut draw distance and neighbour-level detail before touching the level the
  player is on.
- Spread level builds over more frames so streaming never drops a frame.
- Keep only the current level plus the one the player is heading toward,
  instead of both neighbours.

## 5. Polish still worth doing

- Landscape HUD against Genshin Impact and desktop HUD against Guild Wars 2,
  side by side with real screenshots of those games.
- A pass on secrets and collectibles: 20 scrolls, 36 caches and 16 chests are
  placed, but nobody has checked each one is reachable and worth the detour.
- Audio mix and music transitions, once someone has listened.

## How to drive it

- `pnpm dev` serves on port 47319 (`strictPort`; other agents use other ports).
- URL flags: `?touch` forces the touch HUD, `?notitle` skips the title card,
  `?bot` loads the autopilot.
- In the console: `__dbg.go(level, x, z)` warps, `__dbg.game` is the game,
  `__bot.start({sides, godmode, until})` runs the autopilot and `__bot.log`
  holds what it did.
- `pnpm build` and `pnpm vitest run` (76 tests) both pass.
