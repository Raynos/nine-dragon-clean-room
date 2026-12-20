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
