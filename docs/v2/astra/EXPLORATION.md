# The Square before lunch

The opening offers the full reveal or immediate control. Cold production Chrome on desktop reached New game in 7.61 seconds. Holding forward when the first shot framed gave back control at 0.22 seconds of game time and moved the Courier 0.7 m by 8.44 seconds from navigation. Leaving the reveal alone took about 30.6 seconds from New game to control. The probe starts from a fresh browser context and excludes human time at the title.

The quiet route lets the Courier take Shan’s fishing conversation on the street, follow the Pigeon Roofs pin and record Mei’s tape while Qiao’s lunch remains available. The shortcut run reached the radio in about 23 seconds of game time. Shan followed to the roof and replied as soon as Mei finished speaking. Chrome loaded his recorded take and its mouth track. The tape remains replayable through Continue. Shan’s reply falls away if the Courier leaves or the shooting occurs. On Continue before lunch, Shan starts in a clear spot on the player’s deck when there is room.

The Square tests cover the alternative answer to Shan, the Switch House before lunch, returning for the towel and pencil, and approaching Qiao directly. The browser probe follows a map pin and advances spoken choices by hand. Discovering unmarked entrances without the chart still needs a first-time playtest.

The combined Square regression starts on a fresh save and takes Shan’s conversation, the rooftop radio and ladder, Mei’s notices, the peaceful Switch House route, the feeder’s spare cable and Mei’s broadcast choice before lunch. It uses walking, climbing, hooking and interaction controls against the live controller. Continue is exercised on the roof, inside the Switch House, while carrying the cable and immediately after the shooting. The route checks each payout, the current story objective, the locked Station before lunch and its opening after the escape. Separate tests cover the other choice and combat variants.

Recording from the edge of the radio prompt now clears the pin for that set. The prompt reaches farther than the arrival marker, so completing the recording could previously leave the map directing the Courier to a set they had already found. A pin to another destination stays selected.

Shan now gives way to actual moving residents on the same level. The pause lasts up to 0.62 seconds and leaves the Courier free to move. Chrome observed him pause for 0.617 seconds as a resident crossed the direct lunch route. The Courier still reached Qiao at 15.15 seconds of game time. The controller tests drive the Courier through street and roof crossings while Shan waits and catches up. Continuing from the original recorded rooftop save put Shan 0.81 m away and made Talk to Shan immediately available.

## Saving beside the loft

One run reached the radio at 264 m and walked another eight metres without saving the roof. The last camp was still on the stair at 262.70 m. The loft challenge was asleep but its eight-metre recovery buffer included the receiver. Peaceful travel now keeps three metres clear of the boundary of a dormant, opt-in fight. Active and hostile camps keep eight metres. Defeat always uses the larger distance.

The repeat run with the fishing choice restored the Courier at 264.03 m and Shan 0.84 m away. The browser check now requires the full roof elevation. The regression also checks that a defeat there still places you outside the larger buffer. The feeder repair in the same district now counts complete input ticks, so a 0.6-second hold succeeds after the 36th interval even following a load.

## Reproduce

Set `SQUARE_IMAGES` to a directory to keep five screenshots of the choice, tuning, reply and return alongside the run report. This uses normal dialogue, keyboard input and the saved rooftop position.

Serve a local production build, then run the Chrome probe with the full reveal. Add `--walk-skip` to skip it while keeping the same quiet detour. Add `--opening-only` to measure input without the detour, or `--table-only` to walk directly to Qiao and open the lunch conversation. The report records timings, spoken line IDs, the reply’s voice request, observed traffic pauses and the restored checkpoint. Set `SQUARE_SAVE` to export the real save. Pass a recorded Pigeon Roofs save as the last argument to check Continue alone.

```bash
PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/square-exploration.mjs \
  http://127.0.0.1:47882/ /tmp/square-exploration.json
pnpm v2:test tests/chapter/receiver.test.ts tests/chapter/tomorrow.test.ts \
  tests/chapter/opening.test.ts tests/chapter/switch.test.ts \
  tests/chapter/blackout.test.ts --maxWorkers=2
```
