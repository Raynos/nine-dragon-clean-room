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

# V04 verification by the builder

## B08 · Bead stakes

I repeated the 32-coin route on local desktop Chrome at 1280 × 720. The seated window showed “Stake 4”, “Max stake 4” and a further six coins of loss allowance. All four guesses were live. The first press on 1 drew 50 beads, two left. It charged 4 once. The purse was 28 and the next stake was 2. After getting up, reloading and sitting again, the same round count, purse, net and stake remained.

On a fresh 25-coin visit with Chrome touch emulation at 390 × 844, the stick and action prompt led to a stake of 3. Tapping “One left” dealt 75 beads, three left. The purse dropped to 22. “Get up”, reload and another tap on the prompt showed the same purse and a new stake of 2.

The counter now uses the payout the house must cover. Beads start at the lesser of four and the legal maximum on each visit. An exhausted loss allowance, an uncovered payout, an unfinished hand or insufficient coins each explain why play is closed. The exit stays available. House odds, winnings, dice stakes and card stakes are unchanged.

Run `node tools/test.mjs tests/v3/market-beads.test.ts tests/v3/market-baseline.test.ts tests/life/dice-table.test.ts`. These cover the opening guess, small purses, the upper step, the next city day, both payout ceilings and persistence. Playing each possible guess separately from one 32-coin save yielded one win of 11 and three losses of 4. Each branch recorded one deal.

## B10 · Sale recovery

From `square` at `dragon-gate/smith` on Chrome touch emulation at 390 × 844, I bought and wore the level-three rail jian at 24. The Sell card showed 5 coins for the old level-two carp jian and the end of the next city day as the buyback deadline. Selling it selected “Undo sale for 5”. I also sold seven scrap for 21. The purse stayed at 223 after reloading. Under Buy back, I selected the original blade, bought it for 5 and returned the full stack for 21. The purse was 197, with the identical gear, instance IDs and scrap held just after the purchase. Both receipts were gone.

I repeated the full trade, reload and two returns in landscape touch emulation at 844 × 390 with the same results.

The smith, trader and mender share receipts. The same hero save holds gear, purse and receipts. The deadline is the second city midnight after sale. Buyback does not refresh sold-out stock. Protected rewards cannot be sold. The existing dealer prices remain in force.

Run `node tools/test.mjs tests/v3/market-shop.test.ts tests/zone/shops.test.ts tests/zone/saves.test.ts`. The checks include interrupted writes on each leg, immediate saves, a different counter the next day, separate heroes, same-name gear, an upgraded piece, exact stack payment, a short purse, a full bag, stale inputs, duplicate sales and expired or malformed receipts.

`tests/v3/market-cap.test.ts` checks that upgrades on the highest shelf survive the gear reader at level 20. A step above the cap previously produced an unsavable piece. The smith fix landed in `e63f9ca36`.

## B10 · Contract choice

From the same square save on desktop Chrome at 1280 × 720, I walked to the board and selected “Nobody pays to climb”. I could read the destination, level range, 60 coins and 156 XP before accepting. “Not now” left the jobs and selection alone. I reopened the offer, accepted and chose “Keep current goal”. The Red Door job was saved at 0/4 and The Door was still on the tracker. I used J and Track. After reloading, the tracker led to “Nobody pays to climb”. Choosing Follow on The Door cleared the selection and left the accepted job intact.

This check also exposed a district label taken from an intermediate stair. The log now uses the contract's district. Both the Dragon Gate referral to Red Door and the Engine Row referral to the Governor store their progress at the destination.

Run `node tools/test.mjs tests/v3/market-contracts.test.ts tests/mmo/board.test.ts tests/v3/hud-task.test.ts`. They check the board, streets without a board, changing districts, a saved tea delivery, late and repeated presses, the Governor's single payment, unselected errands, cooldowns, story priority and tracking. The original camp, work, warden and errand tests now explicitly take work before checking its consequences. Dungeon credit for gangs defeated out of order is still paid. Neither completing a contract nor waiting for a new one accepts another.

## Repeating the visits

Use the local game server on port 54108 and an unused named session `nine-dragon-v3-market`. Each run of `node tools/v3/market.mjs board desktop <new-output-directory>` closes its own session and records frames and a trace. The routes are `board`, `beads`, `ceiling` and `sale`. Choose `desktop`, `portrait` or `landscape` for the controls and viewport. These are scripted interaction checks. A physical phone and unaided players still need independent review.

The 390 × 844 touch board visit also showed Red Door on the selected job. It kept The Door on refusal and on acceptance, tracked the chosen job across a second load and retained the job when the player followed The Door again.

# V08 room work by the builder

## Site assembly

The room survey describes the street side of one threshold, in city metres, and the clear dimensions behind its 30 cm reveal. The owning district and loaded ground can differ at a seam. Keep the records with that ground. The renderer and physics use the district origin once. People, available actions, light spill and the cut stay in city space.

Use `assembleRooms(area, records, origin)` from `src/zone/rooms/open/sites.ts`. A record can use a furnished kind and seed or build a custom plan. Custom drawing replaces the shell in the same frame. A two-ended route supplies its own matching draw, solids, shade and exit lighting. Ordinary homes retain their back wall. The returned cut is the full room volume, before any street builder trims a sill. A serving counter cannot count as a walk-in.

- The old test suite passed 13 checks, including blocking all 51 phone entrances on the rings. The replacement walk first caught all 51 and a repair bench on the centre line on desktop. Loading the complete city also found two 20 cm pavement blocks outside doors.
- A custom shell initially drew the ordinary room and skipped its own drawing callback. Five tests in market-rooms and market-sites now cover the callback on both tiers, retained rear and lintel, the player's actual return walk, one cut between floors, transformed lights and furniture, invalid dimensions, duplicate sites and overlaps.
- Graphics Bible §§1.2, 1.4, 1.8d, 2.8, 5.2, 5.5, 5.9 and 5.11. Keep the 12 cm walls, 2 cm sill, 35 cm clearance, separate near goods, lamp field and the actual visual opening in agreement. Test the result on the street, including a look back towards the exit.

## The Well on both tiers

The 51 ring houses now use the same openings, geometry for movement and light blocking, room guests and available actions on both tiers. A phone keeps the plainer mesh and near goods. The second awning light no longer hangs through the grocer's cloth. The two street cards keep their original action and reward keys. The temple's two serving counters remain separate. No existing room reached by a change of scene has been counted as a new entrance.

The original phone test proved all 51 closures. Its replacement walks in and out with the real Climber and no synthetic floor under a room. The unit approach slab stops at the street face. At the repair shop the way past the workbench is on the left. The broad card entrances, including Rope burn and Black eyes, still admit more than 1.5 m of travel. The separate shape test compares all the interior solids and shade boxes across tiers and checks for a lighter phone mesh.

Controlled visits in the actual game started from the existing square save and the contract board in The Well. On all three visits the player reached the counter, saw the tea action during the walk and walked back into the street. No change of scene or covered screen was observed. WebGPU, target resolution scale 1, DPR 1 on desktop and DPR 2 with touch emulation.

| View | Metres inside | Inside draws / triangles | Largest sampled draws / triangles |
| --- | ---: | ---: | ---: |
| 1280 × 720 | 1.94 | 114 / 1,329,361 | 565 / 4,950,517 |
| 402 × 874 | 1.91 | 72 / 636,980 | 113 / 842,904 |
| 874 × 402 | 1.94 | 84 / 703,289 | 114 / 985,302 |

The maxima are independent raw renderer counters sampled during the route. Desktop exceeded both CITY targets. The inside shot alone understates the cost of a turn into the street. These are controlled emulated visits under shared load. Physical handset, matched sustained timing, peak memory, cold and warm streaming and independent inspection remain open.

## West Market kitchens

The three old closed houses behind the hoist failed the first entrance check. Their through doors now open onto the same shelf as the rice sellers. The south kitchen has steamers, the middle one a rice stove, and the north one an urn and tea jars. The interiors, apertures, roofs and light blockers share one plan. The existing cloth, cricket, darkroom and weights transfers still work separately. The market event and the prices are unchanged.

For each house, tests/v3/market-kitchens.test.ts walks in and out on both tiers, checks the layout including a free stool, faces away from and then towards the keeper, orders the advertised dish through the shop and reloads. One purchase deducts the existing price once. The three dishes are steamed buns, rice porridge and herbal tea. In the loaded city, the approach includes the rock below the wet paving. An early test missing the rock lost a metre outside all three entrances. The game visit showed level footing, which led to adding the actual land triangles to the test.

Controlled visits to the rice stove in pages/one used WASD and camera movement on desktop, then emulated touch and camera movement in both phone orientations. Every approach began by walking to a point in the street. The portrait session resumed by the counter and walked outside first. All three crossed the opening, showed **Order porridge** while facing the cook and walked back out. No covered screen or runtime exception was observed. The visit checked the prompt. The purchase and reload checks were in the automated shop tests.

| WebGPU view | Street / inside / return depth in m | Counter draws / triangles | Largest sampled draws / triangles |
| --- | ---: | ---: | ---: |
| 1280 × 720 | −1.51 / 1.30 / −1.78 | 201 / 1,334,290 | 348 / 2,133,032 |
| 402 × 874 | −1.11 / 2.02 / −1.73 | 89 / 577,100 | 124 / 1,284,874 |
| 874 × 402 | −1.37 / 1.90 / −1.95 | 137 / 942,688 | 174 / 1,156,297 |

The screenshots revealed a rack of carrying poles across the cook sightline and paving showing through the tiles. The rack now stands between the first two entrances and the last stones drop under the sills. These two visual adjustments still need another look in game. The recordings above precede them. The revised district, kitchen and loaded-city tests passed all 20 checks, including walks at all 53 original and three new thresholds on both tiers. The city test needs the film in .vite/films. This run used 878defec-7f242b7d and the matching land.

To repeat a visit with the dedicated market session idle, serve pages/one on port 54108, then run `node tools/v3/market-rooms.mjs yard desktop,portrait,landscape <new directory>` or substitute `well`. The script uses the local square save and writes trace.json and the approach, interior and exit shots in the supplied directory.
