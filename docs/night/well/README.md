# Lanterns in the light well

[First walk](../first-walk.md) · [Boarding](../boarding/README.md)

## What the third review saw

A school of nine paper carp circles through two levels of Dragon Gate Square. The turn takes 20.4 seconds. The pilot carries the light. The fins and the trailing silk bend after the frame. [The lantern procession in Chengkan](https://www.travelchina.org.cn/en/article/TeCgX7fEz5iN) informed the individual ribs, the areas left without ink and the scale of the lanterns against the crowd. The choice of fish comes from [the story of the carp at Dragon Gate](https://art.seattleartmuseum.org/objects/1631).

| Earlier | With the school |
| --- | --- |
| [![The west side of the light well](before-profile.jpg)](before-profile.jpg) | [![First large fish passing the rail](paper-profile.jpg)](paper-profile.jpg) |
| [![At the viewer](before-over.jpg)](before-over.jpg) | [![Fish crossing the line of sight](paper-over.jpg)](paper-over.jpg) |

These pairs use identical [camera positions and rotations](cameras.csv). The simulations started independently, so pedestrian poses and individual raindrops vary. Below are two diagnostic camera positions. At the time of this review the best angles were hard to reach in play.

[![View from the gallery under the procession](family.jpg)](family.jpg)

[Inspect the ink and frame at close range](ink.jpg) · [First walk](street.jpg) · [Lookout ramp](ramp.jpg) · [Ho in the cabin](inspection.jpg) · [Roof crossing](gap.jpg) · [Guard near a railing](guard.jpg)

## Inside the car

| Previous glass | Refracting water |
| --- | --- |
| [![Looking through the original seal](before-glass-beads.jpg)](before-glass-beads.jpg) | [![Beads against the high rises](new-glass-beads.jpg)](new-glass-beads.jpg) |

[The same pane as drops slip down the glass](new-glass-slip.jpg). Only the close carriage glass asks for a copy of the scene. In the separate pane test, 123 frames before the platform required zero such copies.

## Measurements

The reviewers examined the 1440 × 900 desktop approach, its stereo audio and trace, fixed-camera studies, and a separate 1280 × 720 playthrough of the roof encounters on normal. The last run reached the next checkpoint with 100 HP. The playable festival flight and subsequent fixes came later.

[Opening samples](walk.csv) cover a fresh start through Z 60 before holding the scene for inspection. Every capture has a 30 fps ceiling. The intervals include recording overhead. The medians below refer to the whole stretch, including the boarding sequence, which changed length.

| Version | Frames | Median interval | p95 | Worst | Over 60 ms | Median draws | Median triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Inherited | 317 | 33.4 ms | 50.1 ms | 83.4 ms | 11 | 233 | 2,566,105 |
| Boarding review | 382 | 33.4 ms | 50.1 ms | 116.7 ms | 14 | 218 | 1,664,624 |
| Paper review | 384 | 33.4 ms | 50.1 ms | 83.4 ms | 9 | 222 | 1,837,637 |

The [separate render trials](batches.csv) wait for the GPU before and after each batch. Four alternating batches of 22 frames each gave a median of 9.98 ms per frame with the carp and 10.51 ms with them hidden. Individual batches varied from 5.47 to 13.33 ms. That spread prevents a conclusion about the cost of the fish. In six warmed batches of 24 frames at the glass, the median rose from 4.82 to 4.98 ms.

## Independent scores

Each score is out of ten. The last column summarizes the observations that guided the next round.

| Category | Graphics | Movement | Direction | Evidence and response |
| --- | ---: | ---: | ---: | --- |
| Photorealism | 5 | 4 | 4 | The viewer had solid bronze disks where the optical openings belonged. The guard behind Ho had a flat chin and similar skin values from eyelid to cheek. Give the viewer a recessed lens and break up the actor's facial planes. |
| Visual fidelity | 6 | 5 | 6 | At 13.2–13.6 s of the roof run the ceiling cut through the view. White flecks across the pole and hat were particularly visible while moving. Keep clearance overhead and soften narrow highlights. |
| Lighting | 6 | 6 | 5 | Three face and helmet medians at inspection stayed within three luma values of the earlier car. The close pass left too little moving amber light on the railing. Check the carried lamp as the light list changes. |
| Materials and textures | 6 | 6 | 6 | Water trails read clearly, while at arm's length the painted arcs repeated in evenly luminous bands. Vary where the ink thins, especially over ribs and near fin edges. |
| Environmental detail | 6 | 7 | 6 | The gallery has laundry and flower boxes but few spectators. A blank board fills the right of the approach at 4.5–5 s. Give the residents a reason to pause and turn. |
| VFX | 7 | 5 | 7 | The roof fight showed sparks in 475 of 1,886 samples, with contact light in only 34. Place the filings at the crossing of the weapons, with strong flashes reserved for hard contacts. |
| Animation | 6 | 5 | 5 | The bucket swings with the speech, yet both guards behind it stand alike. New arrivals at 51–52 s descend six metres in a stiff pose. Show the line taking the weight before the boots touch. |
| Physics | 5 | 4 | 6 | The hook followed the wrist in 30 of 30 sampled frames. A thrust brought a guard within 0.156 m of Ren Tao, and a thrown leg crossed the rail. Keep body clearance through the attack and lift the throw over the bar. |
| Sound design | 6 | 6 | 6 | The door and first line peaked near −7.7 and −4.4 dBFS. The repeated metallic warning around 31–39 s and the clangs at 80–92 s fatigue the ear. Separate warning timbres from metal contacts and vary the latter with the strike. |
| Immersion | 6 | 6 | 6 | The threshold now carries the courier continuously. The carp appeared to levitate with no propulsion. Put the working parts on the underside where a spectator can see them. |
| Gameplay | 6 | 7 | 6 | Eight parries registered, and the ten-guard stage took 88 swings. Only one sampled attacker committed at a time. Have the others flank or retreat visibly as space opens. |
| Art direction | 8 | 8 | 8 | The red scarf, emerald fins and ivory paper cohere. A post masked part of the first pass at 1.3–1.65 s. Give the player a clear second look at the procession. |
| Performance | 5 | 5 | 5 | Nine intervals exceeded 60 ms, and the approach still touched 5.90 million triangles. Inspect the shadow work and temporary geometry being drawn together at the threshold. |
| Overall wow factor | 8 | 7 | 7 | The gallery view and the leap over inhabited roofs stood out. Put the player inside the procession without interrupting the walk to the cable car. |
