# Stack progression and economy check

The recorded browser run reached level 3 on entering Price on Your Arm. The combat samples show one Gold-Tooth Bouncer in each required Square fight. Its legacy 60 XP payout adds 40 over its ordinary counterpart. Those three promotions explain 350 XP in the browser against 230 in the original controller run.

Story waves now use their authored roster. Ordinary Stack story opponents pay 20% of the legacy reward at foe levels 1–2, 45% at 3–4 and 65% at 5 and above. Repeatable camps, authored elite and rare opponents, boss payouts and side-quest bonuses retain their rewards. Level thresholds, store prices and loot tables retain their values. Quest completion pays its written XP or the amount still needed to reach the mission's minimum, whichever is larger. Existing saves retain earned levels, XP and unlocked weapons.

## Eight mission exits

The reference run uses the browser's default game and pilot seeds with ordinary controls. Both routes finished with the built-in weapons and no gear purchases. Time and combat duration are simulation seconds in the headless controller. The browser recording includes full films and spoken pauses.

| Mission | Level at exit, before → after | Cumulative XP | Steps + completion + fight XP | Coins held | Combat seconds | Downs |
|---|---:|---:|---:|---:|---:|---:|
| Dead Drop | 2 → 2 | 102 | 40 + 30 + 32 | 60 | 40 | 0 |
| Price on Your Arm | 4 → 2 | 303 | 111 + 25 + 65 | 157 | 59 | 0 |
| Red Pole | 4 → 3 | 519 | 139 + 52 + 25 | 251 | 37 | 0 |
| Eighteen Floors Down | 5 → 4 | 767 | 112 + 64 + 72 | 367 | 21 | 0 |
| The Surgeon | 6 → 5 | 1,112 | 156 + 75 + 114 | 483 | 15 | 0 |
| Hawk | 6 → 6 | 1,630 | 209 + 240 + 69 | 624 | 80 | 1 |
| The Engineer | 6 → 6 | 2,063 | 0 + 48 + 385 | 861 | 109 | 2 |
| Forty Thousand, pursue Ma | 6 → 6 | 2,169 | 0 + 60 + 46 | 1,000 | 11 | 0 |
| Forty Thousand, open the gates | 6 → 6 | 2,366 | 0 + 60 + 243 | 1,053 | 40 | 0 |

The `quiet` controller seed produced the same eight exit levels after tuning. In the matched comparison on that seed, cumulative XP fell from 230 to 102 after the Square and from 665 to 303 after the Station. Square coins stayed at 60 and Station coins went from 161 to 154. The tuned default seed unlocked the arc crossbow at Square completion, butterfly swords on the West Market approach, guandao on the Steps landing, fireworks at Ward completion and the rail rifle on Hawk's verdict. The two endings finished at 1,023 and 1,049 simulation seconds.

With zero credited combat XP, the fixed steps and completion floor alone produce 100, 236, 427, 630, 1,070, 1,630, 1,678 and 1,738 cumulative XP. This covers the planned district bands and keeps the crossbow available for the Station. Seven's 30-coin coat and 34-coin sword each fit the observed first purse of 60 coins. Her three starting items total 106 coins. The guaranteed mission purse alone is 36.

Gauge Yard's three waves paid exactly 385 combat XP on both seeds, with two downs on the default seed and three on `quiet`. A guard already rewarded in the active wave can return on retry, with the reward marker carried through save and Continue. Older saves start with a blank reward marker for their active wave. The focused test kills the same rewarded guards on both sides of a save and a defeat, then verifies that the next fresh guard still pays. Three seed checks with the rare roll forced establish that a repeatable camp's ordinary and promoted Cleaver Boys still pay 20 and 60 XP at level 1.

## Reproduce

```sh
CHAPTER_SEED=city CHAPTER_ECONOMY=/tmp/stack-levels pnpm test tests/chapter/journey.test.ts --maxWorkers=1
pnpm test tests/chapter/economy.test.ts tests/chapter/defense.test.ts tests/chapter/hawk.test.ts --maxWorkers=1
```

The first command writes `/tmp/stack-levels.pursue-ma.json` and `/tmp/stack-levels.open-gates.json` with entry and exit wallets, earned gear, XP per den, unlock steps and downs. Omit `CHAPTER_SEED` for the `quiet` test seed. A timed first-to-tenth clear comparison and a human playthrough remain manual review work. [Level and economy targets](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) · [Progression review criteria](REVIEW-MATRIX.md)
