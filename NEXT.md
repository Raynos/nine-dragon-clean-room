# Next session · Nine Dragon: Both Hands

22 December 2026 · **The city and story are being built again.** Start with [the Both Hands plan](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md), then [the handoff](docs/research/v2-for-real/HANDOFF.md) and [the decisions](docs/research/v2-for-real/DECISIONS.md). [The owner's page](project/OWNER.md) says go, pause or stop. Helpers read [their rules](project/HELPERS.md) first.

- **The new game** lives in `pages/` and opens at [next/](https://raynos.github.io/nine-dragon-clean-room/next/). `pnpm next` serves it here on port 47331. Every folder under `pages/` with an `index.html` is a page of its own.
- **The old game, Dead Drop,** stays at [play/](https://raynos.github.io/nine-dragon-clean-room/play/). The site builds it, the guide and `look/` from the tag `dead-drop`, and refuses to publish if a byte changed ([tools/dead-drop.ts](tools/dead-drop.ts)). Editing `src/` no longer changes the public game.

Everything below is about the old city. Its story, its city and its plans are replaced. Read it only to work on code that came from it.

---

# The old city · Dead Drop

21 December 2026 UTC · [Plans and progress](docs/plans/README.md) · [Project status](project/README.md) · [Docs index](docs/README.md) · [Play](https://raynos.github.io/nine-dragon-clean-room/play/) · [Field notes](https://nine-dragon-field-notes.raynos.chatgpt.site/)

**The biggest problem from the playtest is the city as a whole.** Keep the pockets of life that already work. A walk through an alley feels convincing in isolation. Looking across the next three streets, down from a train or up from below the steps gives away how they were put together. The goal is a Chongqing-like hill city where the high street on one side of a block is a roof on the other side. The player should be able to reason about how the street reaches the next district just by looking.

## Where the last pass ended

Resume with [CS5 at Bridge House](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-21-codex-city-structure-PLAN.md#progress). Update the work row and its evidence in the plan. The [plan index](docs/plans/README.md#updating-progress) explains how to check the same rows in Herdr.

Start with the [six matched city views](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-21-codex-city-structure-PLAN.md) and the [three gameplay comparisons](docs/v2/astra/BUILD.md#after-the-player-review). The broad changes are in the game. The next test is a real crossing of the city, especially from Bridge House back towards the lantern well. The last player saw the earlier versions. Keep the current changes open for their judgement.

- The final apartment survey found 762,600 occupied cells in one connected volume. Before the first support pass there were 12 separate components and 1,304 cells that failed the bearing rule. The test says nothing about whether a room over a long alley makes sense. Look straight across and then turn round underneath.
- [Taiping and Dragon Vein](src/ground/channel.ts) now share service buildings. Follow their faces down from 220 to the channel at 196. The [street structure](src/cityscape/structure.ts) supplies the soffits and beams. A real drop at X −15.5, Z −7 remains open. The high kite scaffold has its own structure.
- At the market, the photographer's hidden room sits inside the new ramp support. The first infill blocked its threshold at X −34, Y 238, Z 12. The [fix](src/places/stack/market.ts) uses the room's actual footprint and [slab heights](src/places/stack/backrooms.ts). Both the navigation and detour suites now walk in and use the fixtures again. Treat every room as a three-dimensional reservation when changing the mass.
- The independent V1 game is recoverable with its own lockfile using [the archive instructions](project/archive/README.md). Stay at the root to work on Dead Drop. The [structure audit](project/STRUCTURE-AUDIT.md) explains what moved and which old tools still have users.
- [The local lighting change](src/look/placed.ts) follows the hero's distance from the theatre walls and the state of Red Mask’s circuit. Test a victory, a death, an early exit through the clinic and a return in rain. Both renderers were checked during the fight and on exiting while the blackout was still active.
- [Hawk’s outfit](src/hero/livery.ts) and [the Ma shot](src/chapter/hawk-scenes.ts) received a close-up pass. The [first-person bow](src/look/props.ts) now rolls through reload and recoils on fire. A press toggles aim. Look at queued attacks during a camera transition, plus the grips seen from outside the Courier. The held-hand report is the biggest remaining uncertainty in that sequence.

## Read in this order

1. [City Megabuild](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) is the current V2 master plan. It sits under the original [zone brief](ZONE-DESCRIPTION.md). The document named MASTER-PLAN in [the archive](project/archive/README.md) preserves older district research.
2. [Levels 1–6](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) defines the scope of Dead Drop. Stay with the current six districts until the player accepts the slice. Leave levels 7–20 in planning.
3. [Graphics Maxx](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md) is the rendering plan. The [Tokyo art study](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-20-codex-covered-road-realism-PLAN.md#what-the-comparison-actually-shows) links [the original tweet](https://x.com/semichenkko/status/2134451442706497834). Motion, believable scale and what the light touches matter as much as a still.
4. [Build evidence](docs/v2/astra/BUILD.md) describes what the previous build did. [Review matrix](docs/v2/astra/REVIEW-MATRIX.md) lists checks. The current article includes the changes prompted by the player’s reports of missing structure, broken weapon poses and flat lighting.
5. [Project status](project/README.md) links the remaining subplans and [structure audit](project/STRUCTURE-AUDIT.md). The [V1 task list](project/archive/v1/NEXT.md) belongs to the earlier game.

## Getting a trustworthy build

There is one active game. Use Node 24, pnpm 10 and the repository root. The entry is [src/main.ts](src/main.ts). The live world is the stack in [src/ground/stack.ts](src/ground/stack.ts). Several older geometry experiments and standalone viewers remain as development tools. Check which entry point produces a screenshot before changing code.

~~~sh
pnpm install --frozen-lockfile
pnpm dev
~~~

Open [the dev server](http://localhost:47329/). To review the production layout, run `pnpm site` and serve `dist-site` as static files. The guide lives at the root, the game at `play/`, and the graphics study at `look/`. Keep the same browser origin when testing a saved game. `nine-dragon.v2.dead-drop` and `nine-dragon.v2.settings` are intentional persistent keys. Use isolated profiles for seeded runs. Keep the player's own save intact.

~~~sh
pnpm typecheck
pnpm test tests/ground/stack.test.ts tests/stack-camera.test.ts tests/stack-skyline.test.ts tests/stack-rail-art.test.ts --maxWorkers 2
pnpm test tests/chapter/navigation.test.ts tests/chapter/detours.test.ts tests/chapter/surgery.test.ts --maxWorkers 2
pnpm test tests/chapter/connections.test.ts tests/chapter/carriage.test.ts tests/chapter/recovery.test.ts tests/hero/arsenal.test.ts --maxWorkers 2
pnpm test --maxWorkers 2 --hookTimeout 50000
pnpm build
pnpm site
~~~

The Vite plugins generate the route map, portrait heads and dialogue envelopes. After a geometry edit, verify that [the ground cache key](tools/ground.ts) includes every file contributing to the shape. Test a clean production build before assuming a local pass matches CI. The [Pages workflow](.github/workflows/pages.yml) deploys main. Confirm the guide displays the intended revision and the game opens under the deployed base path.

## Immediate city work

### The two layers to inspect together

- The [physical section](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md), its [authored rectangles](docs/v2/stack-plan.data.mjs) and [derived slice](docs/v2/stack-plan.slice.mjs) describe 353 pieces of traversable ground. In these files, height zero means Dragon Gate Square. [The atlas](src/ground/atlas.ts) adds 250 metres. Runtime cameras and collision use the resulting world heights.
- [Street construction](src/ground/stack.ts), [edge decisions](src/ground/edges.ts) and [Build](src/places/build.ts) produce paving, rails, grates, ramps, individual treads and smooth collision. District details live in [src/places/stack/](src/places/stack/).
- [The skyline](src/cityscape/faces.ts) is carved out of five-metre cells. [Relief](src/cityscape/relief.ts) adds galleries, services and framing. [Skyline](src/cityscape/skyline.ts) draws that material separately from street paving. [The physical shell](src/ground/stack-shell.ts) shares the occupied cells. Its camera reserve extends below hanging fixtures. Avoid treating that extra clearance as a landing.
- A single connected mass can still have an implausible overhang. A route that passes the controller suite can still look like a stack of floating platforms. Inspect both on every revision.

### Repeat the player’s route

The coordinates below are in metres in the running game. X increases east, Z south. Use an uninterrupted walk in both directions, then compare the same fixed pictures with the camera at street height.

| Location | How to see the problem | What should be visible |
|---|---|---|
| Dragon Gate Square | Leave the covered street, look over the red railing and turn back underneath it. Follow the track at platform height and from below. | Station bearings line up with piers or buildings. Keep the line of sight from Siu’s roof to the train. The market across the gap has a plausible base. |
| Through-Tower Station | Walk the concourse to the train and look back from the bend and the street below. | The train passes through deliberate openings. Towers continue down to occupied floors. Check the roof fixtures at all four corners. |
| West Market | Follow K2 from X −58 to −20 at Z 8–18, descending from 255 to 248. Look behind the fruit stalls and from across the tracks. | Homes and doors meet a terrace or balcony. The street below has enough headroom. Follow the gallery to its bearings and check that it is reachable by hook. |
| Eighteen Steps | Trace the rise in both directions, leave via a roof and turn around to see the return flights. | Stringers follow the treads, landings have bearings and handrails agree with the walkable edges. Keep the optional hook targets clear. |
| Taiping Ward | Descend a15 east from (−45, 224, −3) through a12 to a8 and d1 at 220. Turn north onto W3. Look back at a13. | Each drop has a reason. Group the deck into a convincing street. See which openings serve stairs, flight or daylight before filling them. Check the camera below a6, which is at 210. |
| Dragon Vein | Start at f1 (−34, 196, −1). Look west to f3, then east and up. Walk f2 down towards Z 42 and look north from below V3. | Grounded stair flights, a plausible structure below Laundry Deck and a clean route under it. The underside of an elevated street should never read as upside-down tiled paving. |

### Review each intervention

1. Draw the occupied section, including where every floor bears and where a pedestrian can enter. Start with walls, shop depths and retaining blocks that can carry the hill. Reserve columns and beams for places where air or a route must stay open.
2. Map every void to a use. Retain the named stair mouths, grates, station clearance, reachable hook landings, light shafts and umbrella routes. Close accidental leftover spaces. Remove railings made redundant by new infill. An invisible lip is acceptable at a dangerous visible rail if a player could otherwise escape the world.
3. Connect elevated public spaces to walls, abutments or continuous cores. Match material scale on fronts, ends and undersides. Look for floating planter boxes, stalls and pipes after removing anything that used to support them.
4. Test the lower street, upstairs edge, next district, moving train and return trip. Compare desktop and phone. Check the map, NPC paths, boss moves, landing saves and recovery. Keep the path from the first square through every district physically open.
5. Capture a continuous 20-second pass with an identifiable start and finish. Include a turn, moving transport and a near foreground object against distant architecture. Repeat it in rain. Keep frame timing and peak memory beside the pictures.

## Fixes already made and how to challenge them

| Change | Evidence to repeat |
|---|---|
| `97b45ff8` and `e75ad901` open public movement, including contract routes | Start with no unlocks. Travel by foot, hook and landing. Return from the far district. Reload away from the story. Story, train service and secured rooms must still respect quests. |
| `49c51524` holds the 9:40 during the train encounter | Step onto the platform while the objective asks for a fight or the cab. Reboard, finish, then check normal departures in free play. See [carriage rules](src/chapter/carriage.ts). |
| `c0a41f6d` and `858b9f9b` rebuild the skyline supports and station piers | Recheck the upper roof corners, the height of the train openings and the unobstructed view from the kite launch. See [skyline tests](tests/stack-skyline.test.ts). |
| `56c69f98` and `dbb98f40` catch falls | The lowest playable street is at 190. The old recovery threshold was −12. Test a missed landing at the bottom, then land on real masonry from above. [Stack camera tests](tests/stack-camera.test.ts) cover two previously intangible rooftops. Check for inaccessible pits on the new solid surfaces. |
| `83aefdc3` separates the playable camera from dialogue and clears weapon constraints | Enter a scene from first-person aim, on a charged shot and during a melee recovery. Test the return blend and skip. Check that both eyes, hands and the drawn weapon agree on the first gameplay frame. |

## Combat, lighting and character art

**Reproduce the held-hand problem.** The player's right hand stayed pinched in the air across walking, attacking, descending and falling. The exact input chain is unknown. Try cycling the guandao, sword, butterfly blades and crossbow while dodging, interacting and landing. Inspect [CourierBody](src/game/courier.ts), [weapon rack](src/hero/weapons/rack.ts), [hero state reuse](src/hero/hero.ts), [animator](src/hero/anim/animator.ts) and [Fighter](src/combat/fighter.ts). Record the selected weapon, current action and timer, parry, first-person blend, grip and actual mesh visibility. The stale pole constraint was a reproducible defect. Confirm whether another path remains.

**Hawk and the crossbow.** [Window Seat and On the Wire](src/chapter/hawk-scenes.ts) contain the exact shots. On `you.counted`, there should be two hands on the actor, no extra weapon arms and no sight on his chin. Hawk’s projected laser belongs to the scene. On `hawk.ma`, inspect the helmet crown, neck seam, chest hardware and shoulder silhouette. Check the speaker at wide desktop and tall phone ratios. In gameplay, inspect the bow fully drawn, sighted, firing, swapping and reloading. Look for an exposed rectangular stock, disconnected fingers and flat neon material.

**The operating theatre.** The room is W-hall at X 28–56, Z −80 to −52, floor 220. During the Red Mask fight the player should understand the reflected-light mechanic from the lighting. Compare normal, emergency, blackout, revealed and repaired states. Preserve readable floor tells, boss silhouette, switches and exit. Leave and re-enter at another elevation. Restore daylight after the fight. See [surgery rules](src/chapter/surgery.ts), [lights](src/cityscape/surgery-lights.ts), [hall](src/cityscape/surgery-hall.ts) and [street exposure](src/look/placed.ts).

## Art, sound and devices

- The [Foundry ledger](docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-20-codex-foundry-PLAN.md) and [exact selections](tools/foundry/selection.json) distinguish delivered models from the models used at runtime. The separate art branch is an ongoing source of work. Review it before integration. Keep attribution and the phone tier intact.
- Audio should stay silent through loading and the menu. Check New Game, Continue, skip, rain and nearby speech. Each of 823 scripted lines has two recordings. Compare stamps, mouth tracks, built voice files and actual playback after any edit.
- The [phone startup report](docs/v2/astra/PHONE-STARTUP.md) separates a phone-shaped browser, the iOS Simulator and a real phone. The major speed and memory goal remains open. Measure cold first movement, pause hitches, reload, renderer and GPU memory separately. Use a real device to establish stability.
- Capture meaningful deltas in the [field notes](https://nine-dragon-field-notes.raynos.chatgpt.site/) with the same camera, aspect ratio, light and play state. Keep evidence of regressions as well as successful views.

## Suggested skills

Use the browser skill when a real input sequence or repeatable capture is needed. The Sites skill applies to the field notes. A handoff should link to existing reports and call out new findings. Keep this file current when a real player invalidates an older claim.
