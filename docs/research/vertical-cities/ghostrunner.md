# Ghostrunner, Dharma Tower: how the vertical city was built

Research for the Nine Dragon Stack redesign. Covers Ghostrunner (One More
Level, 3D Realms, Slipgate Ironworks, 2020) and Ghostrunner 2 (2023).

The best primary sources are two conference talks by One More Level designers:
Marcin Kluzek, "Ghostrunner Level Design Production Pipeline" (Digital Dragons)
[S1], and Łukasz Wabik, "Level Design of Ghostrunner: Creating Cyberninja
Skatepark" (Game Industry Conference) [S2]. They are cited by timestamp from
their auto-captions. There is also an Epic interview with the narrative
designer and the lead 3D artist [S3].

No GDC postmortem, Digital Foundry level-art breakdown or art-book text on
Dharma Tower's overall massing turned up. Nothing first-hand says how much sky
the original game shows. The game's art book exists only as a paid Steam
add-on [S20], and its text was not read for this report.

---

## 1. World structure

**One megastructure, stratified by class and function.** The whole first game
happens inside Dharma Tower, a single structure with the city inside it. The
player starts at the bottom and climbs to Mara the Keymaster at the top [S4].

The narrative designer, Jan Gąsior, describes three bands [S4]:

- **Bottom:** a cramped industrial underbelly, probably below ground level,
  full of heavy, dangerous machinery.
- **Middle:** "Dharma City", a commercial and residential district that feels
  like a normal city, enclosed inside the tower.
- **Top:** a more elaborate area for the elite.

A preview put it as a vertical *Snowpiercer*: the elite at the top, the poorest
at the bottom, and giant fans, grease and ventilation at the base [S5]. Gąsior
said the bottom has "not so many living quarters". Higher up, the residential
areas bring ziplines and rotating billboards that the industrial part does not
have [S6].

**Height is shown by what you do, not by a map.** Lead level designer Kluzek:
"Each level actually serves something new to the player that's connected to
the setting" [S6]. Each column of the team's "gameplay timeline" document
lists a level's setting, its enemies and its setting-specific gameplay
objects. Kluzek's examples of such objects are moving platforms, moving grapple
points and hackable fans [S1 @5:00]. Progress up the tower therefore reads as
a change of kit (inference). Fans and vents belong to the base; ziplines and
billboards belong to the city.

**Linear chain, joined by climbs and lifts.** The campaign has 17 levels
[S7]. Dharma City, the neon middle, is level 9 [S7]. Level 3, "The Climb",
starts with the player climbing the tower on grapple hooks, then crawling and
sliding through vents and ending on a lift [S8]. Level 8, "The Gatekeeper",
ends with a climb to a summit, a cut cable and an elevator to the next level
[S9].

So the vertical joins are mostly explicit: lifts, shafts and exterior climbs
(inference from these walkthroughs). Players never move freely through a
continuous volume. Inside a level, Unreal sub-levels are separated by
corridors with doors, where the previous part can be unloaded [S1 @27:00].

**Sightlines and guidance.** Kluzek says levels were built so that "the next
thing is always in the field of view of the player" [S10]. The preview adds
that levels avoid U-turns and that every arena exit stays in view [S5]. Yellow
is the guidance colour, and light placement and colour-coding are used so
players never feel lost [S5]. Wabik says guidance went as far as arrows painted
on wall-run billboards, plus yellow cables and cloth, lighting, and enemies,
which draw the eye [S2 @25:00].

**Vistas are placed deliberately.** Kluzek's first use of a concept-art
blockout is as background. You aim a calm platforming run at a view that
matches the concept art and add a small balcony with a dialogue line, which
gives the player "a nice breather and a nice view" [S1 @14:00]. Big views are
used as rest beats between fights.

**The outside of the tower.** In the first game you mostly see it while
climbing outside walls (Level 3) [S8]. Ghostrunner 2 takes Jack out of the
tower into a wasteland reached by motorbike [S11]. Its concept art shows "the
massive structure towering amid the abandoned city" [S12]. GameSpot liked
Ghostrunner 2's districts, including "the exposed framework" seen "when
scaling some of the outside walls" [S13].

## 2. How they built it

**Team and time.** A core team of about 30, on One More Level's first Unreal
Engine game. Slipgate Ironworks helped and 3D Realms mentored. A prototype came
in the second half of 2018, and the whole game took about two years [S3]. It
ran on UE4 with ray-traced reflections, shadows and ambient occlusion [S4].
Sources disagree on Ghostrunner 2's engine: Creative Bloq says Unreal Engine 5
[S14], while Wikipedia lists UE4 [S15].

**Metrics and segments first.** The first step was fixing metrics: platform
sizes, gaps, the size of the wall-run "billboards", spacing between enemies and
arena sizes [S2 @1:00–2:00]. The team then built many short segments, each
testing one idea, following the Titanfall 2 GDC talk. The best segments were
later joined into levels [S2 @3:00–4:00, @23:00]. Level 1 was the Gamescom
vertical slice and was polished again and again [S2 @22:00, @50:00].

**Linear on purpose.** They prototyped fully non-linear levels and
Dishonored-style levels with several ways into each arena, then rejected them
[S2 @4:00–7:00]. The reasons were these:

- With one-hit death, replaying long stretches is no fun.
- Planning and stealth are tedious to repeat.
- Open levels make players stop and work out where to go.
- Linear levels are cheaper to make.

**Kluzek's pipeline** [S1]:

1. A "gameplay timeline" spreadsheet: one column per level, listing setting,
   enemies, gameplay objects, skills, cutscenes and owner [@3:00–6:00].
2. A level structure that alternates platforming (medium tension), combat
   (linear sections, then small and big arenas) and Cybervoid (zero tension)
   [@8:00–10:00]. Every new thing is shown three times and escalates [@10:00].
3. A **"big picture blockout"**: a top-down massing of the place, with grey
   boxes for buildings. They "don't have to be super realistic", only an
   illusion of space that is good enough. Ghostrunner 1 started from level
   structure; on Ghostrunner 2 Kluzek pushed for big-picture massing first
   [@16:00–17:00].
4. Playtests at 25%, 50% and 100% blockout, with fresh players each time and
   the designer only watching. The art director reviews early [@18:00–26:00].
5. Sub-levels of about three segments each, joined by door corridors for
   streaming. Dialogue, cutscenes and audio get their own sub-levels so that
   departments work in parallel [@27:00].
6. Level artists work one-on-one with the designer. Set dressing is tested for
   blocking of the main path, and lighting comes last [@31:00–34:00].
7. Streaming and performance passes with tech artists [@35:00].

The key rule: "if the gray boxes don't work, adding lighting and set dressing
will make it worse" [@33:00–34:00].

**Kits and art tech.** Lead 3D artist Damian Tłuczkiewicz lists modular asset
sets for "Tower Interior", "Cyber City" and "Server Room". He also built
Blueprint tools for consistent volumetric fog and post-processing, and did
scene optimisation and profiling [S16]. Early "visual templates and
set-pieces" fixed the set-dressing and lighting approach before levels were
finished [S3].

For Ghostrunner 2, art director Wojciech Wilk names these tools [S14]:

- Blender geometry nodes for procedural content;
- procedural mesh components for level artists;
- a cable creation and simulation tool;
- path-traced lighting previews.

**Scale was a cost.** Wilk says fast movement makes levels vast, which created
"a substantial demand for assets" and performance problems [S14]. Wabik says
fast movement made the scale of levels "huge". That made real-world references
hard to use for metrics and gave artists huge spaces to fill [S2 @32:00].
Some huge rooms were crossed "in a couple of seconds", which he calls wasted
work [S2 @39:00].

## 3. Art direction of density

**Grime over gloss.** The look is "rugged, janky, rusty": darker and more
worn-out than shiny cyberpunk, with post-apocalyptic touches [S4]. Named
influences:

- Blade Runner and Battle Angel Alita [S4];
- Dredd, a whole society inside one tower [S4];
- for Ghostrunner 2, the manga *Blame!*, for "hopelessness and constant
  threat", plus Dune, Mad Max and Half-Life [S14].

**Volumetric fog everywhere.** Tłuczkiewicz calls it "the most important
visual feature in our toolbox", used in every level for a thick Blade Runner
atmosphere [S3]. They used reflection captures to get neon highlights without
ray tracing, and physical light units [S3].

**Colour as a system.** Lead level artist Dariusz Kułak (Ghostrunner 2) gives
each setting its own palette and reserves one colour, yellow, for guidance. It
is never used as background [S17]. Lighting also sets mood and marks the
passage of time [S17]. Detail must not slow the player down, so "visual
elements must be straightforward" [S17].

**Density as reviewers saw it.** One reviewer called the tower "a suffocating
environment full of industrial slums, forges, abandoned corridors, and
scaffolding" [S18]. For Ghostrunner 2, GameSpot praised the neon avenues
"with delicate touches of the many struggles" and the variety between
districts [S13].

## 4. Traversal and world together

- **Levels are sequences of moves.** Wabik designs a platforming section as a
  rhythm of moves (wall-run, slide, jump, dash), not as geometry, and then
  blocks it out from the metrics [S2 @8:00–10:00]. Rule: no empty flat
  corridors, because "running in Ghostrunner is boring" [S2 @30:00].
- **Enemies need geometry.** Each enemy type asks for a particular move. You
  slide under one enemy's big projectile, so it needs room to slide [S2
  @11:00–13:00].
- **Arenas as "skyparks".** Big arenas should be fun to move around even with
  no enemies left, with loops and no dead ends [S2 @16:00]. One small arena is
  built around a single super-jump pad [S2 @18:00].
- **Movement as level vocabulary.** Most of the level design is built around
  the movement boosts, asking players to "jump further, run faster" [S3]. As
  Kluzek put it, particular movements are required to progress [S6].
- **Freedom fights containment.** Wall-running on anything made space hard to
  limit; the only sure limit was a solid wall. Puzzles got skipped. Their
  conclusion was that most players take the designed path and skippers "feel
  smart" [S2 @31:00–32:00]. Taking movement away in the Cybervoid puzzles was
  disliked [S2 @20:00–21:00].

## 5. Reception: what worked, what failed

**Worked:**

- flow and clear guidance [S2 @35:00];
- the striking visuals [S3][S18];
- in Ghostrunner 2, the "more constrained spaces" inside the tower were the
  most striking ones [S19], and moving through Dharma "is a delight" [S13].

**Failed:**

- **It felt like stages, not a city.** The levels feel like "a series of
  challenge rooms" rather than a home for a million people. Every person met is
  an enemy, and the neon city arrives late and is brief [S21]. TheGamer:
  self-contained, abstract layouts, with only "a few areas" that convey the
  city's scale [S22].
- **Sameness hurt navigation.** A Windows Central reviewer found the
  environments' sameness and muted palette made the path hard to read [S23]
  (from a search summary; the page body would not load).
- **Open space did not help.** Ghostrunner 2's wasteland was "barren" and
  "needlessly convoluted", with long drives between objectives [S13]. Game
  Informer called the open-ended sections a misstep [S19]. PC Gamer: taller,
  wider spaces meant missed jumps landed on "awkwardly placed scenery" you
  could not climb back from, forcing a restart [S24].
- **Wasted volume.** The developers themselves cite huge rooms crossed in
  seconds and collectibles that went unnoticed [S2 @38:00–39:00].

## 6. Lessons for Nine Dragon

Ghostrunner is linear, with one-hit deaths and checkpoint resets. Its
door-corridor streaming, U-turn bans and one-path guidance do not carry over
directly to an open 500 m cube. Its massing, guidance, kit and density lessons
do.

1. **Stratify by function and kit, not by slab.** Make bands by what happens
   there: black water and industry at the floor, a dense residential and market
   middle, elite levels and the antenna crown at the top. Each band gets its
   own traversal objects (vent fans, cable runs, billboards, lift cages), as
   the bottom/city/elite split and per-level object lists do [S4][S6][S1].
   Let floors be local and changing height (inference, Chongqing-style), never
   one global 54 m deck.
2. **Big-picture massing blockout first.** Grey-box the whole cube as one
   carved mass (towers, bridges, light wells, canyons) before routes. Grey
   boxes only need to give an illusion of space that is good enough [S1
   @16:00–17:00]. Test guidance in grey; art will not rescue it [S1 @33:00].
3. **Always show the next goal.** From every rest ledge, lift exit and
   monorail stop, frame a line of sight upward to the next landmark and the
   antenna crown [S10][S5]. Put vista balconies at calm beats [S1 @14:00].
4. **Reserve one guide colour.** Use it only for grapple anchors, wall-run
   panels and lift calls, and never in the background [S17][S5]. On a small
   phone screen this matters even more (inference).
5. **Set metrics, then build move sequences.** Fix grapple range, glide ratio,
   wall-panel size and gap sizes first [S2 @1:00]. Build routes as rhythms of
   moves, never flat empty runs [S2 @10:00, @30:00]. Scatter loopable
   "skypark" nodes with no dead ends [S2 @16:00].
6. **Density per metre of travel, not per cubic metre.** Fast movement
   inflates scale and wastes art on rooms crossed in seconds [S2 @32:00,
   @39:00][S14]. Line freefall shafts with catch points (grapple anchors, glide
   exits, awnings) so a fall is a route, not dead space (inference).
7. **Fog is the depth and LOD tool.** Volumetric fog in every level carried
   the mood [S3]. In three.js, use layered height fog and colour shifts per
   band to read depth, and to hide far LOD and streaming (inference).
8. **Stream through natural chokepoints.** Ghostrunner unloads at door
   corridors [S1 @27:00][S2 @27:00]. Use lifts, monorail stations and shaft
   necks as cell borders in the cube (inference).
9. **Populate it.** Critics missed citizens and lived-in places [S21][S22].
   An open zone needs non-hostile life, shops and homes visible from routes.
10. **Avoid:** open space for its own sake [S13][S19]; falls that land on
    scenery you cannot climb out of [S24] (an open zone needs a recovery from
    any fall); taking movement away in puzzle spaces [S2 @21:00]; and a
    late-arriving signature district: show the neon heart early [S21].

---

## Sources

- [S1] Marcin Kluzek, "Ghostrunner Level Design Production Pipeline", Digital
  Dragons (uploaded 2023-08-22): https://www.youtube.com/watch?v=xrQpU5nZKoI
- [S2] Łukasz Wabik, "Level Design of Ghostrunner: Creating Cyberninja
  Skatepark", Game Industry Conference (uploaded 2023-05-30):
  https://www.youtube.com/watch?v=UBln-JtD7hM
- [S3] Unreal Engine developer interview, Gąsior and Tłuczkiewicz (2020):
  https://www.unrealengine.com/en-US/developer-interviews/ghostrunner-is-one-of-the-best-looking-coolest-cyberpunk-games-on-the-market
- [S4] Wccftech interview:
  https://wccftech.com/ghostrunner-interview-the-other-cyberpunk-from-poland-also-featuring-rtx-and-nvidia-dlss/
- [S5] Shacknews hands-on preview:
  https://www.shacknews.com/article/118607/ghostrunner-hands-on-preview-neuromancer-meets-hotline-miami
- [S6] TechRaptor interview:
  https://techraptor.net/gaming/features/ghostrunner-cyberpunk-new-heights-interview
- [S7] Level list: https://gamerwalkthroughs.com/ghostrunner/
- [S8] Level 3 walkthrough:
  https://gamerwalkthroughs.com/ghostrunner/level-3-the-climb/
- [S9] Level 8 walkthrough:
  https://gamerwalkthroughs.com/ghostrunner/level-8-the-gatekeeper/
- [S10] Inverse interview:
  https://www.inverse.com/gaming/ghostrunner-interview-cyberpunk-hotline-miami
- [S11] Xbox Wire:
  https://news.xbox.com/en-us/2023/10/26/beyond-dharma-tower-ghostrunner-2s-evolution-in-story-and-combat/
- [S12] Maxime BiBi concept art: https://www.artstation.com/artwork/WBkk6G
- [S13] GameSpot, Ghostrunner 2 review:
  https://www.gamespot.com/reviews/ghostrunner-2-review-delicate-balance/1900-6418150/
- [S14] Creative Bloq, Wojciech Wilk interview:
  https://www.creativebloq.com/features/ghostrunner-2-art-director-interview
- [S15] Wikipedia, Ghostrunner 2: https://en.wikipedia.org/wiki/Ghostrunner_2
- [S16] Damian Tłuczkiewicz, ArtStation:
  https://piroman665.artstation.com/projects/186268
- [S17] Creative Bloq, Dariusz Kułak:
  https://www.creativebloq.com/news/ghostrunner-2-level-design-secrets
- [S18] Gamespace review:
  https://gamespace.com/all-articles/news/ghostrunner-review/
- [S19] Game Informer, Ghostrunner 2 review:
  https://www.gameinformer.com/review/ghostrunner-2/finding-the-utopia-in-dystopia
- [S20] Steam, Ghostrunner Digital Artbook:
  https://store.steampowered.com/app/1741380/Ghostrunner__Digital_Artbook
- [S21] The Reviewing Floor:
  https://thereviewingfloor.wordpress.com/2020/12/06/ghostrunner-review/
- [S22] TheGamer: https://www.thegamer.com/ghostrunner-review/
- [S23] Windows Central:
  https://www.windowscentral.com/ghostrunner-review-thrilling-parkour-platformer-marred-combat
- [S24] PC Gamer, Ghostrunner 2 review:
  https://www.pcgamer.com/ghostrunner-2-review/
- Wikipedia, Ghostrunner (team, engine, sales):
  https://en.wikipedia.org/wiki/Ghostrunner
