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

## A different kind of witness

The [duel check](../../../../../tests/v3/west-market-luk.test.ts) keeps one Luk on the floor through checking, calling, sitting and a challenge begun between updates. His map mark was three centimetres lower than his standing body on the test floor. His stool and pole supports now use the same measured height as his feet. When challenged he takes the pole back, with both cans on their ropes. The price he calls depends on which counter opened.
