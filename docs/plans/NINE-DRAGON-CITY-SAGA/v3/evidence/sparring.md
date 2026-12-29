# V11 · Practice in the walk-in rooms

[Life in the city](../LIFE.md) · [Implementation](../../../../../src/zone/open/sparring.ts) · [Input walk](../../../../../tools/v3/sparring.mjs)

Builder observations from 29 December 2026. The encounters shipped in `3d7b6d8d`. Independent review is with the city lead.

## Finding a partner

At the first survey the 43 fight sites in nine districts had no sparring part. Six Winding Rooms sites joined during the work. The spatial team added 14 more partners in `30ace9497`. The same runner found those rooms when their districts streamed in. It reads each district’s work points, including points beside the district where the player stands. Only a fight floor offers a spar. A room has an activity pin and a short-range prompt. Walking through or choosing Leave starts nothing.

| District | Practice floors |
| --- | ---: |
| Coil Houses | 1 |
| Dish Run | 2 |
| Ferry Lockers | 2 |
| Fire Roofs | 2 |
| Ladle Steps | 2 |
| Lamp Cellars | 5 |
| Linen Walk | 14 |
| Pressure Hall | 4 |
| Return Flue | 5 |
| River Clay | 3 |
| Sampan Steps | 2 |
| Spout Court | 3 |
| Tongue Court | 7 |
| Wheel Sheds | 5 |
| Winding Rooms | 6 |

All 63 partners have a local invitation, a reply, a weapon, three calls, a circling direction and a pause. A later room without a written part gets a stable practice sequence from its room ID. The live floor, headroom, nearby fighters and clear line to the player are checked when a round is accepted. The player keeps their footing. Only the partner spawns.

A parry scores immediately. Dodge an overhand or jump a sweep, then hit back while the score says “Cut now”. Attacking into the guard earns nothing. The first player to three wins. The partner’s own taps restore exactly what they took before the game checks for a knockout. Outside damage still applies. A third fighter, an unloaded floor, leaving, or a 45-second timeout ends the bout without a score.

Losing offers the same calls more slowly. Winning unlocks a faster round that must finish 3–0. Each win shifts the starting call and swaps the lead foot for that challenge. Each hero keeps their own wins, losses and best times in tenths of a second. No stake, drop, quest completion, coins or XP are awarded.

## Browser walks in /one/

The local browser used the prebuilt city, an isolated level-seven story start and a public spot outside each door. The walks cover the approach from that spot. After loading, the driver only reads state, takes pictures and sends ordinary key, pointer or touch input. It times its responses from the live combat warnings. These are scripted runs.

| Route | Viewport in CSS pixels | Partner | Winning inputs | Time |
| --- | --- | --- | --- | ---: |
| cotton | Desktop 1440 × 900 | Ah Lun | Three parries | 7.3 s |
| regulator | Portrait touch 402 × 874 | Ah Yu | Three parries | 10.9 s |
| bamboo | Landscape touch 874 × 402 | Kai Po | Parry, jump, cut, parry | 8.1 s |
| bell | Desktop 1440 × 900 | Chor | Parry, dodge, cut, parry | 9.4 s |

Each walk entered from outside, declined, re-opened the offer, lost 0–3, won the slower retry 3–0, started a clean round, used End spar and walked outside. Health stayed at 208, level at seven, and coins and XP matched arrival. The listener count inside went from 27 to 28 and back to 27. No partner remained. The map and main objective returned after leaving.

The second portrait walk used `regulator portrait reload`. After leaving, it reopened the saved address with the original start and position parameters gone. The player stood on the public landing with 208 health, 25 coins, zero XP, 27 fight listeners and no opponent. Walking in again showed one win in two, 10.9 seconds and the unlocked Clean round. Both touch layouts used browser emulation. Physical phone performance is unmeasured.

The captured frames show [Chor’s first attack on desktop](sparring/chor.jpg), [Kai Po in landscape touch](sparring/bamboo.jpg) and [Ah Yu’s record after returning in portrait](sparring/regulator.jpg).

The first Bell retry missed the parry and the dodge and lost again. Shortening the driver's sampling interval from 60 to 20 ms and dropping the full page text read from each sample kept it inside the response window on the next run. In this run I also started a fourth bout and left through the door in play. The record stayed at one win, one loss and 9.4 s. The outside listener count returned to its original 25.

The first desktop walk showed an old repair counter and a lit shop panel in front of Cotton’s open door. The player could pass through them. The obstruction was visible before accepting the spar. I sent the location and frames to the geometry team. No room or facade was changed by the sparring work. The browser also logged a shared texture loader warning and one body fallback warning on that desktop run.

## Repeating the checks

Use the team CPU slot for the test, type and ship tools. The three suites below passed 210 tests on the first 49 rooms and 266 after the next 14 arrived. The separate Open, way out and combat ease suites passed 34. Use the GPU slot with a pages reservation for the complete server and named browser lifetime. Run `tools/v3/sparring.mjs` with the local `/one/` address, a fresh output directory, route and layout. The driver writes JPEGs and a JSON trace, then closes its browser.

- `tests/v3/sparring.test.ts` uses the room assembly and collision solids for each site. It covers the first prompt, rear and both sides, a one-health loss, timed wins in both modes, early strikes, streaming loss during a swing, difficulty and timeout.
- `tests/v3/sparring-open.test.ts` uses the Open runner, Haul and the save shelf. It covers a stale invitation, carrying a passenger, outside harm, another fighter, interrupted saves, a second hero, repeated exits and crossing a streaming boundary.
- `tests/v3/sparring-pace.test.ts` covers the separate V10 retention fix in `0e4eb078`. The original melee set retained 31 retired fighters in the reproduction. Membership is weak and a revive clears it.
