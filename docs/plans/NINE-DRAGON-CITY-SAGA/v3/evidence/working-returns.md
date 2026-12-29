# What remains on the next street

[Public work](public.md) · [Six local handovers](walk-a-shifts.md) · [The save boundary](saves.md)

## Walk the other way

The hand at a receiving street inspects something residents have kept. It pays nothing. After the first use, return through the title to hear a second answer. A repair leaves the earlier outcome and a recognisable scar. Starting another shift does not clear the last result. It takes a new settlement to replace it.

| Address | Helped in time | Tried and lost | Walked past the call | After a repair |
| --- | --- | --- | --- | --- |
| Porters’ Row, hall and Rope Street, road | Tied bedding and its loose key | 72 on the boards | Suspended birdcage | A blue tie for the key or dry bedding under the cage. The two streets remember visits separately. |
| Tower Lift, head of the stairs | Two colours on a carrying pole | Padlock between the uprights | A single tin and the chalk line | The cut shackle stays, or a patched tin balances the other end. |
| Coffin Row, lower walk | Six hulls and the third boat’s noodle counter | Stacked baggage | The missing middle rung | Six tags return in order, or red bindings hold a new rung. |
| First Station, viewpoint | Four white marks and a paw | Marks stop at two | Burnt wicks in a cloth | A clean lamp stands beside the old soot or repaired glass. |
| Gold Street, camp | Seven red coils | Four empty hooks | A beam hangs low on the right | Green timber beneath the old hooks or a level sill over the plumb mark. |
| Cloud Gardens, gate | A brass button left in a sleeve | A zero pasted over the first price | A route sewn into a lining | The zero is struck out on the copy, or the bridge route has been unpicked. |
| Kite Roofs, lip | A flag above the stopped blade | Two cut ends | The broken hub tag | A marker over the frayed line or two straps under the hub. |
| Dragon Gate, tea stall | A meal for two | Paired handprints on the parcel | Seven lamp tickets | The last parcel keeps its prints under green straps, or the lamps return to the hooks. A hand reel identifies the freight hall shift. |

The [model checks](../../../../../tests/v3/public-addresses.test.ts) exercise all five branches for each of the nine addresses and another five for the freight crew. Each small model has a fixed part and a moving part. No new light or body belongs to these pieces. The existing boat shop keeps its own hulls and cook. The checks measure placement on the published navigation, geometry, still and moving poses, lever response, loaded-floor ownership, distinct spoken returns, fast departures, repeat visits and saving. The opening and closing radii are 18 and 24 m on phones and 28 and 36 m on desktop. A different district name at a crossing never retires a nearby piece on a loaded floor.

## At the edge of a street

The [sight check](../../../../../tests/v3/public-address-sight.test.ts) uses the published city plus the receiving district’s rebuilt floors and bodies. At the hall it also loads West Market and Rope Street. Two rays must reach 0.65 and 0.85 m on the stand from an eye 1.59 m above the ground. A survey of 32 directions at nine radii counted 37 clear approaches from a neighbouring district at the hall. Adding West Market’s own walls ruled out a line that looked clear on the city alone.

The check samples every 12.5 cm along three approaches from West Market. Each must stay on the floor, fit the hero and see the stand before the district changes. It also tests raised sight lines from 4 m above street level. These probes check solid obstructions. Passing crowds, bare scenery and the composition of the actual frame still need inspection.

## On an old save

[Legacy tests](../../../../../tests/v3/public-legacy.test.ts) replay the three results of each original event with only the old event history. On arrival the game can restore the visible result without starting the call, altering its recorded time or count, sending the old news again or granting a wage. Active work, a newer record and a future save format take precedence. Old saves that never recorded the difference between a victory and a finished repair cannot reconstruct a missing scar.

[Original repairs](../../../../../tests/v3/public-repair.test.ts) and [the later public jobs](../../../../../tests/v3/public-stage.test.ts) also test a press that was queued before leaving. Before the correction, one such press raised the purse from 25 to 79 after the player had left. Now leaving, a new shift, a fight, a shop or an existing repair retires the old hand. An interrupted service award retries only its unpaid claim. Reloading a second time leaves the purse alone.

## Reading the same boards twice

Both runs below begin just after the sixth mission, with 995 coins. The next objective stays at the lift for the entire check. The [replay](../../../../../tools/v3/aftermath.mjs) prepares a local save before opening the game. It uses keyboard movement and camera turns on the first walk, touch on the second, and a full page reload followed by Continue on each return. These are two deliberately different saves.

| Run | Arrival | First reading | After Continue |
| --- | --- | --- | --- |
| 1280 × 720, original cart loss, daylight in rain | [Number already visible from West Market](public/lost-approach.jpg). No action at this distance. Walk across into Porters’ Row. | [Chalk 72, the boards ready to come off](public/lost-number.jpg) | [How he drew the two](public/lost-return.jpg) |
| 393 × 852, same loss since repaired, blue hour | Start at the bench. The old chalk number is still legible, with the key on a blue loop above it. | [They will use the boards for kindling](public/repaired-hook.jpg) | [One of them is going over the door](public/repaired-return.jpg) |

The desktop walk kept the same model all the way to the bench. The small clasp moved on use. Both returns kept the original event timestamp, the loss and a single unpaid visit record. Both purses stayed at 995. The portrait run exercises the touch action and return at the bench, leaving the longer approach to the keyboard run.

With a fresh local profile and a development build serving the current streets, supply the address of its one-player page and two empty capture directories.

```sh
node tools/v3/aftermath.mjs "$LOCAL_ONE" "$OUT/legacy" --day
node tools/v3/aftermath.mjs "$LOCAL_ONE" "$OUT/repaired" --phone --repair --near
```

## When the winch stops

Two porters used to walk off several metres apart without their freight. At the street scale and at the freight hall they now stay 1.1 m apart. One holds the light while the other finishes the parcel. If the current fails, at the next pickup they work one load on the same beam. It goes down the timber hatch. They turn back empty and pick up another. Leaving the shift or cutting to a film releases the grips.

The [floor check](../../../../../tests/v3/public-load-floors.test.ts) samples both paths at five offsets and 49 distances, with market and hall collision loaded together. The [moving check](../../../../../tests/v3/public-loads.test.ts) follows a full change of routine and checks the beam against both carriers’ hands, including the transition to distant bodies. The paired routes use the crew already at the incident. They add no new people or point lights.

After Continue, a [side view at the public scale](public/moving-lantern.jpg) kept the moving light in view for all twelve samples. The grip and the handle coincided throughout, and the lamp hung upright. This view covers the carrier on the lit side of the incident before the local cut. The sampler now looks along both hatches and checks the whole sequence. A camera aimed at the former standing point had lost the light to the right.

```sh
node tools/v3/public-walk.mjs "$LOCAL_ONE" "$OUT/load" market --lantern --profile
```
