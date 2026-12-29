# Dragon Gate Square · What happened on the street

[Walk A](../OPENING.md#01--dragon-gate-square) · [First approach and missed stair](firstwalk.md) · [Street orders](../../../../../src/zone/neighbourhood/dragon-gate/orders.ts)

## A Head Too Tall

On 29 December 2026 two fresh scripted runs took the player through the front doors, back into the square and round the west end of the building. The player waited by the repaired head while the original dragon completed its first circuit. The first offer was accepted at 119.13 and 119.12 seconds on the city clock. Neither run moved the clock forward.

The bearers took the head sideways. They put it on trestles at the short pole and took it to the front doors. The player watched the outline on the hanging cloth, waited for the middle point to sink below the brass line and pressed **Turn now**. The upright crown reaches 3.92 m against a 3.50 m opening. It clears at 3.15 m. The cue and the action use the moving tip of the same crown.

| Fresh run | Tempo | Saved outcome | What the player could see next | Time from control to settling at the car |
| --- | --- | --- | --- | ---: |
| Hall | 9.6 s rehearsal | `hall`, one first payment | Retired dancer and uncrowned head at the bench | 159.65 s |
| Eaves | 3.6 s | `eaves`, one first payment | Two children feeding the crowned head paper oranges | 161.21 s |

Both returned to the gate, released the stick, lined up with the car, held straight forward and entered the inspection conversation with 100 HP. [The input walk](../../../../../tools/v3/firstwalk-gate.mjs) reads the outcome from the running game. It does not supply a quest flag, unlock the door, move a person or choose the time. An earlier trial lost the browser connection during the wait for the first circuit. Keeping the browser session alive allowed the full parade to run.

| From the eaves run, touch layout 874 × 402 | What to compare |
| --- | --- |
| [Inside the hall](dragon-gate/room.jpg) | Drying tiles, the repaired cloth, incense, offerings and a gap in the reed panels. The table leaves the floor free to turn. |
| [Taking the turn](dragon-gate/shadow.jpg) | The player stands clear of the bearers. The dark edge of the brass strip and the highest point of the shadow are clear of the story panel. In an earlier run the tracker covered the strip. |
| [Back outside](dragon-gate/children.jpg) | The two children and trestles at the left stay beside the paper jaw. The crowd is gathering again across the entrance. |

## Fruit by the net

In the first portrait trial, Lai stood beside the striped canvas and the button never appeared. The rescue direction was 2.78 m from the offer. A story within 6 m normally quiets nearby offers. The direction was consuming that distance even though it had no button of its own. The two handovers can now speak beside the arrow. A regression includes the shared market counter after the eaves choice.

On the repeat the player jumped from the square, landed on the net at 231.58 m, took a tray from Lai, turned down the iron stair to the 226 m floor and traded the bruised oranges for her supper. The game recorded `supper` with one job payment. [The counter after delivery](dragon-gate/market.jpg) shows the fruit, the 10 experience and 9 coin award, the lower floor under the net and the next stair up. The player reached the gate 31.82 s after landing and settled with **Get in** at 37.00 s from first control. Inspection began at 100 HP.

## How to check

Use a built local entry page, a new output path and a fresh session for each run. Each command writes its own input trace, stills, final coordinates and receipt. Timing starts after Play. The phone layouts use Chrome touch emulation at device scale 2. These are scripted control runs.

```sh
node tools/v3/firstwalk.mjs http://127.0.0.1:54102/one/ /tmp/gate-hall landscape hall
node tools/v3/firstwalk.mjs http://127.0.0.1:54102/one/ /tmp/gate-eaves landscape eaves
node tools/v3/firstwalk.mjs http://127.0.0.1:54102/one/ /tmp/gate-fruit portrait market
node tools/test.mjs tests/v3/dragon-gate-day.test.ts tests/v3/dragon-gate-turn.test.ts tests/v3/dragon-gate-shift.test.ts
node tools/test.mjs tests/v3/dragon-gate-hall.test.ts tests/v3/dragon-gate-net.test.ts
```

The hall run used the `587f61e2` page with the new hall and a local walk mesh. The eaves and fruit runs used `c2fdd06fe` with the Gate changes through `ab2695b4`, the shared walk mesh and the supply work in progress. Keep this distinction when comparing the two views.

The automated checks also cover carrying away from the path, rest and retry, the stitched sleeve, torn handle, breakfast cart, the three crossing shifts, the returning fighter’s stool, paid receipts, access through the door and clearance under the net. The full later visits to the miniatures in the market and to the hanging crown on Lantern Terrace still need independent street and device review.
