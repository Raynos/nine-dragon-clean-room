# Dark Souls, Lordran: how the vertical world was built

Written 2026-12-18, checked and extended 2026-12-21.

**How figures are marked.** A tag such as [S3] means *sourced*, with the link at
the end. *Derived* means worked out here from the game's own level data (see
section 1) or from sourced figures. *Judgement* means our own call. Fan wikis,
forum posts and critics are named as such.

## 0. Short version

- Lordran really is one place in one set of coordinates. We measured it. Its
  bonfires span **722 m** of height, and its hub, Firelink Shrine, sits **53% of
  the way up** (derived).
- **It is offset, not stacked.** 88% of its walkable ground has only one area on
  that vertical line. You go down by going sideways. A 500 m cube cannot do
  that, so it needs far more true stacking than Dark Souls ever built.
- A few long links do much of the work. Three lifts of 62 to 88 m run in shafts
  only about 3 m across (derived).
- Its height is believable where you can follow it down with your eye: stone
  piers 16 to 22 m thick, a church on a cliff, a lift shaft you can see from far
  below (judgement).
- It falls apart when the player can warp, and when areas stop linking [S1][S9].

## 1. Real dimensions

**No published measurements were found.** So we made them. The fan site
noclip.website serves the game's collision meshes and its object placement
tables to any browser [S32]. We read 14 area meshes and the placement tables,
and took heights, widths and floor counts from them. Everything in this section
is *derived* that way unless it says otherwise.

What to keep in mind:

- One game unit is treated as one metre. That is a *judgement*. It fits: a fall
  of up to 5 units is safe and one over 20 units kills [S33], and a parapet
  comes out 1.9 m tall.
- Collision is what you bump into, not what is drawn. It includes places the
  player cannot reach.
- Height 0 is the game's own zero, near the Undead Burg.

**Do the areas fit together?** Yes. A bonfire that is listed in two area tables
has the same position in both (the Parish bonfire, the Basin bonfire and the
Demon Ruins entrance all agree to within 1 m). A forum poster's claim that the
levels are "mostly fake" and do not fit [S11] is not true of the main areas.

### Height of the main places

| Place                       | Height, m | From Firelink |
| --------------------------- | --------: | ------------: |
| Duke's Archives, top fire   |       278 |          +338 |
| Anor Londo, first fire      |       174 |          +234 |
| Sen's Fortress              |        61 |          +121 |
| Undead Parish               |        16 |           +76 |
| Undead Burg                 |       −10 |           +51 |
| **Firelink Shrine (hub)**   |   **−60** |         **0** |
| Depths                      |       −74 |           −14 |
| Darkroot Basin              |       −77 |           −17 |
| Catacombs                   |      −111 |           −51 |
| Blighttown, swamp           |      −215 |          −154 |
| Quelaag's Domain            |      −238 |          −178 |
| Demon Ruins, entrance       |      −252 |          −192 |
| Ash Lake, Stone Dragon      |      −413 |          −353 |
| Bed of Chaos (Lost Izalith) |      −444 |          −384 |

Two surprises. The Depths bonfire is only 14 m below the hub, although it feels
far lower. And Lost Izalith is lower than Ash Lake.

**Plan size.** The whole world is about 1,330 x 1,400 m. The dense middle (Burg,
Parish, Firelink, Depths, New Londo, Blighttown and Sen's) is about 460 x 560 m.
That is almost the footprint of a 500 m cube, so it is a fair comparison.

### One vertical line, under the Parish church

This is what really lies under one 30 x 60 m patch of ground, counting only
floors of 60 m² or more.

| Height, m    | What is there                    | No floor below for |
| -----------: | -------------------------------- | -----------------: |
|           85 | Tip of the bell tower, just east |                    |
|     65 to 70 | Bell tower floors, just east     |                    |
|     45 to 50 | Church roof and upper walks      |                    |
|           29 | Church floor, top of the lift    |         about 65 m |
|   −35 to −55 | Ledges at Firelink, lift foot    |        about 100 m |
|         −155 | Valley of Drakes                 |         about 70 m |
| −225 to −240 | Quelaag's Domain                 |                    |

That is four areas on one line, 325 m from tip to foot. The busiest patch in the
game holds five areas over 350 m: the edge of the Burg and Darkroot, New Londo
and the Valley, the Tomb of the Giants, and Lost Izalith. **Even here, 65 to
100 m of open air or plain rock sits between one area and the next.** The New
Londo lift, the Depths and Blighttown's swamp are all off to the side.

### How much is really stacked

We laid a 2 m grid over the world and counted floors with at least 2 m of
headroom, in patches of 100 m² or more.

| Measure                        | Whole world | Dense middle |
| ------------------------------ | ----------: | -----------: |
| Mean floors on a line          |         1.5 |          1.5 |
| Lines with two floors or more  |         32% |          31% |
| Lines with three or more       |         12% |          11% |
| Lines with five or more        |        1.6% |         0.7% |
| Lines with one area only       |         88% |          91% |

A cube of 3.5 m storeys has room for about 140 (derived). Even a third full, it
stacks some thirty times more than Lordran (judgement). Expect to solve
problems FromSoftware never had: light, landmarks and loads through many floors.

**Usual gap from one floor to the next.** Depths 5.7 m, Undead Burg about 9 m,
Anor Londo about 16 m, Sen's Fortress 22 to 23 m.

### Sizes of the famous pieces

| Piece                            | Size                              |
| -------------------------------- | --------------------------------- |
| Parish to Firelink lift          | 73 m, shaft about 3 m across      |
| Firelink to New Londo lift       | 62.5 m, shaft about 3 m           |
| Darkroot Basin to Valley lift    | 88 m, shaft 2.5 x 3 m             |
| Two short lifts below New Londo  | 20 m and 19 m                     |
| Undead Burg bridge               | 80 to 85 m long, 6.5 to 7 m clear |
| Second walkway under that bridge | 4.9 m below the deck              |
| Lower Burg ground under bridge   | about 40 m below the deck         |
| Rampart street                   | 5 m clear, 1.9 m parapet,         |
|                                  | 23 m drop to the next floor       |
| Parish church                    | 20 m from floor to roof           |
| Its bell tower                   | 12 m wide, 36 m above the roof    |
| Sen's Fortress                   | about 100 m tall, nine main levels|
| Anor Londo towers                | 16 to 17 m wide, 154 m tall       |
| Anor Londo nave                  | about 28 m wide                   |
| Buttress you walk up             | 2.25 to 2.5 m wide, about 30°,    |
|                                  | rises 9.6 m over 17 m             |
| Blighttown, Depths door to swamp | about 120 m                       |
| Blighttown swamp                 | about 13,600 m²                   |

## 2. What holds it up

- **Blighttown hangs on giant stone.** Wooden platforms are fixed around round
  stone piers about **22.5 m and 16 m** across, and flat wall piers **15 to 18 m
  wide at 41 to 42 m centres** (derived). The timber is flimsy, but you can
  always see the stone it is pinned to. A critic describes it as a tall, barely
  lit stilt village built on older stone [S13].
- **It has one main floor, not many equal ones.** There are platforms in almost
  every 5 m band from −205 to −115, each 700 to 2,000 m² in all. One band, at
  −140, has 4,600 m² (derived). You remember that level as "the" floor.
- **Anor Londo wears its structure.** Its buttresses came from a visit to Milan
  Cathedral, and Miyazaki wanted players to walk where people normally would not
  [S3]. So the thing that holds the wall up is also the route.
- **Anor Londo has no foot.** In the collision data it simply stops at height
  50, with nothing under it (derived). You cannot look below from where you
  walk. A destructible cube cannot use that trick.
- **New Londo borrowed a real one.** It was based on Mont-Saint-Michel [S3].
  There the abbey church was made possible by first building three crypts, one
  each under the north arm, the choir and the south arm [S34]. Copy that order.
  Build rooms on the slope until the top is level, then put the big thing on
  them.
- **The hub is on a cliff**, not on a deck, and its lift down runs inside the
  rock (derived).

## 3. How the levels link

- **Up from the hub:** stairs and an aqueduct to the Burg. **Down:** a lift to
  New Londo. **Sideways and down:** a graveyard to the Catacombs [S7]. The hub
  was made to connect in every direction, and some routes were later removed
  [S3].
- **The loop everyone remembers.** You climb from Firelink through the Burg to
  the Parish, find a lift, and drop 73 m straight back to the hub [S1][S8].
- **One way first, both ways after.** A gate or a kicked-down ladder opens from
  the far side and stays open [S1][S7].
- **A second way in.** Blighttown can be reached through the Depths, or through
  New Londo and the Valley of Drakes [S1][S9].
- **Big machines come first.** Blighttown was started from large features such
  as the water-wheel lift, and the rest was built round them [S3].
- **Falling has a rule.** No harm up to 5 units, death over 20, and in between
  the harm grows as a share of full health [S33]. Death zones also kill
  outright. A player can learn it by eye.

## 4. What you see

- **Looking up from the hub.** The Parish bell tower's tip is 145 m above the
  Firelink bonfire and about 100 m to the side, so you look up at about 55°
  (derived). Blighttown shows a simple model of Firelink above you, with its
  aqueduct and lift shaft [S10].
- **Looking down from the hub.** From the graveyard cliff you can see the
  pillars of Blighttown's swamp [S9][S10], about 154 m below and 150 m to the
  side (derived).
- **Looking across.** The Duke's Archives shows from the Burg, the Parish, Sen's
  and Anor Londo. The Parish and Sen's see each other [S10].
- **Far things are simple but in the right place.** Distant areas are cheap
  models or flat pictures. The Archives model is not quite to scale, Anor
  Londo's view of lower Lordran leaves out Sen's, and one "other Burg" can never
  be reached [S10].
- **Light.** The top is bright: Anor Londo is a sunlit reward after Sen's [S3].
  Blighttown is dark, but you can look up from it and glimpse sunlit sky [S35].
  The Tomb of the Giants needs a carried light [S20]. Ash Lake, near the very
  bottom, opens out again under a wide painted sky [S13]. So
  brightness does not simply fall from top to bottom. The bottom is a surprise.

## 5. What makes it look real

- **A rough map came first.** Then art, by six concept artists, with one person
  leading each area [S3]. Great Hollow and Ash Lake were built almost straight
  from the rough map [S3].
- **Each place had a real model:** Milan, Mont-Saint-Michel, Angkor Wat [S3].
- **Neighbours share a material.** The Depths looks close to the Burg above it
  [S3].
- **It feels like failed kingdoms piled on one another** [S13]. Give each layer
  a reason to be there, and make it older than the one above (judgement).
- **Even they hit a limit.** The Undead Parish could not be made as one giant
  seamless space for technical reasons, so it was changed [S4].

## 6. What felt fake, or failed

- **Dark Souls II's impossible lift.** From a windmill you ride *up* into a
  lava castle that was nowhere to be seen from the ground [S31]. A fan essay
  argues it was deliberate [S36].
- **Lifts nobody would build.** A critic of the second game's add-ons objects to
  lift towers standing across a chasm and asks why anyone would have made them.
  The same piece faults plain box rooms stuck together [S37].
- **Two times of day at once.** Darkroot is night while the bridge next to it is
  in daylight, a mismatch fans still discuss [S36].
- **Late areas that go flat.** Demon Ruins and Lost Izalith "abandon the
  verticality" [S13]. Miyazaki's own least favourite area is Lost Izalith [S4].
  Players notice the same giant legs copied across the floor [S11].
- **One room, repeated.** A critic was lost in Anor Londo for about half an hour
  and found the Archives repeated the same room. The same critic says busy art
  hid the way on [S14].
- **No short way out.** Blighttown was a chore to leave [S14].
- **Warping.** Once you can jump between some bonfires [S18], the second half
  feels like separate stages and the Valley of Drakes stops mattering [S1].
- **Slow frames.** Blighttown ran badly on the first consoles because of its
  height and the number of objects in it [S13]. The 2018 remaster aimed for 60
  frames a second on the bigger machines [S16].

**Later games, in brief.** Critics said Elden Ring's expansion was hard to read
on a flat map, because places that look close are on different levels [S22]. One
found the lift down to the Siofra River too easy to spot, next to the Great
Hollow, which hides behind a false wall [S29]. So a stacked city needs a map in
slices, and its best descent should be hidden.

## 7. Take this

1. **A hub ledge halfway up,** at 225 to 275 m in our cube, cut into solid mass,
   with ways up, down, along and one gate locked from the far side.
2. **At least three long lifts,** 60 to 90 m each, in a 3 x 3 m shaft that can
   be seen from outside. Add short ones of about 20 m. None should line up.
3. **A pier forest.** Round piers 16 and 22 m across, wall piers 15 to 18 m wide
   at 42 m centres, 100 to 120 m tall. Pin timber streets to them every 5 m or
   so, with one clear main level.
4. **A bridge with a secret.** Deck 7 m clear and 80 m long, a second walkway
   5 m under it, and streets 40 m below.
5. **A wall street.** 5 m clear, a parapet, and a 20 m drop to the next roofs.
6. **A buttress you walk up.** 2.5 m wide, 30°, a real prop on a real wall.
7. **A tall hall with a tower.** 20 m inside, tower 12 m wide and 36 m above it.
8. **Far views that tell the truth.** Every distant model stands exactly where
   the real place is, and shrinks to a cheap shape, never to a wrong one.
9. **One hidden deepest place** that opens out wide and bright.

## 8. Don't take this

- The sideways spread. There is no room for it, so stack on purpose.
- Buildings that end in mid-air because nobody can look under them.
- A lift up to a place that could not be seen from below.
- Fast travel before the player knows the way on foot.
- Floors 22 m or more apart with nothing between, as in Sen's. That is a
  dungeon, not a street.
- Blighttown as "the tallest area". That is one critic's impression [S13]. The
  Great Hollow (about 172 m) and Anor Londo (about 150 m of walkable height) are
  taller (derived).

## 9. If one main support were blown out

The game never tests this, so this section is *judgement* except where tagged.

| Blow out                    | What should happen                       |
| --------------------------- | ---------------------------------------- |
| One leg of the 80 m bridge  | The spans either side drop. Built as     |
|                             | arches, they push sideways, so the next  |
|                             | ones may follow                          |
| A timber bracket on a pier  | One platform and its stair fall to the   |
|                             | next level. The pier stays               |
| A whole 22 m pier           | Everything pinned to it goes. No hand    |
|                             | charge should manage this                |
| One flying buttress         | The wall leans out, and the vault in     |
|                             | that bay falls. The towers stand         |
| The tie of a lift shaft     | A 3 m tube 73 m tall is 24 times taller  |
|                             | than it is wide. Untied, it buckles      |

- **Bridges really do go like this.** In 1992 two of three spans of a stone or
  brick viaduct in Deptford, London, fell in a "domino" collapse during a pause
  in demolition. Two people died [S38]. So put one thick pier every few spans,
  to stop the run.
- **Leaning makes it worse.** As a prop leans, the push from the vault grows and
  the prop's resistance shrinks [S39]. Arches should sag, crack, then go.
- **The big pier is lightly loaded.** 120 m of stone at 24 kN/m³ presses on its
  own foot at about 2.9 MPa (derived). Its size is for looks and for safety.
- **Test like the real rule.** US defence design removes one outside column at a
  time: at a corner, mid long side and mid short side, at the first storey, at
  mid-height and under the roof [S40]. Use that list for the explosives.

## 10. Checked

Checked on 21 December 2026. All 31 old sources were tried again, about 20 more
pages were tried, and 14 level meshes with their placement tables were measured.

**Corrected**

- "The maps were not checked for exact fit" is gone. We checked, and they fit.
- Firelink at mid-height was a reading. It is now measured, at 53%.
- Blighttown is not the tallest area. It was a critic's impression.
- The four Lord Soul "doors" shown in the cutscene were wrong. The scene shows
  three orange fog gates, so the point was cut.
- "Sky shows at the top and is rare in between" was too simple. Sky can be seen
  from Blighttown.
- "A hub you can see from everywhere" had no support. It was cut.
- "Dozens of lifts" was loose. The long ones are now listed and measured.

**Removed as weak or padding**

- Blue orbs that "mark safe edges" (not on the cited page).
- Fog gates and long lifts hiding loading. Players guess at it, but no developer
  says so.
- Most of the section on later games, and team history that builds nothing.

**Would not load:** Kotaku, Giant Bomb, NeoGAF, the Fandom and wiki.gg pages
(all 403), the English transcript of the Game Maker's Toolkit video (403), a fan
map viewer (404), and the journal page for [S38] (403). No measured drawing of
Lordran by FromSoftware was found.

**Still weak:** [S1] is a Persian article that adapts the video. [S3] is a fan
translation. The metre is a judgement. Supports were measured only in Blighttown
and Anor Londo. The piers of the Burg bridge were not.

## Sources

- [S1] Game Maker's Toolkit on Lordran, adapted in Persian:
  https://www.digikala.com/mag/gmtk-dark-souls-1/
- [S3] Design Works interview (fan translation):
  https://darksouls.wiki.fextralife.com/Dark+Souls+1+-+Design+Works+Interview
- [S4] Game Informer, Miyazaki's favourite zones (2015):
  https://www.gameinformer.com/b/features/archive/2015/09/11/creating-worlds-hidetaka-miyazaki-s-favorite-zones.aspx
- [S7] Firelink Shrine (wiki):
  https://darksouls.wiki.fextralife.com/Firelink+Shrine
- [S8] Undead Parish (wiki):
  https://darksouls.wiki.fextralife.com/Undead+Parish
- [S9] TheGamer, connected level design:
  https://www.thegamer.com/dark-souls-1-fromsoftwares-magnum-opus-of-interconnected-level-design/
- [S10] illusorywall, "Distant Views Explained (Part 1)":
  https://www.tumblr.com/illusorywall/132589360859/dark-souls-1-distant-views-explained-part-1
- [S11] ResetEra thread on Lordran's layout:
  https://www.resetera.com/threads/a-video-explaining-the-layout-of-dark-souls-lordran.166667/
- [S13] Source Gaming, Blighttown:
  https://sourcegaming.info/2024/08/17/center-stage-blighttown-dark-souls/
- [S14] Game Developer, "Cutting through the fog of Dark Souls, part 2":
  https://www.gamedeveloper.com/design/cutting-through-the-fog-of-dark-souls-part-two-
- [S16] Wikipedia, Dark Souls:
  https://en.wikipedia.org/wiki/Dark_Souls_(video_game)
- [S18] Lordvessel (wiki):
  https://darksouls.wiki.fextralife.com/Lordvessel
- [S20] Tomb of the Giants (wiki):
  https://darksouls.wiki.fextralife.com/Tomb+of+Giants
- [S22] Exputer, Erdtree height and the map:
  https://exputer.com/features/shadow-of-the-erdtree-verticality-better-map-system/
- [S29] Dosh Manziari on Elden Ring's level design:
  https://doshmanziari.substack.com/p/the-best-of-elden-rings-level-design
- [S31] Exputer, Dark Souls II and the Iron Keep lift:
  https://exputer.com/features/dark-souls-2-the-black-sheep-fromsoftware
- [S32] noclip.website, viewer and code. The collision and placement files were
  read on 21 December 2026: https://noclip.website/ and
  https://github.com/magcius/noclip.website/tree/main/src/DarkSouls
- [S33] Fall damage (fan wiki, tested by players):
  https://darksouls.wikidot.com/fall-damage
- [S34] Wikipedia, Mont-Saint-Michel Abbey (the abbey's own site gave no
  dimensions): https://en.wikipedia.org/wiki/Mont-Saint-Michel_Abbey
- [S35] Game Informer, Places: Blighttown (2013):
  https://gameinformer.com/b/features/archive/2013/05/31/places-dark-souls-39-blighttown
- [S36] Fan essay, "Iron Keep: A Castle in the Right Place":
  https://darksouls2.wiki.fextralife.com/Iron+Keep+A+Castle+in+the+Right+Place
- [S37] Game Developer, a critical look at Dark Souls II's add-ons:
  https://gamedeveloper.com/design/the-lay-of-the-land-a-critical-look-at-dark-souls-2-s-dlc-part-1
- [S38] W. J. Harvey, "Demolition of arch bridges", The Structural Engineer 72,
  1994 (page refused us, read as a search extract):
  https://www.istructe.org/journal/volumes/volume-72-(published-in-1994)/issue-5/demolition-of-arch-bridges/
- [S39] J. Ochsendorf, "Collapse of masonry structures", Cambridge PhD, 2002:
  https://www.repository.cam.ac.uk/bitstream/1810/244820/1/Ochsendorf25710.pdf
- [S40] UFC 4-023-03, Design of Buildings to Resist Progressive Collapse,
  section 3-2.9.2:
  https://www.wbdg.org/FFC/DOD/UFC/ufc_4_023_03_2009_c4.pdf
