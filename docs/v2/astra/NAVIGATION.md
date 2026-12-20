# Square prompts and district navigation

Holding Use before walking up to a different interaction used to complete the new action immediately. A hold now starts only on a fresh press at the offered object. Losing that prompt, stepping out of range or finishing the action ends its hold. Production Chrome exercised ten alternating choices at the Station clock shop. The Courier could walk in with Use held, then had to release and press on the small green clock to earn the room’s reward.

A map or radio pin keeps its selected place during a ride or the evacuation. Story travel guidance resumes temporarily, and the chart keeps the paused pin visible and clearable. On landing, the walking instruction is recalculated from the Courier’s new position. Route visibility rays now use the length of the same vector they cast on steep stairs and slopes.

| Check | Result |
|---|---|
| Eight marked routes across elevations | Followed the actual guidance to six radio sets and two overlooks with no defeat or rescue |
| Square offers | The tea hatch advances Seven’s story interaction. The workshop opens, accepts payment and leaves the Station street exit playable on foot |
| Cache and vista access | 12 caches and 6 outlooks resolve at their physical prompts. The carriage lamp and the Steps overlook use working authored hooks |
| Hidden rooms | Entered five real doorways, solved each fixture and received 55 coins and 10 parts. The Square’s Second Latch separately verifies its key, door and reward through a reload |
| Repeat jobs and signals | Chrome opened the Square board and chose Take & Follow in two inputs, walked by the marker to the Laundry Landing and back, and collected exactly 16 coins. The controller tests complete all 24 work orders, repeat hunts and verify the radio rewards and follow-up |

The opening cut used to spend the first walk/look hint while the HUD was hidden. A hint now spends its display time while it is presented, including after an opening, speech, banner or another interaction. The opening test holds back gameplay for eight simulated seconds and checks that the prompt still has its display time when controls return.

## The chase out of Gauge Yard

Choose to pursue Ma. The plume at the lower vent rises 25 metres to the red main. Open the valve and hold Jump in the steam. The umbrella brings you above the lip. Steer towards the landing, fold and cross to the pressure stair. If you prefer to walk, leave the plume and follow the repair stair through the works. Both routes reach Ma and his seal.

The old guide sent the Courier on a 207.8 m walk to the upper landing as soon as the valve opened. It also showed the previous district’s remaining distance for the first moments of a new instruction. A run starting beside the copier logged three warnings during the pursuit, one on the way to West Market and one on the return to Dragon Gate Square.

In `7d67aa60` the same local fixture marked 24.9 m at takeoff, reached the upper floor in seven seconds, and turned towards the seal. The test driver reached the station without a navigation warning. This is a controlled route, separate from the [uninterrupted desktop run](PHYSICS.md). A second test loads a save after the valve opens, checks the plume, visits the stair landings in order and takes the seal. A stationary control at Pipe Gate still produces a warning after twelve seconds.

Run `pnpm v2:test tests/chapter/escape.test.ts tests/chapter/journey.test.ts` to check the route and both chapter endings.

## Wait for the last door at Through-Tower Station

The 9:40 had no arrival time on the objective. The hunt interview with Pang reached the boarding mark. An unassisted test from a metre to the side of the mark stopped to ask about Night Porter and let the train leave. The long chapter driver reached the train because it steered the last few metres itself. Its warning on that trip came immediately after a 28-second wait on the correct spot.

The first trip now shows the arrival estimate inside 14 m on the platform. The mark tells you to line up, wait or walk through as the rear door opens. Walk back to the counter to ask Pang about the hunt. An inspection save uses the same directions. The train keeps its schedule.

The old estimate charged the full acceleration time even during braking. It could still show eight seconds on arrival. On a repeat of this approach the train pulled in after about 21 seconds. Quarter-second samples of the revised clock differed from the observed stop by at most 0.1 s at the precision recorded. [The carriage test](../../../v2/tests/chapter/carriage.test.ts) checks every tick to a 0.3 s tolerance. It drives the regular guide without the journey driver's boarding help and requires the Courier to cross the sill, reach inspection and have no warnings.

## Reproduce

Use the production build and exported open-gates save from the [save audit](STABILITY.md). The Chrome probe starts from controlled Continue locations, then walks and interacts with the real page. The controller tests use the current Stack collision and navigation, ordinary input and fixed starting locations. Unbriefed turn choices and hidden-room discovery time still need a human playtest.

`--board-only` isolates the recovery job. `NAVIGATION_IMAGES=/tmp/navigation-images` saves work-board and clock-shop screenshots.

```bash
PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/navigation-browser.mjs \
  http://127.0.0.1:47858/ /tmp/nd-qa-save.open-gates.json /tmp/navigation.json
pnpm v2:test tests/chapter/navigation.test.ts tests/chapter/directions.test.ts \
  tests/chapter/contracts.test.ts tests/chapter/hunts.test.ts \
  tests/chapter/receiver.test.ts tests/chapter/finds.test.ts \
  tests/chapter/opening.test.ts tests/chapter/journey.test.ts --maxWorkers=2
```
