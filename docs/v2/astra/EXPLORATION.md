# The Square before lunch

The opening offers the full reveal or immediate control. Cold production Chrome on desktop reached New game in 7.61 seconds. Holding forward when the first shot framed gave back control at 0.22 seconds of game time and moved the Courier 0.7 m by 8.44 seconds from navigation. Leaving the reveal alone took about 30.6 seconds from New game to control. The probe starts from a fresh browser context and excludes human time at the title.

The quiet route lets the Courier take Shan’s fishing conversation on the street, follow the Pigeon Roofs pin and record Mei’s tape while Qiao’s lunch remains available. The shortcut run reached the radio in about 23 seconds of game time. Shan followed to the roof and replied as soon as Mei finished speaking. Chrome loaded his recorded take and its mouth track. The tape remains replayable through Continue. Shan’s reply falls away if the Courier leaves or the shooting occurs. On Continue before lunch, Shan starts in a clear spot on the player’s deck when there is room.

The Square tests cover the alternative answer to Shan, the Switch House before lunch, returning for the towel and pencil, and approaching Qiao directly. The browser probe follows a map pin and advances spoken choices by hand. Discovering unmarked entrances without the chart still needs a first-time playtest.

Pigeon Roofs broadcasts at **95.6 MHz**. The set also accepts one click either way. The first live run stopped at 95.8 with all five bars lit. The [browser check](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/playtest/square-exploration.mjs) now tunes to the centre and checks that the visible dial, the accessible label and the signal meter agree. The second run on GitHub Pages showed 95.6, played both parts of the tape and loaded Shan’s reply. After a reload the pair were still on the roof and the delivery had yet to start.

The combined Square regression starts on a fresh save and takes Shan’s conversation, the rooftop radio and ladder, Mei’s notices, the peaceful Switch House route, the feeder’s spare cable and Mei’s broadcast choice before lunch. It uses walking, climbing, hooking and interaction controls against the live controller. Continue is exercised on the roof, inside the Switch House, while carrying the cable and immediately after the shooting. The route checks each payout, the current story objective, the locked Station before lunch and its opening after the escape. Separate tests cover the other choice and combat variants.

Recording from the edge of the radio prompt now clears the pin for that set. The prompt reaches farther than the arrival marker, so completing the recording could previously leave the map directing the Courier to a set they had already found. A pin to another destination stays selected.

Shan now gives way to actual moving residents on the same level. The pause lasts up to 0.62 seconds and leaves the Courier free to move. Chrome observed him pause for 0.617 seconds as a resident crossed the direct lunch route. The Courier still reached Qiao at 15.15 seconds of game time. The controller tests drive the Courier through street and roof crossings while Shan waits and catches up. Continuing from the original recorded rooftop save put Shan 0.81 m away and made Talk to Shan immediately available.

## The Second Latch

The tea stores are open to a level-one courier before lunch. [Seven’s table](BUILD.md#behind-the-second-latch) is one way to test what happens when a player runs away from the delivery while Shan is still talking. The journal has a [playable copy](https://nine-dragon-field-notes.raynos.chatgpt.site/#sevens-table), including the two first-visit readings. The browser page keeps practice marks locally. The game uses three separate quest flags.

### The spoken clues

Try the locked hatch first to hear a neighbour describe the cord. Look below the three cards on the back shelf. Seven says where to take the key. Both the key and the lock have a green knot and a paper slip bearing her number. [Try the two photographs](https://nine-dragon-field-notes.raynos.chatgpt.site/#green-cord) with the same two recordings. Keyboard focus shows the place to look. On a touch screen, use **Show me where** if you want the mark.

![The spare key under the oolong card.](photos/cord.webp)

The grille and serving ledge rise on separate guides. The sound of the roller lasts 0.426 seconds. The barrier holds through the first 92% of the lift. Saving partway through restores the counter fully raised. The sprint check presses the key without releasing movement, waits against the physical stop, then passes under the ledge and repeats the crossing after loading the save.

In the Pages run of `6e10da13`, the input script went on to tea as soon as the key turned. The first frame at the threshold had 2.47 m of clearance from the Courier’s feet. There was one sound at pickup and one rattle at the hatch. The player sat immediately, solved the chariot and reached Qiao at 33.52 seconds on the game clock.

The original approach could lose the whole picture to the freight awning for a few frames. The regression covers nine spots, thirteen compass angles, nine camera pitches and three window shapes with a raised shoulder. The earlier build crossed the lower lip on 1,651 of those 3,159 sight lines. The new camera stops cleared all of them. The test deliberately targets bad angles, so the count measures coverage of that fault.

### Gate to lunch

On 20 December the production browser checks below began at **New game**. They use movement and interaction keys, timed prompt checks and ordinary buttons. They never set the Courier’s position, camera, quest flags or wallet. They know the turns, so the seconds below measure the dialogue handoff, not exploration time for a new player.

| Opening | Pour tea | Shan whispers | Seven answers | Reach Qiao |
|---|---:|---:|---:|---:|
| Take control immediately | 12.6 s | 13.28 s | 17.40 s | 29.50 s |
| Let the whole reveal play | 42.3 s | 43.00 s | 47.12 s | 59.05 s |
| Take control and sit immediately | 12.4 s | 13.32 s | 17.43 s | 33.85 s |

All three runs reached the green cord, walked round the shop, turned the brass key, solved the chariot and reached the lunch scene without a fight, a death or a premature delivery. The clock stops on the board. In the immediate-seat run the recorded take of Shan’s roof story stayed at 5.0664 s for the entire 1.25 s observation. Both the voice and the subtitle resumed on return to the room.

In the original fast run Seven explained a latch the player had already opened. She reached the dumpling line 16.5 s after the pour. Now an unplayed latch hint expires when the door opens. The full reveal still put that hint at 38.08 s, before the unlock at 39.6 s. Keep the three blue towel lines together. Give the two room lines the next turn. Leave the reminder about Qiao in the queue.

### Score slips and returns

The second check places the player beside the key, latch and tea tray. It uses actual input from each stop. A fresh tab reads the browser save. Tested on desktop and in three phone layouts including 320 × 568. The first pot paid eight coins and a bun with room in the pocket. The three games took that courier to 20 coins. Opening the book, reloading and replaying the chariot left the balance at 20. The red horse survived on docket 04317. The automated tests also check the mark on Shan’s 04318 page.

All eight combinations of stamped slips in the journal were photographed by taking the positions in three different orders. The [board measurements and rules](../../../src/cityscape/tea-table/README.md) and [legal-move tests](../../../tests/chapter/xiangqi.test.ts) cover each winning move, the palace boundaries, blocked horse legs, the cannon screen and taking the attacker.

### Twelve red tags

Each pair tells a separate two-part story. The clue is optional. The [journal](https://nine-dragon-field-notes.raynos.chatgpt.site/#red-tags) turns the same models and compares twelve pairs of street photographs. A browser check with an unlocked save placed the Courier by each cache. All twelve were accessible through the ordinary pickup prompt. The Log preserved reverse discovery order on a fresh visit. The total payout was 128 coins and 45 parts. The check covered keyboard and both phone orientations. It verifies the pickups and save, not a single continuous walk between all twelve.

## Saving beside the loft

One run reached the radio at 264 m and walked another eight metres without saving the roof. The last camp was still on the stair at 262.70 m. The loft challenge was asleep but its eight-metre recovery buffer included the receiver. Peaceful travel now keeps three metres clear of the boundary of a dormant, opt-in fight. Active and hostile camps keep eight metres. Defeat always uses the larger distance.

The repeat run with the fishing choice restored the Courier at 264.03 m and Shan 0.84 m away. The browser check now requires the full roof elevation. The regression also checks that a defeat there still places you outside the larger buffer. The feeder repair in the same district now counts complete input ticks, so a 0.6-second hold succeeds after the 36th interval even following a load.

## Reproduce

For the room, point `URL` at a production preview and set `PLAYWRIGHT_MODULE` to the installed Playwright package. The first two commands differ only in how long the camera holds the opening. The third also opens the game board during a line.

```sh
node tools/playtest/square-exploration.mjs "$URL" /tmp/tea-reveal.json --tea
node tools/playtest/square-exploration.mjs "$URL" /tmp/tea-short.json --walk-skip --tea
node tools/playtest/square-exploration.mjs "$URL" /tmp/tea-now.json --walk-skip --tea --sit-now
node tools/bench/tea.mjs "$URL" /tmp/tea-return --compact
node tools/bench/finds.mjs "$URL" /tmp/claim-slips --portrait
```

Set `SQUARE_IMAGES` to a directory to keep five screenshots of the choice, tuning, reply and return alongside the run report. This uses normal dialogue, keyboard input and the saved rooftop position.

Serve a local production build, then run the Chrome probe with the full reveal. Add `--walk-skip` to skip it while keeping the same quiet detour. Add `--opening-only` to measure input without the detour, or `--table-only` to walk directly to Qiao and open the lunch conversation. The report records timings, spoken line IDs, the reply’s voice request, observed traffic pauses and the restored checkpoint. Set `SQUARE_SAVE` to export the real save. Pass a recorded Pigeon Roofs save as the last argument to check Continue alone.

```bash
PLAYWRIGHT_MODULE=/path/to/playwright node tools/playtest/square-exploration.mjs \
  http://127.0.0.1:47882/ /tmp/square-exploration.json
pnpm test tests/chapter/receiver.test.ts tests/chapter/tomorrow.test.ts \
  tests/chapter/opening.test.ts tests/chapter/switch.test.ts \
  tests/chapter/blackout.test.ts --maxWorkers=2
```
