# Dragon Gate to the cable car roof

[Watch the two runs side by side with the remastered sound](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v03-night-cable-car-roof.mp4) · 32 seconds · 56.5 MB

Both runs started at **Play** on Normal and reached the next scene with 100 HP. Each pair shows the original on the left and the remaster on the right. The same keyboard driver followed the live fight in both runs. It reacted to the guards, so camera angles and the timing of individual blows vary. The pictures line up on the events named below.

## Boarding

![The original car has closed windows across the end. The remaster has opened a doorway onto the aisle.](entry.jpg)

290 ms before pressing E. The doors now slide apart as the player approaches. The camera follows him through the gap.

## Over the rail

![Two guards press the player. The remaster shows the first guard clearing the red handrail in front of the boarding plank.](fight.jpg)

80 ms after the first throw against the five boarding guards. A guard now has to clear the height of the rail before the safety line can catch him.

## Between the cars

![The player crosses the first rail with his legs tucked higher and the second roof in front of him.](grapple.jpg)

147 ms into the outbound grapple. The player’s root rose to 2.20 m above nominal roof level, up from 0.45 m.

![On the return trip the player passes the pulleys above the edge of the roof.](back.jpg)

166 ms into the return grapple. Across both jumps the cable mesh was enabled and its origin matched the wrist attachment to within 0.5 mm per axis in 31 of 31 sampled frames. The original mesh was disabled throughout its 30 samples.

## The first jump

![The framing widens to show a guard jumping from the service walk, with others still waiting above him.](pylon.jpg)

168 ms before the first landing. The guards wait on fixed walkways as the roof accelerates beneath them. All ten landings displaced water still on the metal after the shower. The seven shorter vaults back onto the car struck at 8.53 m/s, compared with 21.17–21.70 m/s off the walk.

## Capture notes

| Ten-guard fight | Original | Remaster |
| --- | ---: | ---: |
| Recorded wall time | 64.17 s | 60.03 s |
| Render samples | 1,790 | 1,720 |
| Median frame interval | 33.9 ms | 33.5 ms |
| 95th percentile | 50.3 ms | 48.8 ms |
| Estimated time a guard covered the player’s chest | 7.18% | 0.27% |
| Longest such interval | 1.15 s | 0.10 s |

The cover estimate tests the line from the camera to a point 1.14 m above the player against a 32 cm radius around each live guard’s torso. It misses weapons and loose cloth. One close contact still brought the player and a guard within 44 cm of each other for 0.30 s. Frame times include recording under a 30 fps cap.

The original used `04354e3fa`. The second build started at `365d6aaa` and picked up the boot geometry from `c803adcc` in two workers during compilation. The matching material update came later. Both used the [desktop fight route](../../../tools/v3/fight.mjs) with extra recording and read-only frame sampling. The captures use the complete 1280 × 720 game canvas, scaled to 960 × 540 per side. The labels sit outside the picture.

The comparison film uses only the remaster’s stereo mix. The local capture enabled audio in the automated browser and recorded the Web Audio output with the canvas as VP8 and 48 kHz Opus. The edit keeps real time within each cut, with short audio fades at the joins and a 200 ms fade at the end. The export uses H.264 and 48 kHz stereo AAC.
