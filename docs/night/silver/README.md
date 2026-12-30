# Above the market

Two returned birds set off a pair of fireworks over the neighbourhood. Walk the street below them after dusk and look up at the flats. The city has another life above the shop signs.

[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/) · [Watch the continuous two-bird run from the previous review](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-two-swallows.mp4) · [Take a photograph into the darkroom](../darkroom/README.md)

## The ridge line and the silver crossing

The left column is [review 12](https://github.com/Raynos/nine-dragon-clean-room/tree/205ecd2d454a7afd94af78d229097c916cb678dc). The right column is [review 13](https://github.com/Raynos/nine-dragon-clean-room/tree/e6b0c84f73ce1573f31fa52c1766f53cde601d28). Open a frame at full size to see the stone behind the relay station, the housing blocks under the ridge or the individual trails at the centre of the salute. [Camera positions, time and weather](views.csv) include the tight lens at 27° and the wide one at 48°. Both shots freeze the same pair at 5.69 seconds.

| Previous | Reviewed |
| --- | --- |
| ![Hills above the relay, before](above-then.jpg) | ![Granite below the ridge, after](above-now.jpg) |
| ![The south skyline, before](south-then.jpg) | ![The estate at the foot of the hill, after](south-now.jpg) |
| ![Two overlapping fireworks, before](cross-then.jpg) | ![The crossing from over the gate, after](cross-now.jpg) |
| ![The core at a tighter angle, before](crossNear-then.jpg) | ![Separated trails against the hills, after](crossNear-now.jpg) |

Look at the gaps between strands and the drift of sparks in [HKBU’s photographs over Victoria Harbour](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/). We tuned how the trails overlap. Counting pixels where all three channels reach at least 248 in the captured JPEGs gives 3,731 → 996 in the wide frame and 8,811 → 2,911 in the tight one. This measures near-white coverage. The separate strands and darker air between them are the visual test.

## Behind the grilles

These are **follow-up experiments after the scored build**. The first two rows compare the reviewed street with an isolated build that moves the glass onto the visible side of the wall and adds the [residents](https://github.com/Raynos/nine-dragon-clean-room/commit/ea849049bced5a2aa6521d3ec459d98210f571fe). The last row holds the [corrected glass position](https://github.com/Raynos/nine-dragon-clean-room/commit/bcf43263781d7fef5d4b8b71dd0aae8f74ef7f61) on both sides to isolate the change from a cutout to a person.

| Earlier | Follow-up |
| --- | --- |
| ![Flat above the tea shop, glass buried](tea-then.jpg) | ![Flat visible above the tea shop](tea-now.jpg) |
| ![Blank upstairs wall](left-then.jpg) | ![Light coming through the grille](left-now.jpg) |
| ![Cutout in the newly exposed pane](home-then.jpg) | ![A resident seen through curtains](home-now.jpg) |

[Hong Kong window photographs](https://hongkong141.seesaa.net/article/262072142.html) informed the layers of glass, bars and light. [Fan Ho’s photographs](https://www.sothebys.com/en/slideshows/hong-kong-through-the-lens-of-fan-ho) helped judge how much of a person has to survive in silhouette. The tiny performances come from the game's own posed characters. Six figures have 24 poses each, baked into a single texture. This keeps a distant figure moving without drawing another full skeleton. Close to the glass, the lack of a convincing reflection and the flat frame still give it away.

## The street in the glass

| Before the frame | With the frame and reflection |
| --- | --- |
| ![Light on a flat pane with two bars](glass-flat.jpg) | ![The same view with a folded metal frame and the skyline in the glass](glass-reflected.jpg) |

[Look out from the other side of this wall](opposite.jpg). The game now has [twenty outward views](https://github.com/Raynos/nine-dragon-clean-room/commit/dab2c3b619cd7b09de15d7a1c18bdfc5ab627e51) captured at noon and after dusk. The renderer uses the viewer's position, the angle of the glass and an estimate of the distance across the street to find the reflected light. The material changes with the hour and with district power. The views are baked. A passing player, dragon or cable car won't be reflected in them. The first pair above isolates the new frames and reflection on top of the resident experiment.

[Watch the darkroom comparison with sound](../darkroom/README.md#the-grip-and-the-sound-of-water).

## Thirteenth review

Each reviewer scored the frozen build independently out of ten. The final column combines the observations into a test for the next pass. The upstairs changes above do not affect these scores.

| Category | Graphics | Motion | Direction | Evidence and next test |
| --- | ---: | ---: | ---: | --- |
| Photorealism | 6 | 5 | 5 | Ho’s pail has more convincing surface relief than the face beside it. Recheck his ear and hairline under the cabin tube. |
| Visual fidelity | 7 | 6 | 7 | A moving carrier in the 3× street photograph is softer than the stationary scope. Check motion at the shutter. |
| Lighting | 7 | 6 | 7 | The wet canopy picks up lightning. Shirts and hands under the awning still need the same shelter as the counter. |
| Materials and textures | 7 | 7 | 7 | Water catches the individual cane strips. Compare the uniform cap with the worn rim on the pail. |
| Environmental detail | 8 | 7 | 8 | Different goods fill the stall but the seller's hands are empty. Put the fruit into her hand and vary the fill level of the baskets. |
| VFX | 8 | 8 | 8 | The two silk shapes read together for about 0.60 s on desktop and 0.35 s in portrait. Adjust the paths for the narrow view. |
| Animation | 7 | 7 | 7 | The open thumb and overlapping fingers need a tighter grip on the shaft during the pull-out. |
| Physics | 6 | 6 | 7 | At 12.599 s in the desktop wood strike the nearest sampled blade segment missed the mark by 591 mm. The second came within 40 mm. Match the splinter frame to the steel. |
| Sound design | 7 | 7 | 7 | Rain masks the rocking bath at 20–24 s in the portrait print run. Listen for water changing direction through a closed door. |
| Immersion | 8 | 7 | 8 | The photograph follows you to another street, then rises out of the developer without a visible hand. Keep a grip on it through the lift. |
| Gameplay | 8 | 8 | 8 | Both returns work. In first person the red tail clears the rim before pickup. Keep the last cue in sight. |
| Art direction | 8 | 8 | 8 | Silk, shop signs and the red safelight belong together. The smooth, square-edged fittings in the print room need the wear of the street. |
| Performance | 6 | 5 | 6 | Frame spacing on the desktop approach still reaches 33.4 ms at the 95th percentile in the 60 Hz test. Reduce work on boarding and check portrait separately. |
| Overall wow factor | 9 | 8 | 9 | The paired dive, return and silver answer stand out. Frame both birds with the skyline long enough to read the payoff on a narrow screen. |

## Evidence and limits

[31 stereo recordings](captures.csv) total 759 seconds from first to last video timestamps, with 20,505 simulation samples. All finished at 100 health and logged no warnings or errors. The held views covered 180 camera positions across 19 groups. The desktop canvas was 1440 × 900. Portrait used a touch viewport of 402 × 874 with a 603 × 1311 canvas on the **same Mac**. Actual phone thermals and battery life remain unmeasured.

* The browser recorder limits callbacks to 30 Hz. In [seven paired recorded routes](pace.csv) the count above 60 ms went from 12 of 2,822 to 11 of 2,823. The longest gap got worse, 83.3 → 99.9 ms in the paired set. [Raw callbacks](callbacks.csv) include action, position and draw load. Other routes were rougher. The desktop print sequence reached 216.7 ms.
* In a [separate unrecorded 60 Hz pass](sixty.csv) desktop walking averaged 50.18 → 51.15 fps and boarding 58.05 → 58.30. Portrait walking measured 56.40 → 59.40 and boarding 59.74 → 59.22. The sample ends when the simulation stops. A single pair is sensitive to background work.
* [Flight instrumentation](flight.csv) measured median and 95th percentile CPU render time of 12.75 / 22.8 → 11.2 / 20.1 ms on desktop. Median GPU span went from 7.67 to 7.31 ms. **Portrait regressed** in this pass. CPU time went from 9.3 / 17.1 to 10.2 / 20.0 ms, and median GPU span from 6.23 to 6.34 ms. The times overlap and should not be added.

[All reviews and comparisons](../README.md)
