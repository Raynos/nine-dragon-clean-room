# Hitman 3, Chongqing: how the vertical city was built

Research note for Nine Dragon Stack. Scope: the "End of an Era" mission in
Hitman 3 (IO Interactive, 2021), plus IOI's general sandbox method where it
applies. Every factual claim has a source. My own reasoning is marked
"(inference)". Where I could not find something, I say so.

**Source caveats.** IOI has published no Chongqing-specific GDC talk,
postmortem or level-design interview that I could find. The best primary
material is general IOI method (GDC talks, PC Gamer interviews) and the
artists' own ArtStation credit posts. ArtStation and the Hitman wiki blocked
direct fetching, so the ArtStation details below come from search-index
summaries of those pages. The wiki was read through its public API. I found
no Digital Foundry analysis aimed at Chongqing.

---

## 1. World structure: how the vertical space is organised

**Two stacked "fortresses" joined by a street layer.** PC Gamer's review
describes the level as "double-stacked". Above are rain-soaked streets with
neon, noodle bars, apartment blocks and trash-filled alleys. Below is a
gleaming facility with layered security and vents
([PC Gamer review](https://www.pcgamer.com/hitman-3-review/)). The wiki
places the ICA Data Facility "hidden underneath a restaurant and expanding
into the city underground". The second fortress, The Block, is a human
laboratory disguised as a homeless shelter
([Hitman wiki, Yuzhong District](https://hitman.fandom.com/wiki/Yuzhong_District)).
One long-form review notes that most of the map's size is in these two
fortresses, so there is little empty running
([John Liddle review](https://thejohnliddlezone.wordpress.com/2021/07/25/hitman-in-review-chongqing/)).

**Numbered floors from -3 to 4.** A map guide labels the floors from roughly
level -3 to level 4
([GamePressure map](https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d)):

- **-3:** server rooms and the Data Core.
- **-2:** break room, ventilation room, maintenance tunnel.
- **-1:** ICA security room.
- **0:** main street, alley, arcade, restaurant, laundry.
- **1:** upper part of the shelter.
- **2:** a pedestrian walkway.
- **3:** Hush's office and a balcony.
- **4:** a balcony vent.

The Lotus Passage is a walkway that links Hush's building to Royce's. A
riverside boardwalk runs beside the facility's side entrance (same source).

**The facility is a depth ladder.** It is split into three security
clearances, each reached with a matching access dongle. Staff enter through a
code-locked shipping container. In the fiction it is a prefabricated modular
building that "can be completely dismantled in less than 24 hours"
([Hitman wiki, ICA Data Facility](https://hitman.fandom.com/wiki/ICA_Data_Facility)).
Going deeper means going more restricted and more sterile.

**Up and down links are many and small.** Players move between floors by
stairs, ladders, vents, an elevator shaft and a secret hatch, never by one big
lift. The guide lists one-way shortcuts that must be unlocked from the far
side:

- an elevator shaft from the boardwalk to the facility side entrance;
- an inner courtyard route opened from the security room;
- a ladder kicked down from the Block balcony to the street;
- a keypad hatch (code 2552) into the facility;
- a vent network joining the main facility rooms to the alley.

([GamePressure](https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d)).
Players liked that the shortcuts are useful but gated by locks and guards, so
they are never free holes
([Hitman Forum p.12](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=12)).
They also found that the rooftops all connect, are lightly guarded and can be
reached from almost anywhere
([Hitman Forum p.11](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=11)).

**Starting points spread through the height.** Mastery unlocks starts at the
riverside walkway, the restaurant kitchen, the facility rooftop, inside The
Block, a level-3 balcony and the facility locker room
([GamePressure](https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d)).
So later runs begin at different heights, much like the real "8D" city
(inference).

**Landmarks and sky.** The district has a clear view of the lit CBD across
the Yangtze, with metro lines and gondola cable cars "streak[ing] above and
around" the streets
([Hitman wiki, Yuzhong](https://hitman.fandom.com/wiki/Yuzhong_District)).
The wiki gallery captions a shot of cable cars and a bridge
([Hitman wiki, Chongqing](https://hitman.fandom.com/wiki/Chongqing)). One
reviewer reads the bridge as resembling the real Dafosi Bridge, and notes a
skywalk, tall offices and stairs up to street level
([John Liddle](https://thejohnliddlezone.wordpress.com/2021/07/25/hitman-in-review-chongqing/)).
The mission is set at night in rain, which a forum player put at about
3 a.m.
([Hitman Forum, real vs depicted](https://www.hitmanforum.com/t/the-real-chongqing-vs-depicted-in-hitman-3/7757)).
(Inference) The sky is mostly a dark lid. Orientation comes from one open
edge, the river and skyline, rather than from looking up.

**The IOI method behind it.** Christian Elverdam calls the studio's ideal
"Swiss Cheese design": "a volume filled with connections" so that "you will
never get lost". Any hole can lead onward, so you need not backtrack
([PC Gamer, making of Sapienza](https://www.pcgamer.com/the-making-of-sapienza-hitmans-best-level/)).
Lead level designer Torbjørn Christensen describes the best levels as
"snail" shells. They wrap around themselves, with layers joined by slopes
and stairs, so they feel larger than they are and have no hard borders
([80.lv](https://80.lv/articles/the-snail-structure-of-hitmans-levels)).

## 2. How they built it

- **Modular sandbox.** At GDC Europe 2015 IOI described moving from
  monolithic levels to a modular structure so that game components can be
  reused across missions
  ([GDC Vault, Rorbech](https://gdcvault.com/play/1022768/Modular-Sandbox-Design-Tools-and)).
  Modders describe Glacier scenes as "brick" files, for example a scene brick
  for mission data and a time-of-day brick for lighting. That is community
  knowledge, not documentation
  ([Hitman Forum modding thread](https://www.hitmanforum.com/t/hitman-3-modding-thread/127)).
  IOI says Glacier streams gameplay segments as "bricks", though that claim
  is about 007 First Light
  ([GamingBolt](https://gamingbolt.com/?p=649569)).
- **Mockups and blockout.** For Sapienza, Christensen spent two weeks alone
  mocking up a rough version. The point was to "explore the verticality in
  coastal towns, and how streets and corridors connect everything"
  ([PC Gamer, Sapienza](https://www.pcgamer.com/the-making-of-sapienza-hitmans-best-level/)).
  Level designers and environment artists work closely together on mockups
  ([Adobe Substance magazine](https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html)).
- **Reference.** Forest Swartout Large says the art director and lead
  environment artist travel for reference. The aim is to "evoke the smells,
  tastes, and sounds" of a place, not to be perfectly accurate
  ([PC Gamer, How IO made the trilogy](https://www.pcgamer.com/how-io-made-the-hitman-trilogy-its-stealth-masterpiece/)).
  Sapienza was researched remotely through YouTube and Street View. Walls were
  thinned to suit animations
  ([PCGamesN](https://www.pcgamesn.com/hitman/hitman-hokkaido-sapienza-design-interview)).
  I found no evidence of a reference trip to Chongqing.
- **Materials and kit.** IOI keeps a shared Substance library of base
  materials with sliders for edge wear, age, colour variation and cracks. A
  large asset library grows with each game, and outsourcers use the same base
  materials
  ([Adobe](https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html)).
- **Performance.** A nightly "Performance Graph" logs frame rate from cameras
  placed around each level. The CPU, driven by NPCs, is usually the bottleneck
  ([Adobe](https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html)).
  Glacier was marketed as running 300+ active NPC AIs, and Chongqing was the
  launch showcase
  ([PCGamesN](https://www.pcgamesn.com/hitman-3/chongqing);
  [TheSixthAxis](https://www.thesixthaxis.com/2020/11/24/hitman-3-chongqing-location-revealed-with-deep-dive-into-game-engine-enhancements-ray-tracing-pc-exclusive/)).
- **Team.** Senior environment artist Carl-Lewis Saunders lists Stephan
  Nilsson, Ebbe Nielsen, Mathis Widrat and Manne Westermark, with art
  direction by Alexander Andersen and lighting by Stefania Hernandez
  ([ArtStation, Saunders](https://clsaunders1.artstation.com/projects/D5oJEn);
  see also [ArtStation, Westermark](https://mantlar.artstation.com/projects/yk3xLQ)).
  The outsourcer Elite3D supplied environment modelling, optimisation, props
  and set dressing
  ([ArtStation, Elite3D](https://www.artstation.com/artwork/rALEv5)). One of
  its artists did exterior and interior set dressing plus the monorail, its
  rails and the cable car
  ([ArtStation, Quintana Rojo](https://javierkin.artstation.com/projects/KrdwoG)).
  I found no figures for headcount or schedule for Chongqing.

## 3. Art direction of density

- **Contrast is the main tool.** Game director Mattias Engström: "We always
  have a goal to work with contrasts." PC Gamer singles out Chongqing's dark,
  rain-soaked streets above and its bright, hyper-modern facility below
  ([PC Gamer, How IO made the trilogy](https://www.pcgamer.com/how-io-made-the-hitman-trilogy-its-stealth-masterpiece/)).
  Fans read the facility as a modern complex hidden behind an old facade
  ([Hitman Forum p.27](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=27)).
  A wiki image shows trash heaped over the facility's own neon sign
  ([Hitman wiki, ICA Data Facility](https://hitman.fandom.com/wiki/ICA_Data_Facility)).
- **Street fill.** The props are neon signs, noodle bars, apartment blocks and
  winding, trash-stuffed alleys
  ([PC Gamer review](https://www.pcgamer.com/hitman-3-review/)). Named
  businesses include the Wet Cat Laundromat, an arcade and the Red Dragon
  Restaurant, along with homeless camps and unfinished high-rises
  ([Hitman wiki, Yuzhong](https://hitman.fandom.com/wiki/Yuzhong_District)).
  IOI's own framing is "the amount of variation in the propping"
  ([Adobe](https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html)).
- **Rain and wet light.** The engine added rain ripples in puddles, drops on
  47 and clothes that get wet. IOI described lighting and reflections as
  updated across the game
  ([TheSixthAxis](https://www.thesixthaxis.com/2020/11/24/hitman-3-chongqing-location-revealed-with-deep-dive-into-game-engine-enhancements-ray-tracing-pc-exclusive/)).
  The rain combines shader and particle work, with a randomised TimeMask
  texture timing the drops. Screen drops are kept to a vignette at the edges
  ([Adobe](https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html)).
  Neon haze glows through the rain and reflects off wet pavement
  ([PCGamesN](https://www.pcgamesn.com/hitman-3/chongqing)). A player said the
  screen-space reflections are imperfect, but the level "wouldn't work"
  without them
  ([Hitman Forum p.11](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=11)).
- **Cheated light beat correct light.** When ray tracing reached PC in 2022
  ([Shacknews](https://shacknews.com/article/130506/hitman-3-patch-notes-ray-tracing)),
  Digital Trends found it made Chongqing look worse. Ray tracing removed a
  reflection of far-off neon from a wet wall. That was more physically
  accurate, but the original look depended on light "bending the rules"
  ([Digital Trends](https://www.digitaltrends.com/?p=3087392)).

## 4. Traversal and world together

- Movement in Hitman is walking, climbing, ladders, ledges and vents; there
  is no jumping or gliding. The vertical joints are therefore short: stairs,
  ladders, a shaft and scaffolds
  ([GamePressure](https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d)).
- Access is social, not just physical. Mette Podenphant Andersen's GDC talk
  splits every space into public and private types. Public types are basic
  (a square to get your bearings), purpose (alleys) and rule (enforced
  norms). Private types are basic, professional (kitchens) and personal
  (where the target is). Disguises open them in steps
  ([Game Developer](https://gamedeveloper.com/design/mapping-out-the-subtle-social-cues-throughout-i-hitman-i-s-level-design)).
  Chongqing maps this onto height. The street is public. The Block and the
  restaurant are professional. The facility deepens through clearances 1
  to 3 down to the personal core
  ([Hitman wiki](https://hitman.fandom.com/wiki/ICA_Data_Facility)) (inference
  for the mapping).
- Transit is scenery, not something you ride. The monorail and cable car are
  modelled props
  ([ArtStation, Quintana Rojo](https://javierkin.artstation.com/projects/KrdwoG)),
  and the guides list no ride on either (inference from the absence in
  [GamePressure](https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d)).

## 5. What worked and what failed

**Worked**

- PC Gamer: "an incredible piece of level design", and its "impossibly
  intricate double-stacked level" among IOI's most impressive work
  ([review](https://www.pcgamer.com/hitman-3-review/)).
- GamesRadar: "a stunningly labyrinthian maze of dense neon streets"
  ([review](https://www.gamesradar.com/hitman-3-review/)).
- The facility's layered security, CCTV and hackable vents and keypads were
  praised
  ([PC Gamer ranking](https://www.pcgamer.com/every-modern-hitman-level-ranked-from-worst-to-best/)).
- The shortcuts and connected rooftops were liked
  ([Forum p.11](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=11),
  [p.12](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=12)).

**Failed**

- PC Gamer ranked it 11th of the trilogy's levels. Editors said the streets
  are "smaller than they initially appear" and street activity is limited.
  They called it a "huge waste" that most of the level is the facility or the
  decrepit lab. One editor found the lab and the streets "too disconnected",
  with "terrible flow" and 20 minutes of backtracking
  ([PC Gamer ranking](https://www.pcgamer.com/every-modern-hitman-level-ranked-from-worst-to-best/)).
- Players called the streets sparse for a megacity
  ([Forum p.27](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=27)).
  Others wanted more buildings they could enter, or found the map spread out
  and tedious
  ([p.11](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=11),
  [p.22](https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=22)).
- A reviewer said street level is underused, and that the security drones
  were promoted but rarely seen
  ([John Liddle](https://thejohnliddlezone.wordpress.com/2021/07/25/hitman-in-review-chongqing/)).

## 6. Faithfulness to the real Chongqing

The setting is based on the real Yuzhong District. The gate reads "Yuzhong
Northern District Welcomes You"
([Hitman wiki, Yuzhong](https://hitman.fandom.com/wiki/Yuzhong_District)).
The skyline shows Macau's Grand Lisboa, which the wiki takes as a hint that
the mission was first meant for Macau
([Hitman wiki, Chongqing](https://hitman.fandom.com/wiki/Chongqing)). Fans
suspect it began as Hong Kong; that is unconfirmed
([Hitman Forum, real vs depicted](https://www.hitmanforum.com/t/the-real-chongqing-vs-depicted-in-hitman-3/7757)).

The same fans say the skyline's feel matches. The map, though, covers only a
few city blocks and is far emptier than the real city (same thread).

The real "8D" effect is that one building's ground floor can sit level with
another's 10th floor
([SCMP](https://www.scmp.com/lifestyle/travel-leisure/article/3344328/how-chongqing-china-offers-enthralling-8d-experience-nothing-else)).
Liziba station runs a monorail through a 19-storey residential block
([CGTN](https://news.cgtn.com/news/2023-09-09/Rail-line-passes-through-multi-story-building-in-Chongqing-1mXsnfC71oA/index.html)).
(Inference) Hitman's version keeps the motifs: the skywalk, stairs, rail
lines, cable cars and a river view. Its real height range, about eight
floors, is modest. The drama comes from an artificial basement, not from
hillside streets meeting at different heights.

## 7. Lessons for Nine Dragon (500 m cube)

1. **Build "Swiss cheese", not slabs.** IOI's best levels are one volume full
   of connections, so you never get lost or have to backtrack (Elverdam; §1).
   Replace the nine 54 m slabs with a continuous mass. Many small vertical
   links (stairs, ladders, shafts, lifts) should join neighbouring heights
   locally, rather than one central throat.
2. **Make the levels spiral.** Christensen's "snail" layers wrap around and
   connect by slopes and stairs (§1). Run ramps and stair streets that climb
   around and through the mass, so the ground floor is wherever you arrived.
   That is Chongqing's real 8D trait, which Hitman itself barely uses (§6).
3. **Let character mark height, not floor numbers.** Chongqing reads its
   height through contrast: neon slum above, sterile white facility below
   (Engström; §3). Give each depth band its own material, light colour and
   prop set, blended across boundaries. The player should know their height
   from the look of a place.
4. **Make shortcuts one-way and earned.** They should open from the far side
   and have a cost (§1, forum praise). Example: a freefall shaft you drop
   down, whose lift you unlock at the bottom, so it becomes a loop.
5. **Use one lit horizon for orientation.** Chongqing orients you with a
   single open edge: the river and the lit CBD with its bridge and cable cars
   (§1). Cut a few long, narrow canyons through the cube, each framing a fixed
   landmark (the antenna crown, black water, a distant skyline). They give
   sightlines without a big hole that empties the mass.
6. **Keep every layer busy and connected.** Critics said the streets felt
   "smaller than they appear", "disconnected" and low on activity (§5).
   Every band needs reasons to enter, enterable interiors and links up and
   down. A beautiful street you only walk through is a failure.
7. **Fake density with props and light, not crowds.** Even Glacier is
   CPU-bound by NPCs, and players still called the streets sparse (§2, §5).
   On phones, sell density with signs, lit windows, laundry, trash and
   parallax interiors. Spend a small NPC budget where the player is.
8. **Cheat the wet neon.** Chongqing's look depended on reflections that bend
   the rules; physically correct ray tracing made it worse (§3). Use
   stretched emissive streaks on wet ground, cheap screen-edge drops and
   exaggerated haze.
9. **Use a kit and shared material sliders.** IOI uses modular components, a
   shared base-material library with wear sliders, and nightly frame-rate
   checks from cameras placed in the level (§2). Do the same: grid-snapped
   modules, one wear and grime parameter set, chunk streaming, and
   frame-rate probes at fixed points in the cube.
10. **Let transit be scenery as well as a ride.** Chongqing's monorail and
    cable cars are backdrop props (§2, §4). Route Nine Dragon's monorail
    visibly through buildings, Liziba-style (§6). Seen from elsewhere, it
    doubles as a moving landmark.

**Avoid:** one central void (it empties the mass); a single tidy hub; making
the street layer only a corridor; height bands that look alike; relying on
crowd counts for density.

---

## Sources

- https://www.pcgamer.com/hitman-3-review/
- https://www.pcgamer.com/every-modern-hitman-level-ranked-from-worst-to-best/
- https://www.pcgamer.com/how-io-made-the-hitman-trilogy-its-stealth-masterpiece/
- https://www.pcgamer.com/the-making-of-sapienza-hitmans-best-level/
- https://www.pcgamesn.com/hitman/hitman-hokkaido-sapienza-design-interview
- https://www.pcgamesn.com/hitman-3/chongqing
- https://80.lv/articles/the-snail-structure-of-hitmans-levels
- https://gamedeveloper.com/design/mapping-out-the-subtle-social-cues-throughout-i-hitman-i-s-level-design
- https://gdcvault.com/play/1022768/Modular-Sandbox-Design-Tools-and
- https://adobe.com/products/substance3d/magazine/mood-and-realism-in-hitman-3.html
- https://www.thesixthaxis.com/2020/11/24/hitman-3-chongqing-location-revealed-with-deep-dive-into-game-engine-enhancements-ray-tracing-pc-exclusive/
- https://www.gamepressure.com/hitman-iii/end-of-an-era-chongqing-map-mission-information/z1e08d
- https://hitman.fandom.com/wiki/Chongqing
- https://hitman.fandom.com/wiki/Yuzhong_District
- https://hitman.fandom.com/wiki/ICA_Data_Facility
- https://thejohnliddlezone.wordpress.com/2021/07/25/hitman-in-review-chongqing/
- https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=11
- https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=12
- https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=22
- https://www.hitmanforum.com/t/chongqing-china-mission-4-location-discussion/64?page=27
- https://www.hitmanforum.com/t/the-real-chongqing-vs-depicted-in-hitman-3/7757
- https://www.hitmanforum.com/t/hitman-3-modding-thread/127
- https://www.gamesradar.com/hitman-3-review/
- https://www.digitaltrends.com/?p=3087392
- https://shacknews.com/article/130506/hitman-3-patch-notes-ray-tracing
- https://gamingbolt.com/?p=649569
- https://clsaunders1.artstation.com/projects/D5oJEn
- https://mantlar.artstation.com/projects/yk3xLQ
- https://www.artstation.com/artwork/rALEv5
- https://javierkin.artstation.com/projects/KrdwoG
- https://www.scmp.com/lifestyle/travel-leisure/article/3344328/how-chongqing-china-offers-enthralling-8d-experience-nothing-else
- https://news.cgtn.com/news/2023-09-09/Rail-line-passes-through-multi-story-building-in-Chongqing-1mXsnfC71oA/index.html
