# M5 economy and M11 return

## Chapter purse

Two fresh controller runs completed the eight missions without optional purchases. Both routes matched through Gauge Yard.

| Mission completed | Level | Coins | Parts |
|---|---:|---:|---:|
| Dead Drop | 2 | 60 | 3 |
| Price on Your Arm | 2 | 156 | 8 |
| Red Pole | 3 | 253 | 11 |
| Eighteen Floors Down | 4 | 366 | 16 |
| The Surgeon | 5 | 490 | 17 |
| Hawk | 6 | 628 | 18 |
| The Engineer | 6 | 873 | 26 |
| Forty Thousand · pursue Ma | 6 | 1,012 | 27 |
| Forty Thousand · open the gates | 6 | 1,074 | 33 |

The first 60 coins cover the 30-coin Fine post coat or the workshop’s 47-coin Fine rail jian. The gear check sells an actual combat drop, compares and buys the jian, equips it and repeats the same ordinary cut. Damage rose from 12 to 13. After the purchase the workshop still offered other equipment. The tests cover Plain, Fine, Master and Dragon gear, five equipped slots, refits, physical district counters and their game-time restocks. Both wallets round-trip, including balances above the old save limits.

Swapping between coats preserves the share of health through repeated fittings. A real level-up still fills health. A saved unique reward with a missing item is restored at its authored grade, through the claim box if the bag is full. The tests also reject duplicate claims, sale and recycling of unique items, and repeated payment for a cleared fish-pump attacker after Continue.

## Reasons to return

- **A changed street.** Reloading each ending in every district keeps all six connections open, no active escape barricades and the correct bulletin. The pursuit carries Ma’s order and the evacuation carries the passenger relay. Both replace the bounty notice. The two fresh campaign routes and protected finale replay are exercised separately from these district-entry fixtures.
- **A renewed job.** Walk from the Station board to the dispatch key and back. The contract pays once, stays on cooldown after reload and opens again after 120 seconds of actual simulated play. Ten successive Freight Hall clears used the same authored roster and let reinforcements arrive from the lane before the next fight. The first took 8.1 s and paid 12 coins. The tenth took 9.8 s and paid 13 coins and two parts. Pang had two affordable listings after each. There were no defeats in this level-six versus level-two sample, and all ten clears paid 119 coins. Additional XP went to the chapter bank at level six.
- **A visiting rare.** All six rare visits, counters, sightings and unique rewards are covered by the hunt tests. After Ma leaves, Lineman Chow provides the Blue Rupture report from the return line even with Borrowed Heat waiting. Ma remains the source before the film. The report is a status display with the current site, level or time to the next visit. A defeat suppresses the sighting until the next visit. The game retains the fallen members of an unfinished camp across reload. Pang waits until the ticket exchange has ended before offering a Night Porter report.
- **A repeat visit below the clinic.** In the Flood Archive, an early exit leaves the way back in. A beaten drone stays down. Once the records room is open, a timed return asks for a crossing on the floating files and another on the way back. Walking between the start and end markers alone earns nothing. Repeating the route leaves the original quest reward intact.

Local clocks govern the six recurring public events, contract renewal, camps, rotating rare sites and restocks. The event tests cover a feeder blackout, jammed train door, failed fish pump, stairwell fire, battery and pressure surge. Saved jobs, unlocks and payouts remain on their own clocks after a return. The sky uses a fixed sun position. Brightness and visible rain change with height, with a fixed rain setting. There is no elapsed-time day and night or weather cycle. These checks exercise the simulation and save loader. Player discovery, weather on the actual device and visual comparison of worn gear remain review tasks.

## Reproduce

```bash
CHAPTER_ECONOMY=/tmp/nd-wallets pnpm v2:test tests/chapter/journey.test.ts --maxWorkers=1
pnpm v2:test tests/chapter/{return,economy,district-shops,hunts,contracts,ending}.test.ts \
  tests/combat/signature-gear.test.ts --disableConsoleIntercept --maxWorkers=2
pnpm v2:test tests/chapter/{blackout,station,fish-pump,steps-fire,battery,heat,archive,kite}.test.ts \
  --maxWorkers=2
```
