# Five loads through the city

[The five routes](../LIFE.md#work-that-can-be-followed) · [Work at the counters](../../../../../src/zone/supply/orders.ts) · [Timetable](../../../../../src/zone/supply/timetable.ts)

On 29 December 2026 I ran a fresh built game at each of five sorting stops. For each run the harness set the public map stop in an empty profile on localhost. From there it used keyboard and mouse or emulated touch, including the turns, menu choices, walks between actions and holds. No mission progress, clock value, money, job step or result was supplied. The build used city revision `d0c609457` with the supply files in `0f560008c`.

| Sorting stop | View | What I did | Saved choice | Seconds to delivery at payment |
| --- | --- | --- | --- | ---: |
| Station Road | 1440 × 900 desktop | Took a punched slip and passed three bowls through three open hatches, marked bowl last | `window` | 300.11 |
| Rope Street | 874 × 402 touch | Held the turn while two porters swung the blue binding round the pin | `held` | 118.23 |
| White Wards | 874 × 402 touch | Started a hand relay, took the first place and handed the docket back up the queue | `relay` | 383.56 |
| Sparrow Town | 402 × 874 touch | Sounded the casting, carried the replacement out of the stores, tested it and chose the public table | `table` | 389.18 |
| Engine Row | 402 × 874 touch | Waited for Kam and handed the pattern over on the ground | `awning` | 228.03 |

Each paid nine coins once, from 25 to 34, with one saved job payment, a matching sealed shipment and no page exception. These are five branches of eleven. The other six have automated order and persistence coverage. The touch runs used Chrome emulation. The starting stop was staged in every row. No row covers finding the job from Dragon Gate or a physical phone.

## Following the load

The loaded crew walks each leg to or from a public transport post. Between districts a timed freight transfer hands the same load to the next crew. There is no pedestrian shortcut between the posts. The West Market crew instead walks to the beam and lowers the frame 69.9 m down the long rope. The return uses the same walking strips in reverse. An empty rack, an old casting and a borrowed frame make the return journeys identifiable.

| Load | Places in delivery order | Walking distance outward | Seconds outward | Seconds per cycle |
| --- | --- | ---: | ---: | ---: |
| Breakfast | Kitchen Line, Station Road, The Well to the 211 m meal rail | 304.49 m | 318.85 | 655.70 |
| Bedding | West Market, Rope Street, Coffin Row | 97.46 m | 168.58 | 355.17 |
| Light | Hum Street, White Wards, Night Market | 62.42 m | 150.43 | 318.86 |
| Materials | Foundry, Sparrow Town, Hanging Village | 45.78 m | 172.26 | 362.52 |
| Wind | Cloud Gardens, Engine Row, Kite Roofs, Goodnight Bridge | 61.53 m | 271.98 | 561.97 |

Times in this table are calculated from the saved city clock, including loading, pauses and transfers. The schedule runs while the player is elsewhere. A docket sealed too late for the passing crew waits for the next load. That happened to the light and materials orders above. A repeat leaves the previous goods in place until the replacement arrives.

The receiving counter can explain the route even before the player sees its origin. At the 211 m landing the bowl and spoon remember the night shift and the cook. A family at Coffin Row knows who lent the frame. The Night Market spool can be taken to the chalk line at the school landing. The family landing and the public table compete for a single bracket. After the story, an old torn kite survives at the bridge under either outcome. The cart and blackout jobs keep their own histories, repairs and pay.

## What broke

- On the first Station Road run the travel offer won at the serving hatches. Moving the handoff onto the pier let three successive holds serve the correct windows. Both a desktop and a landscape run paid there.
- At the shelf an expired button could refer to the last order. Including the delivery state in the identity of the offer lets the receipt turn over even when two shifts choose the same outcome. Releasing the shelf early also brings the porters back to the starting position.
- A touch harness dragged across the journal and another sampled the prompt while the page was still loading. I changed the gesture start and waited for the grounded player before reading the prompt. The final five runs above used the corrected harness.

### The second visit to Rope Street

I waited through two deliveries with the game running. At city second 128.85 on the first run the order had arrived, but the porters were still asking me to help with the turn. All five routes reproduced the stale request in the counter tests. Those requests now appear only when a fresh order can be taken. The counters describe what happened to the last load while waiting for the next shift.

On a fresh build of `d122a4bf1` with the corrected counter and responses, the player was paid at 7.37 seconds, the shipment was due at 125.58, and the counter was reopened at 128.83. After 121 seconds of wall time the porters said “A clean turn. Ying heard from Coffin Row. The little one’s asleep already.” The old request had gone. The player's balance stayed at 34 coins. No second payment or browser exception. This checks the receiving message at the shelf. It does not establish that a player watched the whole load reach the family.

## Repeat the checks

From the repository root, the path check compares all 23 walking legs for 16 crews with the current city mesh, gates still shut. It also checks 15 paths for player errands, including the separate school landing. Regenerate the strips only after investigating any changed path.

```sh
node tools/v3/supply-paths.mjs
node tools/test.mjs tests/v3/supply-paths.test.ts tests/v3/supply-ledger.test.ts
node tools/test.mjs tests/v3/supply-counters.test.ts tests/v3/supply-view.test.ts
```

For rendered checks serve a local built game. Use an empty output path and a separate browser session for each line. The harness closes its session and writes the action frames and trace to that path.

```sh
node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ /tmp/ndc-meals breakfast desktop
node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ /tmp/ndc-frames bedding landscape delivery
node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ /tmp/ndc-relay light landscape
node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ /tmp/ndc-casting materials portrait
node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ /tmp/ndc-pattern wind portrait
```

The rendered runs are author checks. Following a complete circuit at each end, looking away during a transfer, returning after the story and comparing the weakest view to the opening remain independent review work.
