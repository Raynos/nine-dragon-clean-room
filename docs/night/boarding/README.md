# Boarding the night cable car

[First walk and inherited screenshots](../first-walk.md)

At the lookout, the original game cut through the closed end wall straight to Ho's inspection. The new car has working pocket doors behind the frame, an articulated metal catch at the lookout and a first-person crossing. Skipping still lands the courier in the same place. The inspector can speak with the bucket in his hand while the car travels.

I kept the suspension above the cream body and the dark seals around the glass after looking at [the Yangtze River cableway](https://commons.wikimedia.org/wiki/File:Chongqing_Changjiang_Cableway.jpg). The route plate, car number, people and route belong to this game.

| Inherited | Reviewed | Revised after review |
| --- | --- | --- |
| [![Ramp](../baseline/stop.jpg)](../baseline/stop.jpg) | [![Doors open](reviewed-desktop-stop.jpg)](reviewed-desktop-stop.jpg) | [![Baggage moved to the side](revised-desktop-stop.jpg)](revised-desktop-stop.jpg) |
| [![First inspection](../baseline/inspection.jpg)](../baseline/inspection.jpg) | [![Before light handover](reviewed-desktop-inspection.jpg)](reviewed-desktop-inspection.jpg) | [![Moving cabin](revised-desktop-inspection.jpg)](revised-desktop-inspection.jpg) |

## What the camera missed

The first version of this crossing moved the camera smoothly. The simulation put the courier on the other side in one tick. Reviewers found this in the trace. The correction opens the car's collision hull and the stop's rail, carries his body along the path and closes both behind him. The waypoint and safe save location are unchanged.

The table covers the interval from the last stationary sample at the prompt to the first sample at the seat. Each row links to the longer run. Both routes use a fresh save, the normal forward control and the Get in action. Chrome used WebGPU with a 30 Hz capture limit. Portrait used touch emulation. Values describe whole captured frames, which may span more than one simulation tick.

| Run | Samples | Largest movement | Elapsed for that sample | Lowest HP |
| --- | ---: | ---: | ---: | ---: |
| [Reviewed desktop](reviewed-desktop.csv) | 2 | 6.244 m | 33.4 ms | 100 |
| [Reviewed portrait](reviewed-portrait.csv) | 2 | 6.552 m | 33.3 ms | 100 |
| [Revised desktop](revised-desktop.csv) | 64 | 0.160 m | 33.3 ms | 100 |
| [Revised portrait](revised-portrait.csv) | 63 | 0.228 m | 50.0 ms | 100 |

The beam in front of the door was a case of valuables. Its Open action shared space with Get in. The revised version leaves the case by the rail on a higher tread. Other changes put contact shadows under Ho and the officers, bring their light in during the crossing, and adjust sound reflection and obstruction using the actual collision geometry.

| Portrait touch | Reviewed | Revised |
| --- | --- | --- |
| Landing | [Open the still](reviewed-portrait-stop.jpg) | [Open the still](revised-portrait-stop.jpg) |
| Inspection | [Open the still](reviewed-portrait-inspection.jpg) | [Open the still](revised-portrait-inspection.jpg) |

## Second independent reassessment

All three reviewers examined the **reviewed** build and listened to the recordings. These scores cover the approach, boarding and inspection. The scores predate the changes in the right column. The game has a much wider scope than this route.

| Area | Graphics | Movement | Direction |
| --- | ---: | ---: | ---: |
| Photorealism | 5 | 4 | 4 |
| Visual fidelity | 6 | 5 | 5 |
| Lighting | 6 | 5 | 5 |
| Materials and textures | 6 | 5 | 6 |
| Environmental detail | 6 | 6 | 6 |
| VFX | 6 | 5 | 5 |
| Animation | 5 | 5 | 5 |
| Physics | 5 | 4 | 5 |
| Sound design | 6 | 6 | 5 |
| Immersion | 6 | 6 | 6 |
| Gameplay | 6 | 6 | 6 |
| Art direction | 7 | 7 | 7 |
| Performance | 5 | 4 | 4 |
| Overall wow factor | 7 | 6 | 6 |

## Graphics and cinematography

| Area | /10 | Evidence and suggested changes |
| --- | ---: | --- |
| Photorealism | 5 | High. The new cabin geometry and face read at a glance. At the 8 s stop, both frames still show two unlettered metal blocks above the windows while the glazing glows evenly to every edge. Against the real tram's strips, hardware, dark mullions and overhead cables, these read as placeholders. Give the housings vents or service lettering, and concentrate dirty light at the window edges. |
| Visual fidelity | 6 | Medium. The galvanized lip, individual knife pins and seams of the gloves survive the 1440 image. The portrait turn around 5.5 s puts a huge stretched and striped canopy underside and a lone support bar across the view. Add a thinner sewn facing and a bolted bracket where the support meets the door. |
| Lighting | 6 | High. The 11.4–15.6 s close-up keeps 10 Hz face-crop mean luma within 57–67 instead of falling to 28 as before. The two inspection stills give markedly different interiors. The desktop right floor is near 19, the portrait floor near 46. The central bucket samples are 56 and 87. Check desktop and phone fill and exposure against the same key and board positions, with color differences around the door as well as just under Ho. |
| Materials and textures | 6 | Medium. Eye, glove and zinc medians reached 91, 22 and 56 in desktop/the inspection still. The pail has convincing roughness breakup over 16–164, yet the two fasteners at left of the car window still sparkle even in shadow. Replace the subpixel bands on the supports with broader brushed reflections. The uniform orange tank fronts at 3.5 s portrait also need wear around the valve. |
| Environmental detail | 6 | High. The boot print and worn path tell a story, but the cube and terrace still show isolated points on a blank plane beyond the city. The real tram view has shore traffic, inhabited waterfronts and a river between them. Carry parallax, grouped facades, streets and interrupted reflections down into that plane. |
| VFX | 6 | Medium. Held minus no-rain in [the rain isolation test](entry-isolate.jpg) now puts the clear streaks over the outside views. The boot tread in [the close camera test](wet-boot.jpg) reads through the sheen. Light streaks on the sill and outer pane should shear under the passing towers and carry a few merging, slowly moving droplets. |
| Animation | 5 | High. A tilted head, jaw articulation, blink and swaying pail are visible at 11.4–15.6 s. Two neighboring lower teeth become isolated spikes over a black hole near 13.9 s. Increase the diffuse share within the lower arch and soften the exaggerated peak jaw opening. Background figures behind his right hand are still nearly frozen. Give each a differently delayed sway during the departure. |
| Physics | 5 | High. All 132 desktop and 131 portrait walk samples stayed grounded with 100 HP. At entry the recorded hero still moves from z = 75.89 to 69.8 m in one desktop sample and 76.21 to 69.8 on portrait while the camera sweeps the whole platform. Move the feet continuously along this boarding path or map the passenger avatar to its progress, including momentum at transfer to the moving floor. |
| Sound design | 6 | Medium. Both mixes now shift audibly at the door. Desktop entry 8.6–10.1 s is −32.8 dBFS RMS, the slam peaks at −7.4 dBFS near 10.14 s, and the next voice peaks at −4.6 dBFS. A little more distance in the guard voice at the first word and a separate small metal tick from the loaded wire would tie it to the oncoming figure. |
| Immersion | 6 | High. The open car with visible passengers and the threshold dolly are a major gain. Across 4.4–5.6 s desktop a head, large hat and load take the lower foreground in turn. On portrait the camera is nearly under the awning at 5.2 s. Use the clear side of the rail and shoulder offsets before closing in on the post. |
| Gameplay | 6 | Medium. Both runs board without an error. The near gate now communicates where to go. At the 1 m prompt the gold marker remains up through the striped safety rail and Ho's chest. Collapse the column to a lit latch once the Get in control is present. |
| Art direction | 7 | Medium. The destination sign now carries the night-market identity into the cabin. The continuously luminous handrails, bright vertical target and portal trim still have the same color and intensity as story cues. Reserve pure yellow for the moving latch and vary the spill on its adjacent iron. |
| Performance | 5 | High. Street p95 callback spacing returned to 50.1 ms, from 66.6 in round 1. A 116.7 ms peak remains at z = 84.32 m desktop, and 100 ms at z = 111.93 portrait. The cabin spends 12 of 137 measured callbacks over the existing 395-draw or 2.65 M triangle thresholds on desktop. Inspect those district and lighting uploads with a trace without recording, particularly the handoff at 4.73 M triangles. |
| Overall wow factor | 7 | Medium. Seeing Ho in the actual opening before entering pays off during the push down the aisle. The view through the windows still needs a moving, identifiable stretch of shore below the towers, and the cabin occupants need a first response to the car pulling away. |

## Movement and gameplay

| Area | /10 | Evidence and suggested changes |
| --- | ---: | --- |
| Photorealism | 4 | High. The actual river cable car has dark, divided windows, clearly loaded suspension and depth inside the shell. Desktop the ramp still looks like a lit stage with a rectangular hole, uniformly glowing cream window panels and no seams or stops for that door. Break up the working aperture with runners, recessed receivers and a tarnished sill. |
| Visual fidelity | 5 | Medium. The bucket lip, wire and glove remain readable against the illuminated floor. Around 11.7 and 13.7 s the desktop mouth briefly becomes a row of spaced black and ivory points. Fill the tooth base and soften the interdental shadows when lips part just a few pixels. |
| Lighting | 5 | High. Brightening is visible as the dolly ends. In the 450 × 300 face and pail region mean decoded luma rises from 44.7 to 65.0 between 10.874 and 11.106 s, a 45% increase. Begin the adaptation on threshold crossing and match portrait's orange, nearly shadowless floor with desktop's much cooler cabin. |
| Materials and textures | 5 | Medium. Fresh hand wear, diagonally crushed zinc and wood handles now make the bucket feel used. The uninterrupted yellow helmet highlight and clean leather armor plates at inspection remain synthetic. Vary helmet edge sheen, contact scuffs, wetness and cloth seams in the same view. |
| Environmental detail | 6 | Medium. The opposite cabin, occupied benches and silhouettes through the fogged panes now establish an operating route. The green tunic crosses the yellow stool near 4.25 s portrait and the seated woman appears bolted upright by 9.5 s. Fit and seat the bodies against each local prop with room at the knees. |
| VFX | 5 | Medium. The isolated rain boot still shows a tread imprint with a remarkably well-defined sole in disrupted reflections. During the approach the perfectly straight glowing post and star flare cross the grounded car threshold. Localize the guide to the floor and let repeated traffic soften individual prints. |
| Animation | 5 | High. Ho now blinks, opens and closes his jaw with the line and lifts the pail. In 24 samples from 10.7–15.5 s his eyes stay along the same line of sight through the bucket instruction. Background riders remain upright in near-identical holds. Add a brief anticipatory look to the pail and independent weight shifts farther down the aisle. |
| Physics | 4 | High. Ho's bucket has a credible slight lag. On portrait 9.9–10.7 s both guard and inspector appear suspended over the floor with daylight around both soles. The striped rail disappears through the center of a visibly solid sill. Plant the feet with projected contact and provide a receiver for the rail. |
| Sound design | 6 | Medium. Both mixes give an excellent dry metal latch after the gated footstep, then a clean, distinct voice over a quieter bed. The opening pop and almost still air before the latch at about 10.8 s fail to sell several fast steps down the coach. Time differentiated, reflected shoe and plank sounds to the entry path. |
| Immersion | 6 | High. Seeing the actual passengers from the platform fixes the earlier discontinuity. At about 8.5 s the viewpoint instantly changes behind Ren to a floating, off-axis glide past everyone. Add a subtle stepping cadence and physical response on clearing the sill, with nearby faces noticing the arrival. |
| Gameplay | 6 | Medium. Both runs reached the correct dialogue at 100 HP without a logged JS error. The stacked mission panel, overhead prompt and guide beam all point at the same opening in desktop the ramp still. Portrait retains live combat buttons under Get in at 1 m. Reduce duplicates at interaction distance and ensure the cinematic respects a skip input immediately. |
| Art direction | 7 | Medium. Deep blue urban haze, saffron helmet, red paint and dark uniform make a strong hierarchy. The white-gold side strips outshine almost everything on the platform, whereas the actual tram's silhouette relies on its structure and sharp metal. Use small practical lamps and a low-contrast warning strip near the car. |
| Performance | 4 | High. In recorded Z=119 to 77 approaches, desktop's 158 intervals give 33.4/66.6/116.7 ms median/p95/max and portrait's 167 give 33.4/66.6/100.0 ms. Round 1 desktop measured 33.4/66.7/83.4 and original 33.4/50.1/83.4. Peak stall worsened despite desktop p95 geometry falling to 4.62 M from the original 5.31 M. Profile the 100+ ms frame outside capture and isolate dynamic uploads or compilation before trading detail away. |
| Overall wow factor | 6 | High. A continuous approach, physical gate, distinct slam and speaking inspector form a markedly better reveal. The last few metres expose the frozen crowd and detached feet at maximum scale. Make that arrival a shared physical event with people making space, one person steadying on a strap and Ho reacting to the player. |

## Creative and technical direction

| Area | /10 | Evidence and suggested changes |
| --- | ---: | --- |
| Photorealism | 4 | High. At 9–10 s the seated riders and standing group are spaced down both walls at attention. The yellow helmet and detailed face make the blank-eyed man immediately behind Ho especially obvious. Break the ranks with a passenger leaning on the rail and give the escort a specific point to watch. |
| Visual fidelity | 5 | Medium. The new metal rim and glove stitching resolve in the close view. At 11–15 s the pole on the left breaks into bright specks and the three white handle pins shimmer. Use roughness and wider filtered highlights on thin metal. |
| Lighting | 5 | High. A bright window-side edge lights Ho's face and arm in portrait. At the desktop doorway around 9.6 s several riders appear almost as silhouettes below four bright tubes. Carry soft overhead spill to the aisle and place distinct contact shadows beneath the passengers. |
| Materials and textures | 6 | Medium. The galvanised pail has dents, scuffs and a rolled edge, a strong advance from the black cylinder. Its wear concentrates in a similar set of crossed scratches on both bands. Concentrate impact dents at the lip, base and hangers. The yellow helmet warrants the same close scrutiny. |
| Environmental detail | 6 | Medium. The bilingual destination and number 3 sell a working route. In tram1 a trolley sits visibly on the cables, with tensioned lines, access metalwork and a ladder. At 6.8–8 s our thick triangular frame leads to a largely blank block. Add rollers and servicing hardware in silhouette. |
| VFX | 5 | Medium. The bright rain across the inner panel has cleared. In boot12 the two sections of tread read through reflected light. A nearby plant has flat polygonal leaves and the small pot has little grounding on the wet tile. Add local occlusion at its base and a thin irregular damp edge. |
| Animation | 5 | High. Quarter-second mouth samples show several open shapes and a blink near 14.7 s. His eyes hold one point through the request and the escort keeps the same stiff open hand. Time a glance into the bucket before the final words and let the other man's fingers settle. |
| Physics | 5 | High. The pail follows the wrist, yet the three loose knife handles travel as one cluster. At 9.90 s the tracked body moves 6.24 m in one sample, 6.55 m at 9.95 s on touch. The camera covers most of the transfer. Move the supported root through the doorway and allow the tools a small delayed knock against the rim. |
| Sound design | 5 | High. The latch and thud at 10 s finally punctuate the crossing. Desktop left-channel RMS rises from −33.2 dBFS at 8.8–9.8 s to −23.3 at 9.8–10.7 s. The voice interval has −20.6 dBFS left and only −47.3 dBFS stereo difference at half gain. A shorter latch transient, some cabin reflections and an off-centre tool sound would better locate the line. |
| Immersion | 6 | High. Crossing the threshold at 8.6–10.7 s is the clearest improvement. The portrait shot at 5–5.5 s passes so close to an awning that two diagonal braces sweep the lens. Keep the boom off the posts or fold briefly inward before passing under them. |
| Gameplay | 6 | Medium. Both layouts reach the car without damage and show a usable Get in action. The striped waist bar still spans the doorway when the traveller is invited aboard. Begin withdrawing it as soon as boarding is available, or make unlatching it a visible consequence of the press. |
| Art direction | 7 | Medium. The golden destination plate, open doorway and warm interior already identify the goal. At the stop the vertical gold marker still sits over the threshold between the player and Ho. Fade it to a small sill cue at prompt distance. The resulting silhouette should read closer to tram1. |
| Performance | 4 | High. Desktop peaked at a 116.7 ms callback gap 6.4 s in, near Z 84.95, and touch at 100 ms 2.07 s in. Before the ramp stop desktop still had 42 of 183 submissions over 395 calls or 2.65M triangles. Trace newly visible meshes and their shaders on these frames and preload the most expensive arrivals. |
| Overall wow factor | 6 | Medium. Seeing Ho already in his place through the open doors makes the approach worth watching again. After the camera arrives, most of the motion is a talking mouth against a static pose. Carry a passing car's shadow, wheel percussion and a compensating shift of stance across the shot. |
