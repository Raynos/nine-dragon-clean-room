# A Voice in the Fan

[Hum Street plan](../OPENING.md) · [The circuit](../../../../../src/zone/neighbourhood/hum-street/voice.ts) · [Repair jobs](../../../../../src/zone/neighbourhood/hum-street/jobs.ts) · [Browser walk](../../../../../tools/v3/street.mjs)

At Sui’s counter an answer comes through a year late. Pull the plug. The voice continues. Watch a strip of paper fold in the fan shop, trace the two taps to a loose copper curl and clamp the pickup on the rail. Two apprentices have been using the circuit to rehearse a repair.

![The folded wire crosses an open street between the repair shops and the landing. People pass the player during the adjustment.](fan/circuit.jpg)

The two apprentices can teach on a public bench or practise under the bridge. The dyers at Night Market get a different clue from each choice. This visit ended at the reply on Hum Street. The saved outcomes and the dyers’ side are covered by the [story tests](../../../../../tests/v3/fan.test.ts).

## Work along the same rail

A crate has come in with one bent blade. Each return has one, two or three rings. The faulty tip leaves a second shadow. A wrong guess leaves the job open. In this order it was the two-ring head. At the first camera height the player’s hat covered the marks. The revised rack carries them on its crest, 2.04 m up. Only the failed head rocks. After the crimp, the straightened blade coasts.

![Touch portrait. All three identifiers show above the hat. The shoe is set to the middle fan.](fan/rings.jpg)

Wai needs a clear interval at the load frame. Walk back to her, keep to the prints and take her across. A stationary player at the far side cannot collect payment. Finish by pinning the winch or lowering the rope when the white whipping reaches the eye.

![The landscape walk follows the prints beside the counter. The passing street caption obscures part of the view.](fan/prints.jpg)

## Walks recorded on 29 December 2026

The initial address and mission 7 checkpoint were staged on the city page. The browser used ordinary input after arrival. Each row starts with 208 HP and 25 coins. Time is the live city clock from arrival to the first completed receipt, including reading and capture pauses. Samples count controller checks. The two phone sizes use touch emulation at double pixel density.

| Route | Layout | Result | Seconds | Samples | Coins after | Warnings |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| fan | 1440 × 900 | public bench | 22.50 | 196 | 115 | 0 |
| fan-quiet | 874 × 402 | private loop | 20.45 | 146 | 115 | 1 |
| fan | 402 × 874 | public bench, first pass | 21.33 | 155 | 115 | 3 |
| fan | 402 × 874 | public bench, repeat | 25.78 | 155 | 115 | 0 |
| blades | 402 × 874 | wrong guess, then two rings | 5.08 | 18 | 52 | 0 |
| winch | 1440 × 900 | pinned | 14.35 | 84 | 52 | 0 |
| cord | 874 × 402 | slack | 15.00 | 67 | 52 | 0 |

All seven visits used WebGPU, kept 208 HP and recorded zero page errors. The earlier phone warnings concerned missing parts. The later portrait bench and landscape cord ran after the renderer change in `884a0fa7`. The table retains the original private-loop result. The landscape street caption can cover a face during the crossing. These short visits leave physical hardware, unattended play and independent visual review open.

The [repair controller](../../../../../tools/v3/repair.mjs) uses a wrong answer and a wait away from the escort before the successful attempts. The [repair tests](../../../../../tests/v3/fan-repairs.test.ts) and [street tests](../../../../../tests/v3/hum-work.test.ts) cover recurrence, load and local movement. The circuit was added in `83bc7e349`, `7b9c8170d` and `8b8d87160`. The jobs and high identifiers are in `f157bf7c2` and `d10e1c3fa`.
