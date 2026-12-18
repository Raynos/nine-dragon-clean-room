# Dying Light 2: how the vertical city was built

Research note for the Nine Dragon Stack redesign. Every factual claim carries a
URL. My own reasoning is marked "(inference)". Where a source could not be
found or could not be opened, I say so.

Short version: Villedor is not built as layers stacked on top of each other.
It is a **height-banded city**. One district (Old Villedor) has low, dense,
mostly five-floor buildings tuned for jumping. A second district (the Central
Loop) has skyscrapers and wide streets tuned for the paraglider and the
grapple. The "upper city" is simply the rooftops of real buildings, made into
the place where people live. Danger is set by height and by time of day,
not by floor plates.

---

## 1. World structure: how the city is organised for vertical play

**Two height bands, two traversal modes.**
- Tymon Smektała (lead game designer) compared the sequel with the first game,
  which had "basically one moment" of climbing a skyscraper. Dying Light 2
  starts in a district of buildings "with five floors" and later opens a
  "huge district which is full of skyscrapers": "taking the gameplay higher"
  ([RealSport101](https://realsport101.com/article/dying-light-2-interview-tymon-smetkala-preview)).
- Official press material says the Central Loop's skyscrapers and office
  blocks give it its vertical design and push players to use the paraglider
  alongside parkour. It contrasts this with Old Villedor's more traditional,
  residential architecture
  ([press release via Webwire](https://www.webwire.com/ViewPressRel.asp?aId=282494)).
- Smektała said some parts of the city have "huge gaps between buildings, like
  very broad streets". The paraglider is the tool for crossing from one
  rooftop to the next there
  ([Gamereactor](https://www.gamereactor.eu/thousands-of-different-variations-in-dying-light-2/)).
  So wide gaps and tall buildings were placed on purpose where the glider
  pays off (inference from those two sources).
- In previews, players were told verticality was "a very intentional design
  choice". Old Villedor was described as "generally safer… and less vertical
  overall", and the Central Loop as more dangerous
  ([MP1st preview](https://mp1st.com/?p=169597)).
- World Director Thomas Gerbaud (in French) said that after six years the
  world was already built as a parkour playground. Choosing the paraglider
  made vertical urbanism the logical direction, and it also let them pack
  many places to explore into a smaller map
  ([Xboxygen](https://www.xboxygen.com/?p=165156); the page blocked direct
  fetching, so this is from the search excerpt).
- Senior technology programmer Łukasz Burdka: the map is "much more vertical",
  which makes the city feel bigger than it is
  ([Game Informer](https://www.gameinformer.com/2021/04/08/techland-confirms-dying-light-2-map-size-talks-about-recent-hurdles)).
  Techland puts the area at almost 7 km²
  ([Techland support](https://dyinglight2.support.techland.pl/en/support/solutions/articles/15000043933-how-big-is-the-map-of-dying-light-2-)).
  A fan count gives 2.35 km², with no method stated
  ([PowerPyx](https://www.powerpyx.com/dying-light-2-full-world-map-revealed/)).

**Rooftops as "level zero": safety layered by height.**
- Environment Art Director Katarzyna Tarnacka: the streets belong to the
  Infected. In the fiction, contaminated groundwater killed street-level
  plants. Rooftops are the "level zero" where people live, farm and build.
  Streets use sharp, hard edges and darker, less saturated grading. Rooftops
  use soft, rounded shapes. Sound is different on each
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).
- By day most Infected sleep indoors, so the interiors and the "Dark Hollows"
  are the dangerous places. At night they come out onto the streets and the
  rooftops become the safe route
  ([TechRadar review](https://www.techradar.com/reviews/dying-light-2-stay-human);
  [Wccftech review](https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/)).
  The danger layer therefore moves with the clock: day means the interiors
  are dangerous, night means the streets are (inference from those sources).
- Safe spots climb the city as well. Windmills, once activated, are night
  shelters with a stash and traders
  ([GameSkinny](https://www.gameskinny.com/tips/dying-light-2-all-windmill-locations-how-to-activate-them/)).
  Nightrunner hideouts are mostly on rooftops
  ([Sportskeeda](https://www.sportskeeda.com/esports/dying-light-2-stay-human-fast-travel-safezone-guide)).
  Metro stations, the only fast-travel points, sit near ground level
  ([GamesRadar guide](https://www.gamesradar.com/dying-light-2-fast-travel-metro-stations);
  [GameSkinny metro](https://www.gameskinny.com/tips/dying-light-2-where-to-find-all-metro-stations/)).
  Windmills also count as a parkour challenge in their own right
  ([Game Developer / Pawlaczyk](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate)).

**Landmarks and sightlines.**
- The city cannot be gated, so the layout itself does the guiding. Street
  ends frame landmarks such as monuments and churches
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).
- The Central Loop was given "a clear skyline of points of interest". Lead
  environment concept artist Katarzyna Zielińska says these skyline landmarks
  help players orient themselves without thinking about it
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).

## 2. How they built it

**Process: paper map, gray box, art.**
- The branching story was planned on paper first. Then a designer (Piotr
  Mistygacz) built a simplified miniature of the whole map, which QA
  playtested. Once it was stable, moving it to target geometry took about a
  day ([Game Developer / Pawlaczyk](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate)).
- Early on, the departments settled conflicts by moving building pieces
  around a paper map
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).
- Concept artists joined at gray-box stage. They received prototypes with
  fixed dimensions that had already been tested for play. Good parkour depends
  on "ledges, their rhythm" and a clear visual read. Architects on the team
  checked the urban design
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).

**Kits and the CityBuilder tool.**
- The team made "hundreds of modular pieces of architecture". The same
  modular approach covered open-world activities such as water towers and
  substations. A City Builder tool used these pieces to populate the city as
  a first pass, and level artists then added unique storytelling: loot
  islands, lost convoys, rooftop storytellers
  ([80.lv / Januszkiewicz](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments)).
- CityBuilder works top-down: you "draw a city plan" like an urban
  architect. When a building's geometry changes, the change spreads across
  the whole city
  ([Wccftech Q&A](https://wccftech.com/the-big-dying-light-2-qa-techland-opens-up-on-c-engine-tech-delays-game-length-much-more/)).
- Pawlaczyk says it "can generate kilometers of map" from prefabs, but warns
  that the team had to avoid repetitive, generic spaces. Many locations were
  built from scratch or heavily modified so the routes between quests would
  not feel generic
  ([Game Developer / Pawlaczyk](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate)).
- CityBuilder was left out of the modding tools as "too complex"
  ([Steam DevTools Q&A](https://steamcommunity.com/app/534380/discussions/0/5756210821499246601/)).

**Parkour-able architecture grammar.**
- The geometry is scanned live, so new buildings mostly "just work". There
  are also thousands of hand-placed parkour "helpers", each checked one by one
  ([Game Developer / Kulon](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system)).
- On the first game, Techland gave up on 50,000 hand-authored ledges and
  replaced them with a system that works out at runtime which ledges can be
  grabbed ([TechRadar feature](https://techradar.com/features/dying-light-2s-head-programmer-replaced-50000-ledges-with-a-magical-one)).
- The hardest part was making buildings both believable and climbable. Artists
  often had to give a visual reason for a helper that sat somewhere odd, and
  skyscrapers were harder still under "strict parkour dimensions"
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).
- "Starter ramps" along streets were heavily playtested to nudge players up
  onto the intended routes
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).
- Important handholds are painted a subtle yellow
  ([Worthplaying](https://worthplaying.com/article/2022/3/7/reviews/130951-pc-review-dying-light-2-stay-human/)).
- Routes were changed again and again: districts reshaped, buildings moved,
  heights changed, and interiors added "for quick passes through buildings"
  ([80.lv / Januszkiewicz](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments)).
- In the early prototype, the slums were easier to make parkour-friendly. The
  Old Town was harder but more visually interesting
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).

**Paraglider and grapple.**
- Lead gameplay programmer Bartosz Kulon prototyped the paraglider in his
  spare time with an animator. The team was sceptical until they tried it.
  Smektała describes the intended loop: jump off a roof, open the glider, fly
  to the next roof, land with a roll or a wall run, jump again. Air vents and
  wind gusts carry the player further
  ([PCGamesN](https://www.pcgamesn.com/dying-light-2/paraglider)).
- The grapple was made more limited than in the first game
  ([Game Developer / Kulon](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system)).
  It attaches only to marked anchor points, and anchors can be chained
  ([Digital Trends guide](https://www.digitaltrends.com/gaming/how-to-unlock-the-grappling-hook-in-dying-light-2/)).
  Smektała said a lot of time went into making it "gel with the existing
  parkour moves"
  ([Gamereactor](https://www.gamereactor.eu/thousands-of-different-variations-in-dying-light-2/)).
- Stamina and health upgrades, and the grapple, open higher and deeper areas
  as the player progresses
  ([Game Developer / Pawlaczyk](https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate)).

**Engine, team, time.**
- C-Engine streams the world with no loading screens. It has a new world
  editor and a component-based system. Map size was limited by "the time
  needed to fill the city with unique gameplay challenges", not by
  technology. Smektała speaks of "hundreds of people"
  ([Wccftech Q&A](https://wccftech.com/the-big-dying-light-2-qa-techland-opens-up-on-c-engine-tech-delays-game-length-much-more/)).
- Moving to the new engine overlapped with pre-production and was "a
  difficult period"
  ([GamingBolt](https://gamingbolt.com/dying-light-2-developer-addresses-reports-of-delays-due-to-c-engine)).
- The game slipped from 2020 and shipped on 4 February 2022
  ([Wikipedia](https://en.wikipedia.org/wiki/Dying_Light_2)).
- Assets were kept cheap by cutting tri counts and texture space, which freed
  budget for more detail. Vegetation had to be balanced against performance
  so the parkour flow did not stall
  ([80.lv / Januszkiewicz](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments)).
- I found no exact headcount, no Dying Light 2 GDC talk, and no Digital
  Dragons recording. The 2018 GDC parkour talk is about the first game
  ([80.lv GDC](https://80.lv/articles/gdc-parcour-production-guide)). The
  "Dying 2 Know" streams covered parkour (episode 3) and the paraglider
  (episode 5), but I could not get transcripts
  ([Dying Light wiki](https://dyinglight.wiki.gg/wiki/Dying_2_Know)).

## 3. Art direction of density

- The underlying idea is "modern dark ages". Rooftop settlements hold farms,
  small fields and bakeries, built makeshift from everyday objects
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).
- The team made four "roof biomes" so different parts of the city feel
  distinct, and calls rooftop vegetation a major art and tech challenge
  ([80.lv / Januszkiewicz](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments)).
- Factions are designed as opposites, for example yellow Peacekeepers against
  blue Survivors. Artists first fix the rules of the environment, then ask how
  each faction's people live and sleep. The Bazaar church, which includes
  sleeping quarters, is one example
  ([80.lv / Tarnacka](https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings)).
- Murals are credited to three fictional art collectives
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).
  Storefront signs and graffiti suggest the city's old culture
  ([Techland blog / Cegielski](https://techland.net/blog/how-to-create-a-believable-world-in-video-games)).
- Rooftops change as the player hands territory to a faction, for example
  Survivors turn them into farms
  ([Digital Trends review](https://digitaltrends.com/gaming/dying-light-2-review)).
  Hubs have several versions depending on the player's choices
  ([Techland blog / Nojszewski](https://techland.net/blog/a-world-made-for-exploration-open-world-design)).
- Day and night: at dusk NPCs take cover, gather at fires and switch on UV
  lights. The same route home feels different at night
  ([Techland blog / Kowalski](https://techland.net/blog/a-world-made-for-exploration-open-world-design)).
  Dark Zones have no natural light, so small light points do the guiding
  ([80.lv / Zielińska](https://80.lv/articles/designing-dying-light-2-s-environments-and-levels)).
- I could not find a primary source on cables or laundry specifically.

## 4. Traversal and world together

- Kulon: city dimensions (building height, door size, street width) were
  matched to player abilities (run speed, jump height, crouch height). The
  skill tree and the city were designed together, so every move has geometry
  that uses it. Side wall runs were cut from the first game because its city
  didn't support them. The Central Loop is the showcase of the new system
  ([Game Developer / Kulon](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system)).
- **Metrics:** I found no published numbers for jump distance, climb height,
  glide ratio or grapple range in metres, either official or datamined. A
  mod that raises grapple range shows the range is a tunable value
  ([Nexus mod](https://www.nexusmods.com/dyinglight2/mods/202)). Treat any
  number you see quoted as unverified.
- **Central Loop and gliding:** reviewers say the district is designed around
  the glider, with "much larger buildings" and vertically designed missions
  ([Wccftech review](https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/)).
  Updrafts over air vents let you stay aloft "for ages"
  ([TechRadar review](https://www.techradar.com/reviews/dying-light-2-stay-human)).
  On first use the glider felt "a little fast" to descend
  ([MP1st](https://mp1st.com/?p=169597)).

## 5. What critics and players said

**Worked**
- The rooftop run: a clean run across a district's rooftops makes you feel
  "almost superhuman"
  ([PC Gamer](https://pcgamer.com/dying-light-2-stay-human-review)).
- Planning "the perfect rooftop path to avoid the streets" is still satisfying
  ([Wccftech review](https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/)).
- The city is "a grander, larger jungle gym" and full of environmental
  storytelling
  ([Digital Trends](https://digitaltrends.com/gaming/dying-light-2-review)).
- Players find you can grab "just about any ledge", and the "floor is
  zombie-lava" style of play is the best part
  ([Worthplaying](https://worthplaying.com/article/2022/3/7/reviews/130951-pc-review-dying-light-2-stay-human/)).
- The paraglider was called the "only truly game-changing concept"
  ([Wccftech review](https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/)).

**Failed**
- The opening area is "wide, relatively short buildings that are boring from a
  parkour standpoint". The game only "makes good on the promise" in the
  Central Loop
  ([Worthplaying](https://worthplaying.com/article/2022/3/7/reviews/130951-pc-review-dying-light-2-stay-human/)).
- Some reviewers preferred the classic jump-based feel of the first half to
  the glide-driven Central Loop. Others found the map "significantly less
  readable" than the first game's, with too few respawn points
  ([Wccftech review](https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/)).
- Another review felt the glider and grapple did not make the experience "feel
  much different"
  ([Digital Trends](https://digitaltrends.com/gaming/dying-light-2-review)).
- Interiors and ground-level combat were weak
  ([Worthplaying](https://worthplaying.com/article/2022/3/7/reviews/130951-pc-review-dying-light-2-stay-human/)).
- Smektała admitted the team took nights "a bit too far": playtesters found
  them too scary, with too little reason to go out
  ([Gamepressure](https://www.gamepressure.com/editorials/weve-taken-nights-a-bit-too-far-interview-with-dying-light-2s-dev/z7511)).
- The two halves of the city are joined by few routes. Players who fast
  travelled back to Old Villedor got stuck there, and the workaround of
  gliding across was reportedly patched out
  ([Steam thread 1](https://steamcommunity.com/app/534380/discussions/0/5733650980530023967);
  [Steam thread 2](https://steamcommunity.com/app/534380/discussions/0/6081551521123915811)).

## 6. Lessons for Nine Dragon (500 m cube, third person, phone first)

1. **Replace the slabs with height bands of real buildings.** Dying Light 2
   has no stacked floor plates. Its "upper city" is the varied rooflines of
   real buildings, and the "ground" is wherever people chose to live (§1).
   Build the cube as towers of different heights. Each band of rooflines
   (low, middle, crown) becomes a "level zero" for its own neighbourhood. This
   matches Chongqing's "ground depends on where you entered" (inference).
2. **Write a metrics sheet first, then derive the kit from it.** Techland
   matched building height, door size and street width to run speed, jump
   height and crouch, and handed artists gray boxes with fixed dimensions
   (§2, §4). Fix our jump gap, mantle height, grapple range and glide ratio,
   then build every kit piece to those numbers.
3. **Two grammars on purpose.** Use gaps you can jump and steps of one or two
   floors where rooftop runs should happen. Use gaps too wide to jump, plus
   high launch points, where glide and grapple should happen (§1, §4). Keep
   them separate: critics found wide, short, uniform blocks dull, and some
   missed jumping once gliding took over (§5).
4. **Give the glide lift.** Vents and gusts that carry the glider further
   turned it into a routing tool (§2, §4). Put updraft shafts (exhausts, light
   wells) inside the cube so a glide can go up as well as down. Without
   them, gliding in a 500 m tall cube only ever goes downward (inference).
5. **Limit the grapple to readable, chainable anchors.** Anchors should bridge
   gaps you can't jump. The grapple should not be a universal pull, which is
   the mistake Techland avoided the second time (§2).
6. **Set danger by depth and by the clock.** Hard edges, desaturated colour
   and threat below; soft shapes, gardens and safety above, with the
   relationship flipping by time of day (§1, §3). Black water at the floor
   matches the poisoned streets. Put windmill-style safe hubs on high roofs
   and metro-style fast travel at the bottom (§1).
7. **Make orientation landmarks for each height.** Frame landmarks at street
   ends and give a skyline of points of interest (§1). In a cube that also
   means a vertical skyline: unique silhouettes on every band, visible
   through shafts (inference). A round central hole is not a landmark players
   orient by. It is a gap with no use.
8. **Generate the city, then hand-author it.** CityBuilder's prefab first
   pass, followed by level art that adds uniqueness, scaled the city. Their
   own warning was about generic spaces (§2). Generate towers from our kit,
   then author the routes, starter ramps, yellow "parkour helpers" and roof
   biomes on top.
9. **Use interiors as shortcuts and give many routes between zones.** Techland
   added interiors for quick passes through buildings (§2). The narrow link
   between its two districts left players stuck (§5). Every band should have
   several ways up and down.
10. **Budget for streaming and cheap assets.** C-Engine streamed with no
   loading screens, and the art team traded tris and texture space for more
   detail (§2). On phones, stream the cube in vertical cells and use trim
   sheets (inference).

**Avoid:** uniform heights; one connector between zones; a dull opening zone
(put the first rooftop run in the first minutes); nights that are too
punishing; weak interiors seen up close (§5).

---

## Sources

- https://www.gamedeveloper.com/design/here-s-why-dying-light-2-s-open-world-is-hypnotic-to-navigate
- https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system
- https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments-and-buildings
- https://80.lv/articles/designing-dying-light-2-s-environments-and-levels
- https://80.lv/articles/the-development-process-behind-dying-light-2-s-environments
- https://80.lv/articles/gdc-parcour-production-guide
- https://techradar.com/features/dying-light-2s-head-programmer-replaced-50000-ledges-with-a-magical-one
- https://wccftech.com/the-big-dying-light-2-qa-techland-opens-up-on-c-engine-tech-delays-game-length-much-more/
- https://gamingbolt.com/dying-light-2-developer-addresses-reports-of-delays-due-to-c-engine
- https://www.gameinformer.com/2021/04/08/techland-confirms-dying-light-2-map-size-talks-about-recent-hurdles
- https://dyinglight2.support.techland.pl/en/support/solutions/articles/15000043933-how-big-is-the-map-of-dying-light-2-
- https://www.powerpyx.com/dying-light-2-full-world-map-revealed/
- https://realsport101.com/article/dying-light-2-interview-tymon-smetkala-preview
- https://www.gamereactor.eu/thousands-of-different-variations-in-dying-light-2/
- https://www.pcgamesn.com/dying-light-2/paraglider
- https://www.webwire.com/ViewPressRel.asp?aId=282494
- https://www.xboxygen.com/?p=165156
- https://mp1st.com/?p=169597
- https://techland.net/blog/how-to-create-a-believable-world-in-video-games
- https://techland.net/blog/a-world-made-for-exploration-open-world-design
- https://www.gamepressure.com/editorials/weve-taken-nights-a-bit-too-far-interview-with-dying-light-2s-dev/z7511
- https://steamcommunity.com/app/534380/discussions/0/5756210821499246601/
- https://steamcommunity.com/app/534380/discussions/0/5733650980530023967
- https://steamcommunity.com/app/534380/discussions/0/6081551521123915811
- https://www.techradar.com/reviews/dying-light-2-stay-human
- https://pcgamer.com/dying-light-2-stay-human-review
- https://digitaltrends.com/gaming/dying-light-2-review
- https://wccftech.com/review/dying-light-2-stay-human-apocalypse-divided/
- https://worthplaying.com/article/2022/3/7/reviews/130951-pc-review-dying-light-2-stay-human/
- https://www.gameskinny.com/tips/dying-light-2-all-windmill-locations-how-to-activate-them/
- https://www.gameskinny.com/tips/dying-light-2-where-to-find-all-metro-stations/
- https://www.gamesradar.com/dying-light-2-fast-travel-metro-stations
- https://www.sportskeeda.com/esports/dying-light-2-stay-human-fast-travel-safezone-guide
- https://www.digitaltrends.com/gaming/how-to-unlock-the-grappling-hook-in-dying-light-2/
- https://www.nexusmods.com/dyinglight2/mods/202
- https://dyinglight.wiki.gg/wiki/Dying_2_Know
- https://en.wikipedia.org/wiki/Dying_Light_2
