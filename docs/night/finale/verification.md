# From Dragon Gate to the White Wards

**[Play the release](https://raynos.github.io/nine-dragon-clean-room/)** · [Watch the paired recordings](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-on-the-same-streets.mp4) · [See the individual scores](review.md)

The final game code is [14ee0a2ee](https://github.com/Raynos/nine-dragon-clean-room/tree/14ee0a2ee). [GitHub Pages published that build](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53082990063). The last four gameplay changes after the independent review corrected the pastry response, disappearing baskets, a crowded doorway and the sound of the iron lamps.

## Ten changes you can check

| | Where to look | What changed and how it was tested |
| ---: | --- | --- |
| 1 | [Mission eight](../terrace/README.md#mission-eight-the-burying) | Workers’ boards once sent the route on a 772 m detour. The lamps and shoring now follow the rubble. Both tested paths stay on the terrace and measure under 90 m. The saved game continued through mission fourteen. |
| 2 | [The first step](../terrace/README.md#before-the-first-step) | All four loading pictures were replaced. Persistent mismatch fell from 44.36% to 1.11% wide and from 54.20% to 0.94% tall. A second check on the review build measured 1.83% and 1.51%, both within the existing 3% limit. |
| 3 | [Across the water](../terrace/README.md#across-the-water) | Roof yards show patches, wear and stains that fade with distance. A failed texture decode keeps the original roof. The median desktop GPU cost among 14 held views rose from 1.665 to 1.696 ms. The median of their 95th percentiles rose from 2.021 to 2.356 ms. |
| 4 | [The tea ledge](../contacts/README.md) | The blade now follows its scabbard. It crossed the counter in 10 of 14 earlier samples and none of 14 after the change. Cancelling keeps 25 coins. Buying one tart leaves 23. People can take a [short step under the awning](movement.md#verified-after-the-graded-build) and the [porter keeps both baskets](porter.md) at lower detail. |
| 5 | [A hot drink and an egg tart](../contacts/README.md) | Both hands follow the bowl. Steam separates from the surface. The tart loses crust with each bite and the keeper gives a pastry warning. The three sip cues came within about 2 mm of the fitted lip. A customer speaking nearby can still leave the warning as text only. |
| 6 | [Zhen’s offer](../defeat/README.md#the-offer) | Reflected light reaches both faces as the car rocks. Zhen’s gaze and mouth follow her recorded line. The rail and cable effects give the dialogue space. Compare the [old cable](chip-before.mp3) with [the sound around Ho’s glove](chip-after.mp3). |
| 7 | [The brim and the catch](../defeat/README.md) | The sword cuts the fitted hat near the tip. The contact test puts the shaft within 2 mm of the chip at the scripted instant. Later Ho picks it up with two fingertips. The cut between shots hides the travel across the roof. The [lamp check](release-checks.md) also verifies that street sword hits use the material at contact. |
| 8 | [Nineteen at the rail](../nineteen/README.md) | The banded pigeon watches the offered hand and remembers it at the roost. Look for her hooked bill, blinking eye and two dark wing bars. Ten birds and three loose feathers still use one batch. Triangle count fell from 18,524 to 18,150 and the game now [prepares plumage in stages](https://github.com/Raynos/nine-dragon-clean-room/commit/e464cb787). |
| 9 | [Dive and reopen](../second-ascent/README.md) | The [umbrella ribs flex as the canopy catches air](https://github.com/Raynos/nine-dragon-clean-room/commit/0d339d959). The first strain cue used to follow the second opening by 3.98 s on desktop and 3.68 s on touch. The release requested it after 0.30 s locally and 0.28 s on the public touch run, during braking. |
| 10 | [Two swallows on one sheet](../family/response.md) | Once both birds are on the roll the shutter prompt goes away. Individual sparks and apartment windows survive tinting. The display prepares while Tao approaches. Time to the first camera frame on the mounted print fell from 791 to 115 ms on desktop and 556 to 121 ms on touch in single paired trials. The review build repeated at 126 and 74 ms. |

## The public build

These four frames come from **one** portrait run of the published game. The player caught the jade kite and returned to the paving with the return prompt and full health. The trace registered a second opening at 11.917 s and strain at 12.200 s. Browser automation on the public site leaves audio output disabled. The trace establishes timing. The [local recordings](README.md#listen-to-the-difference) carry the actual stereo mix.

| Rising | By the stair | Above the market | Return the kite |
| --- | --- | --- | --- |
| ![Jade kite between lanterns](web-lanterns.jpg) | ![Umbrella beside the stair and the kite](web-bridge.jpg) | ![Approach to Dragon Gate](web-market.jpg) | ![Jade return prompt at the stall](web-landing.jpg) |

| The published inspection | The lamp by the fruit stall |
| --- | --- |
| ![Ho raises the pail inside the car](web-inspection.jpg) | ![The iron pole by the awning and rail](web-lamp.jpg) |

Two separate desktop sessions reached Ho and struck the lamp. The fourth hit on the public site landed 1.45 mm from the review recording’s hit and requested `hit_metal`. The [release index](release.csv) includes the local observers at the tea stall, repeat timings, render checks and five public sessions. All 28 ended with 100 health and zero reported browser warnings or errors. In the extra public visits, the keeper warned about the hot tart, the till kept 25 coins on cancellation and left 23 after purchase, and the porter kept his baskets on the way past Nineteen.

## The local game

The playable build includes the city data in `dist-site/`. Run `pnpm preview` at the repository root to serve it. The exact preview directory passed the boarding route in both desktop and landscape touch layouts. These two frames come from the landscape playthrough.

| Before boarding | After boarding |
| --- | --- |
| ![Touch controls and the open doors](local-ramp.jpg) | ![Ho during dialogue on the landscape screen](local-cabin.jpg) |

### Extracted build

For the local handoff we checked all 6,298 files in the game archive byte for byte against `dist-site/`. The archive includes its own `START HERE.txt` and `play.py`. Extract it and run `python3 play.py` from the folder with `index.html`, then open the local address printed in the terminal. The first trial with the default Python server logged one connection reset. The included launcher uses persistent connections and a larger request queue. The extracted copy reached Ho on desktop and portrait touch with zero browser errors or warnings in those two runs.

The separate screening archive includes the two films, two caption files and a self-contained version of [the comparison viewer](../compare.html). On screens 320, 402, 844, 1280 and 1440 pixels wide, the viewer loaded all nineteen pairs and played all six sounds with the network disabled. The two MP4 files matched the published copies.

## Story progression

The [save log](story.csv) follows the same courier from the end of mission seven. The earlier run stalled at the gate through 2,976.2 simulated seconds. With the [passage repaired](../terrace/README.md), the courier reached the seat at 686.5 seconds and saved after mission eight at 1,215.6. The courier lost twice in mission eight and once in nine. The two copies of the mission-nine save were byte-identical at the handoff between builds. Missions ten through fourteen then ended with no defeats. The final save offered mission fifteen at Dragon Gate Square.

These are scripted 60 Hz story runs with drawing disabled. The interactive WebGPU recordings test rendering separately. This replay stops at the mission-fifteen prompt.

## Frame delivery

[Seven walks and boardings in each layout](sixty.csv) ran without recording at a 60 fps cap on the shared Mac. Times are differences between consecutive browser animation callbacks. Walking starts inside z = 119 m and ends on crossing z = 77 m. Boarding ends at the first frame of the final held game tick. The figures below summarize the three repetitions of the last gameplay build.

| Section | Median of run averages | Range of averages | Longest single interval |
| --- | ---: | ---: | ---: |
| Desktop walk | 51.02 fps | 45.79–54.75 | 66.7 ms |
| Desktop boarding | 57.53 fps | 54.65–58.43 | 49.9 ms |
| Portrait walk | 57.01 fps | 54.02–57.61 | 50.1 ms |
| Portrait boarding | 59.36 fps | 59.35–59.61 | 33.4 ms |

The review build’s single desktop walk measured 56.56 fps. The release was slower on all three desktop walks. Crowd and scene counts vary from run to run. These readings establish neither a general speedup nor the cause of the difference. The touch runs used Chromium emulation at 402 × 874 CSS pixels on the Mac. Real handset memory limits, thermals and battery life remain untested.

[Launch samples](launch.csv) cover the first 1.3 seconds of simulation after lift. Recorded desktop flight on the release still reached a 116.6 ms interval. A separate timing run without video on the review build reached 100 ms. Capture alone cannot explain all of it. [The technical review](direction.md#performance-and-the-launch-pause) breaks down the cost. The 30 fps recordings, separate timing probes and 60 fps walking tests use different conditions.

## Checks and limits

- The complete local check on [3ba530dcd](https://github.com/Raynos/nine-dragon-clean-room/tree/3ba530dcd) passed types, 16,459 tests in 1,598 files and the site build. The runner skipped 1,516 tests. That revision has the same game and test code as the graded build.
- The [four follow-ups](https://github.com/Raynos/nine-dragon-clean-room/compare/415cd18c6...14ee0a2ee) passed the local type check and playable build. Every changed test file since round 15 ran again on the release, with 346 passes in 59 files. There was no second complete local suite on those four changes.
- [An earlier GitHub run](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53081219359/job/164372231254) failed its skipped-test audit. The wall swap check required a district selection even though it could run on the complete city. The [test correction](https://github.com/Raynos/nine-dragon-clean-room/commit/0a0e89c43) loads the city walls and runs the swap check independently of the larger survey. With the real city file that test file went from one pass and one unapproved skip to two passes.
- After that correction, 365 tests across 63 files passed locally with zero skips. These include all 60 test files changed since round 15 plus the skip audit and two room cutting suites. [The GitHub test workflow for the correction](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53085279023) is separate from the successful [deployment](https://github.com/Raynos/nine-dragon-clean-room/actions/runs/53082990063).
