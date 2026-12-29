# West Market, the two zeros

[Trade streets](../TRADES.md#02--west-market) · [The lamp and the timber hatch](working-returns.md#when-the-winch-stops)

## The day walk

Both runs began on city film `878defec` with the [old save after mission six](../../../../../tools/saves/after-mission-6.json). The [player](../../../../../tools/v3/west-market.mjs) placed the old character at the first address at noon. From there it used normal movements, menus and interactions through a title reload and Continue. Each run kept the next story step, `lift`, throughout. The pictures are direct captures.

| Run | What happened | Coins on arrival, settlement and return | Receipt after Continue |
| --- | --- | --- | --- |
| Desktop, 1280 × 720 | Lift the pale handle. Centre the needle at the short zero. Turn the basket and centre it at the long zero. Walk to Pak’s steamer, expose the lead, carry the figures back, then walk south and [ring in the witnesses](public/market-witness.jpg). | 995 → 1085 → 1085 | `public`, one first payment |
| Portrait touch, 393 × 852 | Accept the queue job, lift the rice, walk past the towels, catch the red checks on the rim and [return them to the gap](public/market-towel-return.jpg). | 995 → 1022 → 1022 | `checks`, one job payment |

Neither run reported a page error. Both start in place. These captures alone do not establish that a new arrival will find the first binding or the stair without a hint. The first desktop run exposed another problem. Two loose stacks encroached on the weighing and steaming tables despite the floor being open. Pak was away on the terrace during the handover.

Run each from a fresh local profile with a development build and a new capture path.

```sh
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/posted" brass desktop
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/checks" linen portrait
```

## Space for two hands

On the next trip to the steamer the old [pile in front of Pak](public/market-bench-before.jpg) had moved [behind his working arm](public/market-bench-after.jpg). Both stacks still contain the same stock. The [view back towards the hoist](public/market-bench-side.jpg) catches Pak pointing to its next stop, with the grey spoon still on the blue cloth. His terrace duty now includes ten in the morning and leaves him time to walk back up the six flights before noon. The measured trip checks each step against the [joined ground](../../../../../tests/v3/west-market-walk.test.ts).

## A private weighing

The first player to take the private option drew the load thieves into the handover. At the last tea stall the gap behind the counter, beside its seller, narrowed to about 0.20 m. A second trip began at the beam, passed [Pak’s repaired shelter](public/market-canopy.jpg), showed both handles [between the two inlaid reeds](public/market-crossing.jpg) at the tea stalls and carried on to the freight gate. The matching grip appeared at the decision, stayed in the hand through both ends of the crossing and went away at the gate.

The courier came down all six flights, balanced the second scale and [opened the low counter](public/market-low-before.jpg). On Continue it was open at 232.53 m. The old save kept `low`, a single payment and the same story step. Coins went from 995 to 1,085 and stayed there. There were no page errors. This view caught a stiff canopy and a hand that could turn away from the instrument. The next pass gave the low house a cloth shelter and a working socket on each instrument.

The [gang exercise](../../../../../tests/v3/west-market-pass.test.ts) includes approaching the reed crossing from both ends, a hit, each attack, a new burden, another ground taking over and the same area on an old save. A private weighing leaves the bridge toll, city patrol and every ongoing fight alone.

```sh
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/two" quiet desktop
```

## Both shoulders

Starting with the same save on the desktop, return the checked towel and ask for **Upper end** at the top of the stair. Take the 18 kg shutter down six flights. Lower it at each of the five corners. Turn and lift again. The [first turn](public/market-bend-1.jpg) showed a blank rock wall where Chai mentioned the cut in a bench. At [halfway](public/market-bend-3.jpg) both hands are in view, the load suspended below the grips. The outside rope he mentioned was hard to see. These are the views before work on the landings.

The player arrived at 250.03 m, handed over the shutter at 232.53 m and came back there on Continue. Their 995 coins rose to 1,022 after the queue and 1,049 for the two jobs together. The restored save showed 1,049 coins, one payment on each job, `delivered` on the shutter and the same story step. No page error occurred.

```sh
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/upper" upper desktop
```

## A different kind of witness

The [duel check](../../../../../tests/v3/west-market-luk.test.ts) keeps one Luk on the floor through checking, calling, sitting and a challenge begun between updates. His map mark was three centimetres lower than his standing body on the test floor. His stool and pole supports now use the same measured height as his feet. When challenged he takes the pole back, with both cans on their ropes. The price he calls depends on which counter opened.

## Two climbs for a spare shoe

On the old desktop save at noon, turn the first bright binding over. Walk past the hoist, wait for the patrol’s backs and head for the tea counter. The second knot sends the player up the radio mender’s iron to 259.63 m. Look under the last loop and pull up again to [the roof at 266.63 m](public/market-shoe-before.jpg). Pick up the spare shoe, slip it under the cracked foot of the rack and [sit beside the porter](public/market-seat-before.jpg). Get up, reload and use Continue. The same spot, `together`, an empty payment list, 995 coins and the next story step `lift` survived. The lookout box stayed closed. The [two climbs](../../../../../tools/v3/west-market-shoe.mjs) used Q and mouse aim. No page errors were recorded.

The camera still pointed up after the first grapple. The edge of the landing hid the last binding at that angle. The high roof had little except its ledge and chest. The seated porter wore both boots despite a line about his bare heel. The spare pair now belongs to the rack and the bench. The bench [takes visitors back](../../../../../tests/v3/west-market-hands.test.ts) without reopening the secret.

```sh
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/roof" shoe desktop
```

## When the player leads

With **Lower end** selected on the same old desktop save, the player took the checked towel to the queue and led Chai down all six flights. The [view beside the cut bench](public/market-lower-carry.jpg) shows a remaining problem with the grip. The player faces downhill with both hands ahead of the shutter. Check the leading end from the side at each turn before accepting the carry.

The second job paid at 232.53 m. The balance went from 995 to 1,022 to 1,049. Continue restored 1,049, `delivered` and the story step `lift`. No page error occurred. The browser lost pointer lock before the return climb. The test now starts with the mouse inside the viewport again after Continue. A simulated long sweep and reverse turn recovered the lock. The uphill replay in the actual browser is still open.

```sh
node tools/v3/west-market.mjs "$LOCAL_ONE" "$OUT/lower" lower desktop
```
