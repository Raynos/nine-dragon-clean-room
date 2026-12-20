# Dark Souls, Lordran: how the vertical world was built

Research for the Nine Dragon Stack redesign. Each factual claim has a
numbered source (see Sources at the end). "(inference)" marks our own
reading, not something a source says. Where something could not be found,
the report says so.

**Source caveats.** The Game Maker's Toolkit video "The World Design of
Dark Souls" could not be fetched directly (the Amara transcript returned
403, the YouTube mirror failed). Its argument is taken from a Persian
article that adapts the video [S1] and from AV Club's write-up of it [S2].
The Design Works interview is read through a fan translation [S3]. No GDC
talk or technical postmortem on Dark Souls' streaming could be found.

## 0. Short version

Miyazaki pitched Dark Souls as "one large, full dungeon" with a fully
connected map, in contrast to Demon's Souls' separate stages [S6]. Lordran
has a hub at mid-height (Firelink Shrine) with exits up, down and sideways
[S3][S7]. Shortcut lifts and one-way doors fold each region back onto it
[S1][S7][S8]. The world keeps sinking below the hub (Depths, Blighttown,
Demon Ruins, Lost Izalith, Ash Lake) and climbs above it (Sen's Fortress,
Anor Londo) [S1][S12]. Distant views are low-detail models placed in their
true positions, so places you will later reach are visible from where you
stand [S10]. It falls apart in the second half, once warping arrives and
the remaining regions stop linking to each other [S1][S9].

The lesson for a 500 m cube: height reads as one world when many small,
local up/down links pull you back to a hub you can see from everywhere.
One central void does not do that job (inference).

## 1. World structure

**Hub at mid-height, exits in every direction.** In the Design Works
interview, Firelink Shrine is described as built to connect to areas in
every direction, with some routes cut late in development [S3]. From the
shrine you go *up* the steps past the well and through the aqueduct to the
Undead Burg. You go *down* a lift to New Londo Ruins, and with the Master
Key on to the Valley of Drakes, Blighttown and Darkroot Basin. You go
*sideways and down* through a flooded ruin and graveyard to the Catacombs.
A gate in the aqueduct to the Lower Undead Burg only opens from the far
side [S7].

**Loops back to the hub (which heights they join).**
- *Undead Parish (high) to Firelink (mid):* a lift found past the Parish
  balcony becomes a permanent shortcut down to the shrine [S8]. GMTK singles
  this out: you go down and unexpectedly arrive back at Firelink [S1].
- *Lower Undead Burg to Firelink:* the locked aqueduct gate, opened from
  the Burg side [S7]. Doors opened from one side stay open from both [S1].
- *Firelink (mid) to New Londo (low):* the shrine lift [S7][S9].
- *Undead Burg to Parish bridge:* a ladder you kick down, which also
  reveals a bonfire [S1].
- *Valley of Drakes:* an underground link between New Londo, Blighttown,
  Darkroot Basin and the way back toward Firelink. It is dangerous early,
  fast later [S1].
- *Darkroot Basin to Blighttown:* a hidden route that skips the Capra Demon
  and the Gaping Dragon [S1]. TheGamer notes a route past New Londo that
  reaches Blighttown without the Burg and the Depths [S9].

**Heights, top to bottom.** GMTK's reading: the descent goes Depths, then
Blighttown, then Demon Ruins, then Lost Izalith. Sen's Fortress and Anor
Londo are climbs, which fits the rising action of the story [S1]. A physical
20-layer glass model of Lordran, with heights taken from the map viewer and
the game models, puts Ash Lake and Lost Izalith at the bottom [S12].
Blighttown's lowest room sits far below Firelink, and you can see it from
the graveyard cliff. Going deeper makes you feel cut off from the hub [S9].
Source Gaming calls Blighttown the tallest area in Lordran: a stilt village
that makes the world feel like failed kingdoms stacked on one another [S13].

**Act structure.** GMTK splits the game into five acts: tutorial, an open
act (ring two bells, one high in the Parish and one low under Blighttown),
a linear Sen's Fortress, an open Anor Londo act (four Lord Souls), and a
linear finale [S1]. The first open act sends you to two goals, one at the
top and one at the bottom (inference from [S1]).

**The mental map.** There is no map, compass or quest marker. Players have
to remember routes, bonfires and NPCs, and walking everywhere adds to the
sense of isolation [S1]. AV Club and GMTK both credit the lack of early
fast travel for making the world feel desolate and dangerous [S2][S1].

**Seeing places before you reach them.** The illusorywall "Distant Views"
study is the key evidence [S10]:
- From Firelink you see a flat 2D texture of the Great Hollow, placed where
  the real one is, and, looking down, the pillars of Blighttown's swamp and
  the Gaping Dragon's room.
- From Blighttown you see a simplified model of Firelink above you. It even
  includes the aqueduct and the Parish lift shaft.
- From the Burg you see Darkroot and the Valley of Drakes bridge. You see
  the Capra Demon's room before you fight there.
- The Duke's Archives (the late-game library) shows from the Burg, the
  Parish, Sen's Fortress and Anor Londo, and the Gargoyle flight cutscenes
  frame it as a destination.
- The Parish and Sen's Fortress see each other. Anor Londo has a hard-to-see
  model of lower Lordran (missing Sen's Fortress).
- From the Firelink graveyard you see one unreachable "other burg". It is
  one of the few views of a place you never go.

Players credit this with making Lordran feel like "one single credible
place" [S11]. One poster says the levels don't truly fit together the way
they appear [S11]. The views were built to agree with the real map. The
maps underneath them were not checked for exact fit (inference).

**Sky.** No source gives a full sky budget. What can be shown: the open
sky sits at the top (Anor Londo's sunset, which is an illusion that breaks
to show a dark city [S3][S15]). Ash Lake, the lowest point, has a skybox of
its own and a "seemingly-infinite" sea of archtrees [S13][S19]. Most of the
middle (Depths, Blighttown's upper levels, the Catacombs) is enclosed or
dark [S13][S20]. So sky shows at the top and at a surprise at the bottom,
and is rare in between (inference).

## 2. How they built it

**Rough map first, then detail.** Miyazaki set what each area had to do,
then drew a rough map. Artists then developed it together, and the map
drove everything else [S3]. Each area had its own lead. Miyazaki gave
abstract "image words", not specific briefs, and made the final calls
[S3]. The lead 3D artist planned the Undead Burg's layout, bridge and
church before the team refined them [S3].

**Build around the big vertical machine.** Blighttown was started from
large features such as the water-wheel elevator, and the rest was built
around them [S3]. Anor Londo's buttresses (from a visit to Milan Cathedral),
its spiral stairs and a rotating-stair elevator carry its height. Miyazaki
wanted players to walk where people normally wouldn't [S3][S15].

**Real places as scaffolds.** New Londo was based on Mont-Saint-Michel,
which was easier than starting from scratch. Miyazaki felt the result was
less cohesive [S3]. Lost Izalith drew on Angkor Wat [S3].

**Team and time.** The concept art was done by six people [S3]. Miyazaki
directed and produced. Dark Souls followed Demon's Souls (2009) [S16]. A
reliable headcount for the whole team could not be found. Miyazaki said
the seamless design made game design difficult, but connecting maps and
hidden routes was fun [S5]. A total development time in months could not
be confirmed from a primary source.

Some wiki and press pages in this report ([S17] to [S20], [S31]) were read
through search-engine summaries rather than fetched in full.

**Seamlessness and its limits.** Miyazaki said the Undead Parish, one of
his ideal "multi-dimensional" spaces, could not be built as one giant
seamless world for technical reasons, so structures were modified [S4].
How streaming worked is not documented by FromSoftware in anything found.
Players believe fog gates hide loading, but others dispute this, since many
gates vanish after one use [S21]. Distant scenery uses LOD models and 2D
textures [S10]. Long lift rides are probably also loading time
(inference, unconfirmed).

**Performance cost of vertical density.** Blighttown ran poorly on the
original consoles because of its vertical structure and object density
[S13]. The 2018 remaster fixed it, running at 60 fps [S17].

## 3. Art direction: distinct layers, one world

- **Each region has a tone, the whole has three themes.** Gods and knights
  (Anor Londo), chaos and fire (Izalith), death and decay (Nito), plus the
  dragons [S3][S16]. Miyazaki wanted each area built around a distinct
  tone [S3].
- **Neighbours share a material, so the seams read.** The Depths was based
  on an underground aqueduct, with an aesthetic close to the Undead Burg
  above it [S3]. Blighttown's wooden stilt town sits on top of older stone
  [S13].
- **Light marks depth.** Anor Londo, at the top, is a sunlit reward after
  Sen's Fortress [S3][S15]. Blighttown is dark on its upper floors and warm
  on the ground floor, which hints at the lava regions below [S13]. The Tomb
  of the Giants, under the Catacombs, is so dark that a light source is
  almost mandatory. The Skull Lantern even shows blue orbs that mark safe
  edges [S20]. Ash Lake at the bottom is blue and open, a reward [S13][S19].
- **Readability failures.** One critic got lost in Anor Londo for half an
  hour and calls the Duke's Archives "creatively flat" because it repeats
  one room structure. He contrasts it with Demon's Souls, where distinct
  looks meant you rarely got lost [S14].

## 4. Traversal and layout together

- **Lifts are the hinge.** The key loops (Parish to Firelink, Firelink to
  New Londo, the Blighttown water wheel) are lifts [S7][S8][S3]. A lift is a
  vertical link that also tells you how far you just came (inference).
- **One-way first, two-way after.** Gates opened from the far side turn a
  descent into a loop [S1][S7].
- **Ladders and drops gate the layers.** Kicked-down ladders become
  shortcuts [S1]. Blighttown's exit climbs a water wheel and ladders to a
  key and a door to New Londo [S13].
- **Flight is scripted, not free.** Demons carry you over Anor Londo's
  sealed wall [S15]. A crow carries you back to the Asylum, from a perch
  reached by the Parish lift [S7].
- **Hidden depth.** The Great Hollow (a hollow tree, entered from
  Blighttown's swamp) leads down to Ash Lake. Both are optional, and Ash
  Lake is a dead end [S19]. It is the same tree you see as a backdrop from
  Firelink [S10].

## 5. What worked and what failed

**Worked.** Critics praised the intricate level design [S16]. GMTK calls
the world a 3D jigsaw and compares it to Metroid, Zelda and Resident Evil
[S1][S2]. Players say its cohesion is something DS1 still has over its
sequels [S11]. Bloodborne's Yharnam is described as a smaller Lordran with
many shortcuts back to lamps [S1].

**Failed.**
- *The second half.* After Ornstein and Smough you get the Lordvessel and
  can warp between bonfires [S1]. Only some bonfires can be warped to
  [S18]. GMTK says the first half feels like a real world and the second
  like disconnected stages, and the Valley of Drakes shortcut loses its
  point [S1]. TheGamer: the connection "doesn't extend to the entire game",
  and the late areas spread apart [S9].
- *Vague goals.* The four Lord Soul doors are shown once in a cutscene
  with no hint where they are. GMTK calls this unfair ambiguity [S1].
- *Front and back doors with no shortcut.* Blighttown was a chore to enter
  and leave [S14].
- *Late areas Miyazaki was unhappy with.* He wished he had spent more time
  on the Duke's Archives, felt New Londo was less cohesive, and said the
  Bed of Chaos showed the team lacked a shared goal when things went wrong
  [S3]. He felt Anor Londo's excitement did not last the whole level [S4].
- *Geography that does not add up.* In Dark Souls II, a lift from the
  Earthen Peak windmill goes up to Iron Keep, a lava castle never visible
  from below. Critics call it nonsensical [S31].

## 6. Later FromSoftware vertical spaces (briefly)

- **Siofra River / Nokron (Elden Ring).** A plain domed lift building in a
  forest drops you into a huge underground river with a starry,
  purple-orange "sky" and no visible cave roof [S25]. Nokron sits a level
  above it [S26]. One critic felt the surface entrance was too obvious
  compared with DS1's hidden Great Hollow, so it lost its surprise [S29].
- **Leyndell and the Shunning-Grounds.** The capital is praised as a mix of
  open-world and legacy-dungeon play. The sewer under it (four mapped
  levels, plus deeper chambers reached by drops and a lift [S27]) is
  criticised as pitch dark and maze-like [S28].
- **Shadow of the Erdtree / Belurat.** FromSoftware wanted a "denser and
  richer level design" that blends open field and legacy dungeon, and
  returns to some Dark Souls density [S23][S24]. Belurat is mapped as a
  ground and sewer layer under an upper rooftop layer. Its lifts tie it to
  Enir-Ilim, the late-game tower directly above it [S30]. Critics found
  the stacked layers hard to read without a layer-aware map. Overlapping
  Sites of Grace look close together but are hours apart [S22]. No
  design-intent source for Belurat itself was found.

## 7. Lessons for Nine Dragon Stack

1. **Hub at mid-height, five exits on three axes.** Put the hub around
   150 to 250 m up, not on a slab edge. Give it a stair up, a lift down, a
   level passage across and one locked "far side" door [S3][S7]. All major
   loops end back here.
2. **Every district closes with a one-way shortcut to the hub.** Each
   district's far end (deepest or highest point) opens a lift, ladder or
   gate that drops or lifts you back to the hub. It is opened from that
   side only and stays open after [S1][S7][S8]. Put long rides where
   streaming needs cover (inference).
3. **Replace slabs with stacked "kingdoms" that share seams.** Define
   layers by material and era (black-water pilings, stone sewers, tenement
   core, scaffold shanty, glass crown), not by floor height. Each one sits
   unevenly on the last, and neighbours share a material at the seam
   [S3][S13]. Street level then depends on your entry point, as in
   Chongqing (inference).
4. **Many local vertical links, not one central hole.** Lordran has no
   single shaft. Height is crossed by dozens of lifts, ladders, drops and
   bridges in different places [S1][S7] (inference). Scatter light wells,
   lift cores and freefall shafts so that no two links line up.
5. **Build each district around one vertical machine first.** A water
   wheel, a counterweight lift, a cable car or a collapsed stairwell. Lay
   that out, then build the district around it, as Blighttown was [S3].
6. **True-position impostors for sightlines.** Bake a cheap impostor of
   every district and place it where the real one is. Cut sightlines so the
   crown is seen from the water and the water from the crown, and the next
   goal is visible from the current one [S10]. This also suits phone GPU
   budgets [S13] (inference).
7. **A light ramp is a depth gauge.** Open sky only at the crown. Dim,
   enclosed middle floors where light comes from signs and lamps. A dark
   zone that needs a carried light. Then a surprise lit chamber at the
   black water as a reward [S13][S15][S19][S20].
8. **Hide the deepest layer.** One optional route (a flooded tree of pipes,
   a maintenance shaft) leads to the bottom. It is visible as a backdrop
   from the hub long before you find it [S10][S19].
9. **Delay the monorail, and never let it replace links on foot.** Make it
   the Lordvessel: it arrives after the player knows the stack, and every
   station still connects on foot to its neighbours, so the late game does
   not turn into separate stages [S1][S9].
10. **Layer-aware map and readable districts.** On a phone, show the map in
    vertical slices with the player's layer highlighted. Give every
    district a distinct look so it doesn't repeat rooms [S14][S22].

**Avoid:** lifts to places never seen from below [S31]; districts entered
from two ends with no shortcut [S14]; goals shown once with no clue [S1];
dense vertical districts that drop frames on target hardware [S13]; a
monorail that makes the city feel like separate levels [S1].

## Sources

- [S1] GMTK "World Design of Dark Souls", adapted (Persian):
  https://www.digikala.com/mag/gmtk-dark-souls-1/
- [S2] AV Club on the GMTK video:
  https://www.avclub.com/lets-dive-into-dark-souls-lordran-one-of-the-best-worl-1825568498
- [S3] Design Works interview (fan translation):
  https://darksouls.wiki.fextralife.com/Dark+Souls+1+-+Design+Works+Interview
- [S4] Game Informer, Miyazaki's favourite zones (2015):
  https://www.gameinformer.com/b/features/archive/2015/09/11/creating-worlds-hidetaka-miyazaki-s-favorite-zones.aspx
- [S5] Game Informer, Afterwords: Dark Souls (2011):
  https://www.gameinformer.com/b/features/archive/2011/11/12/afterwords-dark-souls.aspx
- [S6] RPGFan, 2011 Miyazaki interview report:
  https://classic.rpgfan.com/news/2011/1159.html
- [S7] Firelink Shrine (wiki):
  https://darksouls.wiki.fextralife.com/Firelink+Shrine
- [S8] Undead Parish (wiki):
  https://darksouls.wiki.fextralife.com/Undead+Parish
- [S9] TheGamer, DS1 interconnected level design:
  https://www.thegamer.com/dark-souls-1-fromsoftwares-magnum-opus-of-interconnected-level-design/
- [S10] illusorywall, "Distant Views Explained (Part 1)":
  https://www.tumblr.com/illusorywall/132589360859/dark-souls-1-distant-views-explained-part-1
- [S11] ResetEra thread on Lordran's layout:
  https://www.resetera.com/threads/a-video-explaining-the-layout-of-dark-souls-lordran.166667/
- [S12] Layered 3D Lordran model:
  https://www.hmcraft.art/post/lordran
- [S13] Source Gaming, Blighttown:
  https://sourcegaming.info/2024/08/17/center-stage-blighttown-dark-souls/
- [S14] Game Developer, "Cutting through the fog of Dark Souls, part 2":
  https://www.gamedeveloper.com/design/cutting-through-the-fog-of-dark-souls-part-two-
- [S15] Wikipedia, Anor Londo: https://en.wikipedia.org/wiki/Anor_Londo
- [S16] Wikipedia, Dark Souls:
  https://en.wikipedia.org/wiki/Dark_Souls_(video_game)
- [S17] Kotaku, Blighttown at 60 fps in Remastered:
  https://kotaku.com/blighttown-apparently-runs-at-60-fps-in-dark-souls-rema-1826168892
- [S18] Lordvessel (wiki):
  https://darksouls.wiki.fextralife.com/Lordvessel
- [S19] Giant Bomb, Ash Lake:
  https://giantbomb.com/wiki/Locations/Ash_Lake
  and The Great Hollow:
  https://darksouls.fandom.com/wiki/The_Great_Hollow
- [S20] Tomb of the Giants and Skull Lantern (wiki):
  https://darksouls.wiki.fextralife.com/Tomb+of+Giants ,
  https://darksouls.wiki.fextralife.com/Skull+Lantern
- [S21] NeoGAF, fog gates and loading:
  https://www.neogaf.com/threads/is-there-a-technical-reason-for-fog-gates-in-dark-souls.1329271/
- [S22] Exputer, Erdtree verticality and the map:
  https://exputer.com/features/shadow-of-the-erdtree-verticality-better-map-system/
- [S23] PC Gamer, Erdtree map blends open field and legacy dungeon:
  https://www.pcgamer.com/games/rpg/with-shadow-of-the-erdtree-fromsoftware-wanted-to-build-a-map-thats-not-quite-open-field-and-not-quite-legacy-dungeon-but-instead-blends-the-two-together
- [S24] GamesRadar, "denser and richer level design":
  https://www.gamesradar.com/fromsoftware-tried-something-new-with-elden-rings-shadow-of-the-erdtree-we-wanted-to-go-more-in-depth-and-bring-a-denser-and-richer-level-design
- [S25] Gamepressure, Siofra River:
  https://www.gamepressure.com/editorials/elden-ring-the-location-that-made-fall-in-love/za53b
- [S26] Siofra River (wiki): https://eldenring.wiki.gg/wiki/Siofra_River
- [S27] Subterranean Shunning-Grounds (wiki):
  https://eldenring.wiki.fextralife.com/Subterranean+Shunning-Grounds
- [S28] Superjump, every Elden Ring area ranked:
  https://superjumpmagazine.com/every-area-in-elden-ring-ranked
- [S29] Dosh Manziari, the best of Elden Ring's level design:
  https://doshmanziari.substack.com/p/the-best-of-elden-rings-level-design
- [S30] Belurat, Tower Settlement (wiki):
  https://eldenring.wiki.fextralife.com/Belurat+Tower+Settlement
- [S31] Exputer, Dark Souls 2 as the black sheep (Iron Keep lift):
  https://exputer.com/features/dark-souls-2-the-black-sheep-fromsoftware
  and Game Developer on Drangleic's layout:
  https://gamedeveloper.com/design/the-lay-of-the-land-a-critical-look-at-dark-souls-2-s-dlc-part-1
