# Street Wire · V09

[Street Wire brief](../../docs/plans/NINE-DRAGON-CITY-SAGA/v3/LIFE.md#street-wire) · [City part](../../src/zone/open/wire.ts) · [Local routes](../../src/zone/wire/routes.ts) · [Public handoffs](../../src/zone/public/wire.ts)

## In the city

Stand on the handset side of the radio counter on Hum Street or in West Market. Stand at the dial to keep tuning the radio. Street Wire is also in Pause during free city play. The menu names the first free shortcut among Y, U and H. Existing bindings and text entry take precedence.

The first notice says who the names belong to. Joining enables the written list. A conversation on foot is available without joining. The six replies do not change the selected quest. Asking for a first turn and pinning it take separate presses. A turn expires on arrival, a change of work or dismissal. Quiet suppresses notes from the line. An interaction at the tool still works. Leaving clears the request and pin. A second hero has a separate list of meetings, preference and checkpoint.

A request brings a figure from the street crowd to a physical stop. Walk up and use the named tool. Carry the work through to the second point. Choosing the solo reply gives an alternative first action and requires both stops. Finishing alone adds no meeting with the other person. A saved request remembers a stop, never a claim to be in position.

| Local round | Handoff |
| --- | --- |
| Tin Cup | Carry half the order before it goes cold. |
| Hem | Release the roll at the lift and tighten the seam. The next shift moves to the market. |
| Long Step | Release the brake and set the wheel chock. |
| Chalk | Hand over the school bag and meet on the next stair turn. |
| Spare Coil | Turn the spare contact and check the second lamp while the first contact stays held. |
| Reed | Carry the post between quay stops. Rain changes the route. |
| Small Hours | Follow the felt to the loose peg. Running changes the remembered result. |
| Wax | Bring a covered wick to the threshold. The procession takes precedence. |
| Offcut | Match the test strip. The worker waits for clearance before moving. |
| Hook Eye | Pass the loaded end and reach the next cleat while the first is held. |
| Paper Bird | Race along the roof to the striped post. The runner hesitates once. |
| Last Leaf | Try the shears and sit together on the garden seats. |

Public work replaces the local round when that hand is free. Calling records a promise through `takeEnd`. Only walking a figure to the current handle and checking its position with `verifyArrival` enables help. Leaving, losing the loaded district or changing the handle releases the old grip with `leaveEnd`. The event owns the result, progress and pay. The Wire only reports an outcome from the saved incident or a verified deed that has reached that street.

## Focused checks

The following groups ran with `node tools/test.mjs` in the project queue. They overlap.

| Files under `tests/v3/` | Checks | Observation |
| --- | ---: | --- |
| `wire-walkers.test.ts wire-floors.test.ts wire-pause.test.ts` | 39 | Two handsets, 12 partner rounds, all eight public opening handoffs and departures, pin lifecycle, quiet play, reload, solo use, 24 routes on the shipped navigation floor and shortcut ownership. |
| `wire-walkers.test.ts wire-shift.test.ts wire-save.test.ts` | 33 | Three meeting lines, held time, a week of clock samples, delayed reports at 600 and 1800 seconds, repair after a loss, legacy reads and hero isolation. |
| `wire-save.test.ts save-world.test.ts save-baseline.test.ts` | 21 | Existing save and world fixtures still load. |
| `wire-pause.test.ts bow-pause.test.ts` | 4 | Pause keeps the practice exit and the free-city entry separate. |

The filtered type check on the source and walker tests found no faults. The navigation tests sample the packed city every quarter metre along each ordinary leg. The partner tests use the real save reader, scene graph, street registry, incident ledger and navigation tiles. They supply prior mission facts and a player position to isolate each handoff. They do not simulate a full campaign.

## Builder walk and limits

The focused browser probe is [tools/v3/wire.mjs](../../tools/v3/wire.mjs). In a reserved local browser session run `node tools/v3/wire.mjs http://localhost:54113/one/ <fresh-output>`. It enters at the Hum Street set with the game’s staged M2 entry and uses keyboard input and one emulated touch in the desktop viewport. It reads the selected job and hero state, records frames and closes the session.

At 1280 × 720 the red receiver sat on the radio. The first prompt read “E Street Wire · city characters”. The notice explained local play, how to tune the radio, the Y shortcut and Pause. I joined and opened Spare Coil’s six replies and solo option. “Where are you?” returned the current work, fan bench, level 4 and the turn straight ahead. The pin left the original job in place. “I’ll take this end” started the first handoff and brought out both tools. Walking to the bench cleared the turn and brought up “E Turn the spare contact” beside the worker.

The probe stopped there. It had selected an empty hidden hint ahead of the visible action. The saved screen and visible text both show the prompt, with no runtime exception. The probe now reads only visible hint boxes. The near pin also crossed the tracked distance at the counter, so the pin now stays on the maps. A focused check covers the map mark. A repeat of these two adjustments, both presses, touch mute and leave in Chrome remains outstanding. The zone and walker tests exercise those handoffs, quiet mode and return after a save.

The two-stop rounds share the existing crowd poses and street interaction controls. Each alternate route is an independent local strip. There is no continuous cross-city escort between shifts. The roof run uses a timed hesitation and a moving tail. A gust rescue after a fall remains unfinished. The gardener can read verified street news, with no dedicated sail inspection. Individual finger contact, sight lines along the alternate routes, public handoffs beyond the opening positions, narrow-screen layout and an unaided playthrough remain open for in-game review.
