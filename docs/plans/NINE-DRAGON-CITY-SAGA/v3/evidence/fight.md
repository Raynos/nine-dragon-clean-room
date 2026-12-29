# The ten on the roof and the missing opponent

[B09 and B11](../REVIEW.md#the-thirteen-repairs) · [Combat](../PLAY.md#combat-worth-coming-back-for) · [Input probe](../../../../../tools/v3/fight.mjs)

## V02 · Before repairs

Two fresh Chrome profiles played the local production build of `8a68d5ad6`, city `878defec`, on normal difficulty. The probe steered towards the middle of the boarding mouth, jumped through the hatch, fought the three and the five, hooked across, pulled the brake and hooked back. It walked towards the nearest clipped guard, tapped a light cut about twice a second in reach and tried to parry late tells. It used the regular controls, with full drawing and an unaltered clock. Both runs saw all ten, then Ho, then the film. No runtime exceptions or lost-opponent reports.

| Layout | Ten to Ho, game clock | Wall time | Swings | Contacts doing damage | Blocked contacts | Longest gap between damage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 720 | 82.62 s | 88.32 s | 114 | 90 | 122 | 12.43 s |
| Touch emulation 390 × 844 | 78.45 s | 82.60 s | 103 | 89 | 93 | 11.78 s |

One swing can hit several guards. The blade, hook and camera could all select men still waiting their turn. Those men blocked every passing cut, even from behind. As the car started back, the ten also dropped towards fixed points in the world. In the moving-car test the last guard clipped on **6.52 m** from his assigned place along the roof.

The automated runs did not reproduce the reviewer's full 371 seconds. They did reproduce a miss of the two-minute target. With the ordinary bot, portrait framing, the first return lamp, seed 27 and 0.95 s between presses, the ten took **125.78 s**, including 19.10 s without dealing damage. There were 114 blocked contacts. At 0.68 s the same setup took 106.82 s. Leaving the blade down lost the fight in 33.98 s. These checks use the real Line, deck, rails, fighter, director and ten, with no refills or rescues. They are separate from fresh players or tests on phones.

### Opponents out of reach

Repeated the [city regression](../../../../../tests/foes/out-of-reach-city.test.ts) from `442d352ae`. On the Red Door stair a docker at (138.79, 188.3, 21.86) remained apart from the player at (142.2, 183.5, 19.6) for the entire 100 s control with recovery disabled. With recovery on he arrived after 8 s. The local correction put him straight onto another tread. On a flat floor with a waist-high wall and the grid ending just before his feet, the same correction moved a guard **0.89 m in one frame** in sight. With a complete grid he walked around the same wall, moving at most 0.087 m per frame.

Eight of the 14 deliberate two-flight separations in the city used the minute exit. They were M3 above, M7 both, M9 above, M20 both and M10 both. M10 below took 65 s. Each is a route defect. A separate isolated floor eight metres above a guard produced one logged exit, zero credit and zero XP.

### Repeat

Serve the matching built game on 54111. Run each layout separately in an unused profile and give it a fresh output directory. The probe writes screenshots, first samples at changes of beat, one-second samples and the event log. It closes its own named browser. Summaries measure from the first sample of the ten to the next beat, including travel and the last quiet second.

```sh
node tools/v3/fight.mjs "$out/portrait" portrait
node tools/v3/fight.mjs --report "$out/portrait"
```
