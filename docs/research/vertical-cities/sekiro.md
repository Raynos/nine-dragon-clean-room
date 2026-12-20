# Sekiro, Ashina: how the vertical world was built

Research note for Nine Dragon Stack. Sekiro: Shadows Die Twice (FromSoftware,
2019; directed by Hidetaka Miyazaki; development began late 2015 after
Bloodborne's The Old Hunters DLC) [W]. It won Game of the Year at The Game
Awards 2019 [W]. Every factual claim has a source tag; the list is at the end.
My own reasoning is marked "(inference)".

What could not be found: no FromSoftware statement on how dense grapple points
should be or how they were placed, no headcount for Sekiro's team (Miyazaki
says From does not keep fixed teams per project [GI1]), nothing on streaming
beyond "maps link seamlessly, with a few exceptions" [GI1], no Game Maker's
Toolkit or Digital Foundry piece on the level design, and no measured figure
for how much sky shows. The official art book (Yen Press, 304 pages of
backgrounds, storyboards and concept art) exists [YEN] but is not online, so
its content is not used here.

## 1. World structure

**The game was built around moving in three dimensions.** Miyazaki said that
after Bloodborne he wanted to make a game where you actually move through a 3D
map, not just look at one, and that a ninja made superhuman vertical movement
believable where a knight in armour swinging on a wire would look silly
[IG][4G]. He said that both exploration and combat were designed around
vertical movement, with more routes off the main path and places players won't
expect to reach. He also said the number and size of the maps were about the
same as in earlier From games [4G]. In Game Informer he linked this to an old
limit: earlier maps relied on ladders and stairs, so routes tended to go one
way only. The ninja's mobility made the same "very open and vertical" spaces
free to move through [GI1].

**A hub with branches, not one big open map.** Miyazaki described the world as
mostly connected sequences with branching paths that link without loading
screens, and you choose the order you tackle them in [GI1]. Guides call Ashina
Castle a "crossroad" for the other areas [GP]. Sunken Valley, for example, is
reached by leaving the back of the castle over the moat bridge [FX-SV]. PC
Gamer's review called the result "large but separate zones rather than a huge
connected world" [W]. The Hirata Estate is reached through a memory, by
offering a bell at the Dilapidated Temple [FX-AO], so it is not physically
connected to the rest.

**Height means status, and depth means darkness.** EGM reads the world as a set
of layered opposites: high against low, clean against dirty, planned against
improvised. The castle (in the sukiya style) rises above the terrain. Senpou
Temple stands on stilts, with halls and a pagoda. The Sunken Valley gun fort
clings to a cliff in a deep pit where you can still see sunlight. Mibu Village
sits so far down that it is dark even by day [EGM]. Fog backs this up:
the wiki describes Mibu and the Hidden Forest on the way there as shrouded in
mist [FAN-AD].

**The castle is the landmark.** A ranking piece says the castle "always hovers
overhead in the distance" from the Outskirts, that the cliffs and caves all
wind up toward it, and that the changing light alters its look through the day
[TG]. Players climb out of the well and see the castle towering across the
reservoir, so the goal is visible from the start. The Outskirts move you
through a chain of gate towers set between cliffs, with watchtowers and
balconies as overlooks [SL]. I could not find a developer statement that the
castle was placed to be "seen from everywhere". The evidence for that comes
from players and critics.

**Shortcuts join the heights together.** In the Outskirts, a cave route opens a
locked door, a gate loops back to an earlier area, and a narrow drop-down path
runs past the cannon [FX-AO]. Players disagree about how much these
connections matter. Some say they link broad areas but fewer of them than in
Dark Souls, and others say they mean little [RE][GFAQ].

## 2. How they built it

**Grapple range (community data, not official).** Modders' notes for PC 1.06
list the WirePointSearchParam table, row 0 [MOD]:

| Field              | Value | Meaning (per fan re-implementation) |
|--------------------|-------|-------------------------------------|
| findDistanceFar    | 25 m  | marker appears                      |
| actionDistanceFar  | 15 m  | hook can fire                       |
| actionDistanceNear | 3 m   | minimum distance                    |

A fan re-implementation describes how the marker behaves. It is hidden beyond
25 m, a white ring fills as you close to 15 m, and it turns green and becomes
fireable inside 15 m. When nothing is in range, the best distant anchor is
still shown as a preview, and grappling a distant point does nothing [RS]. Its
author says the fill curve was "fitted to retail captures", so treat it as
reverse-engineered. Guides confirm the in-game version: a circle that turns
green when in reach [FX-GH], grey when far [GW], and crossed out when an
obstacle or angle blocks it [SC]. The hook is on its own trigger (L2/LT) and
never needs to be equipped [FX-GH]. Some points do not land you on them;
instead they fling you forward in the direction you face [FX-GH].

**Placement and process.** At CEDEC+KYUSHU 2021, artists from FromSoftware's
Fukuoka studio described their background method [FAM][4GC]. These are
general rules for the studio, illustrated with Sekiro:

- Walls are either clearly climbable or clearly not. Ambiguous mid-heights are
  avoided because players waste time jumping at them. The Ashina Castle walls
  are the example of "obviously too tall for a jump or the wire".
- Gaps that look passable but aren't are blocked with pillars or sandbags.
- In Sekiro, drops are sheer cliffs that mean certain death. This avoids the
  "might survive" falls of Dark Souls.
- Light (torches) and unusual objects steer players, and distant landmarks
  pull them toward goals. Both must blend in so the route does not feel
  forced.
- Routes are kept clear of trees and pillars, and boss arenas keep camera
  sightlines open.
- Narrow passages open onto big views. The example is a narrow rock path that
  opens onto a large castle, a release from confinement.

**Stealth above, combat below.** Miyazaki said Sekiro was not meant to be a
stealth game. Stealth gives you an edge or a breather before the fight you
can't avoid, and being spotted is not a failure state [GI1][IG]. Previews
describe the castle courtyard as having several grapple points for staying out
of sight, with vantage points that show most enemies [PCG]. Activision's
material talks about using "wirepoints and assassinations" to pick off snipers
before you take on the stronger enemies [ACT]. Press Start says the vertical
space gives freedom in how to approach a fight, or whether to fight at all
[PS]. Some boss arenas
are built around the hook and others deliberately are not, so it doesn't get
dull [GI2].

**Team and time.** Development ran from late 2015 to March 2019 [W], about
3.5 years (inference). No team size has been published.

## 3. Art direction: how verticality reads

- The Fukuoka artists break up straight silhouettes with rocks, trees and
  irregular pieces because straight lines look like polygons. They also mix
  large, medium and small objects so silhouettes don't repeat [FAM][4GC].
- They light chosen spots (damage, detail, dust in sunbeams) for contrast
  instead of lighting everything evenly [FAM].
- PCGamesN: "Majestic gable roofs loom over claustrophobic streets", which
  gives you many grapple targets. Temples and snowy valleys recall Hokusai
  [PCN]. The point is that the eave is both the silhouette and the anchor
  (inference).
- A narrow street with tall roofs above it puts the next height in view while
  you are on the ground (inference from [PCN] and [FAM]).
- Red maples, snow on the roofs and fog over the valleys give a vivid,
  painterly palette [TV]. Colour changes with altitude, from autumn Senpou to
  snowy upper valleys [TG][TV] (inference that this aids height reading).

## 4. Traversal and world together

- **Range and targeting.** The hook only works within about 15 m, and it
  automatically picks the best candidate in range [MOD][RS]. Because the
  marker shows from 25 m, the next anchor is usually visible one step ahead
  (inference).
- **Chaining.** Linking grapple points lets you cross over enemies without
  touching the ground [PCN]. When you land on an isolated cliff with no anchor,
  you jump off it to find the next one [PCN].
- **Camera.** A critic says the point has to be roughly on screen, the camera
  can make that hard, and invisible hitboxes can block it [CC].
- **What geometry was shaped for.** Buildings were placed close together so
  you could leap between roofs [W]. Levels have several tiers and different
  routes, such as grappling up to an opening in a building for a stealthy
  entry [GB].
- **Phone (inference).** Sekiro's scheme already suits touch well: one
  dedicated button, the game chooses the target, and a two-state marker shows
  when it will fire. On a phone, the auto-pick should favour the anchor
  nearest the screen centre and in the direction of the stick, with no aiming
  reticle. A tap should commit to the green anchor, and a held tap could cycle
  candidates. The camera-visibility complaint [CC] matters more on a small
  screen, so the camera should drift to frame the current candidate.

## 5. What worked and what failed

Worked:

- Press Start called the hook the game's "single biggest game changer". It
  made running back after a death enjoyable instead of a chore, and the dense
  world never felt linear even without a map [PS].
- PCGamesN said linear levels became "the most open, intricate, and
  vertiginous spaces yet seen in a Souls game" [PCN].
- GameSpew found "far more verticality than in any previous From game" [GS].
- IGN said the hook "sends ripples throughout the gameplay" [W]. The Next
  Web called it one of the biggest departures from earlier From games, where
  combat had "virtually no verticality" [TNW].

Failed or contested:

- The hook only goes to prescribed points [VGC][GS]. GameSpew wanted to climb
  to the top of every building and found "invisible walls in almost every
  area" [GS].
- Critical Cycle called the grapple points arbitrary and hard to see, which
  made the usable space hard to map in your head. It also found Ashina's
  rooftops became "hook spam", and was confused near Enshin when a very close
  roof could not be grappled [CC].
- GameRevolution argued that the hook lets players skip so much that layouts
  aren't memorised the way Dark Souls layouts are [GR].
- Fans disagree on whether connections between areas are meaningful [RE].

## 6. Lessons for Nine Dragon

1. **No vertical gap bigger than the hook.** Sekiro's hook fires at about
   15 m [MOD]. A 54 m slab gap with no anchors in between is exactly what it
   never asks of you. Fill the cube with stepped masses, balconies, signs and
   masts so that every height change is one or two hook lengths, and replace
   the slabs with a continuous stepped slope of blocks (inference from [MOD],
   [GI1]).
2. **Two-ring anchor marker.** Show anchors before they are usable (grey at
   find range), make them live at action range (green), and mark blocked ones
   with a cross. Pick the target automatically [RS][FX-GH][SC]. For the phone:
   one grapple button and a camera that frames the candidate (inference).
3. **One family of anchor objects, readable at a glance.** Make all hookable
   things (signs, masts, balcony rails) look alike, never arbitrary, to answer
   the "hard to see" critique [CC]. Make sure what looks hookable is hookable
   (the Enshin roof complaint [CC]).
4. **Binary reachability.** Every wall is either clearly climbable or clearly
   blank and too tall. Block false gaps with physical objects, not invisible
   walls [FAM][GS].
5. **One crown landmark, visible from almost everywhere.** The antenna crown
   does the castle's job of hovering overhead [TG][SL]. Add a light-and-object
   trail (neon, like From's torches) toward the next ascent, blended into the
   scenery [FAM].
6. **Height is a light and colour gradient.** Go from sunlit crown to a dark
   bottom, as Sekiro goes from castle to Mibu, which is dark at noon [EGM].
   Use fog in the lower bands so altitude reads instantly (inference).
7. **Compression then reveal.** Run alleys and stairwells into sudden open
   shafts and views of the cube, using From's "narrow path opens onto the
   castle" beat [FAM][4GC]. This is what the Dragon's Throat should be: many
   small reveals, not one hole (inference).
8. **Every descent has a way back up.** The hook made Sekiro's spaces two-way
   where ladders had been one-way [GI1]. Pair each freefall shaft with a lift,
   an anchor chain or a shortcut gate back up [FX-AO].
9. **Roofs are for scouting and resetting, streets are for fighting.** Put
   perches above every fight and let the player hook back up to break contact
   [PCG][ACT][PS].
10. **Clear drop rules.** Sekiro made falls certainly lethal and readable
    [FAM]. Nine Dragon has umbrella glide and freefall, so mark which voids are
    safe (shafts with water or nets below) and which are not, so a fall is
    never ambiguous (inference).

**Avoid:** invisible walls [GS]; hook spam, where every route is the same zip
and nothing gets memorised [CC][GR]; anchors you can see but not use [CC];
lighting or mist that hides anchors (inference).

## Sources

- [W] Wikipedia, Sekiro: https://en.wikipedia.org/wiki/Sekiro:_Shadows_Die_Twice
- [GI1] Game Informer, Miyazaki, Aug 2018:
  https://gameinformer.com/interview/2018/08/21/hidetaka-miyazaki-on-sekiro-shadows-die-twice
- [GI2] Game Informer, bosses:
  https://gameinformer.com/2019/01/11/sekiro-shadows-die-twices-new-combat-options-means-bosses-are-a-little-different
- [4G] 4Gamer, Miyazaki interview p.2:
  https://www.4gamer.net/games/422/G042247/20181213067/index_2.html
- [IG] Inside Games, Miyazaki at Taipei Game Show 2019:
  https://www.inside-games.jp/article/2019/01/27/120126.html
- [ACT] Activision blog:
  https://blog.activision.com/sekiro/archives/going-behind-the-scenes-of-sekiro-shadows-die-twice-with-fromsoftware
- [FAM] Famitsu, CEDEC+KYUSHU 2021:
  https://www.famitsu.com/news/202112/07242704.html
- [4GC] 4Gamer, CEDEC+KYUSHU 2021:
  https://www.4gamer.net/games/463/G046388/20211130134/
- [MOD] Sekiro 1.06 modding notes:
  https://github.com/ujjcl/sekiro-106-modding-notes
- [RS] sekiro-rs grapple marker PR:
  https://github.com/AKJama/sekiro-rs/pull/108
- [FX-GH] Fextralife, Grappling Hook:
  https://sekiroshadowsdietwice.wiki.fextralife.com/Grappling+Hook
- [FX-AO] Fextralife, Ashina Outskirts:
  https://sekiroshadowsdietwice.wiki.fextralife.com/Ashina+Outskirts
- [FX-SV] Fextralife, Sunken Valley:
  https://sekiroshadowsdietwice.wiki.fextralife.com/Sunken+Valley
- [GW] GameWith, Grappling Hook: https://gamewith.net/sekiro/article/show/8493
- [SC] Supercheats, grapple tips:
  https://www.supercheats.com/sekiro-walkthrough-guide/how-to-effectively-use-your-grappling-hook
- [GP] Gamepressure, Ashina Castle:
  https://www.gamepressure.com/sekiro-shadows-die-twice/ashina-castle/z8c0da
- [EGM] EGM, Talking Places:
  https://egmnow.com/talking-places-in-sekrio-shadows-die-twice/
- [TG] TheGamer, areas ranked: https://www.thegamer.com/sekiro-best-areas-ranked/
- [SL] Shetani's Lair, Ashina Outskirts:
  https://shetanislair.com/en/posts/the-world-of-sekiro-ashina-outskirts
- [PCG] PC Gamer preview:
  https://www.pcgamer.com/au/from-softwares-next-game-is-more-hotline-miami-than-dark-souls
- [PCN] PCGamesN review: https://www.pcgamesn.com/sekiro-shadows-die-twice/review
- [PS] Press Start review:
  https://press-start.com.au/reviews/playstation4-reviews/2019/03/21/sekiro-shadows-die-twice-review/
- [GS] GameSpew review:
  https://www.gamespew.com/2019/04/sekiro-shadows-die-twice-review/
- [VGC] Video Games Chronicle review:
  https://videogameschronicle.com/review/sekiro-shadows-die-twice
- [CC] Critical Cycle critique:
  https://criticalcycle.blogspot.com/2021/06/sekiro-shadows-die-twice-critique.html
- [GR] GameRevolution:
  https://www.gamerevolution.com/originals/516535-sekiro-grapple-hook-ruined-dark-souls
- [GB] GamingBolt:
  https://gamingbolt.com/15-cool-things-in-sekiro-shadows-die-twice-you-probably-dont-know/10
- [TNW] The Next Web review:
  https://thenextweb.com/news/sekiro-review-perfection-perfected
- [FAN-AD] Fandom, Ashina Depths:
  https://sekiro-shadows-die-twice.fandom.com/wiki/Ashina_Depths
- [TV] The Tech Verdict review:
  https://thetechverdict.com/gaming/sekiro-shadows-die-twice-review
- [RE] ResetEra thread:
  https://www.resetera.com/threads/i-think-sekiro-has-the-best-from-software-map-design-layout.339361/page-2
- [GFAQ] GameFAQs thread:
  https://gamefaqs.gamespot.com/boards/241004-sekiro-shadows-die-twice/77790515
- [YEN] Yen Press art book:
  https://yenpress.com/9781975316303/sekiro-shadows-die-twice-official-artworks
