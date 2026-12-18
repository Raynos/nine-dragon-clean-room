# Gravity Rush 2: how the vertical city was built

Research for Nine Dragon Stack. Covers Gravity Rush (GR1, PS Vita 2012) and
Gravity Rush 2 (GR2, PS4 2017), both from SIE Japan Studio and directed by
Keiichiro Toyama. Every factual claim carries a source number from the list
at the end. My own reasoning is marked **(inference)**.

Source quality: the best primary source is the GCC'17 talk on GR2's
background art, by the art director, the background lead and the background
technical-art lead. It is reported in Japanese by Famitsu [1] and Dengeki
PlayStation [2]. The CEDEC 2012 talk on GR1's design is also primary
(Famitsu [3]). The GR1 art director's PlayStation Blog post is too [4]. I
found no English GDC talk, and no art book text online. The fan wikis
(fandom.com) refused automated access, so the district order below comes
from search-result excerpts of those wikis and is marked as such.

---

## 1. World structure

### GR1: Hekseville, a city around a spine

- Hekseville is a floating city built around the World Pillar, a column that
  runs from the sky to below the clouds [5]. According to the development
  notes, the city's design started with the Pillar at its centre and the rest
  grew around it. The buildings draw on Northern and Eastern European towns,
  especially Copenhagen and Amsterdam [5].
- Boutoume lies below the Pillar, where a "dark sea" is slowly rising. Kat's
  home is a higher part of the Pillar [5]. The world therefore has a story
  axis that runs bottom to top.
- The city has four districts: Auldnoir (residential, where Kat wakes up),
  Pleajeune, Endestria (industrial, factories and smokestacks) and
  Vendecentre (downtown skyscrapers) [6]. That list comes from a Giant Bomb
  search excerpt; the page itself refused access.
- GR1's art director, Yoshiaki Yamaguchi, wrote that free gravity movement
  meant the city had to be built in "multiple levels of layers and
  structures", big vertically as well as horizontally [4]. Toyama asked that
  falling work sideways as well as down [7].

### GR2: Jirga Para Lhao, a city of class strata

- Each location in GR2 is a separate floating island that moves on its own.
  Toyama said making the islands float and move convincingly was hard [8].
  The map is roughly 2.5 to 3 times the size of GR1's [8][9].
- Toyama contrasted the two cities: Hekseville hung on a pillar, while the
  new town floats free in the sky [10] (a search excerpt from a Siliconera
  report of a Gamereactor interview; the page itself refused access).
- The vertical order matches the social order:
  - Lei Elgona sits at the bottom. It is a slum of houseboats, shanties and
    wooden structures, wrapped in permanent fog [11] (fan wiki, from search
    excerpts).
  - Lei Colmosna is in the middle, with the market and downtown [11].
  - Lei Havina sits above it, with mansions and parks for the rich [11].
  - Avarash au Govena is higher still, and the walkthrough places Fort
    Bismalia above Lei Havina [11][12].
- One reviewer describes the order like this. Flying up leads to the
  "upper crust", a network of islands that each carry one large mansion.
  Flying down breaks through the clouds the city sits on and reveals the
  houseboat slum. Downtown is "dozens of small islands" with skyscrapers,
  parks and plazas, plus a sky harbour [13]. Another review reads the same
  stack as rising from the poor at the bottom to the council at the
  top [14]. Waypoint calls the opening market the middle class, with the
  rich "hovering above" it [15].
- **Undersides are dressed differently from tops.** On top there are
  balconies, clotheslines and markets. Underneath, the city's industry shows:
  steel buttresses, exhaust grates, and rusty propellers with boulders
  orbiting them. Granite columns in the rich districts hide secret rooms
  [16].
- **Sightlines.** The A.V. Club says the city keeps offering "a new
  horizon" as you climb. It is meant to be seen from above, from below and
  from the side, and you can end up upside down under a city block [16].
  From high points you can see "for (possibly) miles" [17].
- **Sky.** The sky is everywhere: gaps between islands, a cloud floor the
  city rests on, and a sky above. GR1 already used the sky as a gameplay
  space, filled with blimps and police platforms [18].
- **A living city.** Islands move, clouds drift, some areas get rain, and
  some events happen only at certain times and places. Toyama said the team
  avoided static screens [9].

---

## 2. How they built it

### GR1 (CEDEC 2012, Famitsu report [3])

- A prototype tested whether gravity-shifting was fun. In enclosed and
  tube-like test levels, players judged "down" mainly from visual cues.
  Cities, with signs, buildings, cars and people, gave the best orientation,
  so a city became the core of the game.
- The art leads built the city first, from the world setting, because the
  game systems were not finished and the schedule was tight. The designers
  made rules that did not need strict level design everywhere. Shared visual
  goals and automatic builds let both teams iterate. Only special areas
  (the tutorial and an alternate dimension) were designed strictly by the
  game designers.
- The map is an illustrated 2D map styled after town guides and station
  signboards. Key landmarks are enlarged, minor ones left out, and odd
  shapes are filled with drawings.
- Characters' hair was designed to flow in the direction gravity pulls [19].
- The game targeted 30 fps on Vita. It used polygon culling, a special
  cel-shading system, a "Living Background" concept and Sony's PhyreEngine
  [5]. The team dropped fall damage [5].
- Yamaguchi said the bande dessinée (Franco-Belgian comic) style
  "exaggerates" what the author wants to convey. The team outlined buildings
  with line drawing to make them easier to recognise, and strengthened the
  sky colour to give players more sensory information [4].

### GR2 (GCC'17 talk, Famitsu [1] and Dengeki [2])

- **History and team.** GR2 began on Vita in 2012 and moved to PS4 in 2014
  [2]. It shipped in January 2017 [20]. The background team peaked at about
  a dozen people: 1 lead, 1 technical artist, 1 2D artist, 7 modellers and
  2 collision/occluder artists [1]. Dengeki says it was SIE's smallest art
  team [2]. I could not find the full team size or headcount.
- **Scale.** More than 5,000 assets across 24 areas [2].
- **Pipeline.**
  1. Mood concept art, not used as a modelling reference.
  2. An overall line drawing of each area's scale and shape.
  3. Rough models built by the background team, not by planners, because
     the world was too big for planner-led level design. The lead called
     this the most important and hardest stage.
  4. A work-breakdown sheet that de-duplicated and prioritised assets.
     Low-priority assets were cut here.
  5. Outsourced finals swapped into the rough models as they arrived.
  6. Collision, occluders and LOD last. [1][2]
- **Schedule rule.** First get every asset in at minimum quality, then
  polish what the story shows most. The report says there were no schedule
  delays [1].
- **Automation.** One tool with more than 50 steps processed each asset in
  about 20 seconds, doing export and LOD automatically. Doing it by hand
  would have taken about 5 minutes per asset. Small parts like screws and
  bolts went into separate sub-meshes that drop out at a distance. Odd cases
  such as water were left out, because pushing them through the tool cost
  more than it saved [1][2].
- **Skies.** All hand-painted: over 100 sky textures, made into cube maps
  by the background lead alone so the style stayed consistent. Each area has
  its own sky [1][2].
- **Line work.** Wall textures had lines extracted from photos semi-
  automatically. On PS4 the lines became thinner and sharper [1][2].
- **Performance.** A near-locked 30 fps on PS4 and PS4 Pro, 1080p on the
  base console [21] (a secondhand report of Digital Foundry's analysis). I
  found no public details of the streaming system.

---

## 3. Art direction of density and depth

The GCC'17 talk is the core evidence here [1][2].

- **The target.** The goal was a screenshot people would mistake for a
  hand-drawn illustration. That meant uneven shading with visible brush
  variation, paper-like noise, and outlines of varying weight.
- **"Colour and omission" mattered most.** Colours were chosen by eye, not
  by physics. Unimportant areas were left undetailed on purpose, to create a
  hierarchy and emphasis in each frame.
- **Three fogs carry the depth:**
  1. Depth fog (carried over from GR1) shifts distant things toward a set
     colour, reddish in GR1.
  2. Background fog fades distant buildings into the sky texture by camera
     distance.
  3. Volume fog adds mist and clouds.
- **Tone curves.** About 40 Photoshop-style tone curves, set per scene,
  push shadows cool and lit areas warm.
- **Surface variety.** Custom shading adds dirt patterns and shadows to
  walls so repeated kit pieces don't look repeated [2].

**(inference)** The two cities read well because depth is coded by colour,
not by geometric detail. Near things are inked and fully coloured. Distant
things go flat, tint and dissolve into a painted sky. The cloud and fog
layers act as visual floors that separate the strata, so the player always
knows which band they are in. This maps almost one to one onto an ink-wash
look: ink lines near the camera, blue-grey washes with distance, and neon
as the only saturated signal.

---

## 4. Traversal and world together

- Gravity-shifting lets Kat fall in any direction, walk on walls and
  ceilings, and fly. That is why the city had to be layered vertically
  as well as horizontally [4][7].
- The architecture is wrapped in pipes, scaffolding and industrial clutter,
  which makes every surface a potential foothold [18].
- GR2's Lunar style makes Kat light and fast, able to skate across water
  and thin branches and to jump high without using the gravity gauge
  [9][17]. Toyama said the idea started as a joke about flying to his office
  from Shinagawa Station [9].
- There was no fall damage [5]. I could not confirm what happens when you
  fall below the bottom of the world in free roam. One mission returns you
  to a checkpoint after a fall into the abyss [22].
- Objects that break are caught by Kat's gravity and stream sideways.
  Toyama called this something no other medium can show [9].
- **(inference)** In GR2, falling is the way you travel between strata: you
  drop through the cloud floor into the slum. The fog layer is the seam
  that turns a fall into a reveal.

---

## 5. What worked and what failed

**Worked**
- The city itself. Digital Trends called Jirga Para Lhao one of the game's
  best characters, second only to Kat [13]. Wccftech praised its
  verticality as "unmatched by any other game" [14]. Game Informer called
  its environments "lived in" and "a joy to zip around" [23].
- The look. Destructoid's review praised the retained hand-drawn art and
  the benefit of building for PS4 first (summarised on Wikipedia [20]).
  Edge called GR1 "Studio Ghibli-meets-Charles Dickens" [5].
- Freedom. Famitsu praised GR1's freedom of movement through the city [5].

**Failed**
- **The camera**, especially in small spaces [20][23]. Digital Trends says
  it can get stuck in floors and walls [13]. Wccftech says it "can still
  leave you completely lost" [14]. Inverse calls it "stubborn" [24].
- **Disorientation.** Flight makes up and down so fluid that it is easy to
  lose your bearings [14].
- **Missions that ground the player.** Stealth, escort and eavesdropping
  missions make Kat walk instead of fly, which wastes her powers. Game
  Informer called them padding [23], and GamesRadar's verdict was "an
  original, inventive world held back by rote mission design" [25]. The
  final chapter is linear, which removes the free roaming [14].
- **GR1 draw distance** was too short according to IGN [5]. Some players
  got motion sickness [5].

---

## 6. Lessons for Nine Dragon Stack

Each lesson names its evidence. All are **(inference)** about our game.

1. **Replace the nine equal slabs with a few strata of different character,
   stacked in a meaningful order.** For example: black water and stilt
   shanties at the bottom, markets and workshops in the middle, rich and
   official blocks above, the antenna crown on top. Give each stratum a
   different density, height, material and fog colour. Jirga Para Lhao reads
   because the bottom, middle and top differ in kind, not just in height
   [11][13][14].
2. **Separate the strata with haze, not floors.** Put a band of steam or
   smog between strata, as GR2 puts a cloud floor between the market and the
   slum [13][11]. Falling through it becomes a reveal. On a phone it also
   hides the LOD and streaming seam (inference from the background fog in
   [1]).
3. **Swap the hole for a spine.** Hekseville grew outward from the Pillar
   [5]. A void like the Dragon's Throat shows the player no "down". A solid
   core does: a lift trunk or a cable-and-pipe column, visible from every
   height. It works as both a compass and a scale ruler. Break the cube
   with several irregular light wells and canyons instead of one round
   shaft, so slivers of sky show at every level [4][16].
4. **Every view needs gravity cues.** GR1's testers read "down" from signs,
   buildings, cars and people, not from geometry [3]. The team even drew
   hair to show which way gravity pulled [19]. Dress shafts and undersides
   with things that hang: laundry, cables, dripping water, vertical neon
   signs with readable text, people on stairs.
5. **Dress undersides as their own kind of surface.** GR2 puts buttresses,
   grates and propellers underneath and balconies and markets on top [16].
   Seen from below, our blocks should show pipes, tanks, cable sag, cages
   and drips. Seen from above, roofs, gardens and water tanks. Then the
   player always knows whether they are looking up or down.
6. **Code depth with the three fogs and a tone curve, using our palette.**
   - Depth fog tints distance toward blue-grey.
   - Background fog dissolves the far city into a painted sky texture.
   - Volume fog bands mark the strata.
   - A tone curve per stratum, cool shadows and warm lights, with neon as
     the only saturated light.

   This is the GR2 recipe [1][2]. It is cheap enough for three.js on a
   phone.
7. **Leave things out on purpose.** "Colour and omission" was GR2's top
   priority [1]. Keep full ink and detail for where the player stands and
   what the story frames. The mass of the cube can be flat wash. That
   fits the art and the phone budget.
8. **Copy the production pipeline.** Block out the whole cube as rough
   models first and do level design in those, as GR2's background team did.
   Build from a kit with automated LOD. Put small greebles in separate
   meshes that cull at a distance. Get everything in at minimum quality
   first, then polish where the story looks [1][2]. Paint one sky or
   backdrop per stratum, by one hand, so the style stays consistent [1].
9. **Make the clutter the traversal.** In Hekseville the pipes and
   scaffolding are footholds [18]. Our grapple anchors, glide gaps and
   freefall shafts should be the density itself, not something placed on
   top of it. Islands that move in GR2 [8] suggest moving cranes, cable cars
   and the monorail as moving anchors.
10. **Avoid GR2's failures.**
    - Don't build missions that ground the player in tight interiors where
      their movement is useless [23][25].
    - Plan camera space in narrow alleys from the start; it was the most
      cited complaint [13][14][20].
    - In open falls, keep a constant landmark (the spine, the crown's glow,
      the water's neon reflections) so freedom does not turn into getting
      lost [14].
    - Protect draw distance at the top, where the long view is the
      reward [5][17].

---

## Not found

- The full GR1 or GR2 team size and exact development length (only the
  GR2 background team and the Vita-2012 to PS4-2014 move were found).
- Any public description of GR2's streaming or level-of-detail system,
  beyond automatic LOD.
- Art book text, and a GDC talk on the city.
- Primary-source descriptions of the Jirga Para Lhao districts. The fan
  wikis refused access, so the district order relies on search excerpts.
- What happens when you fall below the world in free roam.

## Sources

1. Famitsu, GCC'17 report on GR2's hand-drawn graphics and background
   automation:
   https://www.famitsu.com/news/201702/20127330.html
2. Dengeki PlayStation, GCC'17 report on GR2 artwork and its small team:
   https://dengekionline.com/elem/000/001/474/1474503/
3. Famitsu, CEDEC 2012 report on GR1's production method:
   https://www.famitsu.com/news/201208/21019930.html
4. Yoshiaki Yamaguchi, "The Art of Gravity Rush on PS Vita", PlayStation
   Blog, 2012:
   https://blog.playstation.com/archive/2012/05/02/the-art-of-gravity-rush-on-ps-vita
5. Wikipedia, Gravity Rush (development and reception sections):
   https://en.wikipedia.org/wiki/Gravity_Rush
6. Giant Bomb, Hekseville location page (search excerpt only):
   https://giantbomb.com/hexaville/3035-3721/
7. PlayStation Blog, "The Surprising Origins of Gravity Rush for PS Vita",
   2012: https://blog.playstation.com/?p=71888
8. PlayStation Blog, "5 ways Gravity Rush 2 is bigger, bolder and better",
   2016:
   https://blog.playstation.com/archive/2016/06/24/5-ways-gravity-rush-2-is-bigger-bolder-and-better-than-the-original
9. GIGAZINE, interview with Keiichiro Toyama and Kohei Tanaka, 2016:
   https://gigazine.net/gsc_news/en/20160813-toyama-keiichiro-tanaka-kouhei-interview
10. Siliconera, report of a Gamereactor TGS 2016 interview with Toyama
    (search excerpt only): https://www.siliconera.com/?p=590103
11. Gravity Rush fan wiki, district pages (search excerpts only):
    https://gravityrush.fandom.com/wiki/Lei_Elgona,
    https://gravityrush.fandom.com/wiki/Lei_Colmosna,
    https://gravityrush.fandom.com/wiki/Lei_Havina
12. Samurai Gamers, GR2 Chapter 2 walkthrough:
    https://samurai-gamers.com/gravity-rush-2/chapter-2-walkthrough-jirga-para-lhao/
13. Digital Trends, GR2 review (Michael Rougeau):
    https://digitaltrends.com/gaming/gravity-rush-2-review
14. Wccftech, GR2 review (Chris Wray):
    https://wccftech.com/review/gravity-rush-2-review/
15. VICE/Waypoint, class and inequality in GR2 (Klepek, Walker):
    https://www.vice.com/en/article/a-deeper-conversation-about-class-and-inequality-in-gravity-rush-2-349/
16. The A.V. Club, "There has never been a video game city like the one in
    Gravity Rush 2":
    https://www.avclub.com/pt-1-there-has-never-been-a-video-game-city-like-the-o-1798190093
17. Engadget, GR2 impressions, 2016:
    https://www.engadget.com/2016-09-15-gravity-rush-2-impressions.html
18. The A.V. Club, "Gravity Rush carries on the artistic legacy of Jean
    Moebius Giraud" (Toussaint Egan):
    https://avclub.com/gravity-rush-carries-on-the-artistic-legacy-of-jean-mo-1798244973
19. 4Gamer, CEDEC 2012 report on GR1:
    https://www.4gamer.net/games/134/G013499/20120821052/
20. Wikipedia, Gravity Rush 2 (release and reception):
    https://en.wikipedia.org/wiki/Gravity_Rush_2
21. PlayStation LifeStyle, report of Digital Foundry's PS4 and PS4 Pro
    analysis:
    https://www.playstationlifestyle.net/2017/01/11/gravity-rush-2-ps4-ps4-pro-runs-at-a-locked-30fps-on-both-video-analysis-shows/
22. TV Tropes, Gravity Rush (search excerpt only):
    https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/GravityRush
23. Game Informer, GR2 review (Suriel Vazquez):
    https://gameinformer.com/games/gravity_rush_2/b/playstation4/archive/2017/01/20/gravity-rush-2-review.aspx
24. Inverse, GR2 world-building (Jessica Famularo):
    https://www.inverse.com/article/26530-gravity-rush-best-world-building
25. GamesRadar+, GR2 review (headline only):
    https://www.gamesradar.com/uk/gravity-rush-2-review/
