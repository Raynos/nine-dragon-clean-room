# Graphics council · sixteenth reassessment

I reviewed [the sixteenth build, 415cd18c6](https://github.com/Raynos/nine-dragon-clean-room/tree/415cd18c6) against [round 15, e871cb459](https://github.com/Raynos/nine-dragon-clean-room/tree/e871cb459), with the best released games as the standard. **The biggest visible gain is the photograph.** After two flights a player can now read the birds on the print by the market light. The rooftop exchange also works on the smaller screen. I raised physics from 6 to 7 based on the measured transfer of weight on landing, the canopy response and the contact at the hat brim. I kept the other scores level. Subject motion and the source of the light still give the game away, and some takeoffs pause for more than a tenth of a second.

| Category | /10 | Severity, evidence and next correction |
|---|---|---|
| Photorealism | 6 | High. In the portrait inspection Ho’s lower eyelid and cheek have nearly the same sheen. His wet fringe ends in a row of stiff points. Break up the strands by contact with the helmet and give the lower lid a narrow wet edge that follows the blink. [Guerrilla’s face study](https://www.guerrilla-games.com/read/creating-the-many-faces-of-horizon-forbidden-west), slides 78–79 and 97, shows the fine directional skin detail to compare at both conversation and play distances. |
| Visual fidelity | 7 | Medium. The picture on the stall now holds two distinct birds at night. On the tall print the smaller jade wing still vanishes into the cloud. Protect local contrast between wing and sky on the exposed paper, then check it again in the player’s saved photograph. |
| Lighting | 7 | High. The new roof light opens up Zhen’s face, but in the desktop fall at 36–38 s a round amber pool stays behind Tao as the neon sign drops away. The silhouette reads clearly without a convincing source below him. Anchor the light to a fixture, occlude it at the crossbeam and carry a weaker coloured reflection down with the sign. |
| Materials and textures | 7 | Medium. Fine scratches catch the light on the pail while the helmet lip and glove seams look unusually clean in both inspections. A [photograph of work gear in Yuen Long](https://commons.wikimedia.org/wiki/File%3AWhite_Hard_hat_and_grey_gloves.jpg) shows how scuffs and dust cluster on exposed ridges and folds. Vary gloss along the rim, at the wire grip and under the fingertips. |
| Environmental detail | 8 | Medium. At the same 20° field of view across the harbour, the blank court from round 15 now has moving traffic and alternating pools of light. At noon the lanes are flat stripes with little around the base of each tower. Add loading bays, canopies and small changes in roof height. Compare the overlapping layers in [Ian Lambot’s aerial photograph](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/). |
| VFX | 8 | Medium. At 5.33 s into the paired salute, the silver centre lights the smoke while the pale green wing is still visible. The close view at 5.69 s shows a very even wheel of bright spokes. By 6.35 s the trails arc down together. Break up the tip lifetimes and the wind across the plume. The irregular trail shapes in these [Victoria Harbour photographs](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/) are a useful check. |
| Animation | 7 | High. Ho’s fingertips now close visibly over the splinter at about 39.5 s. In both rounds, the second portrait photograph at 3× catches the orange-scarfed pedestrian with his arm lost against his bent thigh. Keep space between sleeve and leg as his head turns. Check the release in motion at 5.4–6.0 s. |
| Physics | 7 | High. On the desktop dive a fall at 25.13 m/s slows to a stop in 0.77 s. Portrait gives 23.68 m/s in 0.72 s. The loaded canopy visibly flattens and sheds beads. The delayed leg swing happens mostly in depth, leaving the feet nearly level from behind. Add a little sideways ankle separation to show the different knee recovery times under roughly 33 m/s² of braking. |
| Sound design | 7 | Medium. In the desktop flight two thunder cues trail the tracked bolt by 5.09 and 5.60 s over 1.74 and 1.91 km. In the car the voice remains very central as Ho turns. At 11.9–14.6 s the side signal falls 25–30 dB below the middle in sampled portrait speech. Add a short return from the nearer pane and vary the high end with the turn. |
| Immersion | 8 | Medium. The bird’s brass ring links the hand to Engine Row. The close portrait shows three toes spread over a remarkably flat palm. In [Salwa Farwaneh Dameh’s photograph](https://commons.wikimedia.org/wiki/File%3AFeral_pigeon_walking_on_cobblestone_or_paved_surface.jpg), the toes bend at each joint and darken against the ground. Wrap them to the palm, tighten the shadow and let the fingers yield on landing. |
| Gameplay | 8 | High. Both routes recovered the pair and reached the seller. In the first-person portrait run the handle passes across the jade bird just before the catch at 10.95 s. The red kite’s ribbon stays visible longer on desktop. Offset the handle a little while banking and show the tug at the edge of the canopy. Preserve the immediate dive command. |
| Art direction | 8 | Medium. The folded parcel, embroidered paper, swallows and print belong together. The seller raises both palms at the second handover. On desktop his cheek reads about 40 on a 0–255 grey scale beside 134 across the jade bird. Bring reflected light from the counter up to his eyes before the camera rises. |
| Performance | 6 | High. The ordinary recorded desktop flight and dive each had a 116.7 ms gap near takeoff. The combined catch and plunge reached 133.3 ms after 66.7 ms in round 15. In a separate dive profile the render callbacks either side of a 100 ms gap took only 16.3 and 17.9 ms. Trace the interval through submission and presentation before reducing art budgets. |
| Overall wow factor | 9 | Medium. Catching both kites, photographing a matching pair in the sky and returning that picture as an object is unusually memorable. On the second return the rising shot spends its next beat on laundry above the awning. Start that rise on the seller’s gaze and frame the first flare between the eaves. |

## Where to look

The [first walk and the side-by-side film](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/finale/README.md) show the [inspection](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/finale/inspection.jpg) at the cable car and the turn under the brim at 0:16. The film cuts between different visits. The linked guide lists the build and route for each shot. The scene timings below use the individual recordings.

The [rooftop sequence in four pairs](https://github.com/Raynos/nine-dragon-clean-room/blob/3ba530dcd/docs/night/defeat/README.md) shows the change in Zhen’s face and the pickup of the sliver. The [print handover](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/family/response.md) shows the paper under the fruit stall awning. The [bird encounter](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/nineteen/README.md) includes the first-person palm view.

## What the measurements cover

- **The print.** In the centre of the displayed gift the desktop mean grey rose from 50 to 83 and the standard deviation rose from 11 to 20. Portrait went from 45 to 76, with spread rising from 11 to 27. I took weighted RGB grey on a 0–255 scale in the central 640 × 386 and 322 × 524 pixels of the respective close views of the delivered print. The player took each photograph separately. These are readability checks with different exposures.
- **The first defeat.** The test walks to the car, resumes at the roof checkpoint and lets the question time out. Both screens reached the wreck. The closest sampled shaft passed about 10 mm from the approximate hat target, at 13.125 s on desktop and 13.214 s in portrait. The cane crack followed those samples by 34 and 74 ms. The cut can happen between frames. The piece reappears by Ho’s glove after a staged landing off camera. In the stereo comparison, the earlier cable squeal swamps the end of the shot. The final cut leaves space for the glove scraping the roof and a small hard tap. Round 15 did not record this exchange, so I used `854c5ef61` for the earlier comparison. The mean grey across Zhen’s cheek rose from 35 to 81 on the desktop at the offer, including the change in head angle.
- **Running.** I measured 16 planted steps with at least two samples each. The toe joint moved horizontally by less than 0.01 mm while planted. This does not test movement at the heel. Head height above the pavement varied by about 13 mm across 66 first-person samples above 5.9 m/s. The test browser did not acquire pointer lock on this route.
- **Jumping.** The standing jump landed on the right at 1.079 s. The running jump landed on the left at 3.080 s with the other toe still 107 mm above its rest height. In each case the corresponding stone sound was triggered within 2 ms. Across nine intervals of support in this test the largest horizontal movement at a planted toe was 1.71 mm.
- **Sword contact.** In two first-person runs I heard a long metallic ring at the post and a short chip at the lamp pole the game had classified as stone. The first blade sample after each of seven hits put the blade about 11 mm from the reported contact point. On the second route the player moved eight metres farther than the earlier test before the last swings. I could not repeat the two earlier wood contacts.
- **Landing.** In the desktop touchdown the right boot took the weight at 18.133 s. The hip joint dropped 141 mm in 133 ms and the right knee bent from 29° to 73°. On the narrow screen the drop was 137 mm in 127 ms and the knee changed from 30° to 72°. On both runs the wet stone cue came within 2 ms of first support. The left planted about 280 ms later and the right settled again after half a second. Only the first produced a footfall event. A softer wet scuff at the second support would help sell the weight shift.
- **Player input.** Both camera tests produced real images and kept the remaining photographs after deletion and reload. Desktop exports were 1440 × 900 and portrait 603 × 1311. The touch viewport used the same computer. These checks give no sustained performance reading for a physical phone. The darkroom visit and positioning at the stall use driver assistance. I judged the heads-up display from stills because the video recorder captures only the canvas.

I sampled all 30 recorded plays for motion and stereo sound, inspected 90 fixed camera views and compared the timing traces. The recordings span 927.2 seconds of trace time across 25,213 samples. The reporting drivers logged no errors or warnings.

## Frame delivery and control

The recorded runs target 30 frames per second. To separate some of the recorder cost I also looked at the 60 Hz opening without recording and at the dedicated dive profile. All readings come from a shared machine. A single run can identify a long gap. It cannot establish why one version was faster.

| Test | Round 15 | Round 16 |
|---|---|---|
| Desktop approach / boarding, Hz | 58.21 / 59.08 | 56.56 / 59.22 |
| Portrait approach / boarding, Hz | 55.36 / 59.74 | 58.96 / 58.96 |
| Desktop time from Play to reveal, s | 6.53 | 6.71 |
| Portrait time from Play to reveal, s | 9.15 | 8.58 |
| Desktop dive callback median / 95th / worst, ms | 13.3 / 28.0 / 40.1 | 13.3 / 28.3 / 45.9 |
| Portrait dive callback median / 95th / worst, ms | 11.2 / 20.9 / 30.8 | 10.9 / 20.2 / 34.6 |
| Desktop / portrait 95th percentile GPU timestamp span, ms | 11.79 / 9.95 | 12.44 / 9.54 |

The GPU spans cover the measured passes. Callback duration and the interval between frames measure different things. The 60 Hz run had one 83.3 ms interval near the car on desktop and one 66.7 ms interval inside on portrait. The worst delays during print delivery came on the district transfer. The desktop maximum fell from 433 to 267 ms, while portrait rose from 200 to 217 ms. A separate CPU profile includes a large hitch while the profiler starts. I exclude that diagnostic run from the timing table below.

I inspected 90 fixed views across nine sets. The 73 views of the harbour, damaged walkway, traffic, mounted print, yard and fireworks include the harbour in both orientations. A further 12 show lightning and five show the temple. Of all 90, 64 repeat the earlier camera, field of view, time and weather. The new sets cover moving traffic and the damaged walkway. In the storm test, mean grey over the frame rose from 80 to 122 when the distant bolt lit the cloud bank. I measured the displayed images at 360 × 225 pixels. Those numbers describe the recorded contrast.

The same view over a Hanging Village railing needed 198 draw calls and 1.23 million triangles, up from 143 calls and 0.84 million. The mean absolute pixel difference between the two JPEGs was 1.3% of the channel range. Entries labelled Goodnight Bridge accounted for 51 calls, up from four. Check how much of the bridge is visible through the foreground buildings. Repeat with the same districts loaded before changing draw distances.

I revised my earlier reading of the first-person camera. The previous round showed 17.67° and 21.20° steps between sparse driver observations spanning 163 and 181 ms. I checked the camera again at each listener update. Those earlier desktop and portrait maxima were 6.33° and 6.18°. In this round they were 5.90° in 47 ms and 6.47° in 67 ms. These routes bank, dive and catch. They do not repeat the separate hard yaw input from round 15.

The sound runs opt the automated browser into game audio. I listened to the mix in stereo. Timing comparisons use the game’s event log and do not establish speaker latency. The 60 Hz, cost and fixed-view checks are separate from the film table.

## Addendum · the return visit

The final portrait recording finished after scoring. It uses the same sixteenth build and brings the total to 43 checks, comprising 30 recorded plays, nine fixed-view sets, two unrecorded walks and two dive profiles. Both return visits showed the “Watch swallow fireworks” prompt beneath the awning. Both caught the two outlines in one photograph before the silver burst. On the tall screen a dark rooftop fills much of the lower half of the frame, leaving the left bird little clearance from the edge. Try shifting the camera a few degrees left as the jade outline forms. Keep the roofline low enough to leave room for the descending trails.

| Replay | Red / jade / silver sound cues, s from start | Shutter, s into replay | Delay to preview | One saved image |
|---|---|---|---|---|
| Desktop | 56.7 / 57.3 / 58.6 | 4.317 | 183 ms | 1440 × 900 |
| Portrait | 56.3 / 57.0 / 58.3 | 4.317 | 50 ms | 603 × 1311 |

I could hear the closely spaced reports followed by a lower boom in both recordings. Both birds appeared in the album and the full image. The shutter prompt was gone by the time play resumed. The portrait trace gives 28.3 Hz and a worst gap of 116.7 ms at 0.67 s, well before the replay. The worst interval after the last flight was 66.7 ms. This evidence leaves the scores unchanged.

The 30 films span 926.1 seconds from first video packet to last. Their raw logs contain 25,306 samples. For the timing table I removed 93 duplicate end times from four recordings, 13 in the cable car and 80 across the two return visits. The trace clock and video packet clock have different bounds. All 30 films carried two channels of sound and ended with the player at full health.

## Addendum · later builds

I kept these results separate from the fourteen scores. The [comparison film with English captions](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/finale/README.md) changes builds between sections.

- **Porter.** Look behind the bird at 0:38 in the comparison. On the graded portrait run the man in green kept his carrying pose while the pole and fruit vanished. I checked the [paired views](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/finale/porter.md) and a later portrait walk. With [the carrying fix](https://github.com/Raynos/nine-dragon-clean-room/commit/05f06b142), the pole and both loaded baskets remain visible as the man gets farther away.
- **Tea shop.** At 0:33 in the comparison the [shorter sidestep](https://github.com/Raynos/nine-dragon-clean-room/commit/70ff06a96) moves the white sleeve and pole out of the centre of the doorway. In the later recording at 10.35 s I can see the shopper in green between the basket and the door. After the turn I heard three quiet sips and the cup settling on the counter. The new opening reads as a passage wide enough for two people. Around the next turn the lamp shade still fills much of the frame.
- **The fourth sword hit.** The scored game gave the green lamp beside the rail the sound of stone. In [the later run](https://github.com/Raynos/nine-dragon-clean-room/commit/14ee0a2ee) the hit at 13.79 s rings as metal. The two collision positions differ by 0.54 mm. The sampled blade passes about 11 mm from the reported contact in both. In the [published stereo excerpts](https://github.com/Raynos/nine-dragon-clean-room/blob/96982389f/docs/night/finale/README.md#listen-to-the-difference), the chip gives way to a clearer bell tone. I still hear the short blade clash in both versions.
- **Performance after the fixes.** On the build with the sidestep, a second desktop catch and dive had a 100 ms peak near launch. Delivering the print still had a 267 ms delay during travel. On the lamp build one unrecorded desktop run reached 45.79 Hz walking and 54.65 Hz boarding. Portrait reached 54.02 and 59.36 Hz. A desktop repeat on the same build reached 54.75 and 57.53 Hz. The worst portrait gap on the graded catch and dive was 150 ms at 2.47 s, before launch. It was 66.7 ms while airborne. The large variation across runs makes the effect of any one code change hard to isolate.
- **Published game.** I also checked a desktop visit to the car and a portrait dive from [the live game](https://raynos.github.io/nine-dragon-clean-room/). The first reached Ho and the second caught jade at 10.60 s, reopened the umbrella and landed. In a separate first-person run the live game registered four metal hits. I checked the last, at 13.62 s. The blade passed within 11 mm of the lamp strike and the game requested the metal sound. All three plays ended at full health without a reported browser error. The longest airborne interval on this portrait recording was 50.1 ms. All three public captures were video only. The stereo observations above come from the local recordings with audio enabled. The public URL can change as new builds ship.

## Recorded frame timing

These intervals include capture overhead, intentional slow motion, menus and transfers. I removed repeated final simulation times from the car and return visits. The last column reports flight samples above 395 draw calls or 2.65 million triangles on routes with a flight log. This describes scene complexity. A large value alone does not measure a delay.

| Route | Effective Hz | Median / 95th / worst ms | Flight samples over either threshold |
|---|---|---|---|
| At the shop desktop | 26.6 | 33.4 / 50.0 / 100.0 | — |
| Egg tart desktop | 27.0 | 33.4 / 50.0 / 66.7 | — |
| First defeat desktop | 26.5 | 33.4 / 50.0 / 83.3 | — |
| First defeat portrait | 26.3 | 33.4 / 50.1 / 83.3 | — |
| Return visit desktop | 27.7 | 33.3 / 50.0 / 83.4 | 325/584 |
| Return visit portrait | 28.3 | 33.3 / 50.0 / 116.7 | 7/602 |
| Car inspection desktop | 25.8 | 33.4 / 50.1 / 66.7 | — |
| Car inspection portrait | 25.9 | 33.4 / 50.1 / 83.3 | — |
| Running jumps desktop | 24.3 | 33.4 / 50.1 / 66.6 | — |
| Tea desktop | 26.1 | 33.4 / 50.1 / 83.3 | — |
| Running desktop | 26.3 | 33.4 / 50.1 / 83.2 | — |
| Bird desktop | 26.7 | 33.4 / 50.0 / 66.8 | — |
| Bird portrait | 27.7 | 33.3 / 50.0 / 66.7 | — |
| Red and dive desktop | 26.8 | 33.4 / 50.0 / 133.3 | 244/442 |
| Print delivery desktop | 27.8 | 33.3 / 50.0 / 266.7 | 314/597 |
| Print delivery portrait | 27.5 | 33.3 / 50.0 / 216.6 | 9/589 |
| Camera desktop | 26.9 | 33.3 / 50.1 / 100.0 | — |
| Camera portrait | 25.8 | 33.4 / 50.1 / 116.7 | — |
| Straight flight desktop | 26.3 | 33.4 / 50.1 / 116.7 | 144/282 |
| Touchdown desktop | 27.2 | 33.3 / 50.0 / 83.4 | 144/294 |
| Touchdown portrait | 27.3 | 33.3 / 50.0 / 83.3 | 6/294 |
| Jade and dive portrait | 27.0 | 33.3 / 50.0 / 150.0 | 9/456 |
| Strike desktop | 26.6 | 33.4 / 50.0 / 66.7 | — |
| Second strike desktop | 26.5 | 33.4 / 50.1 / 66.7 | — |
| Both kites desktop | 27.2 | 33.3 / 50.0 / 66.8 | 306/580 |
| Both kites portrait | 27.6 | 33.3 / 50.0 / 83.3 | 8/588 |
| First person left desktop | 27.1 | 33.3 / 50.0 / 83.2 | 157/462 |
| First person right portrait | 27.6 | 33.3 / 50.0 / 83.4 | 7/450 |
| Dive desktop | 26.7 | 33.4 / 50.1 / 116.7 | 255/448 |
| Dive portrait | 27.3 | 33.3 / 50.0 / 100.0 | 9/436 |
