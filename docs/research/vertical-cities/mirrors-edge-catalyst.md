# Mirror's Edge Catalyst: how the vertical city was built

Research note for the Nine Dragon Stack redesign. Every factual claim has a
source number in brackets, keyed to the list at the end. Statements marked
"(inference)" are our own reading, not facts from a source.

## What was checked and what could not be found

- No public GDC talk on Catalyst's open-world *level design* turned up in
  searches. Public primary sources are: a SIGGRAPH 2015 talk on the city
  tools [1], Fabien Christin's GDC 2016 lighting talk [2][3], a GDC Europe
  2016 art-direction talk by Jhony Ljungstedt (only the listing could be
  found, no text) [4], and long interviews with design director Erik Odeldahl
  [5][6][7].
- **No parkour metrics are public**: no jump distance, wallrun length, climb
  height or MAG Rope range. DICE's level-design talk for the 2008 game says
  "lock and test metrics early" but gives no figures in its public slides [8].
- The brief mentions a red "Reflex" colour code and a "Rezoning" district.
  Neither name could be confirmed. Launch marketing named three districts,
  Anchor, Downtown and the View [9]. The design director also names Sky City
  (home of the Shard), construction zones and an underground [6], and a
  review names Regatta Bay and a Development Zone [10]. The red highlighting
  is officially called Runner's Vision [11][12].
- No map area in km² has been published. DICE only said the city is "huge"
  [13].
- Fandom wiki pages and EA's own news pages (Runner's Vision, MAG Rope) were
  unreachable (404/402). Those facts come from the game manual and secondary
  coverage.

## 1. World structure: how the rooftop city is organised

**Rooftops are the main layer, by choice.** DICE prototyped distances at
street level and on rooftops and chose rooftops because they were more fun.
The lowest point in the game is the first street of the first mission, and
the highest is the top of the Shard [6]. Players noticed: forum users say you
"don't really get to the ground" as you did in the first game [14].

**Districts as a landscape of peaks and valleys.** Designers began each
district from its silhouette, as a landscape of peaks and valleys, by asking
what the player sees first on entering a new space [6]. The city plan started
the way a real city does: first the road network, the major avenues and the
high-speed monorail routes [6]. Architect and concept artist Nick Leavy led
the look and layout of each district [6].

**Separation and links.** Skybridges were fixed early to join large areas.
Each crossing still had a believable gap between districts, usually a wide
street or water [6]. Players read the result as hubs: separate playgrounds
joined by "restrictive funnels" and choke points that "stopped momentum"
[14].

**Rules for the route graph.** Odeldahl says a path had to exist between any
two points, with several routes and no dead zones [5]. The design maxim was
"If you can see it, you can get there" [6]. Story missions sit in the same
physical space, with routes switched on or off by scripting [5][14].

**Sightlines and landmarks.** Three large landmarks are named as orientation
points: the Shard in Sky City, the unfinished skyscraper in Anchor, and
Kruger's apartment tower in the View [6]. In the 2008 game, unreachable
surfaces were moved away from the play space so the player would not chase
false affordances [8].

**Sky.** The lighting team wanted "deeper blues" and boosted a Rayleigh
scattering multiplier because the physically correct sky was not deep enough
[3]. There are two cloud planes, a sun and a moon [3]. How much sky is
visible from a typical rooftop has not been published (not found).

## 2. Reading routes: Runner's Vision and in-world cues

- **Two layers.** The first layer is in-world: scuff and foot marks on walls,
  and objects at heights the contextual movement accepts, such as railings
  and vents. The second is Runner's Vision, which draws a red path to the
  chosen destination and highlights traversable objects [5].
- **Modes.** The manual describes red highlighting of pathways and useful
  obstacles that leads to the waypoint [12]. Players can pick FULL, CLASSIC
  (highlighted objects, no ribbon) or OFF [11].
- **Momentum routing.** EA's developer post says routing is much harder in an
  open world than on the first game's linear paths. Off the suggested track,
  the system tries to plot a route that keeps momentum up [11]. It reportedly
  used recorded telemetry of player movement to learn real routes [15].
- **Switched off for puzzles.** Runner's Vision is disabled in puzzle spaces,
  where finding the route is the challenge [6].
- **Colour in the world.** Coloured lines subtly mark surfaces that are safe
  to slide down [6]. Oranges, yellows and blues against white guide the
  player [6].

## 3. How they built it

**Whitebox first, at city scale.** The whole city was built early from huge
geometric primitives. Odeldahl: "We couldn't leave much to chance" [5]. Some
districts were rebuilt from scratch several times because they did not read
well or looked weak. Some areas proved too small or too large [5][6].

**CSG to final asset.** Frostbite gained a constructive-solid-geometry tool.
Level designers and level artists used it to whitebox entire areas and make
placeholder objects without a DCC package. DICE also devised a method that
refines the blocked-out CSG buildings all the way into final assets, so
gameplay could still change late [1].

**Modular kits and clustering.** Each building style has its own set of
modular parts, combined into unique variants. Many-object buildings are baked
into a single object for far-away parts of the city, often combined with CSG
for variety [1]. Multiple shaders and textures are baked into one texture set
for cheap LODs [1]. Texture arrays cut draw calls, and "interior mapping"
shader tricks fake rooms behind flat facades [1].

**Rulers and tests.** Designers fixed the movement rules early, then built
brightly marked prefab "rulers" to place in the world. There was no tool that
generated traversal geometry [5]. Automated tests on every check-in caught
movement regressions after animation changes [5]. Prefab chunks let designers
work on sections outside the main level file [5].

**Process for levels.** Gameplay blockout, then playtests to set mechanics
and flow. Level artists then dress the structure and fit it into the city,
adding props such as pipes Faith climbs and swings on, which must read as
traversal in every district [16].

**Time trials as a design tool.** Designers set personal time trials and
geotags across the city and challenged each other. Some hidden pickups went
where a hard geotag had already been placed. Odeldahl compares replaying the
city to a racing game, where repeat runs reveal shortcuts [6].

**Streaming.** The amount of unique content per frame needed far more
streaming than Battlefield [1]. Zones stream in neighbour sets based on what
the player can see [5]. The lighting talk gives the split: 17 ground-level
zones, 83 building zones and 391 prop zones, with about 30 Enlighten
databases of 5-15 MB each loaded at once [3].

**Team and time.** Development began in 2012, it shipped in June 2016, and
Odeldahl calls it about five years [6][17]. Many staff were Battlefield
veterans, and there was not "an immense amount of level designers," which
made rebuilds costly [5]. The first city design was larger than what shipped.
Cuts were made for gameplay reasons, not only budget [6][7]. A Financial
district of very tall towers was cut because climbing facades was not fun
[6].

## 4. Art direction: a minimal city that reads at speed

- **Strip to the essential.** The team took "elegant" from the first game,
  linked it to minimalism and control, and "stripped down as much detail as
  possible" so everything visible matters to play [18].
- **Material language per district.** Newer, richer districts are glossy.
  Older districts are concrete and matte, and colour tells players which
  district they are in [16]. A reviewer noted districts are "each coloured a
  little bit differently" [10].
- **Lighting carries the look.** Bright colour is lit onto large white
  surfaces [16]. White was underexposed at first, so exposure was fixed with a
  threshold that keeps non-white materials from blowing out [3]. There is a
  48-minute day cycle, but story missions lock time of day to follow a colour
  script [3].
- **The first game's palette.** The 2008 game used sparse colour with
  occasional splashes of red or yellow. Red marks what Faith sees as tools
  for movement, the way a traceur reads stairs [19].

## 5. Traversal and world together

- **MAG Rope.** It fires a line that attaches to security cameras [20]. Swings
  keep the momentum of the run, and the player steers them, to cross gaps too
  wide to jump [20]. Upgrades add a pull-up and a hook that tears down wall
  panels [10][20], and they gate parts of the map until bought [21].
- **Gridnodes.** These are vertical freerunning mazes. Hacking one unlocks
  fast travel to the nearby safe houses [22].
- **Numbers.** No jump, wallrun, climb or anchor-range metrics have been
  published (not found). The only figures public are the ruler-prefab method
  [5] and the 2008 advice to lock metrics early [8].

## 6. What worked and what failed

**Worked.**
- The movement itself: Game Informer says platforming "feels great" and that
  finding the flow is the game's best selling point [23].
- The city as a picture: PC Gamer calls it "stunning" [10].
- The grapple was liked. Game Informer calls it "a nifty addition" that does
  not trivialise travel [23]. PC Gamer wanted "more places you can use it"
  [10].
- Some players valued the route-finding puzzle in timed runs [14].

**Failed.**
- **Sterile and empty.** Game Informer: "largely unpopulated," "desolate and
  lifeless," with areas that look like ones already explored [23]. Players:
  the city "felt empty and very lonely" [14].
- **Backtracking and choke points.** Game Informer complains of climbing "the
  same drainpipes and ladders several dozen times" [23]. AV Club says
  backtracking "runs counter to the momentum" and fast travel is "antithetical"
  to the series [24].
- **The ribbon flattens play.** Game Informer says exploration loses its joy
  when an arrow tells you where to go, yet playing without it is a chore
  [23]. A retrospective compares following the red strip to auto-running a
  horse [25].
- **Too few routes.** Critics asked for "wider level design and multiple
  routes" [25]. Players described "dead ends, over-reliance on the grappling
  hook" and a "rigid series of carefully placed parkour obstacles" [14].
- Overall reception was mixed: Metacritic scored it 69 to 74 by platform
  [17].

## 7. Lessons for Nine Dragon Stack

1. **Whitebox the whole cube first and race it.** Block all 500 m in
   primitives before any art. Set designer time trials between fixed points,
   and rebuild any zone that does not read [5][6]. For us this means a
   throwaway greybox of the whole cube with timed routes from water to crown
   (inference).
2. **Replace slabs with a roofscape.** DICE shaped each district as peaks and
   valleys designed around the first view [6]. Our nine flat 54 m decks are
   the opposite. Give each region roofs at many heights, so a roof at one
   height is the street of the block above. That is the Chongqing reading of
   "streets on roofs" (inference).
3. **Separate with voids, link at least three ways.** Glass split districts
   by wide streets or water and joined them with skybridges [6]. Players hated
   single funnels [14]. Separate our clusters with light wells, drop shafts
   and canals. Give every cluster at least three links at different heights
   (bridge, grapple anchor, shaft or lift) (inference).
4. **Test the route graph on every check-in.** Require a path between any two
   points with no dead zones, and run traversal tests on each check-in [5].
   Build a reachability check over our nav graph that fails the build when a
   region becomes unreachable without the monorail or lifts (inference).
5. **Lock metrics, then build ruler kits.** Fix jump gap, wallrun length,
   mantle height and grapple range early. Make brightly marked ruler prefabs
   and a modular kit per building style, every piece snapped to those metrics
   [1][5][8]. No DICE numbers are public, so derive ours from our controller
   (inference).
6. **One reserved accent colour, plus an optional ribbon.** Use in-world cues
   first: one ink stroke or neon accent kept only for traversable edges and
   anchors. Add a ribbon with Full, Classic and Off settings, and turn it off
   in puzzle spaces [5][6][11]. Critics disliked the always-on ribbon [23]
   [25], so default to Classic (inference).
7. **A landmark for each height band.** DICE used three tower landmarks [6].
   In a cube, orientation is vertical. Make the black water, the antenna
   crown and two or three mid-height giants (a lit shaft, a monorail loop)
   visible from most routes, so players always know their height (inference).
8. **Generous grapple anchors, one readable object type.** MAG anchors were
   one recognisable object, cameras [20], and players wanted more of them
   [10]. Make our anchors one clear silhouette and place them densely over
   gaps and shafts, but never let the only route need the grapple [14]
   (inference).
9. **Stream by cell and cluster distant blocks.** Catalyst separated ground,
   building and prop streaming zones and loaded neighbours by visibility
   [3][5]. It baked distant buildings to single meshes and faked interiors in
   shaders [1]. In three.js: a 3D cell grid, merged or instanced far blocks,
   and interior-mapped windows (inference).
10. **Avoid sheer faces, empty decks and skipping the run.** Catalyst cut a
    tall Financial district because climbing facades was not fun [6]. Its
    city was called empty and full of backtracking [23][24]. Do not build
    smooth 100 m walls. Fill decks with life and neon at every level, and let
    lifts and the monorail be routes that need skill rather than menu skips
    (inference).

## Sources

1. Johansson and Schmid, "Building the City of Glass in Mirror's Edge",
   SIGGRAPH 2015 Talks (PDF):
   https://history.siggraph.org/wp-content/uploads/2022/10/2015-Talks-Johansson_Building-the-City-of-Glass-in-Mirrors-EdgeTM.pdf
   (record: https://history.siggraph.org/?p=89909)
2. GDC Vault, "Lighting the City of Glass", Fabien Christin, GDC 2016:
   https://gdcvault.com/play/1022987/Lighting-the-City-of-Glass
3. Christin, "Lighting the City of Glass" slides:
   https://www.slideshare.net/slideshow/lighting-the-city-of-glass/60383382
4. GDC Vault, "Mirror's Edge Catalyst: Evolving and Creating a Style":
   https://gdcvault.com/play/1023866/-Mirror-s-Edge-Catalyst
5. Game Developer, "How Battlefield devs learned to build an open world for
   Mirror's Edge Catalyst" (Odeldahl):
   https://www.gamedeveloper.com/design/how-i-battlefield-i-devs-learned-to-build-an-open-world-for-i-mirror-s-edge-catalyst-i-
6. Film Stories, "Designing the City of Glass" (Odeldahl):
   https://filmstories.co.uk/features/designing-the-city-of-glass/
7. Engadget, "Mirror's Edge Catalyst and the long shadow of a cult classic":
   https://www.engadget.com/2016-05-24-mirrors-edge-catalyst-interview-reboot.html
8. Elisabetta Silli (DICE), "Level Design Challenges & Solutions" (2008
   game): https://www.slideshare.net/slideshow/e-silli-taome/5039380
9. PC Gamer, districts and factions:
   https://www.pcgamer.com/au/mirrors-edge-catalyst-story-details-reveal-competing-factions-and-city-districts/
10. PC Gamer review:
    https://www.pcgamer.com/mirrors-edge-catalyst-review/
11. EA, "Follow the Red: Runner's Vision in Mirror's Edge Catalyst" (seen as
    search excerpts; page returned 404 when fetched):
    https://www.ea.com/amp/news/runners-vision-in-mirrors-edge-catalyst
12. EA, Mirror's Edge Catalyst PC manual:
    https://eaassets-a.akamaihd.net/eahelp/manuals/mec-manuals_pc_en.pdf
13. GamingBolt, "The world of Mirror's Edge Catalyst is surprisingly huge":
    https://gamingbolt.com/the-world-of-mirrors-edge-catalyst-is-surprisingly-huge
14. ResetEra, "Mirror's Edge: Catalyst - City of Glass half empty" (player
    forum):
    https://www.resetera.com/threads/mirrors-edge-catalyst-city-of-glass-half-empty.1463230/
15. DTGRE, "Mirror's Edge Catalyst: Follow the red Runner Vision":
    https://www.dtgre.com/2016/03/mirrors-edge-catalyst-follow-red-runner.html?m=1
16. 80.lv, "The creation of Mirror's Edge Catalyst levels" (Linnea Harrison):
    https://80.lv/articles/the-creation-of-mirrors-edge-catalyst-levels
17. Wikipedia, Mirror's Edge Catalyst:
    https://en.wikipedia.org/wiki/Mirror%27s_Edge_Catalyst
18. 80.lv, "EA DICE's artists talk building the world of Mirror's Edge
    Catalyst":
    https://80.lv/articles/ea-dices-artists-talk-building-the-world-of-mirrors-edge-catalyst
19. Game Developer, "The Philosophy of Faith: A Mirror's Edge Interview"
    (2008): https://gamedeveloper.com/design/the-philosophy-of-faith-a-mirror-s-edge-interview
20. Gameranx, "Mirror's Edge Catalyst equips Faith with the MAG Rope":
    https://gameranx.com/updates/id/42817/article/mirrors-edge-catalyst-equips-faith-with-the-mag-rope/
21. EA, "Progression in Mirror's Edge Catalyst" (seen as search excerpt):
    https://www.ea.com/amp/news/progression-in-mirrors-edge-catalyst
22. Twinfinite, "How to fast travel" (seen as search excerpt):
    https://twinfinite.net/guides/mirrors-edge-catalyst-how-to-fast-travel/
23. Game Informer review:
    https://gameinformer.com/games/mirrors_edge_catalyst/b/playstation4/archive/2016/06/06/mirrors-edge-catalyst-game-informer-review
24. AV Club, "Mirror's Edge Catalyst forgets what made Mirror's Edge great":
    https://www.avclub.com/mirrors-edge-catalyst-forgets-what-made-mirrors-ed
25. The Xbox Hub, "Looking back to the failed parkour of 2016's Mirror's Edge
    Catalyst":
    https://www.thexboxhub.com/looking-back-to-the-failed-parkour-of-2016s-mirrors-edge-catalyst/
