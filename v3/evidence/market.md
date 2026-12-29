# V02 market checks

On 29 December 2026 at `72610018f`, I used the local `pages/one` game in a dedicated desktop Chrome session at 1280 × 720. For repeatability I used the game's named arrival points in an isolated browser. The checks measure the interactions at those places, not the journey there. Input after loading was through ordinary keys and controls.

## B08 · Counting beads · Open on this build

For the reported four-coin limit, load the existing `square` save at `four-towers/trader`. Buy eight plain rail jians at 24 each. Sell one scrap at 3 each. That leaves 32 from 221. Leave the stall and walk to the bead table beside it. The stake was 5, all four guesses read “stake 4 at most”, and pressing 1 dealt nothing. The shop and table shared the same purse.

Start with the fresh 25 coins at the Four Towers trader. Walk left along the lane until “Sit down and bet on the beads”, press E and then 1 without adjusting the stake. The game showed Stake 5 and disabled all four guesses with “stake 3 at most”. The purse stayed at 25, with zero rounds dealt. The five-coin loss allowance is real. It is a different number from the stake the dealer can cover at 2.85 to 1.

Run `node tools/test.mjs tests/v3/market-baseline.test.ts` for the house's independent refusal, settlement and save checks at 25 and 32 coins.

## B10 · Intent and sale recovery · Open on this build

- On arrival at the Four Towers trader, before any interaction, “Not on the list” appeared on the tracker. A new level-one hero had `four-towers.the-names` at 0/3 in the save despite a null selection. It asked for three level-17 guards.
- From `square` at `dragon-gate/start`, walk to the work board. “Not now” kept The Door in view. Reopen and select “Nobody pays to climb”. That one click both accepted the Red Door job and replaced the tracker. `red-door.no-toll` was still the selection after reloading. There was no separate tracking choice.
- Load the existing `square` save at the Dragon Gate smith. Press E, buy the plain rail jian and wear it. Switch to Sell, move down from scrap and sell the old plain carp jian. The purse went 221 → 197 → 202. The original level-two blade (ID 1) left the bag. Only the level-three blade (ID 2) remained after a reload. The smith offered Buy, Sell and Improve with no undo or receipt.
