# Public work across Nine Dragon City · V09

[Living city brief](../LIFE.md#seven-public-events) · [Street Wire walks](../../../../../v3/evidence/wire.md) · [Save history](saves.md) · [Street addresses](../../../../../src/zone/public/sites.ts) · [Walk A handovers](walk-a-shifts.md) · [Working returns](working-returns.md)

## What to find on the street

These are builder checks. The result a player sees depends on what they actually did. A pass means a signal went unanswered. A loss means the player joined and the effort failed. The event keeps the original result when a recovery also earns a job payment.

| Where the call starts | Work and choice | Where to look afterwards |
| --- | --- | --- |
| West Market, Everything on the Cart | Take the loaded bed cart, brace at the corners and pull the attacker off the load. Long Step takes the far wheel. | Look for the bed and lamp, a boarded door or the cage at street level. The porters on Rope Street recognise the knot. A later failed cart cannot board up the home that was restored. |
| The Well, One Tap | Turn on the tap, keep the lock carrier back and watch the queues merge through the first 60 cans. Tin Cup handles the other line. | Look for the shared bench, padlock or fresh chalk. Check the pails at Tower Lift. After a loss, get the lock off before the draw can return. |
| Riverside, Last Boat Up | Between M8 and M9, take the painter, stop the hook men and work the brake. Pull one hull, then four together, then the last. | Look for six boats, shut doors or a jammed winch. The third boat below Coffin Row sells a real meal. A late visitor can return the register. |
| Black Streets, The Lamp Line | After M12, carry the light between seven stops ten metres apart. A smashed lamp becomes the next handoff. Three dark positions together end the search. | White door ticks, an interrupted line or burnt lamps tell the outcome. First Station receives the searchers’ account. |
| Hanging Village, The Knot | After M15 at night, take the shaking line, brace it on the plank and tie it off. Hook Eye can cover the far end. | Look for fresh rope, dismantled hooks or a crooked threshold. Level the entrance or carry the beams. Gold Street has the order. |
| Kite Roofs, Payday | Above the bridge, release the passing cage in time. Use the windbreaks against the two rifle positions, then reach the box. | Look for coats on sale, changed posters or new coats in use. The bridge and Cloud Gardens retain one shipment. After M19, trace a discarded lining instead. |
| Four Towers, Runaway | From M19 until the M20 lever, take the rope, ride up, watch the pennant, catch the passing blade and winch it upright. | A standing flag, a bare mast or the broken hub at the lone pine. On a night pass the hub and sling first appear at dawn. Kite Roofs has the keeper’s account. The detached shaft never restores power. |

## Two ways to spend the same six minutes

The [market circuit](../../../../../src/zone/public/circuit.ts) and [freight shift](../../../../../src/zone/public/freight.ts) share one night and one `event/blackout` key. The signal needs free night after M2, before M19 and at least 360 city seconds before dawn. A held story hour cannot start one. West Market has a shaped isolator, a scale brake and two contacts up the hoist. In Porters’ Row the pennant follows a basket winch, a timed white loop on Rope Street and a second brake at the hall. At either brake, call the carriers or face the collector. Only the climber goes to the overhead contact.

The last street report retains the branch, occurrence and contribution. A win opens the shift with a meal. A loss records paired deliveries. A pass leaves the lantern route and missed trade. The first dawn ends the cut even if a rest crosses an entire day. The independent `dawn/blackout` record keeps this account. A repair never turns the original pass or loss into an event win.

## Browser returns

Use [the local probe](../../../../../tools/v3/public-walk.mjs) with a running development page, a free `nine-dragon-v3-save` browser session and a new output directory for each route. Example command for an already running local page on port 54101.

```sh
node tools/v3/public-walk.mjs http://localhost:54101/one/ /tmp/ndc-freight-walk freight
```

The probe uses the [after-M6 fixture](../../../../../tools/saves/after-mission-6.json), standing point and city time 180. For the old cart and tap it supplies a saved warning. For the cuts it waits for the local delay with no incident in the starting save. After boot it uses Play, ordinary controls, browser reload and Continue. The page stores its own progress. The active campaign objective stayed at M7’s lift. No event reward was granted for these first contributions.

| Route argument | Browser observation |
| --- | --- |
| [`cart`](public/cart-return.jpg) | Fought through the approach, took the handles with E and walked past the first landing with 12/12 items. After reload the cart waited at landing 1. Walked back, pressed E and recovered the “Let go” prompt without replaying the first fight. |
| `tap` | E opened the public tap. One can brought the existing toll yard into the fight. After reload the second can filled, with the same yard engaged and no additional event wave. |
| [`freight`](public/freight-warning.jpg) | At city second 216.42 the warning appeared. E moved the marker from 251.27 m to 216.19 m at the second landing below. Its deadline stayed at played second 1165.57 through the reload. |
| [`market`](public/market-isolators.jpg) | The receiving gate raised a two-stud cue. Held E at the matching isolator and spent no spare fuses. The saved handoff was the public scale, at the same 1165.57 deadline. All three shapes can now be read from either side and from directly above. |

A distant M7 destination originally blocked the entire incident while its clock was running. The [new alarm check](../../../../../src/zone/big.ts) leaves a 45 m approach to active story work and the same 3 m at a shared hand for action, reload and clock suspension. Films and dialogue still own the controls. The first freight pennant also disappeared against the retaining wall. The second capture shows the red cloth with its cream hem above the brake lamp in the rain.

## What was exercised separately

- [Physical stages](../../../../../tests/v3/public-stage.test.ts) use the game’s input offers, hold durations, combat, checks for real position, unloads and fresh save readers. They place the hero at individual work stops. [Approaches](../../../../../tests/v3/public-approaches.test.ts) check the stops against district ownership and actual floors, including the pine garden, feed board, bridge, two lower landings and gallery.
- [The keepers’ sling](../../../../../tests/v3/public-tower.test.ts) crosses from 331.5 m to 424.16 m on a hand-started car. The west approach is at x 126.7, z −119.35. The checks use a real carrier on the moving floor, an empty roof call, both directions, pre-window descent and [double jumps at the closed crossing](../../../../../tests/districts/four-towers-leaps.test.ts).
- [Unloaded districts](../../../../../tests/v3/public-away.test.ts) retain a warning or joined stop through saves, settle against the actual deadline and send one report. [Receiving streets](../../../../../tests/v3/public-receiving.test.ts) exercise all three outcomes on eight routes. [The caller](../../../../../tests/v3/public-wire.test.ts) can promise help on the phone. Only the correct actor at the actual work point supplies it.
- [The old cart](../../../../../tests/districts/on-the-cart.test.ts) and [the tap](../../../../../tests/districts/one-tap.test.ts) also cover full encounters with controlled movement and combat on a test floor. [The original payment checks](../../../../../tests/v3/save-events.test.ts) cover first, repeated and repaired work across returns.

The final V09 group at `8d3abe26` passed **253 tests in 29 files** on 29 December. The group includes the guard opening, both original events, save interruptions, campaign gates, power isolation, saved news and the twelve Wire partners. The filtered type checks found no faults in the changed files. In the project’s test queue the command was

```sh
node tools/test.mjs --minutes 4 tests/v3/public-*.test.ts tests/v3/save-events.test.ts \
  tests/districts/on-the-cart.test.ts tests/districts/one-tap.test.ts tests/zone/big-events.test.ts \
  tests/zone/happens.test.ts tests/zone/power.test.ts tests/zone/cut.test.ts \
  tests/districts/west-market.test.ts tests/zone/early.test.ts tests/districts/four-towers-leaps.test.ts \
  tests/news/news.test.ts tests/v3/wire-*.test.ts tests/zone/nameless.test.ts tests/zone/way-out.test.ts
```

The browser checks used a local desktop game and staged starting saves. They cover entries, physical actions and returns. Completing every route from a new character, reaching the high contact unaided on a phone and judging each street independently remain review work.
